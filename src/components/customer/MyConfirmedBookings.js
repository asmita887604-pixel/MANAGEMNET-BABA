import BookingChat from '../shared/BookingChat';
import SupportChat from '../shared/SupportChat';
import CustomerInvoice from '../shared/CustomerInvoice';
import { useState, useEffect } from 'react';
import { Package, Calendar, Phone, MapPin, ClipboardCheck, Key, CreditCard, Star, Receipt, X, MessageSquare, Headset, AlertTriangle, ChevronLeft, ChevronRight, ChevronDown, Check, ShieldCheck } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function MyConfirmedBookings({ bookings }) {
    // --- STATE LOGIC (100% PRESERVED) ---
    const [invoiceBooking, setInvoiceBooking] = useState(null);
    const [chatModal, setChatModal] = useState(false);
    const [chatBooking, setChatBooking] = useState(null);
    const [supportModal, setSupportModal] = useState(false);
    const [supportBooking, setSupportBooking] = useState(null);

    const [cancelModal, setCancelModal] = useState(false);
    const [bookingToCancel, setBookingToCancel] = useState(null);
    const [isCancelling, setIsCancelling] = useState(false);

    const [revealedPins, setRevealedPins] = useState({});
    const [checklistModal, setChecklistModal] = useState(false);
    const [checklistBooking, setChecklistBooking] = useState(null);
    const [checkedItems, setCheckedItems] = useState({});

    const [paymentModal, setPaymentModal] = useState(false);
    const [paymentBooking, setPaymentBooking] = useState(null);
    const [paymentCosts, setPaymentCosts] = useState(null);

    // --- NEW: FILTER & PAGINATION STATES ---
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 5;

    // --- HELPER LOGIC (100% PRESERVED) ---
    const getPackageItems = (b) => {
        if (!b) return [];
        let details = b.service_details || {};
        if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}
        let pkgDetails = details.details || null;
        if (typeof pkgDetails === 'string') try { pkgDetails = JSON.parse(pkgDetails); } catch(e) {}
        return pkgDetails?.items || details.items || [];
    };

    const isAllChecked = (bookingId, itemsLength) => {
        if (itemsLength === 0) return !!checkedItems[`${bookingId}_general`];
        for (let i = 0; i < itemsLength; i++) {
            if (!checkedItems[`${bookingId}_${i}`]) return false;
        }
        return true;
    };

    const getCancellationMath = (b) => {
        if (!b) return { advancePaid: 0, penalty: 0, refund: 0 };
        const priceStr = b.service_details?.price || '0';
        const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
        const basePrice = Math.round(totalAmount / 1.18);
        const advancePaid = Math.round(totalAmount * 0.30);
        const platformFee = Math.round(basePrice * 0.10);

        let rawDates = String(b.service_details?.dates || b.service_details?.event_dates || b.event_date || b.created_at);
        let firstDateStr = rawDates.split(',')[0].split(' to ')[0].split(' - ')[0].split('&')[0].trim();
        let firstEventDate = new Date(firstDateStr);
        if (isNaN(firstEventDate.getTime())) firstEventDate = new Date(b.created_at);

        const hoursDiff = (firstEventDate - new Date()) / (1000 * 60 * 60);

        let refund = 0;
        if (hoursDiff >= 168) refund = Math.round(basePrice * 0.15);
        else if (hoursDiff >= 48) refund = Math.round(basePrice * 0.10);
        
        if (refund > (advancePaid - platformFee)) refund = advancePaid - platformFee;
        return { advancePaid, refund, penalty: advancePaid - refund };
    };

    const handleConfirmCancel = async () => {
        setIsCancelling(true);
        const tId = toast.loading("Processing Cancellation...");
        try {
            const customer = JSON.parse(localStorage.getItem('customer_data'));
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'cancelBooking', payload: { bookingId: bookingToCancel.id, customerId: customer.id } })
            });
            const data = await res.json();
            if (data.success) {
                toast.success("Booking Cancelled!", { id: tId });
                window.location.reload();
            } else { toast.error(data.message || "Failed to cancel", { id: tId }); }
        } catch (e) { toast.error("Network error", { id: tId }); }
        setIsCancelling(false);
    };

    const calculateCosts = (priceStr, cashReceived = 0) => {
        const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
        const advancePaid = Math.round(totalAmount * 0.30);
        let balanceDue = totalAmount - advancePaid - cashReceived;
        if (balanceDue < 0) balanceDue = 0;
        return { totalAmount, advancePaid, cashReceived, balanceDue };
    };

    const loadRazorpay = () => {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handleBalancePayment = async (booking, balanceDue) => {
        if (balanceDue <= 0) {
            toast.success("Payment already fully settled!");
            return;
        }
        const res = await loadRazorpay();
        if (!res) {
            toast.error("Razorpay SDK failed to load. Are you online?");
            return;
        }

        const options = {
            key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, 
            amount: balanceDue * 100, 
            currency: "INR",
            name: "Management Baba",
            description: `Balance Payment for ${booking.service_details?.name}`,
            handler: async function (response) {
                const tId = toast.loading("Processing final payment & finishing service...");
                try {
                    await fetch('/api/vendor-gateway', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'markBookingCompleted', payload: { bookingId: booking.id, paymentType: 'ONLINE_SETTLED', amountPaid: balanceDue } })
                    });
                    toast.success(`Balance Paid Successfully! Service is now Finished.`, { id: tId });
                    window.location.reload(); 
                } catch (err) { toast.error("Payment successful but failed to update status.", { id: tId }); }
            },
            prefill: { name: "Customer", contact: "9999999999" },
            theme: { color: "#16a34a" }
        };
        const paymentObject = new window.Razorpay(options);
        paymentObject.open();
    };

    // --- FILTER & PAGINATION LOGIC ---
    const processedBookings = (bookings || []).map(b => {
        const rawCashReceived = b.service_details?.cash_received || 0;
        const costs = calculateCosts(b.service_details?.price, rawCashReceived);
        
        let rawDates = String(b.service_details?.dates || b.service_details?.event_dates || b.event_date || b.created_at);
        let firstDateStr = rawDates.split(',')[0].split(' to ')[0].split(' - ')[0].split('&')[0].trim();
        let eventDate = new Date(firstDateStr);
        if (isNaN(eventDate.getTime())) eventDate = new Date(b.created_at);
        
        const today = new Date();
        today.setHours(0,0,0,0);
        const evDateOnly = new Date(eventDate);
        evDateOnly.setHours(0,0,0,0);

        let timeStatus = 'UPCOMING';
        if (evDateOnly.getTime() === today.getTime()) timeStatus = 'ONGOING';
        else if (evDateOnly.getTime() < today.getTime()) timeStatus = 'PAST';

        return { ...b, costs, timeStatus };
    }).sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));

    const filteredBookings = processedBookings.filter(b => {
        if (statusFilter === 'ALL') return true;
        if (statusFilter === 'COMPLETED') return b.status === 'completed';
        if (statusFilter === 'DUES') return b.costs.balanceDue > 0 && b.status !== 'completed';
        if (statusFilter === 'ONGOING') return b.timeStatus === 'ONGOING' && b.status !== 'completed';
        if (statusFilter === 'UPCOMING') return b.timeStatus === 'UPCOMING' && b.status !== 'completed';
        return true;
    });

    const totalPages = Math.ceil(filteredBookings.length / ITEMS_PER_PAGE) || 1;
    const paginatedBookings = filteredBookings.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    const formatTime = (d) => {
        if (isNaN(d.getTime())) return 'N/A';
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        let hrs = d.getHours();
        const mins = String(d.getMinutes()).padStart(2, '0');
        const ampm = hrs >= 12 ? 'PM' : 'AM';
        return `${day}/${month}/${year} ${hrs % 12 || 12}:${mins} ${ampm}`;
    };

    return (
        <div className="bookings-container">
            <div className="page-header">
                <h2>My Confirmed Bookings</h2>
                <p>Manage events, verify vendors, and settle dues securely.</p>
            </div>

            {/* --- PREMIUM FILTER TABS --- */}
            <div className="filter-tabs">
                {['ALL', 'UPCOMING', 'ONGOING', 'COMPLETED', 'DUES'].map(f => (
                    <button 
                        key={f} 
                        className={`tab-btn ${statusFilter === f ? 'active' : ''}`}
                        onClick={() => { setStatusFilter(f); setCurrentPage(1); }}
                    >
                        {f.charAt(0) + f.slice(1).toLowerCase()}
                        {f === 'DUES' && processedBookings.some(b => b.costs.balanceDue > 0 && b.status !== 'completed') && <span className="dot-alert"></span>}
                    </button>
                ))}

                {/* --- NEW: VIEW CANCELLED BUTTON ALONGSIDE FILTERS --- */}
                <button 
                    className="tab-btn" 
                    onClick={() => window.location.href = '/customer/cancelled-bookings'}
                    style={{ borderColor: '#fca5a5', color: '#dc2626', background: '#fef2f2', marginLeft: 'auto' }}
                >
                    View Cancelled
                </button>
            </div>

            <div className="cards-grid">
                {(!bookings || bookings.length === 0) ? (
                    <div className="empty-state">
                        <div className="empty-icon">🎫</div>
                        <h3>No Confirmed Events</h3>
                        <p>Your upcoming confirmed bookings and event passports will appear here.</p>
                    </div>
                ) : paginatedBookings.length > 0 ? paginatedBookings.map(b => {
                    const confirmDateObj = new Date(b.updated_at || b.created_at);
                    const verificationPin = b.verification_pin || '----'; 
                    const isFullyPaid = b.costs.balanceDue === 0;

                    const sDetails = b.service_details || {};
                    const isCouponApplied = sDetails.coupon_applied === true || sDetails.details?.coupon_applied === true;
                    const origP = sDetails.original_price || sDetails.details?.original_price;
                    const discountAmt = sDetails.discount_amount || sDetails.details?.discount_price;

                    // Compute Badge
                    const getCategoryBadge = () => {
                        if (sDetails.id === 'custom' || String(sDetails.name).toLowerCase().includes('custom') || sDetails.is_custom) return 'CUSTOM REQUEST';
                        let innerDetails = sDetails.details || {};
                        if (typeof innerDetails === 'string') try { innerDetails = JSON.parse(innerDetails); } catch(e) {}
                        const pkgCategoriesArray = sDetails.categories || innerDetails.categories;
                        if (Array.isArray(pkgCategoriesArray) && pkgCategoriesArray.length > 1) return 'MASTER PACKAGE';
                        const pkgCat = sDetails.category || (Array.isArray(pkgCategoriesArray) ? pkgCategoriesArray[0] : null) || innerDetails.category;
                        if (pkgCat) return String(pkgCat).replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
                        if (b.vendors?.category) {
                            let rawCats = [];
                            if (Array.isArray(b.vendors.category)) rawCats = b.vendors.category;
                            else if (typeof b.vendors.category === 'string') {
                                try { const parsed = JSON.parse(b.vendors.category); rawCats = Array.isArray(parsed) ? parsed : [parsed]; }
                                catch(e) { rawCats = b.vendors.category.split(','); }
                            }
                            return String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
                        }
                        return 'SERVICE';
                    };

                    return (
                        <div key={b.id} className="prem-card">
                            
                            {/* --- CARD HEADER (PREMIUM) --- */}
                            <div className="prem-header">
                                <div className="header-top">
                                    <div className="badge-row">
                                        <span className="booking-id">Booking ID: #{String(b.id).split('-')[0].toUpperCase()}</span>
                                        <span className="cat-badge">{getCategoryBadge()}</span>
                                    </div>
                                    <span className="timestamp"><Calendar size={12}/>  {formatTime(confirmDateObj)}</span>
                                </div>
                                <div className="header-main">
                                    <h3 className="vendor-name">{b.vendors?.name || 'Vendor Details'}</h3>
                                    <span className={`status-pill ${b.status}`}>{b.status === 'completed' ? 'Completed' : 'Confirmed'}</span>
                                </div>
                            </div>

                            <div className="card-body">
                                {/* --- LEFT: DETAILS --- */}
                                <div className="details-section">
                                    <div className="info-grid">
                                        <div className="info-block">
                                            <span className="info-lbl"><Package size={14}/> Package</span>
                                            <span className="info-val">{sDetails.name || 'Custom Service'}</span>
                                        </div>
                                        <div className="info-block">
                                            <span className="info-lbl"><Calendar size={14}/> Date</span>
                                            <span className="info-val">{sDetails.event_dates || new Date(b.created_at).toLocaleDateString()}</span>
                                        </div>
                                        <div className="info-block">
                                            <span className="info-lbl"><MapPin size={14}/> Location</span>
                                            <span className="info-val">{sDetails.location || "Venue TBA"}</span>
                                        </div>
                                        <div className="info-block">
                                            <span className="info-lbl"><Phone size={14}/> Contact</span>
                                            <span className="info-val font-mono">+91 {b.vendors?.mobile || 'N/A'}</span>
                                        </div>
                                    </div>

                                    {/* --- INCLUSIONS COLLAPSIBLE (PREMIUM UI) --- */}
                                    {(() => {
                                        const packageItems = getPackageItems(b);
                                        const isMasterPkg = getCategoryBadge() === 'MASTER PACKAGE';

                                        if (packageItems.length > 0) {
                                            return (
                                                <details className="pkg-details">
                                                    <summary className="pkg-summary">
                                                        <div className="sum-left"><Package size={14} color="#d0300f" /> View Package</div>
                                                        <ChevronDown size={16} className="sum-arrow" />
                                                    </summary>
                                                    <div className="pkg-content">
                                                        {isMasterPkg ? (() => {
                                                            const grouped = packageItems.reduce((acc, item) => {
                                                                const cat = item.category || item.category_name || 'General';
                                                                if (!acc[cat]) acc[cat] = [];
                                                                acc[cat].push(item);
                                                                return acc;
                                                            }, {});
                                                            return Object.entries(grouped).map(([category, items], idx) => (
                                                                <div key={idx} className="pkg-group">
                                                                    <div className="pkg-group-title"><span className="indicator"></span>{category}</div>
                                                                    <div className="pkg-list">
                                                                        {items.map((item, i) => (
                                                                            <div key={i} className="pkg-item">
                                                                                <span className="pkg-qty">{item.qty || 1}</span>
                                                                                <span className="pkg-name">{item.name}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            ));
                                                        })() : (
                                                            <div className="pkg-list">
                                                                {packageItems.map((item, i) => (
                                                                    <div key={i} className="pkg-item">
                                                                        <span className="pkg-qty">{item.qty || 1}</span>
                                                                        <span className="pkg-name">{item.name}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </details>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>

                                {/* --- RIGHT: PIN WIDGET --- */}
                                <div className="pin-section">
                                    <div className={`pin-card ${revealedPins[b.id] || b.status === 'completed' || sDetails.venue_verified ? 'verified' : 'locked'}`}>
                                        <div className="pin-hdr">
                                            {sDetails.venue_verified ? <ShieldCheck size={16}/> : <MapPin size={16}/>} 
                                            {sDetails.venue_verified ? 'VERIFIED PIN' : 'VENUE PIN'}
                                        </div>
                                        {revealedPins[b.id] || b.status === 'completed' || sDetails.venue_verified ? (
                                            <div className="pin-code">{verificationPin}</div>
                                        ) : (
                                            <div className="pin-locked-ui">
                                                <p>Verify vendor arrival to reveal</p>
                                                <button className="btn-reveal" onClick={() => { setChecklistBooking(b); setChecklistModal(true); }}>
                                                    Generate PIN
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* --- PAYMENT LEDGER --- */}
                            <div className="ledger-block">
                                <div className="ledger-hdr"><Receipt size={14}/> Payment Ledger</div>
                                <div className="ledger-row total">
                                    <span>Total Event Value <span className="tax-tag">(Incl. 18% GST)</span></span>
                                    <div className="price-stack">
                                        {isCouponApplied && <span className="strike">₹{Number(origP).toLocaleString()}</span>}
                                        <span className="final-price">₹{b.costs.totalAmount.toLocaleString()}</span>
                                        {isCouponApplied && <span className="discount-tag">(-₹{Number(discountAmt).toLocaleString()})</span>}
                                    </div>
                                </div>
                                <div className="ledger-row advance">
                                    <span>Advance Paid (Online)</span>
                                    <span>- ₹{b.costs.advancePaid.toLocaleString()}</span>
                                </div>
                                {b.costs.cashReceived > 0 && (
                                    <div className="ledger-history">
                                        <div className="ledger-row history-hdr">
                                            <span>Additional Payments Log</span>
                                            <span>- ₹{b.costs.cashReceived.toLocaleString()}</span>
                                        </div>
                                        {sDetails.cash_transactions ? sDetails.cash_transactions.map((txn, idx) => (
                                            <div key={idx} className="ledger-row history-item">
                                                <span>{txn.type === 'ONLINE' ? 'Online Transfer' : 'Cash Paid'} ({new Date(txn.date).toLocaleDateString()})</span>
                                                <span>₹{txn.amount.toLocaleString()}</span>
                                            </div>
                                        )) : (
                                            <div className="ledger-row history-item">
                                                <span>Legacy Cash Record</span>
                                                <span>₹{b.costs.cashReceived.toLocaleString()}</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <div className={`ledger-footer ${isFullyPaid ? 'settled' : 'due'}`}>
                                    <span>{isFullyPaid ? 'Fully Settled' : 'Balance Dues'}</span>
                                    <span>₹{b.costs.balanceDue.toLocaleString()}</span>
                                </div>
                            </div>

                            {/* --- CARD FOOTER ACTIONS --- */}
                            <div className="card-footer">
                                <div className="footer-msg">
                                    {isFullyPaid ? "All payments complete. Don't forget to review!" : "Pay balance safely online or via cash at the venue."}
                                </div>
                                <div className="footer-actions">
                                    <button className="action-btn outline blue" onClick={() => { setSupportBooking(b); setSupportModal(true); }}>
                                        <Headset size={16} /> <span className="act-lbl">Support</span>
                                    </button>
                                    <button className="action-btn outline dark" onClick={() => { setChatBooking(b); setChatModal(true); }}>
                                        <MessageSquare size={16} /> <span className="act-lbl">Chat</span>
                                    </button>
                                    <button className="action-btn outline dark" onClick={() => setInvoiceBooking(b)}>
                                        <Receipt size={16} /> <span className="act-lbl">Invoice</span>
                                    </button>
                                    
                                    {b.status === 'confirmed' && !sDetails.venue_verified && (
                                        <button className="action-btn outline red" onClick={() => { setBookingToCancel(b); setCancelModal(true); }}>
                                            <X size={16}/> <span className="act-lbl">Cancel</span>
                                        </button>
                                    )}

                                    {isFullyPaid && b.status === 'completed' && (
                                        <button className="action-btn solid orange" onClick={() => window.location.href = `/customer/review/create?bookingId=${b.id}`}>
                                            <Star size={16} fill="#ffffff" /> Rate & Review
                                        </button>
                                    )}

                                    {!isFullyPaid && (
                                        <button 
                                            className="action-btn solid green" 
                                            onClick={() => { setPaymentBooking(b); setPaymentCosts(b.costs); setPaymentModal(true); }}
                                            disabled={!sDetails.venue_verified}
                                            style={{ opacity: sDetails.venue_verified ? 1 : 0.6 }}
                                        >
                                            <CreditCard size={16} /> Pay Dues
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                }) : (
                    <div className="empty-state">No bookings found for this category.</div>
                )}
            </div>

            {/* --- PAGINATION --- */}
            {totalPages > 1 && (
                <div className="pagination-bar">
                    <span className="page-indicator">Page {currentPage} of {totalPages}</span>
                    <div className="page-controls">
                        <button className="page-btn" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}><ChevronLeft size={16}/></button>
                        <button className="page-btn" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}><ChevronRight size={16}/></button>
                    </div>
                </div>
            )}

            {/* --- MODALS --- */}
            <CustomerInvoice booking={invoiceBooking} onClose={() => setInvoiceBooking(null)} />

            {/* CHAT MODAL */}
            {chatModal && chatBooking && (
                <div className="modal-overlay no-print" onClick={() => setChatModal(false)}>
                    <div className="modal-box" style={{ height: '80vh' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h4>Chat with Vendor</h4>
                            <button className="close-btn" onClick={() => setChatModal(false)}><X size={18}/></button>
                        </div>
                        <div className="modal-body" style={{ padding: 0, overflow: 'hidden' }}>
                            <BookingChat bookingId={chatBooking.id} currentUserType="CUSTOMER" currentUserId={chatBooking.customer_id} currentUserName={chatBooking.customers?.name || "Customer"} />
                        </div>
                    </div>
                </div>
            )}

            {/* SUPPORT MODAL */}
            {supportModal && supportBooking && (
                <div className="modal-overlay no-print" onClick={() => setSupportModal(false)}>
                    <div className="modal-box" style={{ height: '80vh' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h4>Admin Help Desk</h4>
                            <button className="close-btn" onClick={() => setSupportModal(false)}><X size={18}/></button>
                        </div>
                        <div className="modal-body" style={{ padding: 0, overflow: 'hidden' }}>
                            <SupportChat bookingId={supportBooking.id} currentUserType="CUSTOMER" currentUserId={supportBooking.customer_id} currentUserName={supportBooking.customers?.name || "Customer"} />
                        </div>
                    </div>
                </div>
            )}

            {/* CANCELLATION MODAL */}
            {cancelModal && bookingToCancel && (() => {
                const math = getCancellationMath(bookingToCancel);
                return (
                    <div className="modal-overlay no-print" onClick={() => setCancelModal(false)}>
                        <div className="modal-box cancel-box" onClick={e => e.stopPropagation()}>
                            <div className="modal-header alert-header">
                                <h4 style={{ color: '#dc2626' }}><AlertTriangle size={20} /> Cancel Booking?</h4>
                                <button className="close-btn" onClick={() => setCancelModal(false)}><X size={20}/></button>
                            </div>
                            <div className="modal-body">
                                <p className="modal-desc">You are about to cancel your booking scheduled for <strong>{bookingToCancel.service_details?.dates || bookingToCancel.service_details?.event_dates || new Date(bookingToCancel.created_at).toLocaleDateString()}</strong>.</p>
                                <div className="calc-box">
                                    <h4>Refund Estimate</h4>
                                    <div className="calc-row"><span>Advance Paid:</span><strong>₹{math.advancePaid.toLocaleString()}</strong></div>
                                    <div className="calc-row red"><span>Cancellation Penalty:</span><strong>- ₹{math.penalty.toLocaleString()}</strong></div>
                                    <div className="calc-total"><span>Refund to Wallet:</span><span>₹{math.refund.toLocaleString()}</span></div>
                                </div>
                                <p className="modal-note">*Refunds are instantly credited to your platform Wallet. This cannot be undone.</p>
                            </div>
                            <div className="modal-footer">
                                <button className="action-btn outline dark" onClick={() => setCancelModal(false)} disabled={isCancelling}>Keep Booking</button>
                                <button className="action-btn solid red" onClick={handleConfirmCancel} disabled={isCancelling}>
                                    {isCancelling ? 'Processing...' : 'Confirm Cancellation'}
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* PIN CHECKLIST MODAL */}
            {checklistModal && checklistBooking && (() => {
                const items = getPackageItems(checklistBooking);
                const allChecked = isAllChecked(checklistBooking.id, items.length);
                const handleToggleItem = (index) => setCheckedItems(p => ({ ...p, [`${checklistBooking.id}_${index}`]: !p[`${checklistBooking.id}_${index}`] }));
                const handleReveal = () => { setRevealedPins(p => ({ ...p, [checklistBooking.id]: true })); setChecklistModal(false); setChecklistBooking(null); };

                return (
                    <div className="modal-overlay no-print" onClick={() => setChecklistModal(false)}>
                        <div className="modal-box checklist-box" onClick={e => e.stopPropagation()}>
                            <div className="modal-header">
                                <h4 style={{ color: '#16a34a' }}><ClipboardCheck size={20} /> Verify Venue Items</h4>
                                <button className="close-btn" onClick={() => setChecklistModal(false)}><X size={20}/></button>
                            </div>
                            <div className="modal-body">
                                <p className="modal-desc">Physically verify that the following items from your package are present at the venue before releasing the PIN.</p>
                                <div className="check-list-wrapper">
                                    {items.length > 0 ? items.map((item, idx) => {
                                        const isChecked = !!checkedItems[`${checklistBooking.id}_${idx}`];
                                        return (
                                            <label key={idx} className={`check-item ${isChecked ? 'checked' : ''}`}>
                                                <input type="checkbox" checked={isChecked} onChange={() => handleToggleItem(idx)} />
                                                <div className="check-text">
                                                    <span className="check-title">{item.name}</span>
                                                    <span className="check-sub">Required: <strong>{item.qty}</strong></span>
                                                </div>
                                            </label>
                                        );
                                    }) : (
                                        <label className={`check-item ${checkedItems[`${checklistBooking.id}_general`] ? 'checked' : ''}`}>
                                            <input type="checkbox" checked={!!checkedItems[`${checklistBooking.id}_general`]} onChange={() => handleToggleItem('general')} />
                                            <div className="check-text">
                                                <span className="check-title">General Verification</span>
                                                <span className="check-sub">I confirm the vendor has arrived and services meet the agreement.</span>
                                            </div>
                                        </label>
                                    )}
                                </div>
                                <p className="modal-note">{allChecked ? '*All verified! Release the PIN.' : '*Check all items to confirm delivery.'}</p>
                            </div>
                            <div className="modal-footer">
                                <button className="action-btn outline dark" onClick={() => setChecklistModal(false)}>Close</button>
                                <button className="action-btn solid green" onClick={handleReveal} disabled={!allChecked} style={{ opacity: allChecked ? 1 : 0.6 }}>
                                    Reveal PIN
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* PAYMENT OPTIONS MODAL */}
            {paymentModal && paymentBooking && (() => {
                let bankDetails = {};
                if (paymentBooking.vendors?.bank_details) {
                    try { bankDetails = typeof paymentBooking.vendors.bank_details === 'string' ? JSON.parse(paymentBooking.vendors.bank_details) : paymentBooking.vendors.bank_details; } catch (e) {}
                }
                const upiId = bankDetails.upi_id || bankDetails.upi || '';
                const vendorName = paymentBooking.vendors?.name || 'Vendor';
                const dueAmount = paymentCosts?.balanceDue || 0;
                const upiString = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(vendorName)}&am=${dueAmount}&cu=INR`;
                const qrUrl = upiId ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiString)}` : null;

                return (
                    <div className="modal-overlay no-print" onClick={() => setPaymentModal(false)}>
                        <div className="modal-box payment-box" onClick={e => e.stopPropagation()}>
                            <div className="modal-header">
                                <h4><CreditCard size={20} color="#16a34a" /> Payment Method</h4>
                                <button className="close-btn" onClick={() => setPaymentModal(false)}><X size={20}/></button>
                            </div>
                            <div className="modal-body pay-grid">
                                <div className="pay-total-block">
                                    <span>Total Balance Due</span>
                                    <h2>₹{dueAmount.toLocaleString()}</h2>
                                </div>

                                {upiId ? (
                                    <div className="pay-card">
                                        <h4><span className="opt-tag">OPT 1</span> Scan & Pay via UPI</h4>
                                        <div className="qr-row">
                                            <div className="qr-img"><img src={qrUrl} alt="UPI QR" /></div>
                                            <div className="qr-text">
                                                <p>Scan with GPay, PhonePe, Paytm.</p>
                                                <div className="upi-box">{upiId}</div>
                                            </div>
                                        </div>
                                        <div className="pay-caution"><AlertTriangle size={14}/> Vendor must update their ledger.</div>
                                    </div>
                                ) : (
                                    <div className="pay-card empty">No UPI Provided.</div>
                                )}

                                {(bankDetails.account_no || bankDetails.account_number || bankDetails.accountNumber) ? (
                                    <div className="pay-card">
                                        <h4><span className="opt-tag">OPT 2</span> Direct Bank Transfer</h4>
                                        <div className="bank-grid">
                                            <div className="b-item"><span>Bank</span><strong>{bankDetails.bank_name || bankDetails.bankName || 'N/A'}</strong></div>
                                            <div className="b-item"><span>IFSC</span><strong className="font-mono">{bankDetails.ifsc || bankDetails.ifsc_code || bankDetails.ifscCode || 'N/A'}</strong></div>
                                            <div className="b-item full"><span>Account No</span><strong className="font-mono lg">{bankDetails.account_no || bankDetails.account_number || bankDetails.accountNumber}</strong></div>
                                            <div className="b-item full"><span>Name</span><strong>{bankDetails.beneficiary || bankDetails.account_name || bankDetails.accountName || vendorName}</strong></div>
                                        </div>
                                        <div className="pay-caution"><AlertTriangle size={14}/> Vendor must update their ledger.</div>
                                    </div>
                                ) : (
                                    <div className="pay-card empty">No Bank Details Provided.</div>
                                )}

                                <div className="pay-gateway-block">
                                    <h4><span className="opt-tag green">OPT 3</span> Platform Gateway</h4>
                                    <p>Pay securely via Credit/Debit, Netbanking, or UPI online.</p>
                                    <button onClick={() => { setPaymentModal(false); handleBalancePayment(paymentBooking, dueAmount); }}>
                                        <CreditCard size={18} /> Pay ₹{dueAmount.toLocaleString()} Online
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* --- GLOBAL STYLES --- */}
            <style jsx>{`
                /* TYPOGRAPHY STRICT LIMIT: Max font-weight 700 */
                * { font-family: 'Inter', system-ui, sans-serif; }
                .font-mono { font-family: monospace; }
                
                .bookings-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
                .page-header { margin-bottom: 24px; }
                .page-header h2 { margin: 0 0 6px; font-size: 1.5rem; font-weight: 700; color: #0f172a; }
                .page-header p { margin: 0; color: #64748b; font-size: 0.95rem; font-weight: 500; }

                /* --- EMPTY STATE --- */
                .empty-state { padding: 80px 20px; text-align: center; background: white; border: 1px dashed #cbd5e1; border-radius: 12px; grid-column: 1 / -1; }
                .empty-icon { font-size: 3rem; margin-bottom: 16px; opacity: 0.5; }
                .empty-state h3 { margin: 0 0 8px; color: #0f172a; font-size: 1.25rem; font-weight: 700; }
                .empty-state p { margin: 0; color: #64748b; font-weight: 500; font-size: 0.95rem; }

                /* --- FILTER TABS --- */

                /* --- FILTER TABS --- */
                .filter-tabs { display: flex; gap: 8px; margin-bottom: 24px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
                .filter-tabs::-webkit-scrollbar { display: none; }
                .tab-btn { padding: 8px 16px; border-radius: 20px; border: 1px solid #e2e8f0; background: white; color: #475569; font-size: 0.85rem; font-weight: 600; cursor: pointer; white-space: nowrap; transition: 0.2s; position: relative; }
                .tab-btn:hover { background: #f8fafc; border-color: #cbd5e1; }
                .tab-btn.active { background: #0f172a; color: white; border-color: #0f172a; }
                .dot-alert { position: absolute; top: 6px; right: 8px; width: 6px; height: 6px; background: #ea580c; border-radius: 50%; }

                .cards-grid { display: grid; gap: 24px; margin-bottom: 24px; }

                /* --- PREMIUM CARD UI --- */
                .prem-card { background: white; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px -10px rgba(15,23,42,0.05); overflow: hidden; display: flex; flex-direction: column; }
                
                /* HEADER */
                .prem-header { padding: 20px; border-bottom: 1px solid #f1f5f9; background: #ffffff; }
                .header-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
                .badge-row { display: flex; gap: 8px; align-items: center; }
                .booking-id { font-size: 0.75rem; font-weight: 700; color: #ffffff; background: #d0300f; padding: 4px 8px; border-radius: 6px; border: 1px solid ##d0300f; }
                .cat-badge { font-size: 0.7rem; font-weight: 700; color: #d0300f; background: rgba(208,48,15,0.1); padding: 4px 8px; border-radius: 6px; border: 1px solid rgba(208,48,15,0.2); }
                .timestamp { font-size: 0.75rem; color: #64748b; font-weight: 600; display: flex; align-items: center; gap: 4px; }
                
                .header-main { display: flex; justify-content: space-between; align-items: center; }
                .vendor-name { margin: 0; font-size: 1.25rem; font-weight: 700; color: #0f172a; }
                .status-pill { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
                .status-pill.confirmed { background: #eff6ff; color: #2563eb; }
                .status-pill.completed { background: #f0fdf4; color: #16a34a; }

                /* BODY GRID */
                .card-body { display: grid; grid-template-columns: 2fr 1fr; gap: 20px; padding: 20px; }
                
                .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
                .info-block { display: flex; flex-direction: column; gap: 4px; }
                .info-lbl { font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; display: flex; align-items: center; gap: 6px; }
                .info-lbl svg { color: #d0300f; }
                .info-val { font-size: 0.95rem; font-weight: 600; color: #0f172a; }

                /* COLLAPSIBLE PACKAGE (From BookingManagement Style) */
                .pkg-details { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; grid-column: 1 / -1; }
                .pkg-summary { padding: 12px 16px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; list-style: none; user-select: none; font-size: 0.85rem; font-weight: 700; color: #0f172a; }
                .pkg-summary::-webkit-details-marker { display: none; }
                .sum-left { display: flex; align-items: center; gap: 8px; }
                .pkg-details[open] .sum-arrow { transform: rotate(180deg); }
                .pkg-content { border-top: 1px solid #e2e8f0; padding: 16px; background: white; display: flex; flex-direction: column; gap: 12px; }
                .pkg-group-title { font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
                .indicator { width: 4px; height: 12px; background: #d0300f; border-radius: 4px; }
                .pkg-list { display: flex; flex-direction: column; gap: 8px; }
                .pkg-item { display: flex; align-items: center; gap: 10px; }
                .pkg-qty { background: rgba(208,48,15,0.1); color: #d0300f; font-size: 0.75rem; font-weight: 700; padding: 2px 8px; border-radius: 4px; min-width: 32px; text-align: center; }
                .pkg-name { font-size: 0.85rem; font-weight: 600; color: #334155; }

                /* PIN WIDGET */
                .pin-card { height: 100%; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; gap: 8px; border: 1px solid transparent; }
                .pin-card.verified { background: #f0fdf4; border-color: #bbf7d0; }
                .pin-card.locked { background: #f8fafc; border-color: #e2e8f0; }
                .pin-hdr { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; display: flex; align-items: center; gap: 6px; }
                .verified .pin-hdr { color: #16a34a; }
                .locked .pin-hdr { color: #64748b; }
                .pin-code { font-size: 1.5rem; font-weight: 700; color: #16a34a; letter-spacing: 4px; font-family: monospace; }
                .pin-locked-ui p { margin: 0 0 10px; font-size: 0.8rem; color: #64748b; font-weight: 500; }
                .btn-reveal { background: #16a34a; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-size: 0.8rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
                .btn-reveal:hover { background: #d0300f; }

                /* LEDGER */
                .ledger-block { margin: 0 20px 20px; background: #fafafa; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
                .ledger-hdr { padding: 12px 16px; background: #f1f5f9; font-size: 0.8rem; font-weight: 700; color: #475569; text-transform: uppercase; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #e2e8f0; }
                .ledger-row { display: flex; justify-content: space-between; align-items: flex-start; padding: 12px 16px; font-size: 0.9rem; font-weight: 600; color: #334155; }
                .ledger-row.total { border-bottom: 1px dashed #cbd5e1; }
                .tax-tag { font-size: 0.7rem; color: #16a34a; margin-left: 4px; }
                .price-stack { text-align: right; display: flex; flex-direction: column; align-items: flex-end; }
                .strike { text-decoration: line-through; color: #94a3b8; font-size: 0.8rem; font-weight: 500; }
                .final-price { color: #16a34a; font-size: 1.05rem; }
                .discount-tag { font-size: 0.75rem; color: #16a34a; }
                .ledger-row.advance { color: #15803d; }
                .ledger-history { background: #f0fdf4; border-top: 1px dashed #bbf7d0; padding: 8px 0; }
                .history-hdr { font-size: 0.8rem; color: #15803d; padding: 4px 16px; }
                .history-item { font-size: 0.8rem; color: #16a34a; padding: 4px 16px; font-weight: 500; }
                .ledger-footer { padding: 16px; display: flex; justify-content: space-between; font-size: 1.1rem; font-weight: 700; border-top: 2px dashed #cbd5e1; }
                .ledger-footer.due { background: #fff7ed; color: #c2410c; }
                .ledger-footer.settled { background: #f0fdf4; color: #15803d; }

                /* ACTIONS */
                .card-footer { padding: 16px 20px; background: white; border-top: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; }
                .footer-msg { font-size: 0.85rem; color: #64748b; font-weight: 500; max-width: 40%; }
                .footer-actions { display: flex; gap: 10px; flex-wrap: wrap; }
                .action-btn { padding: 8px 16px; border-radius: 8px; font-size: 0.85rem; font-weight: 600; display: flex; align-items: center; gap: 6px; cursor: pointer; transition: 0.2s; white-space: nowrap; }
                .outline { background: white; border: 1px solid; }
                .outline.dark { border-color: #cbd5e1; color: #334155; } .outline.dark:hover { background: #f8fafc; border-color: #94a3b8; }
                .outline.blue { border-color: #bfdbfe; color: #2563eb; background: #eff6ff; } .outline.blue:hover { background: #dbeafe; }
                .outline.red { border-color: #fecaca; color: #dc2626; } .outline.red:hover { background: #fef2f2; }
                .solid { border: none; color: white; }
                .solid.green { background: #16a34a; } .solid.green:hover { background: #15803d; }
                .solid.orange { background: #ea580c; } .solid.orange:hover { background: #c2410c; }
                .solid.red { background: #dc2626; } .solid.red:hover { background: #b91c1c; }

                /* PAGINATION */
                .pagination-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; background: white; border-radius: 12px; border: 1px solid #e2e8f0; }
                .page-indicator { font-size: 0.85rem; font-weight: 700; color: #475569; }
                .page-controls { display: flex; gap: 8px; }
                .page-btn { background: white; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; cursor: pointer; color: #0f172a; }
                .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }

                /* --- MODALS (UNIVERSAL BOTTOM SHEET DESIGN) --- */
                .modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
                .modal-box { background: white; width: 100%; max-width: 500px; border-radius: 16px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); display: flex; flex-direction: column; overflow: hidden; animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
                @keyframes popIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
                
                .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
                .modal-header h4 { margin: 0; font-size: 1.1rem; font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 8px; }
                .close-btn { background: none; border: none; color: #64748b; cursor: pointer; padding: 4px; border-radius: 6px; display: flex; }
                .close-btn:hover { background: #e2e8f0; color: #0f172a; }
                
                .modal-body { padding: 20px; overflow-y: auto; }
                .modal-footer { padding: 16px 20px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 12px; }

                /* Specific Modal Interiors */
                .cancel-box .alert-header { background: #fef2f2; border-color: #fecaca; }
                .modal-desc { font-size: 0.95rem; color: #475569; margin: 0 0 20px; line-height: 1.5; font-weight: 500; }
                .calc-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 20px; }
                .calc-box h4 { margin: 0 0 12px; font-size: 0.8rem; color: #64748b; text-transform: uppercase; }
                .calc-row { display: flex; justify-content: space-between; font-size: 0.9rem; margin-bottom: 8px; color: #334155; font-weight: 600; }
                .calc-row.red { color: #dc2626; }
                .calc-total { display: flex; justify-content: space-between; font-size: 1.1rem; font-weight: 700; color: #16a34a; border-top: 1px dashed #cbd5e1; padding-top: 12px; margin-top: 12px; }
                .modal-note { font-size: 0.8rem; color: #94a3b8; font-style: italic; margin: 0; }

                .checklist-box .check-list-wrapper { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; }
                .check-item { display: flex; align-items: flex-start; gap: 12px; background: white; border: 1px solid #e2e8f0; padding: 14px 16px; border-radius: 12px; cursor: pointer; transition: 0.2s; }
                .check-item.checked { background: #f0fdf4; border-color: #bbf7d0; }
                .check-item input { transform: scale(1.2); accent-color: #16a34a; margin-top: 4px; cursor: pointer; }
                .check-text { display: flex; flex-direction: column; gap: 4px; }
                .check-title { font-size: 0.95rem; font-weight: 700; color: #334155; }
                .check-item.checked .check-title { color: #166534; }
                .check-sub { font-size: 0.8rem; color: #64748b; font-weight: 500; }

                .payment-box { max-width: 850px; max-height: 90vh; }
                .pay-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: 20px; }
                .pay-total-block { grid-column: 1 / -1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; text-align: center; }
                .pay-total-block span { font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
                .pay-total-block h2 { margin: 8px 0 0; font-size: 2.2rem; color: #16a34a; font-weight: 700; }
                
                .pay-card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; background: white; }
                .pay-card.empty { justify-content: center; align-items: center; color: #94a3b8; font-weight: 600; background: #f8fafc; border-style: dashed; }
                .pay-card h4 { margin: 0 0 16px; font-size: 1rem; color: #0f172a; display: flex; align-items: center; gap: 8px; }
                .opt-tag { background: #eff6ff; color: #2563eb; padding: 4px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; }
                .opt-tag.green { background: #16a34a; color: white; }
                
                .qr-row { display: flex; gap: 16px; align-items: center; flex: 1; }
                .qr-img { padding: 8px; border: 1px solid #e2e8f0; border-radius: 8px; background: white; }
                .qr-img img { width: 100px; height: 100px; }
                .qr-text p { margin: 0 0 8px; font-size: 0.8rem; color: #64748b; font-weight: 500; }
                .upi-box { background: #f1f5f9; padding: 8px 12px; border-radius: 6px; font-size: 0.85rem; font-weight: 700; word-break: break-all; }
                
                .bank-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; flex: 1; }
                .b-item { display: flex; flex-direction: column; gap: 2px; }
                .b-item.full { grid-column: 1 / -1; }
                .b-item span { font-size: 0.7rem; color: #64748b; text-transform: uppercase; font-weight: 700; }
                .b-item strong { font-size: 0.9rem; color: #0f172a; font-weight: 600; }
                .b-item strong.lg { font-size: 1.05rem; }
                
                .pay-caution { margin-top: 16px; padding: 10px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; display: flex; gap: 8px; font-size: 0.8rem; color: #b45309; font-weight: 500; line-height: 1.4; }
                
                .pay-gateway-block { grid-column: 1 / -1; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; }
                .pay-gateway-block h4 { margin: 0 0 8px; font-size: 1rem; color: #166534; display: flex; align-items: center; gap: 8px; }
                .pay-gateway-block p { margin: 0 0 16px; font-size: 0.85rem; color: #15803d; font-weight: 500; }
                .pay-gateway-block button { width: 100%; background: #16a34a; color: white; border: none; padding: 14px; border-radius: 30px; font-size: 0.95rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; }
                .pay-gateway-block button:hover { background: #15803d; transform: translateY(-2px); }

                /* --- MOBILE RESPONSIVE --- */
                @media (max-width: 768px) {
                    .bookings-container { padding: 10 5px; } /* Less side padding */
                    
                    /* --- FIXED: PRECISE MOBILE HEADER STACKING --- */
                    .header-top { 
                        display: grid; 
                        grid-template-columns: 1fr auto; 
                        gap: 8px 12px; 
                        align-items: flex-start;
                    }
                    .badge-row { display: contents; } /* Unzips the wrapper for grid layout */
                    .booking-id { grid-column: 1; grid-row: 1; width: fit-content; }
                    .timestamp { grid-column: 1; grid-row: 2; }
                    .cat-badge { grid-column: 2; grid-row: 1; text-align: right; margin-top: -2px; }
                    /* ----------------------------------------------- */

                    /* Card adjustments */
                    .card-body { grid-template-columns: 1fr; gap: 16px; padding: 16px; }
                    .info-grid { grid-template-columns: 1fr; gap: 12px; }
                    .card-footer { flex-direction: column; align-items: stretch; text-align: center; gap: 16px; }
                    .footer-msg { max-width: 100%; }
                    .footer-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
                    .footer-actions button { justify-content: center; font-size: 0.8rem; padding: 10px; }
                    .footer-actions button.solid { grid-column: 1 / -1; }
                    
                    /* Universal Bottom Sheet Modals */
                    .modal-overlay { align-items: flex-end; padding: 0; }
                    .modal-box { border-radius: 20px 20px 0 0; max-height: 90vh; width: 100%; max-width: 100%; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
                    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
                    
                    .modal-footer { flex-direction: column; gap: 10px; padding-bottom: env(safe-area-inset-bottom, 20px); }
                    .modal-footer button { width: 100%; justify-content: center; padding: 12px; font-size: 0.9rem; }
                    
                    .payment-box { border-radius: 0; max-height: 100dvh; height: 100%; }
                    .pay-grid { grid-template-columns: 1fr; gap: 16px; padding-bottom: 40px; }
                    .pay-total-block h2 { font-size: 1.8rem; }
                }
            `}</style>
        </div>
    );
}
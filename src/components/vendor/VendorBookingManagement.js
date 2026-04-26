import BookingChat from '../shared/BookingChat';
import { useState, useEffect } from 'react';
import { Calendar, Phone, MapPin, ShieldCheck, CreditCard, Check, Package, X, AlertTriangle, MessageSquare, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function VendorBookingManagement({ vendorId }) {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pinInput, setPinInput] = useState({});
    
    // Cash Payment States
    const [cashModal, setCashModal] = useState(false);
    const [selectedBookingForCash, setSelectedBookingForCash] = useState(null);
    const [cashAmount, setCashAmount] = useState('');

    // --- CLAIM MODAL STATES ---
    const [claimModal, setClaimModal] = useState(false);
    const [selectedClaimBooking, setSelectedClaimBooking] = useState(null);
    const [upiId, setUpiId] = useState('');
    const [confirmUpiId, setConfirmUpiId] = useState('');
    const [savedUpi, setSavedUpi] = useState('');
    const [claimType, setClaimType] = useState('ADVANCE'); 
    
    // --- CHAT MODAL STATES ---
    const [chatModal, setChatModal] = useState(false);
    const [chatBooking, setChatBooking] = useState(null);

    // --- AUTO-RECOVERY CONFIRMATION STATES ---
    const [autoRecoverModal, setAutoRecoverModal] = useState(false);
    const [autoRecoverBooking, setAutoRecoverBooking] = useState(null);
    const [autoRecoverType, setAutoRecoverType] = useState('');
    
    // --- VENDOR CANCELLATION STATES ---
    const [cancelModal, setCancelModal] = useState(false);
    const [bookingToCancel, setBookingToCancel] = useState(null);
    const [isCancelling, setIsCancelling] = useState(false);

    // --- PAGINATION & FILTER STATES ---
    const [currentPage, setCurrentPage] = useState(1);
    const [activeFilter, setActiveFilter] = useState('ALL');
    const ITEMS_PER_PAGE = 5;

    const getVendorCancelMath = (b) => {
        if (!b) return { penalty: 0, mult: 0 };
        const priceStr = b.service_details?.price || '0';
        const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
        const adv = Math.round(totalAmount * 0.30);
        const basePrice = Math.round(totalAmount / 1.18);
        let vendorAdvanceShare = adv - (totalAmount - basePrice) - Math.round(basePrice * 0.10);
        if (vendorAdvanceShare < 0) vendorAdvanceShare = 0;

        const eventDate = new Date(b.service_details?.event_dates || b.created_at);
        const diffHours = (eventDate - new Date()) / (1000 * 60 * 60);
        const diffDays = Math.ceil(diffHours / 24);

        let mult = diffDays > 7 ? 0.5 : diffDays >= 3 ? 1.0 : diffHours >= 0 ? 2.0 : 3.0;
        let penalty = Math.round(vendorAdvanceShare * mult);
        return { penalty: penalty > 5000 ? 5000 : penalty, mult: mult * 100 };
    };

    const executeVendorCancel = async () => {
        setIsCancelling(true);
        const tId = toast.loading("Processing Cancellation & Penalty...");
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'cancelBookingByVendor', payload: { bookingId: bookingToCancel.id, vendorId } })
            });
            const data = await res.json();
            if (data.success) { toast.success(data.message, { id: tId }); window.location.reload(); }
            else { toast.error(data.message, { id: tId }); }
        } catch(e) {}
        setIsCancelling(false);
    };

    // --- ROBUST VENUE VERIFICATION HELPER ---
    const checkIsVenueVerified = (b) => {
        if (!b) return false;
        if (b.status === 'completed') return true; 
        const vv = b.service_details?.venue_verified;
        return vv === true || vv === 'true' || String(vv) === '1'; 
    };

    // --- WALLET BALANCE STATE ---
    const [vendorWalletBalance, setVendorWalletBalance] = useState(0);

    useEffect(() => {
        if (!vendorId) return;
        const fetchWallet = async () => {
            try {
                const res = await fetch('/api/vendor-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getVendorWallet', payload: { vendorId } })
                });
                const data = await res.json();
                if (data.success && data.wallet) setVendorWalletBalance(data.wallet.balance || 0);
            } catch (error) { console.error("Wallet Error", error); }
        };
        fetchWallet();
    }, [vendorId, claimModal]); 

   // --- SMART AUTO-RECOVERY ROUTER ---
   const handleAutoRecoverDues = (booking, type) => {
        let standardClaimAmount = 0;
        if (type === 'ADVANCE') {
            standardClaimAmount = calculateCosts(booking.service_details?.price).vendorAdvanceShare;
        } else {
            standardClaimAmount = booking.service_details?.cash_transactions?.find(t => t.type === 'ONLINE')?.amount || 0;
        }

        const debt = Math.abs(vendorWalletBalance);

        if (standardClaimAmount > debt) {
            setSelectedClaimBooking(booking);
            setClaimType(type);
            setUpiId('');
            setConfirmUpiId('');
            setClaimModal(true);
        } else {
            setAutoRecoverBooking(booking);
            setAutoRecoverType(type);
            setAutoRecoverModal(true);
        }
    };

    const confirmAutoRecoverDues = async () => {
        setAutoRecoverModal(false); 
        const tId = toast.loading("Processing Auto-Recovery...");
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    action: autoRecoverType === 'ADVANCE' ? 'submitAdvanceClaim' : 'submitBalanceClaim', 
                    payload: { bookingId: autoRecoverBooking.id, upiId: 'AUTO_RECOVERY_DUES', isAutoRecovery: true } 
                })
            });
            const result = await res.json();
            if(result.success) {
                toast.success("Recovery request sent to Admin!", { id: tId });
                window.location.reload(); 
            } else {
                toast.error(result.message || "Failed to process.", { id: tId });
            }
        } catch (e) { toast.error("Network error", { id: tId }); }
    };

    // --- PRICE CALCULATION LOGIC ---
    const calculateCosts = (priceStr, cashReceived = 0) => {
        const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
        const advancePaid = Math.round(totalAmount * 0.30);
        const balanceDue = totalAmount - advancePaid - cashReceived;
        
        const basePrice = Math.round(totalAmount / 1.18);
        const totalGst = totalAmount - basePrice;
        const platformCharge = Math.round(basePrice * 0.10); 
        let vendorAdvanceShare = advancePaid - totalGst - platformCharge;
        if (vendorAdvanceShare < 0) vendorAdvanceShare = 0;

        return { totalAmount, advancePaid, balanceDue, totalGst, platformCharge, vendorAdvanceShare };
    };

    // --- FETCH DATA ---
    useEffect(() => {
        const fetchBookings = async () => {
            if (!vendorId) return;
            try {
                const res = await fetch('/api/vendor-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getDashboardData', payload: { vendorId } })
                });
                const result = await res.json();
                
                if (result.success && result.bookings) {
                    const confirmed = result.bookings.filter(b => b.status === 'confirmed' || b.status === 'completed');
                    setBookings(confirmed);
                }
            } catch (error) {
                toast.error("Failed to load management dashboard");
            } finally {
                setLoading(false);
            }
        };
        fetchBookings();
    }, [vendorId]);

    // --- VERIFY PIN ---
    const handleVerifyPin = async (booking) => {
        const input = pinInput[booking.id];
        if (!input || input.length !== 4) {
            toast.error("Please enter a 4-digit PIN");
            return;
        }
        
        const toastId = toast.loading("Verifying...");
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'verifyVenuePin',
                    payload: { bookingId: booking.id, pin: input }
                })
            });
            const result = await res.json();
            
            if (result.success) {
                toast.success("Venue PIN Verified!", { id: toastId });
                setBookings(prev => prev.map(b => {
                    if (b.id === booking.id) {
                        return { ...b, service_details: { ...b.service_details, venue_verified: true } };
                    }
                    return b;
                }));
            } else {
                toast.error(result.message || "Incorrect PIN.", { id: toastId });
            }
        } catch (e) {
            toast.error("Connection Error", { id: toastId });
        }
    };

    // --- RECORD CASH ---
    const submitCashPayment = async () => {
        if (!cashAmount || isNaN(cashAmount) || Number(cashAmount) <= 0) {
            toast.error("Enter a valid amount");
            return;
        }
        
        const toastId = toast.loading("Recording payment...");
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'recordCashPayment',
                    payload: { bookingId: selectedBookingForCash.id, amount: Number(cashAmount) }
                })
            });
            const result = await res.json();
            
            if (result.success) {
                toast.success("Cash Recorded!", { id: toastId });
                setBookings(prev => prev.map(b => {
                    if (b.id === selectedBookingForCash.id) {
                        return {
                            ...b,
                            service_details: { 
                                ...b.service_details, 
                                cash_received: result.cash_received,
                                cash_transactions: result.cash_transactions 
                            }
                        };
                    }
                    return b;
                }));
                setCashModal(false);
                setCashAmount('');
            } else {
                toast.error("Failed to record cash", { id: toastId });
            }
        } catch (e) {
            toast.error("Connection Error", { id: toastId });
        }
    };

    // --- MARK FINISHED ---
    const handleMarkCompleted = async (bookingId) => {
        const toastId = toast.loading("Finalizing Event...");
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'markBookingCompleted',
                    payload: { bookingId, paymentType: 'SETTLED' }
                })
            });
            const result = await res.json();
            
            if (result.success) {
                toast.success("Event Finished successfully!", { id: toastId });
                setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'completed' } : b));
            } else {
                toast.error("Failed to update.", { id: toastId });
            }
        } catch (e) {
            toast.error("Connection Error", { id: toastId });
        }
    };

    const getCustName = (b) => b?.customers?.name || b?.service_details?.customer_name || 'Customer';
    const getCustPhone = (b) => b?.customers?.phone || b?.service_details?.customer_mobile || 'N/A';

    // --- FILTER & PAGINATION COMPUTATION ---
    const filteredBookings = bookings.filter(b => {
        if (activeFilter === 'ALL') return true;
        if (activeFilter === 'COMPLETED') return b.status === 'completed';

        // --- FIXED: DATE PARSING FOR "TODAY" ---
        const eventDate = new Date(b.service_details?.event_dates || b.created_at);
        const today = new Date();
        const isToday = !isNaN(eventDate.getTime()) && 
                        eventDate.getDate() === today.getDate() && 
                        eventDate.getMonth() === today.getMonth() && 
                        eventDate.getFullYear() === today.getFullYear();

        if (activeFilter === 'ONGOING') return b.status === 'confirmed' && isToday;

        const cashReceived = b.service_details?.cash_received || 0;
        const costs = calculateCosts(b.service_details?.price, cashReceived);

        if (activeFilter === 'DUES') return costs.balanceDue > 0;

        let diffDays = -1;
        if (!isNaN(eventDate.getTime())) {
            // Strip exact time to accurately calculate pure day differences
            const eventDayOnly = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
            const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
            diffDays = (eventDayOnly - todayOnly) / (1000 * 60 * 60 * 24);
        }

        // diffDays > 0 prevents "Today" from showing up in the Upcoming filters
        if (activeFilter === 'UPCOMING_WEEK') return b.status === 'confirmed' && diffDays > 0 && diffDays <= 7;
        if (activeFilter === 'UPCOMING_MONTH') return b.status === 'confirmed' && diffDays > 0 && diffDays <= 30;

        return true;
    });

    const handleFilterChange = (filterStr) => {
        setActiveFilter(filterStr);
        setCurrentPage(1);
    };

    const sortedBookings = [...filteredBookings].sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));
    const totalPages = Math.ceil(sortedBookings.length / ITEMS_PER_PAGE) || 1;
    const paginatedBookings = sortedBookings.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    if (loading) return <div className="loader-state">Loading active events...</div>;

    if (!bookings || bookings.length === 0) {
        return (
            <div className="empty-state">
                <p>No Active Events.</p>
                <span>Once a customer pays the advance, their dashboard will appear here.</span>
            </div>
        );
    }

    return (
        <div className="prem-wrapper">
            <div className="prem-header">
                <div>
                    <h4>Event Logistics & Payments</h4>
                    <p>Manage confirmed events, verify PINs, and record payments.</p>
                </div>
                <button className="btn-cancel-link" onClick={() => window.location.href = "?tab=cancelled"}>
                    View Cancelled History
                </button>
            </div>

            {/* --- NEW: FILTER TABS --- */}
            <div className="filter-scroll">
                {['ALL', 'ONGOING', 'UPCOMING_WEEK', 'UPCOMING_MONTH', 'DUES', 'COMPLETED'].map(f => (
                    <button 
                        key={f} 
                        className={`filter-tab ${activeFilter === f ? 'active' : ''}`}
                        onClick={() => handleFilterChange(f)}
                    >
                        {f === 'ALL' ? 'All Events' :
                         f === 'ONGOING' ? 'Today (Ongoing)' :
                         f === 'UPCOMING_WEEK' ? 'Next 7 Days' :
                         f === 'UPCOMING_MONTH' ? 'Next 30 Days' :
                         f === 'DUES' ? 'Pending Dues' :
                         'Completed'}
                    </button>
                ))}
            </div>

            <div className="prem-list">
                {paginatedBookings.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px 20px' }}>
                        <p>No records found for this filter.</p>
                    </div>
                ) : paginatedBookings.map(b => {
                    const confirmDateObj = new Date(b.updated_at || b.created_at);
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

                    const cashReceived = b.service_details?.cash_received || 0;
                    const costs = calculateCosts(b.service_details?.price, cashReceived);
                    const isCompleted = b.status === 'completed';
                    
                    const sDetails = b.service_details || {};
                    const isCouponApplied = sDetails.coupon_applied === true || sDetails.details?.coupon_applied === true;
                    const origP = sDetails.original_price || sDetails.details?.original_price;
                    const discountAmt = sDetails.discount_amount || sDetails.details?.discount_price;

                    return (
                        <div key={b.id} className={`prem-card ${isCompleted ? 'is-completed' : ''}`}>
                            <div className="card-top">
                                <div className="customer-info">
                                    {/* --- NEW: BOOKING / ENQUIRY ID --- */}
                                    <div className="booking-id-tag">Booking ID: #{String(b.id).split('-')[0].toUpperCase()}</div>
                                    <h5>{getCustName(b)}</h5>
                                    <div className="status-badge-row">
                                        <span className="status-text">{isCompleted ? 'Service Finished' : 'Confirmed'}</span>
                                        <span className="cat-badge">
                                            {(() => {
                                                if (b.service_details?.id === 'custom' || String(b.service_details?.name).toLowerCase().includes('custom') || b.service_details?.is_custom) return 'CUSTOM';
                                                let sDet = b.service_details || {};
                                                let iDet = sDet.details || {};
                                                if (typeof iDet === 'string') { try { iDet = JSON.parse(iDet); } catch(e) { iDet = {}; } }
                                                const pArr = sDet.categories || iDet.categories;
                                                if (Array.isArray(pArr) && pArr.length > 1) return 'MASTER PACKAGE';
                                                const pCat = sDet.category || (Array.isArray(pArr) ? pArr[0] : null) || iDet.category;
                                                if (pCat) return String(pCat).replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
                                                if (b.vendors?.category) {
                                                    let rC = [];
                                                    if (Array.isArray(b.vendors.category)) rC = b.vendors.category;
                                                    else if (typeof b.vendors.category === 'string') {
                                                        try { const p = JSON.parse(b.vendors.category); rC = Array.isArray(p) ? p : [p]; }
                                                        catch(e) { rC = b.vendors.category.split(','); }
                                                    }
                                                    return String(rC[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
                                                }
                                                return 'SERVICE';
                                            })()}
                                        </span>
                                    </div>
                                    <div className="timestamp-text">
                                        <Calendar size={12} /> Booked: {formatTime(confirmDateObj)}
                                    </div>
                                </div>
                                
                                <div className="action-row">
                                    <button className="btn-chat" onClick={() => { setChatBooking(b); setChatModal(true); }}>
                                        <MessageSquare size={14}/> Chat
                                    </button>

                                    {!isCompleted && (
                                        <div className="pin-box">
                                            {checkIsVenueVerified(b) ? (
                                                <span className="verified-text"><ShieldCheck size={14}/> Venue Verified</span>
                                            ) : (
                                                <div className="pin-input-wrap">
                                                    <input 
                                                        type="text" 
                                                        placeholder="4-Digit PIN" 
                                                        maxLength="4"
                                                        value={pinInput[b.id] || ''}
                                                        onChange={(e) => setPinInput({...pinInput, [b.id]: e.target.value})}
                                                    />
                                                    <button onClick={() => handleVerifyPin(b)}>Verify</button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {b.status === 'confirmed' && !checkIsVenueVerified(b) && (
                                        <button className="btn-deny" onClick={() => { setBookingToCancel(b); setCancelModal(true); }}>
                                            <AlertTriangle size={14}/> Deny / Cancel
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="details-grid">
                                <div className="detail-item txt-green"><Phone size={14} /> +91 {getCustPhone(b)}</div>
                                <div className="detail-item txt-slate"><MapPin size={14} /> {b.service_details?.location || "Venue TBA"}</div>
                                <div className="detail-item txt-slate"><Calendar size={14} /> {b.service_details?.event_dates || "Date TBA"}</div>
                                <div className="detail-item txt-orange"><Package size={14} /> {b.service_details?.name}</div>

                                {/* COLLAPSIBLE INCLUSIONS */}
                                {(() => {
                                    let sDet = b.service_details || {};
                                    if (typeof sDet === 'string') try { sDet = JSON.parse(sDet); } catch(e){}
                                    let pDet = sDet.details || null;
                                    if (typeof pDet === 'string') try { pDet = JSON.parse(pDet); } catch(e){}
                                    const pItems = pDet?.items || sDet.items || [];
                                    const isMaster = sDet.is_master_package || pDet?.is_master_package || pDet?.master_package_id || (Array.isArray(sDet.categories) && sDet.categories.length > 0) || (Array.isArray(pDet?.categories) && pDet.categories.length > 0);

                                    if (pItems.length > 0) {
                                        return (
                                            <div className="inc-wrapper">
                                                <details className="inc-details">
                                                    <summary className="inc-summary">
                                                        <div className="inc-sum-inner">
                                                             Package Details
                                                        </div>
                                                        <span className="inc-arrow">▾</span>
                                                    </summary>
                                                    <div className={`inc-body ${isMaster ? 'master-bg' : ''}`}>
                                                        {isMaster ? (() => {
                                                            const grouped = pItems.reduce((acc, item) => {
                                                                const cat = item.category || item.category_name || 'General';
                                                                if (!acc[cat]) acc[cat] = [];
                                                                acc[cat].push(item);
                                                                return acc;
                                                            }, {});
                                                            return Object.entries(grouped).map(([category, items], idx) => (
                                                                <details key={idx} open={idx === 0} className="nested-details">
                                                                    <summary className="nested-summary">
                                                                        <div className="nested-sum-inner">
                                                                            <span className="marker-line"></span>{category}
                                                                        </div>
                                                                        <span className="inc-arrow">▾</span>
                                                                    </summary>
                                                                    <div className="nested-body">
                                                                        {items.map((item, i) => (
                                                                            <div key={i} className="item-row">
                                                                                <span className="qty-tag">{item.qty || 1}</span>
                                                                                <span className="item-name">{item.name}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </details>
                                                            ));
                                                        })() : pItems.map((item, i) => (
                                                            <div key={i} className="item-row std-pad">
                                                                <span className="qty-tag">{item.qty || 1}</span>
                                                                <span className="item-name">{item.name}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </details>
                                            </div>
                                        );
                                    }
                                    return null;
                                })()}
                            </div>

                            <div className="ledger-container">
                                <div className="ledger-row">
                                    <span>Total Value (Incl. GST)</span>
                                    <div className="align-right">
                                        {isCouponApplied ? (
                                            <>
                                                <span className="strike-price">₹{Number(origP).toLocaleString()}</span>
                                                <strong className="txt-green">₹{costs.totalAmount.toLocaleString()}</strong>
                                                <div className="coupon-note">(-₹{Number(discountAmt).toLocaleString()} Coupon)</div>
                                            </>
                                        ) : (
                                            <strong>₹{costs.totalAmount.toLocaleString()}</strong>
                                        )}
                                    </div>
                                </div>
                                <div className="ledger-row txt-green">
                                    <span>Advance Paid (Gateway)</span>
                                    <span>- ₹{costs.advancePaid.toLocaleString()}</span>
                                </div>

                                {costs.advancePaid > 0 && (
                                    <div className="distribution-block">
                                        <div className="dist-title">Gateway Payment Distribution</div>
                                        <div className="ledger-subrow txt-orange">
                                            <span>18% GST Deduction</span>
                                            <span>- ₹{costs.totalGst.toLocaleString()}</span>
                                        </div>
                                        <div className="ledger-subrow txt-orange">
                                            <span>10% Platform Charge</span>
                                            <span>- ₹{costs.platformCharge.toLocaleString()}</span>
                                        </div>
                                        <div className="ledger-subrow net-share">
                                            <span>Your Advance Payment</span>
                                            <div className="flex-align gap-sm">
                                                <strong className="txt-green">₹{costs.vendorAdvanceShare.toLocaleString()}</strong>
                                                {b.service_details?.advance_claim_paid ? (
                                                    <span className="status-badge paid">✓ PAID ({b.service_details.advance_claim_txn})</span>
                                                ) : b.service_details?.advance_claim_requested ? (
                                                    <span className="status-badge pending">CLAIM PENDING</span>
                                                ) : vendorWalletBalance < 0 ? (
                                                    <button className="btn-tiny clear-dues" onClick={() => handleAutoRecoverDues(b, 'ADVANCE')}>Clear Dues</button>
                                                ) : (
                                                    <button className="btn-tiny claim-now" onClick={() => { setSelectedClaimBooking(b); setClaimType('ADVANCE'); setUpiId(''); setConfirmUpiId(''); setClaimModal(true); }}>Claim Now</button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                                
                                {cashReceived > 0 && (
                                    <div className="distribution-block">
                                        <div className="ledger-subrow txt-green dash-bottom">
                                            <span className="dist-title mb-zero">Additional Payments Log</span>
                                            <strong>- ₹{cashReceived.toLocaleString()}</strong>
                                        </div>
                                        {b.service_details?.cash_transactions ? (
                                            b.service_details.cash_transactions.map((txn, idx) => (
                                                <div key={idx} className="ledger-subrow txt-slate">
                                                    <span>{txn.type === 'ONLINE' ? 'Balance Paid (Online)' : 'Cash at Venue'} - {new Date(txn.date).toLocaleDateString()}</span>
                                                    {txn.type === 'ONLINE' ? (
                                                        <div className="flex-align gap-sm">
                                                            <strong className="txt-green">₹{txn.amount.toLocaleString()}</strong>
                                                            {b.service_details?.balance_claim_paid ? (
                                                                <span className="status-badge paid">✓ PAID ({b.service_details.balance_claim_txn})</span>
                                                            ) : b.service_details?.balance_claim_requested ? (
                                                                <span className="status-badge pending">PENDING</span>
                                                            ) : vendorWalletBalance < 0 ? (
                                                                <button className="btn-tiny clear-dues" onClick={() => handleAutoRecoverDues(b, 'BALANCE')}>Clear Dues</button>
                                                            ) : (
                                                                <button className="btn-tiny claim-now" onClick={() => { setSelectedClaimBooking(b); setClaimType('BALANCE'); setUpiId(''); setConfirmUpiId(''); setClaimModal(true); }}>Claim</button>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <strong className="txt-green">₹{txn.amount.toLocaleString()}</strong>
                                                    )}
                                                </div>
                                            ))
                                        ) : (
                                            <div className="ledger-subrow txt-slate">
                                                <span>Legacy Cash Record</span>
                                                <strong className="txt-green">₹{cashReceived.toLocaleString()}</strong>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <div className="ledger-row ledger-total">
                                    <span>Balance Due</span>
                                    <span>₹{costs.balanceDue.toLocaleString()}</span>
                                </div>
                            </div>

                            {!isCompleted && (
                                <div className="card-footer">
                                    {!checkIsVenueVerified(b) ? (
                                        <div className="alert-text txt-orange">
                                            <AlertTriangle size={14} /> Ask the customer for their 4-Digit Venue PIN to unlock payment features.
                                        </div>
                                    ) : (
                                        <div className="footer-actions">
                                            <span className="hint-text">Record cash or mark finished once fully settled.</span>
                                            <div className="flex-align gap-md">
                                                {costs.balanceDue > 0 && (
                                                    <button className="btn-outline" onClick={() => { setSelectedBookingForCash(b); setCashAmount(''); setCashModal(true); }}>
                                                        <CreditCard size={14}/> Record Cash
                                                    </button>
                                                )}
                                                <button className="btn-solid" onClick={() => {
                                                    if (costs.balanceDue > 0) return toast.error(`Collect pending dues of ₹${costs.balanceDue.toLocaleString()} first.`);
                                                    handleMarkCompleted(b.id);
                                                }}>
                                                    <Check size={14}/> Mark Finished
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* --- PAGINATION CONTROLS --- */}
            {totalPages > 1 && (
                <div className="pagination-bar">
                    <span className="page-indicator">Page {currentPage} of {totalPages}</span>
                    <div className="page-controls">
                        <button className="page-btn" disabled={currentPage === 1} onClick={() => handlePageChange(currentPage - 1)}>
                            <ChevronLeft size={16} /> Prev
                        </button>
                        <button className="page-btn" disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)}>
                            Next <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* --- MODALS --- */}
            {claimModal && selectedClaimBooking && (() => {
                let standardClaimAmount = claimType === 'ADVANCE' 
                    ? calculateCosts(selectedClaimBooking.service_details?.price).vendorAdvanceShare
                    : selectedClaimBooking.service_details?.cash_transactions?.find(t => t.type === 'ONLINE')?.amount || 0;
                
                const isVenueVerified = checkIsVenueVerified(selectedClaimBooking);
                const isNegativeBalance = vendorWalletBalance < 0;
                const amountToDeduct = isNegativeBalance ? Math.abs(vendorWalletBalance) : 0;
                let finalClaimAmount = Math.max(0, standardClaimAmount - amountToDeduct);

                return (
                    <div className="modal-overlay" onClick={() => setClaimModal(false)}>
                        <div className="modal-box" onClick={e => e.stopPropagation()}>
                            <div className="modal-header">
                                <h4>{claimType === 'ADVANCE' ? 'Claim Advance' : 'Claim Online Balance'}</h4>
                                <button className="close-btn" onClick={() => setClaimModal(false)}><X size={16}/></button>
                            </div>
                            <div className="modal-body">
                                {!isVenueVerified ? (
                                    <div className="venue-blocker">
                                        <AlertTriangle size={36} className="txt-orange" />
                                        <h5>Venue Not Verified</h5>
                                        <p>Please verify the customer's 4-digit venue PIN before claiming your payment.</p>
                                        <button className="btn-solid w-full mt-lg center" onClick={() => setClaimModal(false)}>Understood</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="finance-breakdown">
                                            <div className="fb-row"><span>Base Claim Amount:</span><strong>₹{standardClaimAmount.toLocaleString()}</strong></div>
                                            {amountToDeduct > 0 && <div className="fb-row fb-deduct"><span>Pending Dues (Auto-Deduct):</span><strong>- ₹{amountToDeduct.toLocaleString()}</strong></div>}
                                            <div className="fb-row fb-final"><span>Final Claimable:</span><span>₹{finalClaimAmount.toLocaleString()}</span></div>
                                            {(amountToDeduct > 0 && finalClaimAmount === 0) && <div className="fb-note">* Claiming this will route funds entirely towards clearing your negative platform balance.</div>}
                                        </div>
                                        {savedUpi && <button className="btn-outline w-full mb-md center bg-blue-light text-blue" onClick={() => { setUpiId(savedUpi); setConfirmUpiId(savedUpi); }}>Use Saved UPI: {savedUpi}</button>}
                                        <div className="input-group mb-md"><label>Enter UPI ID</label><input type="text" placeholder="yourname@bank" value={upiId} onChange={e => setUpiId(e.target.value)} /></div>
                                        <div className="input-group"><label>Confirm UPI ID</label><input type="text" placeholder="yourname@bank" value={confirmUpiId} onChange={e => setConfirmUpiId(e.target.value)} onPaste={e => { e.preventDefault(); toast.error("Pasting disabled"); }} /></div>
                                    </>
                                )}
                            </div>
                            {isVenueVerified && (
                                <div className="modal-footer">
                                    <button className="btn-outline" onClick={() => setClaimModal(false)}>Cancel</button>
                                    <button className="btn-solid bg-blue" onClick={async () => {
                                        if (!upiId || upiId !== confirmUpiId) return toast.error("UPI IDs mismatch");
                                        const tId = toast.loading("Submitting...");
                                        try {
                                            const res = await fetch('/api/vendor-gateway', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: claimType === 'ADVANCE' ? 'submitAdvanceClaim' : 'submitBalanceClaim', payload: { bookingId: selectedClaimBooking.id, upiId, recoveredDues: amountToDeduct } }) });
                                            const result = await res.json();
                                            if(result.success) { toast.success("Sent to Admin!", { id: tId }); setBookings(prev => prev.map(b => b.id === selectedClaimBooking.id ? { ...b, service_details: result.details } : b)); setClaimModal(false); } 
                                            else toast.error(result.message, { id: tId });
                                        } catch (e) { toast.error("Network error", { id: tId }); }
                                    }}>Submit</button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}

            {cashModal && (
                <div className="modal-overlay" onClick={() => setCashModal(false)}>
                    <div className="modal-box" onClick={e => e.stopPropagation()}>
                        <div className="modal-header"><h4>Record Cash</h4><button className="close-btn" onClick={() => setCashModal(false)}><X size={16}/></button></div>
                        <div className="modal-body"><div className="input-group"><label>Amount Collected (₹)</label><input type="number" placeholder="0" value={cashAmount} onChange={e => setCashAmount(e.target.value)} autoFocus /></div></div>
                        <div className="modal-footer"><button className="btn-outline" onClick={() => setCashModal(false)}>Cancel</button><button className="btn-solid" onClick={submitCashPayment}>Confirm</button></div>
                    </div>
                </div>
            )}

            {chatModal && chatBooking && (
                <div className="modal-overlay" onClick={() => setChatModal(false)}>
                    <div className="modal-box chat-size" onClick={e => e.stopPropagation()}>
                        <div className="modal-header"><h4>Chat</h4><button className="close-btn" onClick={() => setChatModal(false)}><X size={16}/></button></div>
                        <div className="modal-chat-body"><BookingChat bookingId={chatBooking.id} currentUserType="VENDOR" currentUserId={vendorId} currentUserName={chatBooking.vendors?.name || "Vendor"} /></div>
                    </div>
                </div>
            )}

            {autoRecoverModal && autoRecoverBooking && (
                <div className="modal-overlay" onClick={() => setAutoRecoverModal(false)}>
                    <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
                        <div className="modal-header"><h4 className="flex-align gap-sm txt-red"><AlertTriangle size={18} /> Confirm Auto-Recovery</h4><button className="close-btn" onClick={() => setAutoRecoverModal(false)}><X size={16}/></button></div>
                        <div className="modal-body center-text">
                            <p className="recover-txt">This action will route your <strong>{autoRecoverType === 'ADVANCE' ? 'Advance' : 'Online Balance'}</strong> payment internally to clear your negative platform balance.</p>
                            <div className="recover-alert"><p>No funds will be sent to your bank account for this specific claim. Proceed?</p></div>
                        </div>
                        <div className="modal-footer split-footer"><button className="btn-outline center w-full" onClick={() => setAutoRecoverModal(false)}>Cancel</button><button className="btn-solid bg-red center w-full" onClick={confirmAutoRecoverDues}>Yes, Clear Dues</button></div>
                    </div>
                </div>
            )}

            {cancelModal && bookingToCancel && (() => {
                const math = getVendorCancelMath(bookingToCancel);
                return (
                    <div className="modal-overlay" onClick={() => !isCancelling && setCancelModal(false)}>
                        <div className="modal-box" style={{ maxWidth: '450px' }} onClick={e => e.stopPropagation()}>
                            <div className="modal-header alert-header"><h4 className="flex-align gap-sm txt-red"><AlertTriangle size={18}/> Breach of Agreement</h4></div>
                            <div className="modal-body">
                                <p className="penalty-desc">You are cancelling a confirmed booking after the customer has paid the advance. According to platform policy, a penalty will be deducted from your wallet to compensate the customer.</p>
                                <div className="penalty-box">
                                    <div className="pb-row"><span>Time Bracket Penalty</span><strong>{math.mult}% of Base</strong></div>
                                    <div className="pb-row pb-total"><span className="txt-red bold">Total Wallet Deduction</span><strong className="txt-red extrabold">- ₹{math.penalty.toLocaleString()}</strong></div>
                                </div>
                            </div>
                            <div className="modal-footer"><button className="btn-outline" onClick={() => setCancelModal(false)} disabled={isCancelling}>Go Back</button><button className="btn-solid bg-red border-none" onClick={executeVendorCancel} disabled={isCancelling}>{isCancelling ? 'Processing...' : 'Accept Penalty & Cancel'}</button></div>
                        </div>
                    </div>
                );
            })()}

            <style jsx>{`
                /* --- BASE VARIABLES & WRAPPER --- */
                .prem-wrapper {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 24px;
                    font-family: 'Inter', system-ui, sans-serif;
                    color: #0f172a;
                }

                .prem-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 24px;
                    border-bottom: 1px solid #e2e8f0;
                    padding-bottom: 16px;
                }
                .prem-header h4 { margin: 0 0 6px 0; font-size: 1.15rem; font-weight: 700; color: #0f172a; }
                .prem-header p { margin: 0; font-size: 0.85rem; color: #64748b; font-weight: 500; }
                
                .btn-cancel-link {
                    background: #fff1f2; color: #dc2626; border: 1px solid #fda4af;
                    padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 0.85rem;
                    cursor: pointer; transition: all 0.2s ease;
                }
                .btn-cancel-link:hover { background: #ffe4e6; transform: translateY(-1px); }

                /* --- FILTER TABS CSS --- */
                .filter-scroll { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 12px; margin-bottom: 16px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
                .filter-scroll::-webkit-scrollbar { display: none; }
                .filter-tab { white-space: nowrap; padding: 8px 16px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; font-size: 0.8rem; font-weight: 700; color: #64748b; cursor: pointer; transition: all 0.2s ease; }
                .filter-tab:hover { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; }
                .filter-tab.active { background: #0f172a; border-color: #0f172a; color: #ffffff; }

                .prem-list { display: flex; flex-direction: column; gap: 20px; }

                /* --- PREMIUM CARDS --- */
                .prem-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    overflow: hidden;
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02), 0 2px 4px -1px rgba(0, 0, 0, 0.02);
                    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
                }
                .prem-card:hover {


                    border-color: #cbd5e1;
                }
                .prem-card.is-completed { border-left: 4px solid #16a34a; background: #f8fafc; }

                /* --- CARD HEADER --- */
                .card-top {
                    display: flex; justify-content: space-between; align-items: flex-start;
                    padding: 16px 20px; border-bottom: 1px solid #f1f5f9;
                }
                .booking-id-tag { font-size: 0.7rem; color: #64748b; font-weight: 700; margin-bottom: 4px; letter-spacing: 0.5px; text-transform: uppercase; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; display: inline-block; border: 1px solid #e2e8f0; }
                .customer-info h5 { margin: 0 0 6px 0; font-size: 1.05rem; font-weight: 700; color: #0f172a; }
                .status-badge-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
                .status-text { font-size: 0.75rem; color: #64748b; text-transform: uppercase; font-weight: 700; }
                .cat-badge { background: #d0300f; color: #ffffff; border: 1px solid #d0300f; padding: 2px 8px; border-radius: 3px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; }
                .timestamp-text { font-size: 0.75rem; color: #94a3b8; font-weight: 600; margin-top: 8px; display: flex; align-items: center; gap: 4px; }

                .action-row { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }

                /* --- CARD DETAILS --- */
                .details-grid {
                    display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 16px; padding: 20px; border-bottom: 1px dashed #e2e8f0; background: #ffffff;
                }
                .detail-item { display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; }

                /* --- INCLUSIONS COLLAPSIBLE --- */
                .inc-wrapper { grid-column: 1 / -1; margin-top: 4px; }
                .inc-details { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; transition: all 0.2s; }
                .inc-summary { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; cursor: pointer; background: #f8fafc; border-bottom: 1px solid #e2e8f0; list-style: none; }
                .inc-summary::-webkit-details-marker { display: none; }
                .inc-sum-inner { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; font-weight: 700; color: #0f172a; }
                .inc-arrow { font-size: 1rem; line-height: 0.5; color: #64748b; }
                .inc-body { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
                .master-bg { background: #f8fafc; }
                
                .nested-details { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; }
                .nested-summary { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; cursor: pointer; background: #f8fafc; border-bottom: 1px solid #e2e8f0; list-style: none; }
                .nested-summary::-webkit-details-marker { display: none; }
                .nested-sum-inner { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: #0f172a; }
                .marker-line { background: #ea580c; width: 3px; height: 12px; border-radius: 4px; }
                .nested-body { padding: 12px; display: flex; flex-direction: column; gap: 8px; }

                .item-row { display: flex; align-items: center; gap: 10px; }
                .std-pad { padding: 0 4px; }
                .qty-tag { background: #fff7ed; color: #ea580c; border: 1px solid #ffedd5; padding: 3px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; min-width: 35px; text-align: center; }
                .item-name { font-size: 0.85rem; font-weight: 600; color: #334155; }

                /* --- LEDGER --- */
                .ledger-container { padding: 20px; background: #ffffff; }
                .ledger-row { display: flex; justify-content: space-between; font-size: 0.9rem; padding: 6px 0; color: #334155; font-weight: 600; }
                .ledger-subrow { display: flex; justify-content: space-between; font-size: 0.8rem; padding: 4px 0; align-items: center; font-weight: 500; }
                .ledger-total { border-top: 1px solid #cbd5e1; margin-top: 12px; padding-top: 16px; font-weight: 700; font-size: 1.05rem; color: #0f172a; }
                
                .distribution-block { margin: 10px 0 16px 16px; padding-left: 14px; border-left: 2px solid #e2e8f0; }
                .dist-title { font-size: 0.75rem; color: #94a3b8; text-transform: uppercase; font-weight: 700; margin-bottom: 6px; }
                .net-share { border-top: 1px dashed #e2e8f0; margin-top: 6px; padding-top: 8px; font-weight: 700; }
                .dash-bottom { border-bottom: 1px dashed #e2e8f0; padding-bottom: 8px; }

                /* --- FOOTER & ACTIONS --- */
                .card-footer { padding: 16px 20px; background: #f8fafc; border-top: 1px solid #e2e8f0; }
                .footer-actions { display: flex; justify-content: space-between; align-items: center; }
                .alert-text { display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; }
                .hint-text { font-size: 0.8rem; color: #94a3b8; font-weight: 500; }

                /* --- PAGINATION --- */
                .pagination-bar { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; margin-top: 12px; }
                .page-indicator { font-size: 0.85rem; color: #475569; font-weight: 700; }
                .page-controls { display: flex; gap: 8px; }
                .page-btn { display: flex; align-items: center; gap: 4px; padding: 8px 14px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.85rem; font-weight: 700; color: #0f172a; cursor: pointer; transition: 0.2s ease; }
                .page-btn:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
                .page-btn:disabled { opacity: 0.5; cursor: not-allowed; }

                /* --- BUTTONS & INPUTS --- */
                .btn-chat { background: #ffffff; color: #475569; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.2s; }
                .btn-chat:hover { background: #f1f5f9; color: #0f172a; }
                
                .btn-tiny { border: none; padding: 4px 10px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
                .clear-dues { background: #dc2626; color: white; } .clear-dues:hover { background: #b91c1c; }
                .claim-now { background: #16a34a; color: white; } .claim-now:hover { background: #15803d; }
                
                .btn-outline { background: white; border: 1px solid #cbd5e1; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-size: 0.85rem; font-weight: 600; color: #475569; display: flex; align-items: center; justify-content: center; gap: 6px; transition: 0.2s; }
                .btn-outline:hover { background: #f8fafc; color: #0f172a; }
                
                .btn-solid { background: #0f172a; color: white; border: none; padding: 10px 16px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 0.85rem; font-weight: 600; transition: 0.2s; }
                .btn-solid:hover { background: #1e293b; transform: translateY(-1px); box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
                
                .btn-deny { background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; padding: 6px 12px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 0.8rem; width: 100%; transition: 0.2s; }
                .btn-deny:hover { background: #fee2e2; }

                .pin-box { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px; }
                .pin-input-wrap { display: flex; gap: 6px; }
                .pin-input-wrap input { width: 90px; padding: 6px 10px; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 0.85rem; font-weight: 600; outline: none; }
                .pin-input-wrap input:focus { border-color: #94a3b8; }
                .pin-input-wrap button { background: #ea580c; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
                .pin-input-wrap button:hover { background: #c2410c; }
                
                .verified-text { font-size: 0.8rem; color: #16a34a; font-weight: 700; display: flex; align-items: center; gap: 4px; padding: 4px 8px; }

                /* --- BADGES & UTILS --- */
                .status-badge { font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 6px; }
                .paid { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
                .pending { background: #fff7ed; color: #ea580c; border: 1px solid #fed7aa; }

                .txt-green { color: #16a34a; } .txt-orange { color: #ea580c; } .txt-slate { color: #64748b; } .txt-red { color: #dc2626; } .txt-blue { color: #2563eb; }
                .bg-blue { background: #2563eb !important; } .bg-blue:hover { background: #1d4ed8 !important; }
                .bg-blue-light { background: #eff6ff !important; border-color: #bfdbfe !important; } .bg-blue-light:hover { background: #dbeafe !important; }
                .bg-red { background: #dc2626 !important; } .bg-red:hover { background: #b91c1c !important; }
                .border-none { border: none !important; }
                .bold { font-weight: 700; } .extrabold { font-weight: 700; } /* Max 700 constraint */
                
                .align-right { text-align: right; }
                .strike-price { text-decoration: line-through; color: #94a3b8; font-size: 0.8rem; margin-right: 6px; font-weight: 500; }
                .coupon-note { font-size: 0.7rem; color: #16a34a; margin-top: 2px; font-weight: 700; }
                
                .flex-align { display: flex; align-items: center; }
                .gap-sm { gap: 8px; } .gap-md { gap: 12px; }
                .w-full { width: 100%; } .center { justify-content: center; text-align: center; }
                .mt-lg { margin-top: 20px; } .mb-md { margin-bottom: 12px; } .mb-zero { margin-bottom: 0; }

                .empty-state { padding: 60px 20px; text-align: center; background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 12px; color: #64748b; font-size: 1rem; font-weight: 600; }
                .empty-state span { font-size: 0.85rem; color: #94a3b8; display: block; margin-top: 8px; font-weight: 500; }
                .loader-state { padding: 40px; text-align: center; color: #64748b; font-size: 0.9rem; font-weight: 600; }

                /* --- PREMIUM MODALS --- */
                .modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; animation: fadeIn 0.2s ease-out; }
                .modal-box { background: #ffffff; width: 100%; max-width: 420px; border-radius: 12px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04); overflow: hidden; animation: popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column; }
                .chat-size { max-width: 500px; }
                
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes popIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
                
                .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; flex-shrink: 0; }
                .alert-header { background: #fef2f2; border-color: #fca5a5; }
                .modal-header h4 { margin: 0; font-size: 1rem; font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 8px; }
                .close-btn { background: none; border: none; color: #64748b; cursor: pointer; display: flex; padding: 4px; border-radius: 6px; transition: 0.2s; }
                .close-btn:hover { background: #e2e8f0; color: #0f172a; }
                
                .modal-body { padding: 20px; overflow-y: auto; max-height: 60vh; scrollbar-width: none; -ms-overflow-style: none; }
                .modal-body::-webkit-scrollbar { display: none; }
                .modal-chat-body { padding: 0; overflow-y: auto; max-height: 60vh; scrollbar-width: none; -ms-overflow-style: none; }
                .modal-chat-body::-webkit-scrollbar { display: none; }
                .modal-footer { display: flex; justify-content: flex-end; gap: 12px; padding: 16px 20px; border-top: 1px solid #e2e8f0; background: #f8fafc; flex-shrink: 0; }
                .split-footer { display: flex; gap: 12px; }
                
                .input-group { display: flex; flex-direction: column; gap: 6px; }
                .input-group label { font-size: 0.85rem; color: #475569; font-weight: 600; }
                .input-group input { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; font-weight: 500; outline: none; box-sizing: border-box; transition: 0.2s; }
                .input-group input:focus { border-color: #0f172a; box-shadow: 0 0 0 2px rgba(15, 23, 42, 0.05); }

                .venue-blocker { text-align: center; padding: 10px 0; }
                .venue-blocker h5 { margin: 0 0 8px 0; color: #9a3412; font-size: 1.05rem; font-weight: 700; }
                .venue-blocker p { font-size: 0.85rem; color: #b45309; margin: 0; line-height: 1.5; font-weight: 500; }
                
                .finance-breakdown { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
                .fb-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: #475569; margin-bottom: 8px; font-weight: 500; }
                .fb-deduct { color: #dc2626; border-bottom: 1px dashed #cbd5e1; padding-bottom: 8px; }
                .fb-final { font-size: 1.05rem; color: #16a34a; font-weight: 700; margin-top: 8px; margin-bottom: 0; }
                .fb-note { font-size: 0.75rem; color: #b45309; margin-top: 10px; font-weight: 600; }

                .recover-txt { margin: 0 0 16px 0; color: #334155; font-size: 0.95rem; line-height: 1.5; font-weight: 500; }
                .recover-alert { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px; }
                .recover-alert p { margin: 0; color: #b45309; font-size: 0.85rem; font-weight: 700; }

                .penalty-desc { font-size: 0.9rem; color: #475569; line-height: 1.5; margin: 0 0 20px 0; font-weight: 500; }
                .penalty-box { background: #ffffff; border: 1px solid #fca5a5; border-radius: 8px; padding: 16px; }
                .pb-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: #64748b; font-weight: 500; }
                .pb-row strong { color: #0f172a; font-weight: 700; }
                .pb-total { border-top: 1px dashed #fca5a5; padding-top: 12px; margin-top: 12px; font-size: 1.05rem; }

                /* --- MOBILE RESPONSIVENESS (Less padding, smaller fonts, stacking) --- */
                @media (max-width: 768px) {
                    .prem-wrapper { padding: 12px; border-radius: 8px; }
                    .prem-header { flex-direction: column; gap: 12px; margin-bottom: 16px; padding-bottom: 12px; }
                    .prem-list { gap: 12px; }
                    .prem-card { border-radius: 8px; }
                    
                    .card-top { flex-direction: column; gap: 12px; padding: 12px 16px; }
                    .action-row { align-items: stretch; width: 100%; gap: 12px; }
                    .btn-chat { justify-content: center; }
                    .pin-box { padding: 8px; }
                    .pin-input-wrap { width: 100%; }
                    .pin-input-wrap input { flex: 1; width: auto; }
                    
                    .details-grid { grid-template-columns: 1fr; padding: 16px; gap: 12px; }
                    .detail-item { font-size: 0.8rem; }
                    
                    .ledger-container { padding: 16px; }
                    .ledger-row { font-size: 0.85rem; }
                    .ledger-subrow { font-size: 0.75rem; flex-direction: column; align-items: flex-start; gap: 4px; border-bottom: 1px dashed #f1f5f9; padding-bottom: 8px; margin-bottom: 4px; }
                    .distribution-block { margin-left: 8px; padding-left: 8px; }
                    .net-share { flex-direction: row; align-items: center; justify-content: space-between; border-bottom: none; margin-bottom: 0; }
                    
                    .card-footer { padding: 16px; }
                    .footer-actions { flex-direction: column; align-items: stretch; gap: 12px; }
                    .flex-align.gap-md { flex-direction: column; width: 100%; }
                    .btn-outline, .btn-solid { width: 100%; font-size: 0.85rem; padding: 12px; }
                    
                    .pagination-bar { flex-direction: column; gap: 12px; padding: 16px; }
                    .page-controls { width: 100%; justify-content: space-between; }
                    .page-btn { flex: 1; justify-content: center; padding: 10px; }
                    
                    /* Modal becomes bottom sheet */
                    .modal-overlay { align-items: flex-end; padding: 0; }
                    .modal-box { width: 100%; max-width: 100%; border-radius: 20px 20px 0 0; max-height: 90vh; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
                    
                    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
                    
                    .modal-body { max-height: calc(90vh - 140px); padding-bottom: 30px; } /* Safe area */
                    .modal-chat-body { max-height: calc(90vh - 140px); padding-bottom: 30px; }
                    .modal-footer { padding: 16px; padding-bottom: env(safe-area-inset-bottom, 16px); }
                }
            `}</style>
        </div>
    );
}
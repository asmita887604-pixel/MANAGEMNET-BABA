import { useState } from 'react';
import { useRouter } from 'next/router';
import { Package, Calendar, Phone, Mail, MapPin, X, ArrowRight, ShieldCheck, Info } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function Payment({ bookings }) {
    const router = useRouter();
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [showModal, setShowModal] = useState(false);

    // --- AGREEMENT STATES ---
    const [agreeChecked, setAgreeChecked] = useState(false);
    const [showAgreementPopup, setShowAgreementPopup] = useState(false);

    // --- MASKING FUNCTIONS ---
    const maskPhone = (phone) => {
        if (!phone) return 'N/A';
        const str = String(phone);
        return str.length >= 10 ? str.slice(0, 2) + 'XXXXXX' + str.slice(-2) : 'XXXXXX';
    };

    const maskEmail = (email) => {
        if (!email) return 'N/A';
        const parts = email.split('@');
        if (parts.length !== 2) return email;
        return parts[0].substring(0, 2) + 'XXXX@' + parts[1];
    };

    // --- PRICE CALCULATION LOGIC ---
    const calculateCosts = (priceStr) => {
        const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
        const advanceRequired = Math.round(totalAmount * 0.30);

        return {
            totalAmount,
            advanceRequired
        };
    };

    // --- EXACT CATEGORY PARSER ---
    const getExactCategory = (b) => {
        let sDetails = b.service_details || {};
        if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
        let innerDetails = sDetails.details || {};
        if (typeof innerDetails === 'string') try { innerDetails = JSON.parse(innerDetails); } catch(e){}

        if (sDetails.id === 'custom' || String(sDetails.name).toLowerCase().includes('custom') || sDetails.is_custom) return 'CUSTOM';
        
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

    // --- FIXED: DYNAMIC RAZORPAY SCRIPT LOADER ---
    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (window.Razorpay) {
                resolve(true);
                return;
            }
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    // --- PAYMENT HANDLERS ---
    const handlePayment = async () => {
        if (!agreeChecked) {
            toast.error('Please agree to the Terms and Conditions.');
            return;
        }

        const loadToast = toast.loading('Initializing secure payment...');

        // --- STRICT FIX: WAIT FOR SCRIPT TO LOAD BEFORE INITIALIZING ---
        const isLoaded = await loadRazorpayScript();
        if (!isLoaded) {
            toast.dismiss(loadToast);
            toast.error('Failed to load payment gateway. Please check your internet connection.');
            return;
        }

        const costs = calculateCosts(selectedBooking.service_details?.price);
        const advanceAmount = costs.advanceRequired;

        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'createPaymentOrder',
                    payload: { amount: advanceAmount, bookingId: selectedBooking.id }
                })
            });

            const orderData = await res.json();
            toast.dismiss(loadToast);

            if (!orderData.success) {
                toast.error(orderData.message || 'Failed to initialize payment.');
                return;
            }

            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                amount: orderData.order.amount,
                currency: "INR",
                name: "Management Baba",
                description: `Advance Payment for Booking #${String(selectedBooking.id).split('-')[0].toUpperCase()}`,
                order_id: orderData.order.id,
                handler: async function (response) {
                    const verifyToast = toast.loading('Verifying your payment...');
                    
                    const verifyRes = await fetch('/api/customer-gateway', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            action: 'verifyPayment',
                            payload: {
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                bookingId: selectedBooking.id,
                                vendorId: selectedBooking.vendor_id
                            }
                        })
                    });

                    const verifyData = await verifyRes.json();
                    toast.dismiss(verifyToast);

                    if (verifyData.success) {
                        toast.success('Payment Successful! Booking Confirmed.');
                        updatePaymentStatus(selectedBooking.id);
                        setShowModal(false);
                    } else {
                        toast.error('Payment verification failed.');
                    }
                },
                prefill: {
                    name: selectedBooking.customers?.name || "Customer",
                    email: selectedBooking.customers?.email || "",
                    contact: selectedBooking.customers?.phone || ""
                },
                theme: { color: "#0f172a" },
                modal: { ondismiss: function() { toast.error('Payment cancelled by user.'); } }
            };

            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', function (response) {
                toast.error(response.error.description || 'Payment Failed');
            });
            rzp.open();

        } catch (error) {
            toast.dismiss(loadToast);
            toast.error('Something went wrong. Please try again.');
        }
    };

    const updatePaymentStatus = (bookingId) => {
        router.push('/customer/dashboard?tab=bookings');
    };

    const approvedBookings = bookings.filter(b => b.status === 'approved');

    if (!approvedBookings || approvedBookings.length === 0) {
        return (
            <div className="empty-state">
                <ShieldCheck size={48} className="txt-green mb-md" />
                <h3>No Pending Payments</h3>
                <p>All your approved bookings have been paid for. Check your Confirmed Bookings tab.</p>
            </div>
        );
    }

    return (
        <div className="prem-wrapper">
            <div className="prem-header">
                <div>
                    <h4>Pending Advance Payments</h4>
                    <p>Complete your 30% advance payment to instantly confirm your vendor.</p>
                </div>
            </div>

            <div className="prem-list">
                {approvedBookings.map(b => {
                    const costs = calculateCosts(b.service_details?.price);
                    const exactCategory = getExactCategory(b);
                    const isMaster = exactCategory === 'MASTER PACKAGE';
                    const bookingIdShort = String(b.id).split('-')[0].toUpperCase();

                    return (
                        <div key={b.id} className="prem-card">
                            {/* --- CARD HEADER --- */}
                            <div className="card-top">
                                <div className="vendor-info">
                                    <div className="booking-id-tag">Booking ID: #{bookingIdShort}</div>
                                    <h5>{b.vendors?.name || 'Vendor'}</h5>
                                    <div className="status-badge-row">
                                        <span className={`cat-badge ${isMaster ? 'master-badge' : ''}`}>{exactCategory}</span>
                                        <span className="status-text txt-green"><ShieldCheck size={12}/> Approved by Vendor</span>
                                    </div>
                                </div>
                            </div>

                            {/* --- CARD BODY --- */}
                            <div className="details-grid">
                                <div className="detail-item txt-slate"><Package size={14}/> {b.service_details?.name || 'Custom Package'}</div>
                                <div className="detail-item txt-slate"><Calendar size={14}/> {b.service_details?.event_dates || 'Date TBA'}</div>
                                <div className="detail-item txt-slate"><MapPin size={14}/> {b.service_details?.location || 'Location TBA'}</div>
                                <div className="detail-item txt-slate"><Phone size={14}/> {maskPhone(b.vendors?.mobile)}</div>
                            </div>

                            {/* --- CARD FOOTER --- */}
                            <div className="card-footer payment-footer">
                                <div className="price-summary">
                                    <span className="price-label">Total Value: ₹{costs.totalAmount.toLocaleString()}</span>
                                    <div className="advance-amt">
                                        Advance Due: <strong>₹{costs.advanceRequired.toLocaleString()}</strong>
                                    </div>
                                </div>
                                <button 
                                    className="btn-solid"
                                    onClick={() => {
                                        setSelectedBooking(b);
                                        setAgreeChecked(false);
                                        setShowModal(true);
                                    }}
                                >
                                    Proceed to Pay <ArrowRight size={16} />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* =========================================================
                PREMIUM PAYMENT MODAL WITH COLLAPSIBLE INCLUSIONS 
            ========================================================= */}
            {showModal && selectedBooking && (() => {
                const costs = calculateCosts(selectedBooking.service_details?.price);
                const exactCategory = getExactCategory(selectedBooking);
                const isMasterPkg = exactCategory === 'MASTER PACKAGE';

                // Setup Package Data for Collapsibles
                let sDetails = selectedBooking.service_details || {};
                if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
                let pkgDetails = sDetails.details || null;
                if (typeof pkgDetails === 'string') try { pkgDetails = JSON.parse(pkgDetails); } catch(e){}
                const packageItems = pkgDetails?.items || sDetails.items || [];

                return (
                    <div className="modal-overlay" onClick={() => setShowModal(false)}>
                        <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                            
                            <div className="modal-header">
                                <h4>Complete Your Booking</h4>
                                <button className="close-btn" onClick={() => setShowModal(false)}><X size={18} /></button>
                            </div>

                            <div className="modal-body modal-scroll">
                                <div className="summary-block">
                                    <div className="vendor-title">{selectedBooking.vendors?.name}</div>
                                    <div className="booking-ref">Ref: #{String(selectedBooking.id).split('-')[0].toUpperCase()}</div>
                                    
                                    <div className="mini-details mt-sm">
                                        <span><Calendar size={12}/> {selectedBooking.service_details?.event_dates}</span>
                                        <span><MapPin size={12}/> {selectedBooking.service_details?.location || 'TBA'}</span>
                                    </div>
                                </div>

                                {/* --- INJECTED COLLAPSIBLE INCLUSIONS --- */}
                                {packageItems.length > 0 && (
                                    <div className="inc-wrapper">
                                        <details className="inc-details">
                                            <summary className="inc-summary">
                                                <div className="inc-sum-inner">
                                                    <Package size={14} className="txt-orange" /> View Package Details
                                                </div>
                                                <span className="inc-arrow">▾</span>
                                            </summary>
                                            <div className={`inc-body ${isMasterPkg ? 'master-bg' : ''}`}>
                                                {isMasterPkg ? (() => {
                                                    const grouped = packageItems.reduce((acc, item) => {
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
                                                })() : packageItems.map((item, i) => (
                                                    <div key={i} className="item-row std-pad">
                                                        <span className="qty-tag">{item.qty || 1}</span>
                                                        <span className="item-name">{item.name}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </details>
                                    </div>
                                )}

                                <div className="ledger-container mt-md">
                                    <h6 className="ledger-title">Payment Breakdown</h6>
                                    <div className="ledger-row">
                                        <span>Total Package Value</span>
                                        <span>₹{costs.totalAmount.toLocaleString()}</span>
                                    </div>
                                    <div className="ledger-subrow txt-slate">
                                        <span>(Includes 18% GST & Platform Fees)</span>
                                    </div>
                                    
                                    <div className="ledger-row ledger-total txt-green mt-sm">
                                        <span>Required Advance (30%)</span>
                                        <span>₹{costs.advanceRequired.toLocaleString()}</span>
                                    </div>
                                    
                                    <div className="ledger-row mt-sm" style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '12px' }}>
                                        <span>Remaining Balance</span>
                                        <strong>₹{(costs.totalAmount - costs.advanceRequired).toLocaleString()}</strong>
                                    </div>
                                    <div className="ledger-subrow txt-slate">
                                        <span>Payable directly to vendor via platform later.</span>
                                    </div>
                                </div>

                                <div className="agreement-box mt-md">
                                    <label className="checkbox-label">
                                        <input 
                                            type="checkbox" 
                                            checked={agreeChecked} 
                                            onChange={(e) => setAgreeChecked(e.target.checked)} 
                                        />
                                        <span>
                                            I agree to the <strong className="txt-blue cursor-pointer" onClick={(e) => { e.preventDefault(); setShowAgreementPopup(true); }}>Terms & Conditions</strong> and Cancellation Policy.
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button className="btn-solid w-full center" onClick={handlePayment} disabled={!agreeChecked}>
                                    <ShieldCheck size={16}/> Pay Advance ₹{costs.advanceRequired.toLocaleString()}
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* --- TERMS & CONDITIONS POPUP --- */}
            {showAgreementPopup && (
                <div className="modal-overlay" style={{ zIndex: 1050 }} onClick={() => setShowAgreementPopup(false)}>
                    <div className="modal-box" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h4>Platform Agreement</h4>
                            <button className="close-btn" onClick={() => setShowAgreementPopup(false)}><X size={16}/></button>
                        </div>
                        <div className="modal-body modal-scroll" style={{ maxHeight: '400px', fontSize: '0.85rem', color: '#475569', lineHeight: '1.6' }}>
                            <p><strong>1. Booking Confirmation:</strong> Your booking is only confirmed once the 30% advance payment is successfully processed.</p>
                            <p><strong>2. Vendor Guarantee:</strong> Management Baba guarantees the vendor's availability for your selected date upon confirmation.</p>
                            <p><strong>3. Cancellation Policy:</strong> Advance payments are strictly subject to the vendor's individual cancellation policies. Platform fees (if applicable) are non-refundable.</p>
                            <p><strong>4. Balance Payment:</strong> The remaining balance must be paid through the Management Baba platform or recorded officially via Cash before the event concludes.</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-solid w-full center" onClick={() => { setAgreeChecked(true); setShowAgreementPopup(false); }}>
                                I Agree
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style jsx>{`
                /* --- BASE CONFIG & WRAPPER --- */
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

                .prem-list { display: flex; flex-direction: column; gap: 20px; }

                /* --- CARDS --- */
                .prem-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    overflow: hidden;
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.02);
                    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
                }
                .prem-card:hover {
                    border-color: #cbd5e1;
                }

                .card-top {
                    display: flex; justify-content: space-between; align-items: flex-start;
                    padding: 16px 20px; border-bottom: 1px solid #f1f5f9;
                }
                .booking-id-tag { font-size: 0.7rem; color: #64748b; font-weight: 700; margin-bottom: 6px; letter-spacing: 0.5px; text-transform: uppercase; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; display: inline-block; border: 1px solid #e2e8f0; }
                .vendor-info h5 { margin: 0 0 8px 0; font-size: 1.1rem; font-weight: 700; color: #0f172a; }
                .status-badge-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
                .status-text { font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; gap: 4px; }
                
                .cat-badge { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
                .master-badge { background: #d0300f; color: #ffffff; border-color: #d0300f; }

                /* --- DETAILS GRID --- */
                .details-grid {
                    display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 16px; padding: 20px; background: #ffffff;
                }
                .detail-item { display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; }

                /* --- CARD FOOTER --- */
                .payment-footer {
                    display: flex; justify-content: space-between; align-items: center;
                    padding: 16px 20px; background: #f8fafc; border-top: 1px solid #e2e8f0;
                }
                .price-summary { display: flex; flex-direction: column; gap: 4px; }
                .price-label { font-size: 0.8rem; color: #64748b; font-weight: 600; }
                .advance-amt { font-size: 0.95rem; color: #0f172a; font-weight: 500; }
                .advance-amt strong { font-size: 1.15rem; color: #16a34a; font-weight: 700; }

                /* --- MODALS (PREMIUM & MOBILE RESPONSIVE) --- */
                .modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; animation: fadeIn 0.2s ease-out; }
                .modal-box { background: #ffffff; width: 100%; max-width: 480px; border-radius: 12px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); overflow: hidden; animation: popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column; }
                
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes popIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
                
                .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; flex-shrink: 0; }
                .modal-header h4 { margin: 0; font-size: 1.05rem; font-weight: 700; color: #0f172a; }
                .close-btn { background: none; border: none; color: #64748b; cursor: pointer; display: flex; padding: 4px; border-radius: 6px; transition: 0.2s; }
                .close-btn:hover { background: #e2e8f0; color: #0f172a; }
                
                .modal-scroll { overflow-y: auto; max-height: 60vh; padding: 20px; scrollbar-width: none; -ms-overflow-style: none; }
                .modal-scroll::-webkit-scrollbar { display: none; }
                .modal-footer { padding: 16px 20px; border-top: 1px solid #e2e8f0; background: #ffffff; flex-shrink: 0; }

                /* --- MODAL CONTENTS --- */
                .summary-block { background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px; }
                .vendor-title { font-size: 1.1rem; font-weight: 700; color: #0f172a; margin-bottom: 4px; }
                .booking-ref { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
                .mini-details { display: flex; gap: 12px; font-size: 0.8rem; color: #475569; font-weight: 600; }
                .mini-details span { display: flex; align-items: center; gap: 4px; }

                /* --- INCLUSIONS COLLAPSIBLE --- */
                .inc-wrapper { margin-top: 16px; }
                .inc-details { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; transition: all 0.2s; }
                .inc-summary { display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; cursor: pointer; background: #f8fafc; border-bottom: 1px solid #e2e8f0; list-style: none; }
                .inc-summary::-webkit-details-marker { display: none; }
                .inc-sum-inner { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; font-weight: 700; color: #0f172a; }
                .inc-arrow { font-size: 1rem; line-height: 0.5; color: #64748b; }
                .inc-body { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
                .master-bg { background: #f8fafc; }
                
                .nested-details { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; }
                .nested-summary { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; cursor: pointer; background: #f8fafc; border-bottom: 1px solid #e2e8f0; list-style: none; }
                .nested-summary::-webkit-details-marker { display: none; }
                .nested-sum-inner { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: #0f172a; }
                .marker-line { background: #ea580c; width: 3px; height: 12px; border-radius: 4px; }
                .nested-body { padding: 12px; display: flex; flex-direction: column; gap: 8px; }

                .item-row { display: flex; align-items: center; gap: 10px; }
                .std-pad { padding: 0 4px; }
                .qty-tag { background: #fff7ed; color: #ea580c; border: 1px solid #ffedd5; padding: 3px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; min-width: 35px; text-align: center; }
                .item-name { font-size: 0.85rem; font-weight: 600; color: #334155; }

                /* --- LEDGER --- */
                .ledger-container { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; }
                .ledger-title { margin: 0 0 12px 0; font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
                .ledger-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: #0f172a; font-weight: 600; margin-bottom: 4px; }
                .ledger-subrow { display: flex; justify-content: space-between; font-size: 0.75rem; font-weight: 500; }
                .ledger-total { padding-top: 12px; border-top: 1px dashed #cbd5e1; font-size: 1.05rem; font-weight: 700; }

                .agreement-box { background: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px 16px; border-radius: 8px; }
                .checkbox-label { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; font-size: 0.85rem; color: #334155; font-weight: 500; line-height: 1.4; margin: 0; }
                .checkbox-label input { margin-top: 3px; cursor: pointer; accent-color: #16a34a; width: 16px; height: 16px; }

                /* --- BUTTONS --- */
                .btn-solid { background: #0f172a; color: white; border: none; padding: 12px 20px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 0.95rem; font-weight: 700;}
                .btn-solid:hover:not(:disabled) { background: #d0300f;  }
                .btn-solid:disabled { background: #94a3b8; cursor: not-allowed; opacity: 0.7; }

                /* --- UTILS & TEXT COLORS --- */
                .txt-green { color: #16a34a; } .txt-orange { color: #ea580c; } .txt-slate { color: #64748b; } .txt-blue { color: #2563eb; }
                .mt-sm { margin-top: 8px; } .mt-md { margin-top: 16px; } .mb-md { margin-bottom: 16px; }
                .w-full { width: 100%; } .center { text-align: center; justify-content: center; }
                .cursor-pointer { cursor: pointer; }

                .empty-state { padding: 60px 20px; text-align: center; background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 12px; color: #64748b; }
                .empty-state h3 { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin: 0 0 8px 0; }
                .empty-state p { font-size: 0.9rem; font-weight: 500; margin: 0; }

                /* --- MOBILE FULL-WIDTH BOTTOM SHEET MODAL --- */
                @media (max-width: 768px) {
                    .prem-wrapper { padding: 16px; }
                    .prem-header { flex-direction: column; gap: 12px; }
                    
                    .payment-footer { flex-direction: column; align-items: stretch; gap: 16px; text-align: center; }
                    .btn-solid { width: 100%; }
                    
                    /* Modal becomes bottom sheet */
                    .modal-overlay { align-items: flex-end; padding: 0; }
                    .modal-box { width: 100%; max-width: 100%; border-radius: 20px 20px 0 0; max-height: 90vh; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
                    
                    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
                    
                    .modal-scroll { max-height: calc(90vh - 140px); padding-bottom: 30px; } /* Safe area */
                    .modal-footer { padding: 16px; padding-bottom: env(safe-area-inset-bottom, 16px); }
                }
            `}</style>
        </div>
    );
}
import { useState, useEffect } from 'react';
import { Calendar, MapPin, X, Package } from 'lucide-react';
import { toast } from 'react-hot-toast';
import PackageBuilder from './services/PackageBuilder';
import { getVendorSchema } from '../../data/vendorConfig';

export default function EnquiryModal({ inquiry, onClose, onSuccess, vendorCategory }) {
    // --- LOCAL STATES ---
    const [showRejectForm, setShowRejectForm] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [vendorAgree, setVendorAgree] = useState(false);
    const [showAgreementPopup, setShowAgreementPopup] = useState(false);
    const [showBuilder, setShowBuilder] = useState(false);

    // --- EXACT FIX: RESET STATE EVERY TIME A NEW ENQUIRY IS OPENED ---
    useEffect(() => {
        if (inquiry) {
            setShowRejectForm(false);
            setRejectReason('');
            setVendorAgree(false);
            setShowAgreementPopup(false);
            setShowBuilder(false);
        }
    }, [inquiry?.id]); 

    if (!inquiry) return null;

    // =========================================================================
    // --- EXACT FIX: DEEP JSON PARSER ---
    // Solves the issue where approved custom details disappear from the UI
    // =========================================================================
    let sDetails = inquiry.service_details || {};
    if (typeof sDetails === 'string') {
        try { sDetails = JSON.parse(sDetails); } catch(e) { sDetails = {}; }
    }
    let pkgDetails = sDetails.details || null;
    if (typeof pkgDetails === 'string') {
        try { pkgDetails = JSON.parse(pkgDetails); } catch(e) { pkgDetails = null; }
    }

    // --- PRIVACY MASKING ---
    const maskPhone = (phone) => {
        if (!phone) return 'N/A';
        const str = phone.toString();
        return str.length >= 10 ? str.slice(0, 2) + 'XXXXXX' + str.slice(-2) : 'XXXXXX';
    };

    const maskEmail = (email) => {
        if (!email) return 'N/A';
        const parts = email.split('@');
        if (parts.length !== 2) return email;
        return parts[0].substring(0, 2) + 'XXXX@' + parts[1];
    };

    // --- SECURE DATA ACCESSORS (Now pulling from the parsed sDetails) ---
    const getCustName = () => inquiry.customers?.name || sDetails.customer_name || 'New Customer';
    const getCustPhone = () => inquiry.customers?.phone || sDetails.customer_mobile || '';
    const getCustEmail = () => inquiry.customers?.email || '';
    const getSvcName = () => sDetails.name || 'General Enquiry';
    const getSvcPrice = () => sDetails.price || '';
    const getDates = () => sDetails.event_dates || new Date(inquiry.created_at).toLocaleDateString();
    const getLocation = () => sDetails.location || 'Not Specified';
    const getPincode = () => sDetails.pincode || 'N/A';

    // --- API HANDLER ---
    const handleStatusUpdate = async (status, reason = '', updatedServiceDetails = null) => {
        const toastId = toast.loading(updatedServiceDetails ? "Generating Custom Quote..." : "Updating request...");
        try {
            const payload = { bookingId: inquiry.id, status, rejection_reason: reason };
            
            if (updatedServiceDetails) {
                payload.service_details = updatedServiceDetails;
            }

            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'updateBookingStatus', payload })
            });

            const result = await res.json();
            if (result.success) {
                toast.success(updatedServiceDetails ? `Quote Sent & Approved!` : `Request ${status}!`, { id: toastId });
                if (onSuccess) {
                    onSuccess(inquiry.id, status, reason, updatedServiceDetails);
                }
                onClose();
            } else {
                toast.error("Failed to update", { id: toastId });
            }
        } catch (e) {
            toast.error("Connection Error", { id: toastId });
        }
    };

    return (
        <>
            <div className="modal-overlay" onClick={onClose}>
                <div className="modal-box" onClick={e => e.stopPropagation()}>
                    <div className="modal-head">
                        <h3>{showBuilder ? 'Design Custom Quote' : 'Enquiry Details'}</h3>
                        <button className="close-btn" onClick={onClose}>
                            <X size={20} />
                        </button>
                    </div>
                    
                    {showBuilder ? (
                        <div className="modal-content" style={{ padding: 0, background: '#f8fafc' }}>
                            <div style={{ padding: '16px 24px', background: '#eff6ff', borderBottom: '1px solid #bfdbfe' }}>
                                <p style={{ margin: 0, fontSize: '0.85rem', color: '#3b82f6', fontWeight: '600' }}>
                                    The customer will receive this exact package and pricing to pay their 30% advance.
                                </p>
                            </div>
                            <div style={{ padding: '20px', maxHeight: '65vh', overflowY: 'auto' }}>
                                <PackageBuilder 
                                    schema={getVendorSchema(sDetails.category || vendorCategory)}
                                    onSave={(builtPkg) => {
                                        const updatedDetails = {
                                            ...sDetails,
                                            name: builtPkg.name || 'Custom Built Quote',
                                            price: builtPkg.price,
                                            details: builtPkg 
                                        };
                                        handleStatusUpdate('approved', '', updatedDetails);
                                    }} 
                                    onCancel={() => setShowBuilder(false)} 
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="modal-content">
                            <div className="two-col-layout">
                                {/* --- LEFT COLUMN: Customer & Event Info --- */}
                                <div className="col-left" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    <div className="info-block">
                                        <label>Customer Name</label>
                                        <p className="bold-text">{getCustName()}</p>
                                    </div>
                                    
                                    <div className="info-grid">
                                        <div className="info-block">
                                            <label>Mobile (Masked)</label>
                                            <p className="masked-box">{maskPhone(getCustPhone())}</p>
                                        </div>
                                        <div className="info-block">
                                            <label>Email (Masked)</label>
                                            <p className="masked-box">{maskEmail(getCustEmail())}</p>
                                        </div>
                                    </div>

                                    <div className="divider"></div>
                                    
                                    {/* --- RESTORED: CUSTOMER BUDGET & CATEGORY --- */}
                                    {(sDetails.price_range || sDetails.category) && (
                                        <div className="info-grid" style={{ marginTop: '4px' }}>
                                            <div className="info-block">
                                                <label>Requested Category</label>
                                                <p className="highlight-text" style={{ fontSize: '0.95rem' }}>{sDetails.category || 'N/A'}</p>
                                            </div>
                                            <div className="info-block">
                                                <label>Expected Budget</label>
                                                <p className="highlight-text" style={{ fontSize: '0.95rem' }}>{sDetails.price_range || 'N/A'}</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="info-grid">
                                        <div className="info-block">
                                            <label>Event Date(s)</label>
                                            <p className="flex-text"><Calendar size={14}/> {getDates()}</p>
                                        </div>
                                        <div className="info-block">
                                            <label>Pin Code</label>
                                            <p className="flex-text"><MapPin size={14}/> {getPincode()}</p>
                                        </div>
                                    </div>

                                    <div className="info-block">
                                        <label>Location / Venue</label>
                                        <p className="gray-box">{getLocation()}</p>
                                    </div>

                                    {/* RESTORED: CUSTOM DESCRIPTION BOX */}
                                    {sDetails.description && (
                                        <div className="info-block">
                                            <label style={{ color: '#d0300f' }}>Customer's Custom Requirements</label>
                                            <p className="gray-box" style={{ background: '#fffbeb', border: '1px dashed #fcd34d', color: '#b45309', fontSize: '0.95rem', whiteSpace: 'pre-wrap' }}>
                                                "{sDetails.description}"
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* --- RIGHT COLUMN: Service & Package Breakdown --- */}
                                <div className="col-right" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                                    <div className="info-block">
                                        <label>Service Requested</label>
                                        <p className="highlight-text">
                                            {getSvcName()} 
                                            
                                            {/* --- HIDE PRICE IF PENDING CUSTOM REQUEST (Budget is already shown on left) --- */}
                                            {getSvcPrice() && 
                                             getSvcPrice() !== 'On Request' && 
                                             !(inquiry.status === 'pending' && sDetails.price_range) && 
                                             ` - ${String(getSvcPrice()).includes('₹') ? getSvcPrice() : `₹${parseInt(String(getSvcPrice()).replace(/[^0-9]/g, '') || 0, 10).toLocaleString()}`}`}
                                        </p>
                                        
                                        {/* --- FIXED PACKAGE BREAKDOWN UI --- */}
                                        {(() => {
                                            // Fallback to sDetails for Shortlist Enquiries where the package data is flat
                                            const activeDetails = pkgDetails || sDetails;

                                            // Show breakdown if standard package data or coupon data exists
                                            if (pkgDetails || sDetails.coupon_applied || sDetails.items || (sDetails.price && sDetails.price !== 'On Request' && !sDetails.price_range)) {
                                                const getNum = (v) => parseInt(String(v).replace(/[^0-9]/g, ''), 10) || 0;
                                                const extraQty = parseInt(activeDetails?.extraUnits) || 0;
                                                const addP = getNum(activeDetails?.addon_price);
                                                
                                                // Check for coupon in BOTH nested and flat structures
                                                const isCouponApplied = activeDetails?.coupon_applied === true || sDetails.coupon_applied === true;
                                                const origP = getNum(activeDetails?.original_price) || getNum(sDetails.original_price);
                                                const discountAmt = getNum(activeDetails?.discount_price) || getNum(sDetails.discount_price) || getNum(sDetails.discount_amount);
                                                
                                                // --- MAIN CULPRIT FIX: STRICT MATH OVERRIDE ---
                                                // Shortlist passes gross 'price' instead of deducted finalPrice. 
                                                // We force the true mathematical deduction if a coupon exists.
                                                let baseP = getNum(activeDetails?.price) || getNum(sDetails.price);
                                                let finalP = getNum(activeDetails?.finalPrice) || getNum(sDetails.price);
                                                
                                                if (isCouponApplied && origP > 0) {
                                                    const strictDeducted = origP - discountAmt;
                                                    baseP = strictDeducted;
                                                    finalP = strictDeducted;
                                                }
                                                
                                                const safeItems = Array.isArray(activeDetails?.items) ? activeDetails.items : (Array.isArray(sDetails.items) ? sDetails.items : []);
                                                const rawCats = activeDetails?.categories || activeDetails?.category || sDetails.categories || sDetails.category;
                                                const safeCategoriesArray = Array.isArray(rawCats) ? rawCats : (typeof rawCats === 'string' && rawCats.trim() !== '' ? [rawCats] : []);
                                                const isMaster = safeCategoriesArray.length > 0;
                                                
                                                const displayName = activeDetails?.name || sDetails.name || 'Package Breakdown';

                                                return (
                                                    <div style={{ marginTop: '12px', padding: '14px 16px', background: '#fffbeb', borderRadius: '8px', border: '1px dashed #fcd34d', fontSize: '0.85rem', color: '#b45309' }}>
                                                        <strong style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', borderBottom: '1px dashed #fde68a', paddingBottom: '6px' }}>
                                                            Package & Pricing Breakdown:
                                                        </strong>
                                                        
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                                            <span style={{flex: 1, paddingRight: '10px'}}>
                                                                <strong>Base Package:</strong> {displayName}<br/>
                                                                {activeDetails?.unit_count && <span style={{ fontSize: '0.75rem', opacity: 0.85, display: 'block', marginTop: '2px' }}>Includes base {activeDetails.unit_count} {activeDetails.unit_type || 'Unit'}</span>}
                                                            </span>
                                                            <span style={{fontWeight: '600', whiteSpace: 'nowrap', textAlign: 'right'}}>
                                                                {isCouponApplied ? (
                                                                    <>
                                                                        <span style={{ textDecoration: 'line-through', color: '#b45309', opacity: 0.7, fontSize: '0.8rem', display: 'block' }}>Gross: ₹{origP.toLocaleString()}</span>
                                                                        <span style={{ color: '#16a34a', display: 'block' }}>₹{baseP.toLocaleString()} <br/><span style={{fontSize: '0.7rem', color: '#16a34a'}}>(-₹{discountAmt.toLocaleString()} Coupon)</span></span>
                                                                    </>
                                                                ) : (
                                                                    <span>₹{baseP.toLocaleString()}</span>
                                                                )}
                                                            </span>
                                                        </div>

                                                        {(activeDetails?.description || safeItems.length > 0) && (
                                                            <div style={{ margin: '8px 0', padding: '10px', background: 'rgba(255,255,255,0.6)', borderRadius: '6px' }}>
                                                                {activeDetails?.description && <p style={{ margin: '0 0 8px 0', fontSize: '0.8rem', color: '#92400e', lineHeight: '1.4', fontStyle: 'italic' }}>"{activeDetails.description}"</p>}
                                                                
                                                                {safeItems.length > 0 && (() => {
                                                                    if (isMaster) {
                                                                        const groupedItems = safeItems.reduce((acc, item) => {
                                                                            if (!item || typeof item !== 'object' || !item.category) return acc;
                                                                            const itemCat = String(item.category).toUpperCase();
                                                                            const pkgCats = safeCategoriesArray.map(c => String(c).toUpperCase());
                                                                            if (pkgCats.includes(itemCat)) {
                                                                                if (!acc[itemCat]) acc[itemCat] = [];
                                                                                acc[itemCat].push(item);
                                                                            }
                                                                            return acc;
                                                                        }, {});
                                                                        
                                                                        const groupedEntries = Object.entries(groupedItems);
                                                                        if (groupedEntries.length > 0) {
                                                                            return (
                                                                                <div className="master-categories-list" style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                                                    {groupedEntries.map(([catName, catItems], cIdx) => (
                                                                                        <details key={cIdx} className="master-details" open={cIdx === 0}>
                                                                                            <summary className="master-summary">
                                                                                                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                                                    <span style={{ opacity: 0.6, fontSize: '0.9rem' }}>❖</span> {catName} 
                                                                                                </span>
                                                                                                <span style={{ fontSize: '0.65rem', background: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                                                                                                    {catItems.length} Items
                                                                                                </span>
                                                                                            </summary>
                                                                                            <div className="pkg-items-list">
                                                                                                {catItems.map((it, idx) => {
                                                                                                    const qty = typeof it === 'object' ? (it?.qty || 1) : 1;
                                                                                                    const name = typeof it === 'object' ? (it?.name || it?.title || 'Included Item') : String(it);
                                                                                                    return (
                                                                                                        <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.75rem', color: '#92400e', marginBottom: '4px' }}>
                                                                                                            <span style={{ fontWeight: 'bold' }}>✓</span>
                                                                                                            <span style={{ fontWeight: 700 }}>{qty}</span>
                                                                                                            <span style={{ fontWeight: 500 }}>{name}</span>
                                                                                                        </div>
                                                                                                    )
                                                                                                })}
                                                                                            </div>
                                                                                        </details>
                                                                                    ))}
                                                                                </div>
                                                                            );
                                                                        }
                                                                    }
                                                                    return (
                                                                        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
                                                                            {safeItems.map((it, idx) => {
                                                                                const qty = typeof it === 'object' ? (it?.qty || 1) : 1;
                                                                                const name = typeof it === 'object' ? (it?.name || it?.title || 'Included Item') : String(it);
                                                                                return (
                                                                                    <li key={idx} style={{ fontSize: '0.75rem', display: 'flex', gap: '6px', color: '#92400e' }}>
                                                                                        <span style={{ fontWeight: 'bold' }}>✓</span> {qty} {name}
                                                                                    </li>
                                                                                );
                                                                            })}
                                                                        </ul>
                                                                    );
                                                                })()}
                                                            </div>
                                                        )}
                                                        
                                                        {extraQty > 0 && (
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', marginTop: '10px' }}>
                                                                <span style={{flex: 1, paddingRight: '10px'}}>
                                                                    <strong>Additional Add-on:</strong><br/>
                                                                    <span style={{ fontSize: '0.75rem', opacity: 0.85, display: 'block', marginTop: '2px' }}>{extraQty} Extra {activeDetails?.unit_type || 'Unit'}(s) requested at ₹{addP.toLocaleString()} each.</span>
                                                                </span>
                                                                <span style={{fontWeight: '600', whiteSpace: 'nowrap'}}>+ ₹{(extraQty * addP).toLocaleString()}</span>
                                                            </div>
                                                        )}
                                                        
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px dashed #fde68a', fontWeight: '700', marginTop: '4px', fontSize: '0.95rem' }}>
                                                            <span>Total Final Price:</span>
                                                            <span>₹{finalP.toLocaleString()}</span>
                                                        </div>
                                                    </div>
                                                );
                                            }
                                            
                                            // If no pkgDetails exists, it means the vendor hasn't generated a quote yet
                                            return (
                                                <div style={{ marginTop: '12px', padding: '10px 14px', background: '#f8fafc', borderRadius: '8px', border: '1px dashed #cbd5e1', fontSize: '0.85rem', color: '#64748b' }}>
                                                    <em>Awaiting Vendor Quote Generation</em>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                    
                                    {/* --- BOTTOM ACTIONS PANEL --- */}
                                    <div className="actions-wrapper" style={{ marginTop: 'auto', paddingTop: '20px' }}>
                                        {inquiry.status === 'pending' && (
                                            showRejectForm ? (
                                                <div style={{ padding: '20px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                    <label style={{ fontSize: '0.85rem', fontWeight: '700', color: '#0f172a' }}>Reason for Rejection</label>
                                                    <select 
                                                        value={rejectReason} 
                                                        onChange={(e) => setRejectReason(e.target.value)}
                                                        style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none' }}
                                                    >
                                                        <option value="">-- Choose a reason --</option>
                                                        <option value="Dates not available">Dates not available</option>
                                                        <option value="Fully booked for this season">Fully booked for this season</option>
                                                        <option value="Service out of scope/location">Service out of scope/location</option>
                                                        <option value="Other">Other (Type custom reason)</option>
                                                    </select>
                                                    
                                                    {rejectReason === 'Other' && (
                                                        <textarea 
                                                            placeholder="Write your custom reason here..."
                                                            onChange={(e) => setRejectReason(e.target.value)}
                                                            style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', minHeight: '60px', fontSize: '0.9rem', outline: 'none', marginTop: '8px' }}
                                                        />
                                                    )}
                                                    
                                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                                                        <button className="btn-reject" style={{ background: 'white', color: '#64748b', border: '1px solid #cbd5e1' }} onClick={() => { setShowRejectForm(false); setRejectReason(''); }}>Cancel</button>
                                                        <button className="btn-reject" disabled={!rejectReason} onClick={() => {
                                                            handleStatusUpdate('rejected', rejectReason);
                                                        }}>Confirm Reject</button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <div style={{ padding: '14px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '15px' }}>
                                                        <input 
                                                            type="checkbox" 
                                                            id="vendorAgreement"
                                                            checked={vendorAgree}
                                                            onChange={(e) => setVendorAgree(e.target.checked)}
                                                            style={{ marginTop: '4px', width: '18px', height: '18px', cursor: 'pointer', accentColor: '#2563eb', flexShrink: 0 }}
                                                        />
                                                        <label htmlFor="vendorAgreement" style={{ fontSize: '0.9rem', color: '#334155', lineHeight: '1.4', cursor: 'pointer' }}>
                                                            I legally agree to the <span onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowAgreementPopup(true); }} style={{ color: '#2563eb', fontWeight: '700', textDecoration: 'underline' }}>Service Booking Agreement</span> to fulfill this request if accepted.
                                                        </label>
                                                    </div>

                                                    <div className="modal-footer" style={{ marginTop: '0', paddingTop: '0', borderTop: 'none', background: 'transparent', padding: 0 }}>
                                                        <button className="btn-reject" onClick={() => setShowRejectForm(true)}>
                                                            Reject
                                                        </button>
                                                        
                                                        {(() => {
                                                            const sNameRaw = getSvcName();
                                                            const sName = typeof sNameRaw === 'string' ? sNameRaw.toLowerCase() : '';
                                                            const hasCustomDesc = sDetails.description || sDetails.price_range;
                                                            
                                                            if (sName.includes("custom") || sName.includes("general") || hasCustomDesc) {
                                                                return (
                                                                    <button 
                                                                        className="btn-accept" 
                                                                        style={{ background: '#2563eb', display: 'flex', gap: '8px', alignItems: 'center', opacity: vendorAgree ? 1 : 0.5, cursor: vendorAgree ? 'pointer' : 'not-allowed' }} 
                                                                        disabled={!vendorAgree}
                                                                        onClick={() => setShowBuilder(true)}
                                                                    >
                                                                        <Package size={16}/> Build Quote & Accept
                                                                    </button>
                                                                );
                                                            } else {
                                                                return (
                                                                    <button 
                                                                        className="btn-accept" 
                                                                        style={{ opacity: vendorAgree ? 1 : 0.5, cursor: vendorAgree ? 'pointer' : 'not-allowed' }}
                                                                        disabled={!vendorAgree}
                                                                        onClick={() => handleStatusUpdate('approved')}
                                                                    >
                                                                        Accept Standard Request
                                                                    </button>
                                                                );
                                                            }
                                                        })()}
                                                    </div>
                                                </div>
                                            )
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* --- AGREEMENT READ-ONLY POPUP --- */}
            {showAgreementPopup && (
                <div className="modal-overlay" style={{ zIndex: 1100 }} onClick={() => setShowAgreementPopup(false)}>
                    <div className="modal-box" style={{ maxWidth: '600px', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-head">
                            <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>Service Booking Agreement</h3>
                            <button className="close-btn" onClick={() => setShowAgreementPopup(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-content" style={{ fontSize: '0.95rem', color: '#334155', lineHeight: '1.6', overflowY: 'auto' }}>
                            <p>This binding agreement is between <strong>You (The Vendor)</strong> and <strong>The Customer</strong>.</p>
                            <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '12px', margin: '16px 0' }}>
                                <li><strong>Service Delivery:</strong> You formally agree to reserve your dates and deliver the confirmed package strictly as described upon acceptance.</li>
                                <li><strong>Advance Payouts:</strong> You agree to accept the 30% advance booking amount through the platform's automated ledger.</li>
                                <li><strong>Balance Collection:</strong> You hold the right to collect the remaining 70% balance directly from the customer prior to or on the event date.</li>
                                <li><strong>Vendor Cancellation Penalties:</strong> If you cancel a confirmed booking and fail to deliver the service, you will be subject to strict financial penalties debited directly from your platform wallet.</li>
                            </ul>
                            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: '12px', borderRadius: '8px', color: '#1d4ed8', fontSize: '0.85rem' }}>
                                <strong>Note:</strong> Checking the box acts as your legal digital signature agreeing to these fulfillment terms.
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style jsx>{`
                /* MODAL - FULL WIDTH SCROLLABLE */
                .modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
                .modal-box { background: white; width: 95%; max-width: 950px; border-radius: 16px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); overflow: hidden; animation: slideUp 0.3s ease; display: flex; flex-direction: column; max-height: 90vh; }
                @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

                .modal-head { padding: 20px 24px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; }
                .modal-head h3 { margin: 0; font-size: 1.25rem; color: #0f172a; }
                .close-btn { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 4px; border-radius: 4px; }
                .close-btn:hover { background: #f1f5f9; color: #ef4444; }

                /* --- SCROLLABLE CONTENT WITH HIDDEN SCROLLBAR --- */
                .modal-content { padding: 24px; display: flex; flex-direction: column; overflow-y: auto; scrollbar-width: none; -ms-overflow-style: none; flex: 1; }
                .modal-content::-webkit-scrollbar { display: none; }
                
                /* --- TWO COLUMN LAYOUT --- */
                .two-col-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; height: 100%; }

                /* --- MASTER PACKAGE COLLAPSIBLE --- */
                .master-details { background: rgba(255,255,255,0.6); border: 1px solid #fde68a; border-radius: 8px; overflow: hidden; }
                .master-summary { font-size: 0.8rem; font-weight: 700; color: #92400e; cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: #fef3c7; transition: 0.2s; outline: none; }
                .master-summary:hover { background: #fde68a; }
                .master-summary::-webkit-details-marker { display: none; }
                .pkg-items-list { padding: 10px 12px; border-top: 1px dashed #fde68a; display: flex; flex-direction: column; gap: 4px; }

                .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
                .info-block { display: flex; flex-direction: column; gap: 6px; }
                .info-block label { font-size: 0.8rem; font-weight: 600; color: #64748b; text-transform: uppercase; }
                .info-block p { margin: 0; font-size: 0.95rem; color: #0f172a; }
                
                .bold-text { font-weight: 700; font-size: 1.1rem !important; }
                .highlight-text { font-weight: 700; color: #d0300f !important; }
                .flex-text { display: flex; align-items: center; gap: 6px; }
                .masked-box { font-family: monospace; background: #f1f5f9; padding: 4px 8px; border-radius: 4px; width: fit-content; letter-spacing: 1px; }
                .gray-box { background: #f8fafc; padding: 10px 14px; border-radius: 8px; border: 1px solid #e2e8f0; line-height: 1.5; }
                .divider { height: 1px; background: #f1f5f9; margin: 4px 0; }

                .modal-footer { display: flex; justify-content: flex-end; gap: 12px; }
                .btn-reject, .btn-accept { padding: 12px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; border: none; font-size: 0.95rem; transition: 0.2s; display: flex; align-items: center; gap: 8px; }
                .btn-reject { background: white; border: 1px solid #e2e8f0; color: #64748b; }
                .btn-reject:hover { background: #fef2f2; border-color: #ef4444; color: #ef4444; }
                .btn-accept { background: #0f172a; color: white; }
                .btn-accept:hover { background: #22c55e; }
                .btn-accept:disabled { opacity: 0.5; cursor: not-allowed; background: #94a3b8; }

                /* --- MOBILE RESPONSIVE (1 COLUMN, STACKS TO BOTTOM) --- */
                @media (max-width: 900px) {
                    .two-col-layout { grid-template-columns: 1fr; gap: 24px; }
                    .modal-overlay { padding: 0; align-items: flex-end; }
                    .modal-box { width: 100%; max-width: 100%; border-radius: 16px 16px 0 0; margin-top: auto; }
                    .modal-footer { flex-direction: column; width: 100%; }
                    .btn-reject, .btn-accept { width: 100%; justify-content: center; }
                }
            `}</style>
        </>
    );
}
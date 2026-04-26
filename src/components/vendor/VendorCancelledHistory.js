import { useState, useEffect } from 'react';
import { AlertTriangle, Receipt, Clock, ArrowLeft, Banknote, ShieldCheck, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function VendorCancelledHistory({ vendorId }) {
    const [cancelledBookings, setCancelledBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- NEW: CLAIM MODAL STATES ---
    const [claimModal, setClaimModal] = useState(false);
    const [selectedClaimBooking, setSelectedClaimBooking] = useState(null);
    const [upiId, setUpiId] = useState('');
    const [confirmUpiId, setConfirmUpiId] = useState('');
    const [savedUpi, setSavedUpi] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch saved UPI on mount
    useEffect(() => {
        if (!vendorId) return;
        const fetchProfile = async () => {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'getVendorProfile', payload: { vendorId } })
            });
            const data = await res.json();
            if (data.success && data.profile?.upi_id) setSavedUpi(data.profile.upi_id);
        };
        fetchProfile();
    }, [vendorId]);

    const handleClaimRequest = async () => {
        if (!upiId || upiId !== confirmUpiId) return toast.error("UPI IDs do not match!");
        setIsSubmitting(true);
        const tId = toast.loading("Submitting compensation claim...");
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'submitAdvanceClaim', payload: { bookingId: selectedClaimBooking.id, vendorId, upiId } })
            });
            const data = await res.json();
            if (data.success) {
                toast.success("Claim submitted to Admin!", { id: tId });
                setClaimModal(false);
                window.location.reload(); 
            }
        } catch(e) { toast.error("Failed to submit claim", { id: tId }); }
        setIsSubmitting(false);
    };

    useEffect(() => {
        if (!vendorId) return;
        const fetchHistory = async () => {
            try {
                const res = await fetch('/api/vendor-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getDashboardData', payload: { vendorId } })
                });
                const data = await res.json();
                if (data.success && data.bookings) {
                    setCancelledBookings(data.bookings.filter(b => b.status === 'cancelled'));
                }
            } catch (e) { console.error(e); }
            finally { setLoading(false); }
        };
        fetchHistory();
    }, [vendorId]);

    return (
        <div className="cancelled-wrapper fade-in">
            <div className="header-main">
                <div className="header-left">
                    <h2>Cancellation History</h2>
                    <p>View bookings cancelled by customers and your eligible compensation.</p>
                </div>
                <button className="back-btn" onClick={() => window.location.href = "?tab=bookings"}>
                    <ArrowLeft size={16} /> Back to Active Events
                </button>
            </div>

            {loading ? (
                <div className="loading-state">Loading records...</div>
            ) : cancelledBookings.length === 0 ? (
                <div className="empty-state">
                    <Clock size={32} className="empty-icon" />
                    <p>No cancelled bookings found in your history.</p>
                </div>
            ) : (
                <div className="cancelled-grid">
                    {cancelledBookings.map(b => {
                        // --- FIXED: SAFE JSON PARSING ---
                        let details = b.service_details || {};
                        if (typeof details === 'string') try { details = JSON.parse(details); } catch(e) {}

                        return (
                            <div key={b.id} className="cancel-card">
                                <div className="card-top">
                                    <div>
                                        <h3>{b.customers?.name || 'Customer'}</h3>
                                        <span className="date-text">
                                            Scheduled for: {details.dates || new Date(b.created_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <span className="status-badge">
                                        <AlertTriangle size={14} /> Cancelled
                                    </span>
                                </div>

                                {/* --- NEW: CONDITIONAL RENDER FOR VENDOR VS CUSTOMER CANCEL --- */}
                                {details.cancellation_log ? (
                                    details.cancellation_log.cancelled_by === 'VENDOR' ? (
                                        <div className="receipt-box" style={{ background: '#fef2f2', borderColor: '#fca5a5' }}>
                                            <div className="receipt-header" style={{ color: '#b91c1c' }}>
                                                <AlertTriangle size={16} /> Cancellation Penalty
                                            </div>
                                            <div className="receipt-row" style={{ color: '#991b1b' }}>
                                                <span>Penalty Deducted from Wallet:</span>
                                                <strong>- ₹{details.cancellation_log.vendor_penalty_charged?.toLocaleString()}</strong>
                                            </div>
                                            <p className="receipt-note" style={{ color: '#ef4444', borderTopColor: '#fca5a5' }}>
                                                Customer Compensated on: {new Date(details.cancellation_log.cancelled_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                            </p>
                                        </div>
                                    ) : (() => {
                                        // --- EXISTING CUSTOMER CANCEL (100% PRESERVED) ---
                                        const compAmount = details.cancellation_log.vendor_compensation || 0;
                                        const isSettled = details.advance_claim_paid || details.advance_paid || details.advance_payout_txn_id;
                                        const isRequested = details.advance_claim_requested;

                                        return (
                                            <div className="receipt-box">
                                                <div className="receipt-header">
                                                    <Receipt size={16} /> Compensation Receipt
                                                </div>
                                                <div className="receipt-row">
                                                    <span>Your Eligible Compensation:</span>
                                                    <strong>₹{compAmount.toLocaleString()}</strong>
                                                </div>
                                                <p className="receipt-note">
                                                    Processed on: {new Date(details.cancellation_log.cancelled_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                                </p>

                                                {compAmount > 0 && (
                                                    <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed #fdba74' }}>
                                                        {isSettled ? (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#16a34a', fontSize: '0.85rem', fontWeight: '700', background: '#dcfce7', padding: '10px 12px', borderRadius: '6px' }}>
                                                                <ShieldCheck size={16} /> Settled (Ref: {details.advance_claim_txn || details.advance_claim_txn_id || 'AUTO'})
                                                            </div>
                                                        ) : isRequested ? (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontSize: '0.85rem', fontWeight: '700', background: '#dbeafe', padding: '10px 12px', borderRadius: '6px' }}>
                                                                <Clock size={16} /> Claim Pending Admin Approval
                                                            </div>
                                                        ) : (
                                                            <button 
                                                                onClick={() => {
                                                                    setSelectedClaimBooking(b);
                                                                    if (savedUpi) { setUpiId(savedUpi); setConfirmUpiId(savedUpi); }
                                                                    setClaimModal(true);
                                                                }}
                                                                style={{ width: '100%', background: '#ea580c', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: '0.2s' }}
                                                            >
                                                                <Banknote size={16} /> Request Compensation Payout
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()
                                ) : (
                                    <div className="no-receipt">No financial compensation log available for this event.</div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* --- NEW: CLAIM MODAL --- */}
            {claimModal && selectedClaimBooking && (
                <div className="ui-modal-overlay" onClick={() => setClaimModal(false)}>
                    <div className="ui-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-top">
                            <h4>Request Compensation Payout</h4>
                            <button className="close-btn" onClick={() => setClaimModal(false)}><X size={20}/></button>
                        </div>
                        <div className="modal-body">
                            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '16px' }}>
                                Enter your UPI ID to receive your <strong>₹{selectedClaimBooking.service_details?.cancellation_log?.vendor_compensation?.toLocaleString()}</strong> cancellation compensation.
                            </p>
                            <div className="field">
                                <label>UPI ID</label>
                                <input type="text" placeholder="e.g. 9876543210@ybl" value={upiId} onChange={e => setUpiId(e.target.value)} />
                            </div>
                            <div className="field">
                                <label>Confirm UPI ID</label>
                                <input type="text" placeholder="Re-enter UPI ID" value={confirmUpiId} onChange={e => setConfirmUpiId(e.target.value)} />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-outline" onClick={() => setClaimModal(false)} disabled={isSubmitting}>Cancel</button>
                            <button className="btn-solid" onClick={handleClaimRequest} disabled={isSubmitting}>
                                <Banknote size={16} /> {isSubmitting ? 'Submitting...' : 'Submit Claim'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style jsx>{`
                .cancelled-wrapper { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; font-family: inherit; }
                
                .header-main { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; }
                .header-left h2 { margin: 0 0 4px; color: #0f172a; font-size: 1.4rem; font-weight: 700; }
                .header-left p { margin: 0; font-size: 0.9rem; color: #64748b; }
                
                .back-btn { display: flex; align-items: center; gap: 8px; background: white; border: 1px solid #cbd5e1; padding: 8px 16px; border-radius: 8px; color: #334155; font-weight: 600; cursor: pointer; transition: 0.2s; }
                .back-btn:hover { background: #f1f5f9; color: #0f172a; }

                .loading-state { padding: 40px; text-align: center; color: #64748b; }
                .empty-state { padding: 60px 20px; text-align: center; background: white; border: 1px dashed #cbd5e1; border-radius: 12px; color: #64748b; }
                .empty-icon { margin-bottom: 16px; opacity: 0.5; color: #94a3b8; }

                .cancelled-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
                
                .cancel-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
                .card-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
                .card-top h3 { margin: 0 0 6px; font-size: 1.15rem; color: #0f172a; }
                .date-text { font-size: 0.85rem; color: #64748b; font-weight: 500; }
                
                .status-badge { background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; padding: 6px 12px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; gap: 6px; text-transform: uppercase; }

                .receipt-box { background: #fff7ed; border: 1px solid #fdba74; border-radius: 8px; padding: 16px; }
                .receipt-header { display: flex; align-items: center; gap: 8px; color: #c2410c; font-weight: 700; font-size: 0.85rem; text-transform: uppercase; margin-bottom: 12px; }
                .receipt-row { display: flex; justify-content: space-between; color: #9a3412; font-size: 1rem; font-weight: 600; }
                .receipt-note { margin: 12px 0 0 0; font-size: 0.75rem; color: #ea580c; font-style: italic; border-top: 1px dashed #fdba74; padding-top: 12px; }
                
                .no-receipt { padding: 16px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; text-align: center; color: #64748b; font-size: 0.85rem; }
            `}</style>
        </div>
    );
}
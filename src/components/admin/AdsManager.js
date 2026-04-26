import { useState, useEffect } from 'react';
import { Eye, MousePointerClick, CheckCircle, AlertCircle, PauseCircle, PlayCircle, Image as ImageIcon } from 'lucide-react';

export default function AdsManager() {
    const [ads, setAds] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- SECURELY FETCH ADS VIA ADMIN GATEWAY ---
    const fetchAds = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'getAllVendorAds' })
            });
            const result = await res.json();
            
            if (result.success) {
                setAds(result.ads);
            } else {
                console.error("Failed to load ads:", result.message);
            }
        } catch (error) {
            console.error("Network error fetching ads", error);
        }
        setLoading(false);
    };

    useEffect(() => { fetchAds(); }, []);

    // --- SECURELY UPDATE AD STATUS VIA ADMIN GATEWAY ---
    const handleAction = async (adId, actionType) => {
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'updateAdStatus',
                    payload: { adId, status: actionType }
                })
            });
            const result = await res.json();
            
            if (result.success) {
                // Optionally replace alert with a toast if you have react-hot-toast imported
                alert(`Ad successfully marked as ${actionType}`);
                fetchAds(); // Refresh the list
            } else {
                alert("Error updating ad: " + result.message);
            }
        } catch (error) {
            alert("Error updating ad: " + error.message);
        }
    };

    // --- SHIMMER SKELETON COMPONENT ---
    const SkeletonLoader = () => (
        <div className="skeleton-wrapper">
            {[1, 2, 3, 4].map(i => (
                <div key={i} className="skel-row">
                    <div className="skel-item skel-avatar"></div>
                    <div className="skel-item skel-banner"></div>
                    <div className="skel-col">
                        <div className="skel-item skel-line w-24"></div>
                        <div className="skel-item skel-line w-32 mt-2"></div>
                    </div>
                    <div className="skel-item skel-badge"></div>
                    <div className="skel-item skel-btn"></div>
                </div>
            ))}
        </div>
    );

    return (
        <div className="admin-wrapper">
            <div className="admin-header">
                <div>
                    <h2 className="title">Campaign Management</h2>
                    <p className="subtitle">Review, approve, and monitor vendor advertisements across the platform.</p>
                </div>
            </div>
            
            {loading ? <SkeletonLoader /> : ads.length === 0 ? (
                <div className="empty-state">
                    <ImageIcon size={48} color="#cbd5e1" />
                    <h3>No Campaigns Found</h3>
                    <p>There are currently no ad campaigns submitted by vendors.</p>
                </div>
            ) : (
                <div className="premium-list">
                    {/* Desktop Table Header */}
                    <div className="list-header">
                        <div className="col-vendor">Vendor</div>
                        <div className="col-preview">Ad Preview</div>
                        <div className="col-details">Details & Analytics</div>
                        <div className="col-status">Status</div>
                        <div className="col-actions">Actions</div>
                    </div>

                    <div className="list-body">
                        {ads.map(ad => (
                            <div className="list-row" key={ad.id}>
                                
                                {/* 1. VENDOR */}
                                <div className="col-vendor cell-content">
                                    <span className="mobile-label">Vendor:</span>
                                    <div className="vendor-info">
                                        <div className="vendor-avatar">{ad.vendors?.name?.charAt(0).toUpperCase() || 'V'}</div>
                                        <strong>{ad.vendors?.name || 'Unknown'}</strong>
                                    </div>
                                </div>

                                {/* 2. PREVIEW */}
                                <div className="col-preview cell-content">
                                    <span className="mobile-label">Preview:</span>
                                    <div className="preview-mini">
                                        <img src={ad.image_url} style={{ objectPosition: ad.image_position }} alt="Ad Banner" />
                                    </div>
                                </div>

                                {/* 3. DETAILS & ANALYTICS */}
                                <div className="col-details cell-content">
                                    <span className="mobile-label">Details:</span>
                                    <div className="details-stack">
                                        <div className="pricing-line">
                                            <span className="duration">{ad.duration_days} Days</span> 
                                            <span className="dot">•</span> 
                                            <span className="price">₹{ad.price_paid}</span>
                                        </div>
                                        <div className="analytics-line">
                                            <span className="stat"><Eye size={14} /> {ad.views || 0}</span>
                                            <span className="stat"><MousePointerClick size={14} /> {ad.clicks || 0}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* 4. STATUS */}
                                <div className="col-status cell-content">
                                    <span className="mobile-label">Status:</span>
                                    <span className={`status-badge ${ad.status.toLowerCase()}`}>{ad.status}</span>
                                </div>

                                {/* 5. ACTIONS */}
                                <div className="col-actions cell-content">
                                    <span className="mobile-label">Actions:</span>
                                    <div className="action-btns">
                                        {ad.status === 'PENDING' && (
                                            <>
                                                <button className="btn btn-approve" onClick={() => handleAction(ad.id, 'APPROVED')}>
                                                    <CheckCircle size={16} /> Approve
                                                </button>
                                                <button className="btn btn-reject" onClick={() => handleAction(ad.id, 'CORRECTION')}>
                                                    <AlertCircle size={16} /> Reject
                                                </button>
                                            </>
                                        )}
                                        {ad.status === 'APPROVED' && (
                                            <button className="btn btn-suspend" onClick={() => handleAction(ad.id, 'SUSPENDED')}>
                                                <PauseCircle size={16} /> Suspend
                                            </button>
                                        )}
                                        {ad.status === 'SUSPENDED' && (
                                            <button className="btn btn-resume" onClick={() => handleAction(ad.id, 'APPROVED')}>
                                                <PlayCircle size={16} /> Resume
                                            </button>
                                        )}
                                        {/* If correction requested or rejected, wait for vendor */}
                                        {ad.status === 'CORRECTION' && (
                                            <span className="waiting-text">Awaiting Edit</span>
                                        )}
                                    </div>
                                </div>
                                
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <style jsx>{`
                /* --- PREMIUM BASE --- */
                .admin-wrapper {
                    background: #ffffff;
                    padding: 32px;
                    border-radius: 16px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 10px 30px -10px rgba(0,0,0,0.05);
                    font-family: 'Inter', system-ui, sans-serif;
                    color: #0f172a;
                }

                .admin-header { margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f1f5f9; }
                .title { font-size: 1.5rem; font-weight: 700; margin: 0 0 4px 0; color: #0f172a; letter-spacing: -0.5px; }
                .subtitle { font-size: 0.95rem; color: #64748b; margin: 0; font-weight: 500; }

                /* --- EMPTY STATE --- */
                .empty-state { text-align: center; padding: 60px 20px; background: #f8fafc; border: 2px dashed #e2e8f0; border-radius: 12px; }
                .empty-state h3 { font-size: 1.1rem; color: #0f172a; margin: 12px 0 8px; font-weight: 700; }
                .empty-state p { font-size: 0.9rem; color: #64748b; margin: 0; }

                /* --- SKELETON LOADER --- */
                .skeleton-wrapper { display: flex; flex-direction: column; gap: 12px; }
                .skel-row { display: flex; align-items: center; gap: 20px; padding: 16px; border: 1px solid #f1f5f9; border-radius: 12px; }
                .skel-item { 
                    background: #f1f5f9; 
                    background-image: linear-gradient(90deg, #f1f5f9 0px, #e2e8f0 40px, #f1f5f9 80px);
                    background-size: 200% 100%;
                    animation: shimmer 1.5s infinite linear;
                    border-radius: 8px;
                }
                @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
                
                .skel-avatar { width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0; }
                .skel-banner { width: 160px; height: 30px; flex-shrink: 0; }
                .skel-col { flex: 1; display: flex; flex-direction: column; }
                .skel-line { height: 12px; }
                .skel-badge { width: 80px; height: 24px; border-radius: 20px; }
                .skel-btn { width: 100px; height: 36px; }
                .w-24 { width: 6rem; } .w-32 { width: 8rem; } .mt-2 { margin-top: 8px; }

                /* --- PREMIUM LIST GRID --- */
                .premium-list { border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
                .list-header { 
                    display: flex; background: #f8fafc; border-bottom: 1px solid #e2e8f0;
                    padding: 12px 20px; font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;
                }
                .list-body { display: flex; flex-direction: column; }
                .list-row { 
                    display: flex; align-items: center; padding: 16px 20px; border-bottom: 1px solid #f1f5f9;
                    background: #ffffff; transition: background 0.2s;
                }
                .list-row:last-child { border-bottom: none; }
                .list-row:hover { background: #f8fafc; }

                /* Columns Layout */
                .col-vendor { flex: 1.5; min-width: 150px; }
                .col-preview { flex: 2; min-width: 180px; }
                .col-details { flex: 1.5; min-width: 150px; }
                .col-status { flex: 1; min-width: 120px; }
                .col-actions { flex: 1.5; min-width: 180px; display: flex; justify-content: flex-end; }
                
                .mobile-label { display: none; font-size: 0.75rem; color: #64748b; font-weight: 700; text-transform: uppercase; margin-bottom: 4px; }

                /* --- ROW CONTENTS --- */
                .vendor-info { display: flex; align-items: center; gap: 10px; }
                .vendor-avatar { width: 32px; height: 32px; border-radius: 8px; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.9rem; flex-shrink: 0; }
                .vendor-info strong { font-size: 0.95rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

                .preview-mini { width: 160px; height: 20px; overflow: hidden; border-radius: 4px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0,0,0,0.05); background: #f1f5f9; }
                .preview-mini img { width: 100%; height: 100%; object-fit: cover; display: block; }

                .details-stack { display: flex; flex-direction: column; gap: 4px; }
                .pricing-line { font-size: 0.9rem; font-weight: 600; color: #0f172a; }
                .pricing-line .duration { color: #475569; }
                .pricing-line .dot { color: #cbd5e1; margin: 0 6px; }
                .analytics-line { display: flex; gap: 12px; font-size: 0.8rem; font-weight: 600; color: #64748b; }
                .stat { display: flex; align-items: center; gap: 4px; }

                /* --- BADGES --- */
                .status-badge { display: inline-flex; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
                .status-badge.pending { background: #fef9c3; color: #854d0e; border: 1px solid #fde047; }
                .status-badge.approved { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
                .status-badge.correction { background: #fee2e2; color: #9f1239; border: 1px solid #fecaca; }
                .status-badge.suspended { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }

                /* --- BUTTONS --- */
                .action-btns { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
                .btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem; transition: 0.2s; }
                .btn:active { transform: scale(0.97); }
                
                .btn-approve { background: #16a34a; color: white; box-shadow: 0 2px 4px rgba(22, 163, 74, 0.2); }
                .btn-approve:hover { background: #15803d; }
                
                .btn-reject { background: #fff1f2; color: #e11d48; border: 1px solid #fecdd3; }
                .btn-reject:hover { background: #ffe4e6; }
                
                .btn-suspend { background: #f1f5f9; color: #0f172a; border: 1px solid #e2e8f0; }
                .btn-suspend:hover { background: #e2e8f0; }
                
                .btn-resume { background: #0f172a; color: white; }
                .btn-resume:hover { background: #334155; }

                .waiting-text { font-size: 0.8rem; font-weight: 600; color: #94a3b8; font-style: italic; padding: 6px 0; }

                /* ========================================================= */
                /* MOBILE RESPONSIVE (CARD STACK UI)                         */
                /* ========================================================= */
                @media (max-width: 900px) {
                    .admin-wrapper { padding: 20px 16px; border-radius: 12px; }
                    .title { font-size: 1.3rem; }
                    
                    .list-header { display: none; /* Hide table header on mobile */ }
                    .premium-list { background: transparent; border: none; }
                    .list-body { gap: 16px; }
                    
                    .list-row { 
                        flex-direction: column; align-items: flex-start; padding: 16px; 
                        border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.02);
                        gap: 12px;
                    }
                    
                    .cell-content { width: 100%; display: flex; flex-direction: column; align-items: flex-start; }
                    .mobile-label { display: block; } /* Show labels on mobile */
                    
                    .col-vendor, .col-preview, .col-details, .col-status, .col-actions { 
                        flex: none; min-width: 0; 
                    }
                    
                    .preview-mini { width: 100%; height: 30px; } /* Wider preview on mobile */
                    
                    .col-actions { margin-top: 8px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
                    .action-btns { justify-content: flex-start; width: 100%; }
                    .btn { flex: 1; justify-content: center; padding: 10px; } /* Full width buttons */

                    .skel-row { flex-direction: column; align-items: stretch; gap: 12px; }
                    .skel-banner { width: 100%; }
                }
            `}</style>
        </div>
    );
}
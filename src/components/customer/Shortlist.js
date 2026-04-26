import { useState } from 'react';
import { MapPin, Trash2, Banknote, Package, Tag, X } from 'lucide-react';
import { useRouter } from 'next/router';
import VendorPackages from '../vendor-profile/VendorPackages';

export default function VendorShortlistCard({ item, vendor, onRemove, onInitiateEnquiry }) {
    const router = useRouter();
    const [showPackageModal, setShowPackageModal] = useState(false);
    
    // BULLETPROOF: Accepts either 'item' or 'vendor' depending on what the parent page passes
    const dataItem = item || vendor;
    if (!dataItem) return null;

    const vData = dataItem.vendors || {};
    
    // SAFELY parse the exact package data with strict null fallbacks
    let sData = dataItem.service_data || {};
    if (typeof sData === 'string') {
        try { 
            sData = JSON.parse(sData) || {}; 
        } catch (e) {
            sData = {};
        }
    }
    const pd = sData?.details || null;

    const vName = vData?.name || 'Vendor Profile';
    const vLocation = vData?.location || 'Location upon request';
    
    // Explicitly extract the shortlisted package name and price
    const pkgName = sData?.name || 'General Enquiry';
    const pkgPrice = sData?.price || vData?.price_range || 'On Request';

    return (
        <div className="card-container fade-in">
            {/* Header Area: Badges & Actions */}
            <div className="card-header">
                <div className="premium-badge-wrapper">
                    {(() => {
                        const isMasterPkg = sData?.is_master_package || pd?.is_master_package || pd?.master_package_id || (Array.isArray(sData?.categories) && sData.categories.length > 0) || (Array.isArray(pd?.categories) && pd?.categories?.length > 0);

                        if (isMasterPkg) {
                            return <span className="category-badge master-badge"> MASTER PACKAGE</span>;
                        } else if (pd?.category) {
                            return <span className="category-badge standard-badge"> {String(pd.category).replace(/[\[\]"'}{]/g, '').trim()}</span>;
                        } else if (vData?.category) {
                            let rawCats = Array.isArray(vData.category) ? vData.category : (typeof vData.category === 'string' ? vData.category.split(',') : []);
                            const cat = String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim();
                            return <span className="category-badge standard-badge"> {cat}</span>;
                        }
                        return null;
                    })()}
                </div>
                <button className="btn-icon-clear remove-btn" onClick={() => onRemove(dataItem.id)} title="Remove from Shortlist">
                    <Trash2 size={18} color="#dc2626" strokeWidth={2.5}/>
                </button>
            </div>

            {/* Body Area: Package & Vendor Details */}
            <div className="card-body">
                <div className="pkg-info-box">
                    <span className="pkg-label">SELECTED PACKAGE</span>
                    <div className="pkg-title-row">
                        
                        <h3 className="pkg-name" title={pkgName}>{pkgName}</h3>
                    </div>
                </div>
                
                <div className="vendor-info">
                    <span className="vendor-name-title">By <strong>{vName}</strong></span>
                    
                </div>
            </div>

            {/* Footer / Action */}
            <div className="card-footer">
                <div className="final-ledger-price">
                    
                    {String(pkgPrice).includes('₹') ? pkgPrice : `₹${parseInt(pkgPrice).toLocaleString()}`}
                </div>
                <button className="btn-premium-solid-small" onClick={() => setShowPackageModal(true)}>
                    Review & Initiate
                </button>
            </div>

            {/* --- NEW: VENDOR PACKAGES OVERLAY --- */}
            {showPackageModal && (
                <div className="package-modal-overlay" onClick={() => setShowPackageModal(false)}>
                    <div className="package-modal-content" onClick={e => e.stopPropagation()}>
                        
                        {/* SLEEK FLOATING CLOSE BUTTON */}
                        <button className="close-btn-floating" onClick={() => setShowPackageModal(false)}>
                            <X size={20}/>
                        </button>
                        
                        <VendorPackages 
                            packages={[pd || sData]} 
                            activeCategoryTab="All" 
                            hideShortlistButton={true}
                            onOpenEnquiry={(pkgToPass, finalPrice, extraQty, unitLabel) => {
                                // Instantly update the payload with freshly applied coupons/quantities
                                const updatedItem = { ...dataItem };
                                let updatedSData = { ...sData, price: finalPrice, details: pkgToPass };
                                updatedItem.service_data = JSON.stringify(updatedSData);
                                
                                setShowPackageModal(false);
                                onInitiateEnquiry(updatedItem); // Passes updated price to EnquiryModal!
                            }}
                        />
                    </div>
                </div>
            )}

            <style jsx>{`
                .card-container { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.03); transition: transform 0.2s ease, border-color 0.2s ease; font-family: 'Inter', system-ui, sans-serif; display: flex; flex-direction: column; height: 100%; }
                .card-container:hover { border-color: #cbd5e1;  }
                .fade-in { animation: fadeIn 0.3s ease; }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

                .card-header { padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #f1f5f9; }
                
                .remove-btn { background: #fef2f2; border-radius: 8px; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border: 1px solid #fecaca; cursor: pointer; transition: 0.2s; }
                .remove-btn:hover { background: #fee2e2; transform: scale(1.05); }

                /* BADGES */
                .premium-badge-wrapper { display: flex; gap: 6px; }
                .category-badge { display: flex; align-items: center; font-size: 0.7rem; font-weight: 700; padding: 4px 12px; border-radius: 8px; border: 1px solid; text-transform: uppercase; letter-spacing: 0.5px; }
                .master-badge { background: #d0300f; color: #ffffff; border-color: #fde68a; }
                .standard-badge { background: #475569; color: #ffffff; border-color: #e2e8f0; }

                /* BODY */
                .card-body { padding: 20px; flex: 1; display: flex; flex-direction: column; gap: 20px; }
                
                .pkg-info-box { display: flex; flex-direction: column; gap: 8px; }
                .pkg-label { font-size: 0.7rem; font-weight: 700; color: #d0300f; letter-spacing: 1px; }
                .pkg-title-row { display: flex; align-items: flex-start; gap: 10px; }
                .pkg-name { margin: 0; font-size: 1.25rem; font-weight: 700; color: #0f172a; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
                .flex-shrink-0 { flex-shrink: 0; margin-top: 2px; }
                
                .vendor-info { display: flex; flex-direction: column; gap: 6px; padding-top: 16px; border-top: 1px dashed #e2e8f0; background: #f8fafc; padding: 12px 16px; border-radius: 8px; }
                .vendor-name-title { font-size: 0.9rem; color: #475569; }
                .vendor-name-title strong { color: #0f172a; font-weight: 700; }
                .loc-row { display: flex; align-items: center; gap: 6px; }
                .loc-text { font-size: 0.85rem; color: #64748b; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; overflow: hidden; }

                /* FOOTER */
                .card-footer { padding: 16px 20px; border-top: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; gap: 16px; background: #ffffff; }
                .final-ledger-price { font-size: 1.15rem; font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 8px; }
                .btn-premium-solid-small { background: #0f172a; color: #ffffff; padding: 12px 20px; border-radius: 8px; font-weight: 700; font-size: 0.9rem; border: none; cursor: pointer; transition: 0.2s; white-space: nowrap; }
                .btn-premium-solid-small:hover { background: #d0300f; }

                /* --- PACKAGE MODAL STYLES --- */
                .package-modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
                .package-modal-content { position: relative; width: 100%; max-width: 800px; animation: zoomIn 0.2s ease; }
                
                .close-btn-floating { position: absolute; top: 16px; right: 16px; z-index: 50; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 8px; border-radius: 50%; color: #64748b; cursor: pointer; display: flex; align-items: center; transition: 0.2s; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
                .close-btn-floating:hover { background: #fee2e2; color: #ef4444; border-color: #fecaca; }
                
                /* Strip wrapper margin and make inner Package Component Scrollable natively */
                :global(.package-modal-content .package-main-card) { margin: 0 !important; max-height: 90vh; overflow-y: auto; scrollbar-width: none; -ms-overflow-style: none; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25) !important; }
                :global(.package-modal-content .package-main-card::-webkit-scrollbar) { display: none; }

                @keyframes zoomIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
                
                @media (max-width: 900px) {
                    .card-footer { flex-direction: column; align-items: stretch; }
                    .final-ledger-price { justify-content: center; margin-bottom: 8px; }
                    
                    /* EXACT EnquiryModal Mobile Match */
                    .package-modal-overlay { padding: 10px; align-items: flex-end; }
                    .package-modal-content { max-height: 85vh; width: 100%; }
                    :global(.package-modal-content .package-main-card) { border-radius: 20px 20px 0 0 !important; max-height: 85vh !important; }
                    .close-btn-floating { top: 16px; right: 16px; }
                }
            `}</style>
        </div>
    );
}
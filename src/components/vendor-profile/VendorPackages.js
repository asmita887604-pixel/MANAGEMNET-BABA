import { useState } from 'react';
import { Package, ShieldCheck, Ticket, Plus, Minus, Target } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function VendorPackages({ packages, activeCategoryTab, onAddToShortlist, onOpenEnquiry, hideShortlistButton }) {
    // SCOPED STATE: Preserved for coupon/quantity interactions
    const [extraUnits, setExtraUnits] = useState({});
    const [couponInputs, setCouponInputs] = useState({});
    const [appliedCoupons, setAppliedCoupons] = useState({});

    const filteredPackages = packages; // Receives pre-filtered list from [slug].js

    return (
        <div className="section-card package-main-card">
            
            <div className="package-header-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Package size={24} color="#d0300f" />
                    <h3 style={{ margin: 0, padding: 0 }}>OUR PACKAGES</h3>
                </div>
                {activeCategoryTab !== 'All' && (
                    <div className="category-indicator">
                        
                        <span>{activeCategoryTab}</span>
                    </div>
                )}
            </div>
            
            <div className="packages-grid">
                {filteredPackages.length > 0 ? filteredPackages.map((pkg, i) => {
                    const extraQty = extraUnits[i] || 0;
                    const originalBasePrice = Number(pkg.price) || 0;
                    
                    const hasValidCoupon = Boolean(pkg.coupon_code && pkg.coupon_code.trim() !== '' && pkg.discount_price);
                    const isCouponApplied = hasValidCoupon && appliedCoupons[i] === pkg.coupon_code;
                    const discountAmt = Number(pkg.discount_price) || 0;
                    
                    const basePrice = isCouponApplied ? Math.max(0, originalBasePrice - discountAmt) : originalBasePrice;
                    const addonPrice = Number(pkg.addon_price) || 0;
                    const finalPkgPrice = basePrice + (extraQty * addonPrice);
                    const unitLabel = pkg.unit_type ? pkg.unit_type.replace(/s$/, '') : 'Unit';
                    
                    const pkgToPass = { ...pkg, coupon_applied: isCouponApplied, original_price: originalBasePrice };

                    return (
                        <div key={i} className="pkg-card">
                            <div className="pkg-head">
                                <div className="pkg-title">
                                    <h4>{pkg.name}</h4>
                                    {/* --- FIXED: Clean "MASTER PACKAGE" Label --- */}
                                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                                        {pkg.categories && pkg.categories.length > 0 ? (
                                            <span className="cat-badge" style={{ background: '#0f172a', color: 'white', borderColor: '#0f172a', letterSpacing: '0.5px' }}>
                                                MASTER PACKAGE
                                            </span>
                                        ) : (
                                            pkg.category && <span className="cat-badge">{pkg.category}</span>
                                        )}
                                    </div>
                                </div>
                                <div className="pkg-price-col">
                                    {isCouponApplied ? (
                                        <div className="pkg-price">
                                            <span className="strike-price">₹{originalBasePrice.toLocaleString()}</span>
                                            <span className="active-price">₹{finalPkgPrice.toLocaleString()}</span>
                                        </div>
                                    ) : (
                                        <span className="pkg-price">₹{finalPkgPrice.toLocaleString()}</span>
                                    )}
                                    <span className="unit">Base: {pkg.unit_count || '1'} {pkg.unit_type || 'Pkg'}</span>
                                    <span className="gst-label">Inc. 18% GST</span>
                                </div>
                            </div>
                            
                            {pkg.description && <p className="pkg-desc">{pkg.description}</p>}
                            
                            <div className="pkg-items" style={{ padding: '0', background: 'transparent', border: 'none', gap: '0' }}>
                                {/* --- FIXED: Image-Matched Deliverables UI --- */}
                                {pkg.categories && pkg.categories.length > 1 ? (
                                    pkg.categories.map((cat, catIndex) => {
                                        const catItems = pkg.items?.filter(i => i.category === cat) || [];
                                        if (catItems.length === 0) return null;
                                        return (
                                            <details key={cat} open={catIndex === 0} style={{ marginBottom: '12px', background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                                                <summary style={{ listStyle: 'none', fontSize: '0.8rem', color: '#0f172a', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', letterSpacing: '0.5px', cursor: 'pointer', userSelect: 'none', fontWeight: '700', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ background: '#d0300f', width: '4px', height: '14px', borderRadius: '4px' }}></span>
                                                        {cat} 
                                                    </div>
                                                    <span style={{ fontSize: '1.2rem', lineHeight: '0.5', color: '#64748b' }}>▾</span>
                                                </summary>
                                                <div style={{ padding: '16px', background: 'white', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                    {catItems.map((item, idx) => (
                                                        <div key={idx} className="pkg-item-row" style={{ display: 'flex', alignItems: 'center', gap: '12px', border: 'none', padding: '0', background: 'transparent' }}>
                                                            {/* EXACT IMAGE MATCH UNIT BOX */}
                                                            <span style={{ background: '#fff1f2', color: '#d0300f', border: '1px solid #ffe4e6', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: '700', minWidth: '45px', textAlign: 'center', display: 'inline-block' }}>
                                                                {item.qty} 
                                                            </span>
                                                            <span className="name" style={{ fontWeight: '500', color: '#334155', fontSize: '0.95rem' }}>{item.name}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </details>
                                        );
                                    })
                                ) : (
                                    <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {pkg.items?.map((item, idx) => (
                                            <div key={idx} className="pkg-item-row" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                {/* EXACT IMAGE MATCH UNIT BOX */}
                                                <span style={{ background: '#fff1f2', color: '#d0300f', border: '1px solid #ffe4e6', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: '700', minWidth: '45px', textAlign: 'center', display: 'inline-block' }}>
                                                    {item.qty} 
                                                </span>
                                                <span className="name" style={{ fontWeight: '500', color: '#334155', fontSize: '0.95rem' }}>{item.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {addonPrice > 0 && (
                                <div className="addon-section">
                                    <div className="addon-info">
                                        <span className="addon-title">Extra ?</span>
                                        <span className="addon-cost">+₹{addonPrice.toLocaleString()} / {unitLabel}</span>
                                    </div>
                                    <div className="qty-ctrl">
                                        <button onClick={() => setExtraUnits(prev => ({...prev, [i]: Math.max(0, (prev[i] || 0) - 1)}))}><Minus size={16} strokeWidth={2.5}/></button>
                                        <span className="qty-num">{extraQty}</span>
                                        <button onClick={() => setExtraUnits(prev => ({...prev, [i]: (prev[i] || 0) + 1}))}><Plus size={16} strokeWidth={2.5}/></button>
                                    </div>
                                </div>
                            )}

                            {hasValidCoupon && !isCouponApplied && (
                                <div className="coupon-box">
                                    <div className="cpn-lbl"><Ticket size={16}/> Valid Coupon Available!</div>
                                    <div className="cpn-input-wrap">
                                        <input 
                                            type="text" 
                                            placeholder="ENTER CODE (E.G. SAVE1)" 
                                            value={couponInputs[i] || ''}
                                            onChange={(e) => setCouponInputs(prev => ({...prev, [i]: e.target.value.toUpperCase().replace(/\s/g, '')}))}
                                        />
                                        <button onClick={() => {
                                                if(couponInputs[i] === pkg.coupon_code) {
                                                    setAppliedCoupons(prev => ({...prev, [i]: pkg.coupon_code}));
                                                    toast.success("Coupon Applied Successfully!");
                                                } else toast.error("Invalid Coupon Code");
                                            }}>
                                            Apply
                                        </button>
                                    </div>
                                </div>
                            )}
                            
                            {isCouponApplied && (
                                <div className="coupon-success">
                                    <span><ShieldCheck size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: '6px' }}/> '{pkg.coupon_code}' Applied Successfully!</span>
                                    <button onClick={() => setAppliedCoupons(prev => ({...prev, [i]: null}))}>Remove</button>
                                </div>
                            )}

                           <div className="pkg-actions">
                                {/* --- HIDDEN ONLY IF VIEWING FROM SHORTLIST PAGE --- */}
                                {!hideShortlistButton && (
                                    <button className="pkg-book-btn secondary" onClick={() => onAddToShortlist(pkgToPass, finalPkgPrice, extraQty, unitLabel)}>
                                        Add to Shortlist
                                    </button>
                                )}
                                <button className="pkg-book-btn primary" onClick={() => onOpenEnquiry(pkgToPass, finalPkgPrice, extraQty, unitLabel)}>
                                    Send Enquiry
                                </button>
                            </div>
                        </div>
                    );
                }) : <p className="no-pkg-text">No packages listed under '{activeCategoryTab}'. Request a custom quote using the main enquiry button.</p>}
            </div>

            <style jsx>{`
                /* MAIN CARD CONTAINER */
                .section-card { background: white; border-radius: 10px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; border: 1px solid #e2e8f0; }
                .package-header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; border-bottom: 1px solid #f1f5f9; padding-bottom: 20px; }
                .package-header-row h3 { font-size: 1.35rem; color: #0f172a; font-weight: 700; margin: 0; }
                .category-indicator { display: flex; align-items: center; gap: 6px; font-size: 0.8rem; font-weight: 700; color: #ffffff; background: #d0300f; padding: 6px 14px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px; }

                /* PACKAGE GRID & CARD */
                .packages-grid { display: grid; grid-template-columns: 1fr; gap: 24px; }
                .pkg-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px; background: white; transition: all 0.2s; position: relative; }
                .pkg-card:hover { border-color: #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.04); }
                
                /* HEADER SECTION INSIDE CARD */
                .pkg-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
                .pkg-title { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
                .pkg-title h4 { margin: 0; font-size: 1.25rem; color: #0f172a; font-weight: 700; }
                .cat-badge { font-size: 0.7rem; background: #f1f5f9; color: #64748b; padding: 4px 12px; border-radius: 16px; font-weight: 600; text-transform: uppercase; border: 1px solid #e2e8f0; }
                
                .pkg-price-col { text-align: right; }
                .pkg-price { font-size: 1.4rem; font-weight: 700; color: #0f172a; display: block; }
                .strike-price { text-decoration: line-through; color: #94a3b8; font-size: 1rem; margin-right: 8px; font-weight: 600; }
                .active-price { color: #0f172a; }
                .unit { display: block; font-size: 0.85rem; color: #64748b; font-weight: 500; margin-top: 4px; }
                .gst-label { display: block; font-size: 0.75rem; color: #16a34a; font-weight: 700; text-transform: uppercase; margin-top: 6px; }

                .pkg-desc { font-size: 0.95rem; color: #475569; margin: 0 0 16px; line-height: 1.6; }
                
                /* PACKAGE ITEMS BOX */
                .pkg-items { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; }
                .pkg-item-row { display: flex; align-items: flex-start; gap: 10px; font-size: 0.95rem; color: #334155; }
                .check-icon { color: #475569; flex-shrink: 0; margin-top: 2px; }
                .qty { color: #0f172a; font-weight: 700; }
                .name { color: #475569; }

                /* ADDON BOX */
                .addon-section { display: flex; justify-content: space-between; align-items: center; background: #fffdf5; padding: 16px; border-radius: 10px; border: 1px dashed #fde047; margin-bottom: 24px; }
                .addon-info { display: flex; flex-direction: column; gap: 4px; }
                .addon-title { font-size: 0.95rem; font-weight: 700; color: #b45309; }
                .addon-cost { font-size: 0.85rem; color: #d97706; font-weight: 600; }
                
                .qty-ctrl { display: flex; align-items: center; background: white; border: 1px solid #fde047; border-radius: 6px; overflow: hidden; }
                .qty-ctrl button { background: #fef3c7; border: none; width: 36px; height: 36px; color: #b45309; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
                .qty-ctrl button:hover { background: #fde68a; color: #92400e; }
                .qty-num { width: 40px; text-align: center; font-size: 1rem; font-weight: 700; color: #0f172a; }

                /* COUPON BOX */
                .coupon-box { background: #f0f9ff; padding: 16px; border-radius: 10px; border: 1px dashed #7dd3fc; margin-bottom: 24px; display: flex; flex-direction: column; gap: 12px; }
                .cpn-lbl { font-size: 0.85rem; font-weight: 700; color: #0284c7; display: flex; align-items: center; gap: 6px; }
                .cpn-input-wrap { display: flex; gap: 8px; }
                .coupon-box input { flex: 1; padding: 10px 14px; border: 1px solid #bae6fd; border-radius: 8px; font-size: 0.9rem; outline: none; text-transform: uppercase; font-weight: 600; color: #0f172a; }
                .coupon-box input::placeholder { color: #94a3b8; font-weight: 500; }
                .coupon-box button { background: #0284c7; color: white; border: none; padding: 0 24px; border-radius: 8px; font-size: 0.9rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
                .coupon-box button:hover { background: #0369a1; }
                
                .coupon-success { background: #f0fdf4; padding: 14px 16px; border-radius: 10px; border: 1px solid #bbf7d0; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem; color: #15803d; font-weight: 700; }
                .coupon-success button { background: none; border: none; color: #15803d; cursor: pointer; text-decoration: underline; font-weight: 700; }

                /* BUTTON ACTIONS (STACKED) */
                .pkg-actions { display: flex; flex-direction: column; gap: 12px; }
                .pkg-book-btn { width: 100%; padding: 14px; border-radius: 8px; font-weight: 700; cursor: pointer; transition: all 0.2s; text-align: center; border: none; font-size: 1rem; }
                .pkg-book-btn.secondary { background: white; border: 1px solid #cbd5e1; color: #334155; }
                .pkg-book-btn.secondary:hover { background: #f8fafc; border-color: #94a3b8; }
                .pkg-book-btn.primary { background: #d0300f; color: white; }
                .pkg-book-btn.primary:hover { background: #b91c1c; }
                
                .no-pkg-text { color: #64748b; font-style: italic; background: #f8fafc; padding: 24px; border-radius: 8px; border: 1px solid #e2e8f0; text-align: center; }
                
                /* EXTREMELY MOBILE OPTIMIZED (LESS PADDING, SMALLER FONTS) */
                @media (max-width: 900px) {
                    .section-card { padding: 20px 16px; }
                    .package-header-row { margin-bottom: 16px; padding-bottom: 16px; }
                    .package-header-row h3 { font-size: 1.15rem; }
                    
                    .pkg-card { padding: 16px; }
                    
                    .pkg-title h4 { font-size: 1.1rem; }
                    .pkg-price { font-size: 1.15rem; }
                    .pkg-desc { font-size: 0.85rem; margin-bottom: 12px; }
                    
                    .pkg-items { padding: 12px 16px; gap: 10px; margin-bottom: 16px; }
                    .pkg-item-row { font-size: 0.85rem; }
                    
                    .addon-section { padding: 12px; margin-bottom: 16px; }
                    .addon-title { font-size: 0.85rem; }
                    .addon-cost { font-size: 0.8rem; }
                    .qty-ctrl button { width: 32px; height: 32px; }
                    .qty-num { width: 36px; font-size: 0.95rem; }
                    
                    .coupon-box { padding: 12px; margin-bottom: 16px; }
                    .cpn-input-wrap { flex-direction: column; }
                    .coupon-box input { padding: 12px; font-size: 0.85rem; }
                    .coupon-box button { padding: 12px; font-size: 0.85rem; width: 100%; }
                    
                    .pkg-actions { gap: 10px; }
                    .pkg-book-btn { padding: 12px; font-size: 0.95rem; }
                }
            `}</style>
        </div>
    );
}
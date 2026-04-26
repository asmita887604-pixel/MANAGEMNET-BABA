import { useState } from 'react';
import { Package, ShieldCheck, Ticket, Plus, Minus } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function VendorPackages({ packages, onOpenEnquiry }) {
    const [extraUnits, setExtraUnits] = useState({});
    const [couponInputs, setCouponInputs] = useState({});
    const [appliedCoupons, setAppliedCoupons] = useState({});

    return (
        <div className="packages-grid">
            {packages.map((pkg, i) => {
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
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                                    {pkg.categories && pkg.categories.length > 0 ? (
                                        <span className="cat-badge-master">MASTER PACKAGE</span>
                                    ) : (
                                        pkg.category && <span className="cat-badge">{pkg.category}</span>
                                    )}
                                </div>
                            </div>
                            <div className="pkg-price-col">
                                <div className="pkg-price">
                                    {isCouponApplied && <span className="strike-price">₹{originalBasePrice.toLocaleString()}</span>}
                                    <span className="active-price">₹{finalPkgPrice.toLocaleString()}</span>
                                </div>
                                <span className="unit">Base: {pkg.unit_count || '1'} {pkg.unit_type || 'Pkg'}</span>
                            </div>
                        </div>

                        <div className="pkg-items-box">
                            {pkg.items?.map((item, idx) => (
                                <div key={idx} className="pkg-item-row">
                                    <span className="qty-tag">{item.qty}</span>
                                    <span className="item-name">{item.name}</span>
                                </div>
                            ))}
                        </div>

                        {addonPrice > 0 && (
                            <div className="addon-section">
                                <div className="addon-info">
                                    <span className="addon-title">Extra {unitLabel}s?</span>
                                    <span className="addon-cost">+₹{addonPrice.toLocaleString()} / {unitLabel}</span>
                                </div>
                                <div className="qty-ctrl">
                                    <button onClick={() => setExtraUnits(prev => ({...prev, [i]: Math.max(0, (prev[i] || 0) - 1)}))}><Minus size={14}/></button>
                                    <span className="qty-num">{extraQty}</span>
                                    <button onClick={() => setExtraUnits(prev => ({...prev, [i]: (prev[i] || 0) + 1}))}><Plus size={14}/></button>
                                </div>
                            </div>
                        )}

                        {hasValidCoupon && (
                            !isCouponApplied ? (
                                <div className="coupon-box">
                                    <input 
                                        type="text" 
                                        placeholder="PROMO CODE" 
                                        value={couponInputs[i] || ''}
                                        onChange={(e) => setCouponInputs(prev => ({...prev, [i]: e.target.value.toUpperCase().replace(/\s/g, '')}))}
                                    />
                                    <button onClick={() => {
                                        if(couponInputs[i] === pkg.coupon_code) {
                                            setAppliedCoupons(prev => ({...prev, [i]: pkg.coupon_code}));
                                            toast.success("Coupon Applied!");
                                        } else toast.error("Invalid Code");
                                    }}>Apply</button>
                                </div>
                            ) : (
                                <div className="coupon-success">
                                    <span><ShieldCheck size={14}/> '{pkg.coupon_code}' Applied!</span>
                                    <button onClick={() => setAppliedCoupons(prev => ({...prev, [i]: null}))}>Remove</button>
                                </div>
                            )
                        )}

                        <button className="pkg-main-btn" onClick={() => onOpenEnquiry(pkgToPass, finalPkgPrice, extraQty, unitLabel)}>
                            Continue with this Package
                        </button>
                    </div>
                );
            })}

            <style jsx>{`
                .packages-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
                .pkg-card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; background: #fff; }
                .pkg-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
                .pkg-title h4 { margin: 0; font-size: 1.1rem; color: #0f172a; font-weight: 700; }
                .cat-badge, .cat-badge-master { font-size: 0.65rem; padding: 3px 8px; border-radius: 4px; font-weight: 700; border: 1px solid #e2e8f0; }
                .cat-badge-master { background: #0f172a; color: #fff; border-color: #0f172a; }
                .pkg-price-col { text-align: right; }
                .active-price { font-size: 1.25rem; font-weight: 800; color: #0f172a; }
                .strike-price { text-decoration: line-through; color: #94a3b8; font-size: 0.9rem; margin-right: 6px; }
                .unit { display: block; font-size: 0.75rem; color: #64748b; font-weight: 600; margin-top: 2px; }
                .pkg-items-box { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; background: #f8fafc; padding: 12px; border-radius: 8px; }
                .pkg-item-row { display: flex; align-items: center; gap: 8px; }
                .qty-tag { background: #fff1f2; color: #d0300f; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; min-width: 24px; text-align: center; }
                .item-name { font-size: 0.85rem; color: #475569; font-weight: 500; }
                .addon-section { display: flex; justify-content: space-between; align-items: center; background: #fffbeb; padding: 12px; border-radius: 8px; margin-bottom: 16px; border: 1px dashed #fde68a; }
                .addon-title { font-size: 0.85rem; font-weight: 700; color: #92400e; }
                .addon-cost { font-size: 0.75rem; color: #b45309; display: block; }
                .qty-ctrl { display: flex; align-items: center; background: #fff; border: 1px solid #fde68a; border-radius: 4px; overflow: hidden; }
                .qty-ctrl button { border: none; background: #fef3c7; width: 28px; height: 28px; cursor: pointer; color: #92400e; }
                .qty-num { width: 30px; text-align: center; font-size: 0.85rem; font-weight: 700; }
                .coupon-box { display: flex; gap: 8px; margin-bottom: 16px; }
                .coupon-box input { flex: 1; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.8rem; font-weight: 700; }
                .coupon-box button { background: #0f172a; color: #fff; border: none; padding: 0 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 700; }
                .coupon-success { display: flex; justify-content: space-between; background: #f0fdf4; padding: 10px; border-radius: 6px; font-size: 0.8rem; color: #166534; font-weight: 700; margin-bottom: 16px; }
                .coupon-success button { background: none; border: none; text-decoration: underline; color: #166534; cursor: pointer; }
                .pkg-main-btn { width: 100%; padding: 12px; background: #d0300f; color: #fff; border: none; border-radius: 8px; font-weight: 700; font-size: 0.9rem; cursor: pointer; }
            `}</style>
        </div>
    );
}
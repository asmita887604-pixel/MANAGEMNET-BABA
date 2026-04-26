import { useState, useEffect } from 'react';
import { Plus, X, Check, Trash2 } from 'lucide-react';

export default function PackageBuilder({ schema, onSave, onCancel, initialData }) {
    // State for the package
    // State for the package
    const [pkg, setPkg] = useState({
        id: initialData?.id || Date.now(),
        name: initialData?.name || '',
        price: initialData?.price || '',
        unit_type: initialData?.unit_type || 'Days', // e.g., Days, Hours, Pax
        unit_count: initialData?.unit_count || '1',  // e.g., 2
        addon_price: initialData?.addon_price || '', // Price per extra unit
        description: initialData?.description || '',
        items: initialData?.items || [],
        coupon_code: initialData?.coupon_code || '', // --- NEW: Discount Code ---
        discount_price: initialData?.discount_price || '' // --- NEW: Discount Amount ---
    });

    const [selectedOption, setSelectedOption] = useState('');
    const [customItemName, setCustomItemName] = useState(''); // --- NEW: Tracks the typed custom item name ---
    const [itemQty, setItemQty] = useState(''); 
    const [basePriceInput, setBasePriceInput] = useState(initialData?.price ? Math.round(initialData.price / 1.18) : '');
    
    // NEW: State for Add-on base price
    const [baseAddonPriceInput, setBaseAddonPriceInput] = useState(initialData?.addon_price ? Math.round(initialData.addon_price / 1.18) : '');

    // Load initial data
    useEffect(() => {
        if (initialData) setPkg(initialData);
    }, [initialData]);

    const handleAddItem = () => {
        if (!selectedOption || !itemQty) return alert("Select an item and enter quantity!");
        if (selectedOption === 'OTHER' && !customItemName.trim()) return alert("Please type your custom item name!");
        
        const newItem = { 
            // --- FIXED: Uses the custom name if "OTHER" is selected ---
            name: selectedOption === 'OTHER' ? customItemName.trim() : selectedOption, 
            qty: itemQty 
        };

        setPkg(prev => ({ ...prev, items: [...prev.items, newItem] }));
        
        // Reset inputs
        setSelectedOption('');
        setCustomItemName('');
        setItemQty('');
    };

    const handleRemoveItem = (indexToRemove) => {
        setPkg(prev => ({ 
            ...prev, 
            items: prev.items.filter((_, index) => index !== indexToRemove) 
        }));
    };

    const handleSave = () => {
        if (!pkg.name || !pkg.price) return alert("Package Name and Price are required!");
        onSave(pkg);
    };

    return (
        <div className="package-builder">
            <div className="pb-header">
                <h4>{initialData ? 'Edit Package' : 'Create New Package'}</h4>
                <button className="close-btn" onClick={onCancel}><X size={18} /></button>
            </div>

            <div className="pb-grid">
                {/* 1. Package Basics */}
                <div className="field">
                    <label>Package Name</label>
                    <input 
                        value={pkg.name} 
                        onChange={e => setPkg({...pkg, name: e.target.value})} 
                        placeholder="e.g. Gold Wedding Menu (200 Pax)"
                    />
                </div>
                
                <div className="field">
                    <label>Unit of Service</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <input 
                            type="number" 
                            style={{ width: '80px', textAlign: 'center' }}
                            value={pkg.unit_count} 
                            onChange={e => setPkg({...pkg, unit_count: e.target.value})} 
                            placeholder="e.g. 2"
                            min="1"
                        />
                        <select style={{ flex: 1 }} value={pkg.unit_type} onChange={e => setPkg({...pkg, unit_type: e.target.value})}>
                            <option value="Days">Days</option>
                            <option value="Hours">Hours</option>
                            <option value="Events">Events</option>
                            <option value="Pax">Pax (Guests)</option>
                            <option value="Total fixed">Fixed (Total)</option>
                        </select>
                    </div>
                </div>

                <div className="field">
                    <label>Base Price (₹) <span style={{fontSize:'0.7rem', color:'#64748b', marginLeft:'4px'}}>(Without GST)</span></label>
                    <input 
                        type="number" 
                        value={basePriceInput} 
                        onChange={e => {
                            const val = e.target.value;
                            setBasePriceInput(val);
                            // Instantly auto-calculate final inclusive price to save to DB
                            const finalVal = val ? Math.round(Number(val) * 1.18) : '';
                            setPkg({...pkg, price: finalVal});
                        }} 
                        placeholder="e.g. 100000"
                    />
                </div>

                <div className="field">
                    <label>Final Package Price <span style={{fontSize:'0.7rem', color:'#16a34a', fontWeight:'bold', marginLeft:'4px'}}>(Inc. 18% GST)</span></label>
                    <div className="final-box">
                        ₹ {pkg.price ? Number(pkg.price).toLocaleString() : '0'}
                    </div>
                </div>
                <div className="field full">
                    <label>Description / Note</label>
                    <textarea 
                        value={pkg.description} 
                        onChange={e => setPkg({...pkg, description: e.target.value})} 
                        placeholder="Includes service staff, cutlery, and water bottles..."
                        rows={2}
                    />
                </div>

                {/* --- NEW: DISCOUNT COUPON SECTION --- */}
                <div className="field full" style={{ marginTop: '10px', padding: '16px', background: '#f0f9ff', borderRadius: '8px', border: '1px dashed #7dd3fc' }}>
                    <label style={{ color: '#0369a1', fontWeight: '700', fontSize: '0.95rem', marginBottom: '4px' }}>Discount Coupon (Optional)</label>
                    <p style={{ fontSize: '0.8rem', color: '#0284c7', margin: '0 0 16px 0', lineHeight: '1.4' }}>
                        Offer a special discounted price if the customer applies this exact coupon code.
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div className="field">
                            <label style={{ color: '#0369a1' }}>Coupon Code</label>
                            <input 
                                type="text" 
                                value={pkg.coupon_code || ''} 
                                onChange={e => setPkg({...pkg, coupon_code: e.target.value.toUpperCase().replace(/\s/g, '')})} 
                                placeholder="e.g. FESTIVE20"
                                style={{ borderColor: '#bae6fd' }}
                            />
                        </div>
                        <div className="field">
                            <label style={{ color: '#0369a1' }}>Discount Amount (₹ Off) <span style={{fontSize:'0.7rem', fontWeight:'bold'}}>(Inc. 18% GST)</span></label>
                            <input 
                                type="number" 
                                value={pkg.discount_price || ''} 
                                onChange={e => setPkg({...pkg, discount_price: e.target.value})} 
                                placeholder="e.g. 5000"
                                style={{ borderColor: '#bae6fd' }}
                            />
                        </div>
                    </div>
                </div>

                {/* 2. Item Selector with Quantity */}
                <div className="field full item-select-area">
                    <label>Package Contents (Define Limits)</label>
                    <div className="selector-row" style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <select 
                            className="flex-grow"
                            value={selectedOption} 
                            onChange={e => setSelectedOption(e.target.value)}
                            style={{ minWidth: '150px' }}
                        >
                            <option value="">-- Select Item --</option>
                            {schema.options.map((opt, i) => (
                                <option key={i} value={opt}>{opt}</option>
                            ))}
                            {/* --- NEW: The Custom Option Fallback --- */}
                            <option value="OTHER" style={{ fontWeight: 'bold', color: '#d0300f' }}>+ Other (Type Custom Item)</option>
                        </select>

                        {/* --- NEW: Text Input Appears If 'OTHER' is Selected --- */}
                        {selectedOption === 'OTHER' && (
                            <input 
                                type="text"
                                className="flex-grow"
                                placeholder="Type custom item name..."
                                value={customItemName}
                                onChange={e => setCustomItemName(e.target.value)}
                                style={{ border: '1px dashed #d0300f', minWidth: '150px' }}
                            />
                        )}
                        
                        <input 
                            type="text" 
                            className="qty-input"
                            placeholder="Qty (e.g. 200)"
                            value={itemQty}
                            onChange={e => setItemQty(e.target.value)}
                            style={{ width: '120px' }}
                        />

                        <button className="add-btn" onClick={handleAddItem}>
                            <Plus size={16} /> Add
                        </button>
                    </div>
                </div>

                {/* 3. Selected Items List */}
                <div className="selected-items full">
                    {pkg.items.length > 0 ? (
                        <div className="item-table">
                            {pkg.items.map((item, i) => (
                                <div key={i} className="item-row">
                                    <span className="qty-badge">{item.qty}</span>
                                    <span className="name">{item.name}</span>
                                    <button className="del-btn" onClick={() => handleRemoveItem(i)}>
                                        <X size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="empty-txt">No items added. Add items to define what's included.</p>
                    )}
                </div>

                {/* --- NEW: ADD-ON PRICING SECTION --- */}
                <div className="field full" style={{ marginTop: '10px', padding: '16px', background: '#fffbeb', borderRadius: '8px', border: '1px dashed #fcd34d' }}>
                    <label style={{ color: '#b45309', fontWeight: '700', fontSize: '0.95rem', marginBottom: '4px' }}>Add-on Price Per Extra Unit (Optional)</label>
                    <p style={{ fontSize: '0.8rem', color: '#d97706', margin: '0 0 16px 0', lineHeight: '1.4' }}>
                        If a customer wants extra {pkg.unit_type || 'units'} beyond the base {pkg.unit_count || '1'}, how much will you charge per extra {pkg.unit_type ? pkg.unit_type.replace(/s$/, '') : 'unit'}?
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div className="field">
                            <label style={{ color: '#b45309' }}>Base Add-on Price (₹) <span style={{fontSize:'0.7rem'}}>(w/o GST)</span></label>
                            <input 
                                type="number" 
                                value={baseAddonPriceInput} 
                                onChange={e => {
                                    const val = e.target.value;
                                    setBaseAddonPriceInput(val);
                                    const finalVal = val ? Math.round(Number(val) * 1.18) : '';
                                    setPkg({...pkg, addon_price: finalVal});
                                }} 
                                placeholder="e.g. 20000"
                                style={{ borderColor: '#fde68a' }}
                            />
                        </div>
                        <div className="field">
                            <label style={{ color: '#b45309' }}>Final Add-on Price <span style={{fontSize:'0.7rem', color:'#16a34a', fontWeight:'bold'}}>(Inc. 18% GST)</span></label>
                            <div className="final-box" style={{ background: 'white', borderColor: '#fcd34d', color: '#b45309' }}>
                                ₹ {pkg.addon_price ? Number(pkg.addon_price).toLocaleString() : '0'} <span style={{fontSize:'0.8rem', marginLeft:'4px', fontWeight:'500'}}>/ extra {pkg.unit_type ? pkg.unit_type.replace(/s$/, '') : 'unit'}</span>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            <div className="pb-footer">
                <button className="cancel-btn" onClick={onCancel}>Cancel</button>
                <button className="save-btn" onClick={handleSave}>
                    <Check size={16} /> Save Package
                </button>
            </div>

            <style jsx>{`
                .package-builder { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 20px; animation: slideDown 0.3s ease; }
                .pb-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; }
                .pb-header h4 { margin: 0; color: #0f172a; }
                .close-btn { background: none; border: none; cursor: pointer; color: #64748b; }

                .pb-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
                .field { display: flex; flex-direction: column; gap: 6px; }
                .field.full { grid-column: 1 / -1; }
                
                label { font-size: 0.85rem; color: #64748b; font-weight: 500; }
                input, select, textarea { width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; background: white; outline: none; }
                input:focus, select:focus, textarea:focus { border-color: #d0300f; }
                .final-box { width: 100%; padding: 10px 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; font-size: 1.05rem; font-weight: 700; color: #166534; height: 41px; box-sizing: border-box; display: flex; align-items: center; }
                

                .item-select-area { background: white; padding: 15px; border-radius: 8px; border: 1px dashed #cbd5e1; }
                .selector-row { display: flex; gap: 10px; align-items: center; }
                .flex-grow { flex: 1; }
                .qty-input { width: 120px !important; } /* Fixed width for quantity */
                
                .add-btn { background: #0f172a; color: white; border: none; border-radius: 6px; padding: 0 16px; height: 40px; cursor: pointer; display: flex; align-items: center; gap: 6px; font-size: 0.9rem; white-space: nowrap; }

                /* NEW ITEM TABLE STYLES */
                .item-table { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
                .item-row { display: flex; align-items: center; gap: 12px; background: white; padding: 8px 12px; border-radius: 8px; border: 1px solid #e2e8f0; }
                .qty-badge { background: #fff7ed; color: #ea580c; padding: 4px 8px; border-radius: 4px; font-weight: 700; font-size: 0.85rem; min-width: 40px; text-align: center; border: 1px solid #fed7aa; }
                .name { flex: 1; font-size: 0.95rem; color: #334155; }
                .del-btn { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 4px; }
                .del-btn:hover { color: #ef4444; background: #fef2f2; border-radius: 4px; }

                .empty-txt { font-size: 0.85rem; color: #94a3b8; font-style: italic; }

                .pb-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; border-top: 1px solid #e2e8f0; padding-top: 15px; }
                .cancel-btn { background: white; border: 1px solid #cbd5e1; padding: 8px 16px; border-radius: 6px; cursor: pointer; }
                .save-btn { background: #d0300f; color: white; border: none; padding: 8px 20px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 6px; font-weight: 600; }

                @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
}
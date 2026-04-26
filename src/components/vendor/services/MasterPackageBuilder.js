import { useState } from 'react';
import { Plus, X, Check, Trash2, Tag, Percent, IndianRupee, Layers, Info, Package as PackageIcon, ShieldCheck } from 'lucide-react';
import { toast } from 'react-hot-toast';

// --- FIXED: IMPORT VENDOR SCHEMA DATA ---
import { getVendorSchema } from '../../../data/vendorConfig';

export default function MasterPackageBuilder({ availableCategories = [], onSave, onCancel, initialData }) {
    
    const initialCats = initialData?.categories 
        ? initialData.categories 
        : (initialData?.category ? [initialData.category] : []);

    // --- MAIN PACKAGE STATE ---
    const [pkg, setPkg] = useState({
        id: initialData?.id || Date.now(),
        categories: initialCats, 
        name: initialData?.name || '',
        description: initialData?.description || '',
        price: initialData?.price || '',
        unit_type: initialData?.unit_type || 'Days', 
        unit_count: initialData?.unit_count || '1',  
        addon_price: initialData?.addon_price || '', 
        items: initialData?.items || [], // Items now store a { category } key internally
        coupon_code: initialData?.coupon_code || '', 
        discount_price: initialData?.discount_price || '' 
    });

    // --- UI LOCAL STATES ---
    const [selectedCategory, setSelectedCategory] = useState('');
    const [basePriceInput, setBasePriceInput] = useState(initialData?.price ? Math.round(initialData.price / 1.18) : '');
    const [baseAddonPriceInput, setBaseAddonPriceInput] = useState(initialData?.addon_price ? Math.round(initialData.addon_price / 1.18) : '');

    // --- DYNAMIC DELIVERABLE INPUTS (Category Mapped) ---
    // Tracks input states individually for each active category block
    const [catInputs, setCatInputs] = useState({});

    // --- PROGRESSIVE DISCLOSURE LOGIC ---
    const isStep1Complete = pkg.name.trim().length > 0 && pkg.description.trim().length > 0;
    const isStep2Complete = isStep1Complete && pkg.categories.length > 0;
    const isStep3Complete = isStep2Complete && pkg.items.length > 0; // Requires at least 1 deliverable

    // --- SAFE SCHEMA PARSER ---
    const safeGetSchema = (cat) => {
        const catUpper = cat ? cat.toUpperCase() : '';
        const formattedCat = cat ? (cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase()) : 'Default';
        let rawSchema = getVendorSchema(cat) || getVendorSchema(catUpper) || getVendorSchema(formattedCat) || {};
        return Array.isArray(rawSchema) ? { options: rawSchema } : (rawSchema.options ? rawSchema : { options: ['Standard Service', 'Premium Service'] });
    };

    // --- CATEGORY HANDLERS ---
    const handleAddCategory = () => {
        if (!selectedCategory) return toast.error("Please select a category.");
        if (pkg.categories.includes(selectedCategory)) return toast.error("Category already added.");
        
        setPkg(prev => ({ ...prev, categories: [...prev.categories, selectedCategory] }));
        
        // Initialize empty input state for this new category
        setCatInputs(prev => ({
            ...prev,
            [selectedCategory]: { option: '', customName: '', qty: '1' }
        }));
        
        setSelectedCategory(''); 
    };

    const handleRemoveCategory = (catToRemove) => {
        // Remove the category AND clean up any items that belonged to it
        setPkg(prev => ({ 
            ...prev, 
            categories: prev.categories.filter(c => c !== catToRemove),
            items: prev.items.filter(i => i.category !== catToRemove)
        }));
    };

    // --- DELIVERABLE HANDLERS ---
    const handleDeliverableInputChange = (cat, field, value) => {
        setCatInputs(prev => ({
            ...prev,
            [cat]: { ...(prev[cat] || { option: '', customName: '', qty: '1' }), [field]: value }
        }));
    };

    const handleAddDeliverable = (cat) => {
        const inputs = catInputs[cat] || {};
        const itemName = inputs.option === 'CUSTOM' ? inputs.customName : inputs.option;
        
        if (!itemName || !itemName.trim()) return toast.error("Please select or type an item name.");
        
        const qty = parseInt(inputs.qty) || 1;
        
        setPkg(prev => ({ 
            ...prev, 
            items: [...prev.items, { category: cat, name: itemName.trim(), qty: qty }] 
        }));

        // Reset the inputs for this category after adding
        setCatInputs(prev => ({
            ...prev,
            [cat]: { option: '', customName: '', qty: '1' }
        }));
    };

    const handleRemoveDeliverable = (itemIndexToRemove) => {
        setPkg(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== itemIndexToRemove) }));
    };

    // --- PRICING HANDLERS ---
    const handleBasePriceChange = (val) => {
        const num = Number(val);
        setBasePriceInput(val);
        if (num >= 0) setPkg(prev => ({ ...prev, price: Math.round(num * 1.18) }));
        else setPkg(prev => ({ ...prev, price: '' }));
    };

    const handleBaseAddonPriceChange = (val) => {
        const num = Number(val);
        setBaseAddonPriceInput(val);
        if (num >= 0) setPkg(prev => ({ ...prev, addon_price: Math.round(num * 1.18) }));
        else setPkg(prev => ({ ...prev, addon_price: '' }));
    };

    // --- PUBLISH LOGIC ---
    const handleSave = () => {
        if (!isStep3Complete) return toast.error("Please add at least one deliverable.");
        if (!pkg.price) return toast.error("Final Base Price is required.");
        onSave(pkg);
    };

    const remainingCategories = availableCategories.filter(cat => !pkg.categories.includes(cat));

    return (
        <div className="pb-container">
            <div className="pb-header">
                <h3>{initialData ? 'Edit Master Package' : 'Create Master Package'}</h3>
                <button className="close-btn" onClick={onCancel}><X size={20} /></button>
            </div>

            <div className="pb-body">
                
                {/* =========================================
                    STEP 1: IDENTITY
                ========================================== */}
                <div className="step-section active-step">
                    <div className="step-header">
                        <span className="step-num"><ShieldCheck size={16}/> 1</span>
                        <h4>Package Identity</h4>
                    </div>
                    
                    <div className="form-row">
                        <div className="form-group" style={{ flex: 2 }}>
                            <label>Master Package Name <span className="req">*</span></label>
                            <input type="text" placeholder="e.g. The Ultimate Wedding Bundle" value={pkg.name} onChange={e => setPkg({...pkg, name: e.target.value})} />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Package Description <span className="req">*</span></label>
                        <textarea rows="2" placeholder="Briefly describe the overall value of this master package..." value={pkg.description} onChange={e => setPkg({...pkg, description: e.target.value})}></textarea>
                    </div>
                </div>

                {/* =========================================
                    STEP 2: CATEGORY ASSIGNMENT
                ========================================== */}
                <div className={`step-section ${isStep1Complete ? 'active-step' : 'locked-step'}`}>
                    <div className="step-header">
                        <span className="step-num">{isStep2Complete ? <ShieldCheck size={16}/> : '2'}</span>
                        <h4>Assign Categories</h4>
                    </div>
                    
                    {!isStep1Complete ? (
                        <div className="locked-msg"><Info size={16}/> Complete Step 1 to unlock categories.</div>
                    ) : (
                        <div className="category-manager">
                            <div className="add-cat-row">
                                <select 
                                    value={selectedCategory} 
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                    className="custom-select"
                                >
                                    <option value="">-- Add an active category to this package --</option>
                                    {remainingCategories.map((cat, idx) => (
                                        <option key={idx} value={cat}>{cat}</option>
                                    ))}
                                </select>
                                <button className="btn-add-cat" onClick={handleAddCategory} disabled={!selectedCategory}>
                                    <Plus size={16}/> Attach
                                </button>
                            </div>

                            <div className="selected-cats">
                                {pkg.categories.length === 0 && <span className="empty-txt">No categories assigned yet.</span>}
                                {pkg.categories.map((cat, idx) => (
                                    <div key={idx} className="cat-tag">
                                        <Layers size={14}/> {cat}
                                        <button onClick={() => handleRemoveCategory(cat)} className="del-cat-btn"><X size={14}/></button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* =========================================
                    STEP 3: DYNAMIC DELIVERABLES (Data Config)
                ========================================== */}
                <div className={`step-section ${isStep2Complete ? 'active-step' : 'locked-step'}`}>
                    <div className="step-header">
                        <span className="step-num">{isStep3Complete ? <ShieldCheck size={16}/> : '3'}</span>
                        <h4>Included Deliverables</h4>
                    </div>

                    {!isStep2Complete ? (
                        <div className="locked-msg"><Info size={16}/> Assign at least one category to unlock its deliverables.</div>
                    ) : (
                        <div className="deliverables-manager">
                            {pkg.categories.map(cat => {
                                const schemaOpts = safeGetSchema(cat).options;
                                const inputs = catInputs[cat] || { option: '', customName: '', qty: '1' };
                                const isCustom = inputs.option === 'CUSTOM';
                                const catItems = pkg.items.map((item, index) => ({...item, originalIndex: index})).filter(i => i.category === cat);

                                return (
                                    <div key={cat} className="cat-deliverable-block">
                                        <div className="cat-d-header"><Layers size={14}/> {cat} Deliverables</div>
                                        
                                        {/* Dynamic Add Row */}
                                        <div className="add-item-row">
                                            <select 
                                                className="custom-select" 
                                                value={inputs.option} 
                                                onChange={e => handleDeliverableInputChange(cat, 'option', e.target.value)}
                                                style={{ flex: 1.5 }}
                                            >
                                                <option value="">-- Select from config --</option>
                                                {schemaOpts.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                                                <option value="CUSTOM">+ Custom Request</option>
                                            </select>

                                            {isCustom && (
                                                <input 
                                                    type="text" 
                                                    placeholder="Type custom name..." 
                                                    value={inputs.customName} 
                                                    onChange={e => handleDeliverableInputChange(cat, 'customName', e.target.value)}
                                                    style={{ flex: 1.5 }}
                                                />
                                            )}

                                            <input 
                                                type="number" 
                                                placeholder="Qty" 
                                                value={inputs.qty} 
                                                onChange={e => handleDeliverableInputChange(cat, 'qty', e.target.value)} 
                                                style={{ width: '80px' }} 
                                            />
                                            
                                            <button type="button" className="btn-add-item" onClick={() => handleAddDeliverable(cat)}>
                                                <Plus size={16}/> Add
                                            </button>
                                        </div>

                                        {/* Render Added Items for this Category */}
                                        <div className="item-table">
                                            {catItems.length === 0 && <span className="empty-txt">No {cat} items added yet.</span>}
                                            {catItems.map(item => (
                                                <div key={item.originalIndex} className="item-row">
                                                    <span className="qty-badge">{item.qty}x</span>
                                                    <span className="name">{item.name}</span>
                                                    <button type="button" className="del-btn" onClick={() => handleRemoveDeliverable(item.originalIndex)}><Trash2 size={16}/></button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* =========================================
                    STEP 4: FINAL PRICING & DURATION
                ========================================== */}
                <div className={`step-section ${isStep3Complete ? 'active-step' : 'locked-step'}`}>
                    <div className="step-header">
                        <span className="step-num">4</span>
                        <h4>Pricing & Configuration</h4>
                    </div>

                    {!isStep3Complete ? (
                        <div className="locked-msg"><Info size={16}/> Add deliverables to unlock final pricing.</div>
                    ) : (
                        <div className="pricing-content">
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Total Master Price (Excl. GST) <span className="req">*</span></label>
                                    <div className="input-with-icon">
                                        <span className="rupee-icon">₹</span>
                                        <input type="number" placeholder="0" value={basePriceInput} onChange={e => handleBasePriceChange(e.target.value)} />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Final Master Price (Incl. 18% GST)</label>
                                    <div className="input-with-icon">
                                        <span className="rupee-icon">₹</span>
                                        <input type="number" value={pkg.price} readOnly className="read-only-input" />
                                    </div>
                                </div>
                            </div>

                            <div className="discount-box">
                                <div className="form-row" style={{ marginBottom: 0 }}>
                                    <div className="form-group">
                                        <label><Percent size={14}/> Coupon Code (Optional)</label>
                                        <input type="text" placeholder="e.g. BUNDLE10" value={pkg.coupon_code} onChange={e => setPkg({...pkg, coupon_code: e.target.value.toUpperCase().replace(/\s/g, '')})} />
                                    </div>
                                    <div className="form-group">
                                        <label><IndianRupee size={14}/> Discount Amount (₹)</label>
                                        <input type="number" placeholder="0" value={pkg.discount_price} onChange={e => setPkg({...pkg, discount_price: e.target.value})} />
                                    </div>
                                </div>
                            </div>

                            <div className="form-row mt-3">
                                <div className="form-group">
                                    <label>Master Duration / Unit Count</label>
                                    <input type="number" placeholder="1" value={pkg.unit_count} onChange={e => setPkg({...pkg, unit_count: e.target.value})} />
                                </div>
                                <div className="form-group">
                                    <label>Unit Type</label>
                                    <select value={pkg.unit_type} onChange={e => setPkg({...pkg, unit_type: e.target.value})} className="custom-select">
                                        <option value="Pkg">Full Master Package</option>
                                        <option value="Days">Days</option>
                                        <option value="Events">Events</option>
                                        <option value="Hours">Hours</option>
                                        <option value="Pax">Pax (People)</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="pb-footer">
                <button className="btn-cancel" onClick={onCancel}>Cancel</button>
                <button className="btn-save" onClick={handleSave} disabled={!isStep3Complete}><PackageIcon size={18}/> Publish Master Package</button>
            </div>

            <style jsx>{`
                .pb-container { background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); margin-top: 16px; font-family: 'Inter', sans-serif; }
                .pb-header { background: #0f172a; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; }
                .pb-header h3 { margin: 0; font-size: 1.1rem; color: white; font-weight: 700; }
                .close-btn { background: rgba(255,255,255,0.1); border: none; color: white; cursor: pointer; padding: 4px; border-radius: 6px; transition: 0.2s; }
                .close-btn:hover { background: rgba(255,255,255,0.2); }
                
                .pb-body { padding: 24px; display: flex; flex-direction: column; gap: 24px; background: #f8fafc; }
                
                /* PROGRESSIVE UI STEPS */
                .step-section { background: white; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0; transition: all 0.3s ease; }
                .locked-step { opacity: 0.6; pointer-events: none; background: #f1f5f9; border-color: #cbd5e1; }
                .active-step { box-shadow: 0 4px 12px rgba(0,0,0,0.03); border-color: #cbd5e1; }
                
                .step-header { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; }
                .step-num { background: #d0300f; color: white; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; border-radius: 50%; font-weight: 700; font-size: 0.9rem; }
                .locked-step .step-num { background: #94a3b8; }
                .step-header h4 { margin: 0; font-size: 1.2rem; color: #0f172a; font-weight: 700; letter-spacing: -0.5px; }
                .locked-msg { display: flex; align-items: center; gap: 8px; color: #64748b; font-size: 0.95rem; font-style: italic; background: #f8fafc; padding: 12px; border-radius: 8px; }

                /* FORMS */
                .form-row { display: flex; gap: 16px; margin-bottom: 16px; }
                .mt-3 { margin-top: 16px; }
                .form-group { flex: 1; display: flex; flex-direction: column; gap: 8px; }
                .form-group label { font-size: 0.85rem; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 6px; }
                .req { color: #dc2626; }
                
                input, textarea, .custom-select { width: 100%; padding: 12px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; outline: none; background: white; box-sizing: border-box; font-family: inherit; transition: 0.2s; font-weight: 500; color: #0f172a; }
                input:focus, textarea:focus, .custom-select:focus { border-color: #d0300f; box-shadow: 0 0 0 3px rgba(208,48,15,0.1); }
                .read-only-input { background-color: #f1f5f9 !important; cursor: not-allowed; color: #475569; font-weight: 700; }

                /* STEP 2: CATEGORY MANAGER */
                .add-cat-row { display: flex; gap: 12px; margin-bottom: 16px; }
                .btn-add-cat { background: #0f172a; color: white; border: none; padding: 0 24px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: 0.2s; white-space: nowrap; }
                .btn-add-cat:hover:not(:disabled) { background: #1e293b; }
                .btn-add-cat:disabled { opacity: 0.5; cursor: not-allowed; }
                
                .selected-cats { display: flex; flex-wrap: wrap; gap: 10px; padding: 16px; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; }
                .cat-tag { background: #fff1f2; color: #be123c; border: 1px solid #fda4af; padding: 8px 14px; border-radius: 20px; font-size: 0.85rem; font-weight: 700; display: flex; align-items: center; gap: 8px; text-transform: uppercase; }
                .del-cat-btn { background: white; border: 1px solid #fda4af; color: #be123c; cursor: pointer; display: flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 50%; transition: 0.2s; }
                .del-cat-btn:hover { background: #be123c; color: white; }

                /* STEP 3: DYNAMIC DELIVERABLES */
                .deliverables-manager { display: flex; flex-direction: column; gap: 20px; }
                .cat-deliverable-block { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
                .cat-d-header { font-size: 0.95rem; font-weight: 700; color: #0f172a; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; text-transform: uppercase; }
                
                .add-item-row { display: flex; gap: 10px; margin-bottom: 16px; }
                .btn-add-item { background: #0f172a; color: white; border: none; padding: 0 20px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.2s; }
                .btn-add-item:hover { background: #1e293b; }

                .item-table { display: flex; flex-direction: column; gap: 8px; }
                .item-row { display: flex; align-items: center; gap: 12px; background: white; padding: 10px 14px; border-radius: 8px; border: 1px solid #e2e8f0; }
                .qty-badge { background: #fff7ed; color: #ea580c; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 0.9rem; min-width: 45px; text-align: center; border: 1px solid #fed7aa; }
                .name { flex: 1; font-size: 1rem; color: #334155; font-weight: 600; }
                .del-btn { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 6px; transition: 0.2s; }
                .del-btn:hover { color: #ef4444; background: #fef2f2; border-radius: 6px; }

                /* STEP 4: PRICING */
                .input-with-icon { position: relative; display: flex; align-items: center; }
                .rupee-icon { position: absolute; left: 14px; font-weight: 700; color: #64748b; font-size: 1.1rem; pointer-events: none; }
                .input-with-icon input { padding-left: 32px !important; font-weight: 700; font-size: 1.1rem; }
                .discount-box { background: #f0fdf4; padding: 20px; border-radius: 10px; border: 1px dashed #86efac; margin-top: 20px; }
                
                .empty-txt { font-size: 0.9rem; color: #94a3b8; font-style: italic; font-weight: 500; }

                .pb-footer { display: flex; justify-content: flex-end; gap: 12px; padding: 20px 24px; border-top: 1px solid #e2e8f0; background: white; }
                .btn-cancel { padding: 12px 24px; background: white; border: 1px solid #cbd5e1; border-radius: 8px; font-weight: 700; color: #475569; cursor: pointer; transition: 0.2s; }
                .btn-cancel:hover { background: #f1f5f9; color: #0f172a; }
                .btn-save { padding: 12px 24px; background: #d0300f; border: none; border-radius: 8px; font-weight: 700; color: white; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: 0.2s; box-shadow: 0 4px 12px rgba(208, 48, 15, 0.2); font-size: 1rem; }
                .btn-save:hover:not(:disabled) { background: #b91c1c; transform: translateY(-2px); box-shadow: 0 6px 16px rgba(208, 48, 15, 0.3); }
                .btn-save:disabled { opacity: 0.5; cursor: not-allowed; box-shadow: none; }

                @media (max-width: 600px) {
                    .form-row, .add-cat-row, .add-item-row { flex-direction: column; gap: 12px; }
                    .btn-add-item, .btn-add-cat { padding: 14px; justify-content: center; }
                    .pb-footer { flex-direction: column; }
                    .btn-save, .btn-cancel { width: 100%; justify-content: center; }
                }
            `}</style>
        </div>
    );
}
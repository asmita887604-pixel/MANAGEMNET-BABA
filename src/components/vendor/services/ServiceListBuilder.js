// components/vendor/services/ServiceListBuilder.js
import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';

export default function ServiceListBuilder({ data, onChange, schema }) {
    // Ensure data is always an array
    const items = Array.isArray(data) ? data : [];

    const handleAdd = () => {
        onChange([...items, { name: '', value: '' }]);
    };

    const handleRemove = (index) => {
        const newItems = items.filter((_, i) => i !== index);
        onChange(newItems);
    };

    const handleRowChange = (index, field, val) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: val };
        onChange(newItems);
    };

    return (
        <div className="service-builder">
            <div className="builder-header">
                <h4>{schema.icon} {schema.label}</h4>
                <button type="button" onClick={handleAdd} className="add-btn">
                    <Plus size={14} /> Add Item
                </button>
            </div>

            <div className="list-container">
                {items.length === 0 && (
                    <div className="empty-state">No items added yet. Click "Add Item" to start.</div>
                )}
                
                {items.map((item, index) => (
                    <div key={index} className="row-item fade-in">
                        {/* 1. PREFILLED DROPDOWN */}
                        <div className="col-dropdown">
                            <label>Item / Service</label>
                            <select 
                                value={item.name} 
                                onChange={(e) => handleRowChange(index, 'name', e.target.value)}
                            >
                                <option value="">Select Option...</option>
                                {schema.options.map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                ))}
                            </select>
                        </div>

                        {/* 2. CUSTOM NUMBER UNIT */}
                        <div className="col-unit">
                            <label>{schema.unitLabel}</label>
                            <input 
                                type="number" 
                                placeholder="0"
                                value={item.value} 
                                onChange={(e) => handleRowChange(index, 'value', e.target.value)}
                            />
                        </div>

                        <button 
                            className="delete-btn" 
                            onClick={() => handleRemove(index)}
                            title="Remove Row"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
            </div>

            <style jsx>{`
                .service-builder { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-top: 20px; }
                .builder-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
                .builder-header h4 { margin: 0; color: #0f172a; font-size: 1rem; display: flex; align-items: center; gap: 8px; }
                
                .add-btn { background: #d0300f; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 4px; }
                .add-btn:hover { background: #b91c1c; }

                .list-container { display: flex; flex-direction: column; gap: 10px; }
                .empty-state { text-align: center; color: #94a3b8; font-size: 0.85rem; padding: 10px; border: 1px dashed #cbd5e1; border-radius: 8px; }

                .row-item { display: flex; gap: 10px; align-items: flex-end; background: white; padding: 10px; border-radius: 8px; border: 1px solid #e2e8f0; }
                
                .col-dropdown { flex: 2; }
                .col-unit { flex: 1; }
                
                label { display: block; font-size: 0.75rem; color: #64748b; margin-bottom: 4px; }
                
                /* FIX: Standardize height and colors for dropdowns and inputs */
select, input { 
    width: 100%; 
    height: 40px;              /* Added: Ensures Dropdown & Input match height */
    padding: 0 12px;           /* Adjusted padding */
    border: 1px solid #cbd5e1; 
    border-radius: 6px; 
    font-size: 0.9rem; 
    outline: none; 
    background-color: #ffffff; /* Force White */
    color: #0f172a;            /* Force Dark Text */
}

/* Fix for the "Select Option" placeholder color */
select:invalid, select option[value=""] {
    color: #94a3b8;
}

select:focus, input:focus { border-color: #d0300f; }
                select:focus, input:focus { border-color: #d0300f; }

                .delete-btn { background: #fee2e2; color: #ef4444; border: none; padding: 8px; border-radius: 6px; cursor: pointer; height: 36px; width: 36px; display: flex; align-items: center; justify-content: center; }
                .delete-btn:hover { background: #fecaca; }

                .fade-in { animation: fadeIn 0.3s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
}
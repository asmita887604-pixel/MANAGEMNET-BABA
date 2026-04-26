import { useState, useEffect } from 'react';
import { 
    Building, User, Phone, Mail, FileText, CreditCard, 
    MapPin, Plus, X, Search, ShieldCheck, AlertCircle 
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import locationData from '../../data/states-and-districts.json';
import { VENDOR_CATEGORIES } from '../../data/vendorConfig'; 
import { createClient } from '@supabase/supabase-js'; // 👇 ADD THIS 👇

// --- FIXED: INITIALIZE SUPABASE GLOBALLY (PREVENTS CLIENT ERRORS) ---
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
// 👆 ADD THIS 👆

export default function BusinessProfile({ formData, handleInputChange, onSave, saving }) {
    // --- NEW: STATE & DISTRICT LOGIC ---
    const [selectedState, setSelectedState] = useState('');
    const [selectedDistrict, setSelectedDistrict] = useState('');

    // --- NEW: EDIT MODE & VALIDATION LOGIC ---
    const [savedState, setSavedState] = useState(JSON.stringify(formData));

    // Reset the tracking baseline whenever the global status changes (e.g., after a successful save)
    useEffect(() => {
        setSavedState(JSON.stringify(formData));
    }, [formData.status]);

    const isDirty = JSON.stringify(formData) !== savedState;
    const isPendingStatus = formData.status === 'pending' || formData.status === 'updating';
    
    // Check if the vendor has already passed initial onboarding (Grandfathers in existing vendors)
    const hasBeenApproved = formData.status === 'approved' || formData.status === 'updating';

    // --- NEW: AGREEMENT STATES ---
    const [acceptAgreement, setAcceptAgreement] = useState(false);
    const [showAgreementPopup, setShowAgreementPopup] = useState(false);

    const handleValidationAndSubmit = () => {
        const bd = formData.bank_details || {};
        const ld = formData.legal_details || {};
        const pins = formData.service_pincodes || [];

        // Mandatory Validations
        if (!formData.details?.state || !formData.details?.city) {
            return toast.error("Home State and City are required.");
        }
        if (!bd.account_no || !bd.ifsc || !bd.bank_name || !bd.beneficiary) {
            return toast.error("All Banking Information fields are required.");
        }
        if (!ld.pan) {
            return toast.error("PAN Number is required.");
        }
        if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(ld.pan)) {
            return toast.error("Invalid PAN format. Example: ABCDE1234F");
        }
        if (pins.length === 0) {
            return toast.error("At least one Service Location is required.");
        }
        
        // --- FIXED: STRICT COMPLIANCE CHECK (Only for first-time onboarding) ---
        if (!hasBeenApproved && !acceptAgreement) {
            return toast.error("Please read and accept the Platform Master Service Agreement.");
        }

        onSave(); // Trigger the save function passed from index.js
    };

    // --- NEW: HOME LOCATION LOGIC ---
    const availableHomeDistricts = formData.details?.state 
        ? locationData.states.find(s => s.state === formData.details.state)?.districts || []
        : [];

    // --- NEW: LOCATION LOGIC (STATE & DISTRICT) ---
    const availableDistricts = selectedState 
        ? locationData.states.find(s => s.state === selectedState)?.districts || []
        : [];

    const addLocation = () => {
        if (!selectedState || !selectedDistrict) return toast.error("Select both State and District");
        if (!availableDistricts.includes(selectedDistrict)) return toast.error("Please select a valid district from the list");
        
        const currentPins = formData.service_pincodes || [];
        
        // Prevent duplicates
        if (currentPins.some(p => p.city === selectedDistrict && p.state === selectedState)) {
            toast.error("Location already added");
            return;
        }

        // We save it inside the existing 'service_pincodes' array to keep your backend 100% untouched
        handleInputChange({
            target: {
                name: 'service_pincodes',
                value: [...currentPins, { code: selectedDistrict, city: selectedDistrict, state: selectedState }]
            }
        });

        setSelectedDistrict('');
    };

    const removeLocation = (districtToRemove, stateToRemove) => {
        const updated = (formData.service_pincodes || []).filter(p => !(p.city === districtToRemove && p.state === stateToRemove));
        handleInputChange({
            target: { name: 'service_pincodes', value: updated }
        });
    };

    // --- NESTED INPUT HANDLER ---
    // Helper to update bank_details or legal_details specifically
    const handleNestedChange = (section, field, value) => {
        const updatedSection = { ...(formData[section] || {}), [field]: value };
        handleInputChange({
            target: { name: section, value: updatedSection }
        });
    };

    // --- NEW: WEBP CONVERSION UTILITY (INDUSTRY STANDARD) ---
    // Converts input file to high-quality WebP on client side to save storage/bandwidth
    const convertToWebP = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    // Industry Standard max width for cover cards
                    const MAX_WIDTH = 1200; 
                    let width = img.width;
                    let height = img.height;

                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    // Convert to WebP blob (Quality 0.8 is standard sweet spot)
                    canvas.toBlob((blob) => {
                        if (blob) {
                            // Create new File object, forcing .webp extension
                            const newFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".webp", {
                                type: "image/webp",
                                lastModified: Date.now(),
                            });
                            resolve(newFile);
                        } else {
                            reject(new Error('WebP Conversion Failed'));
                        }
                    }, 'image/webp', 0.8); 
                };
                img.onerror = (err) => reject(err);
            };
            reader.onerror = (err) => reject(err);
        });
    };

    // --- FIXED: CATEGORY SPECIFIC COVER UPLOAD (AUTO-SAVES TO DATABASE) ---
    const handleCategoryCoverUpload = async (e, categoryName) => {
        const rawFile = e.target.files[0];
        if (!rawFile) return;
        
        const toastId = toast.loading(`Converting & saving cover for ${categoryName}...`);
        
        try {
            // 1. Convert raw image to WebP
            const webpFile = await convertToWebP(rawFile);
            const fileExt = "webp";
            const fileName = `category-covers/${formData.id}-${categoryName}-${Date.now()}.${fileExt}`;

            // 2. Upload WebP file to 'vendor-gallery'
            const { error: uploadError } = await supabase.storage
                .from('vendor-gallery') 
                .upload(fileName, webpFile);

            if (uploadError) throw uploadError;

            // 3. Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('vendor-gallery')
                .getPublicUrl(fileName);

            // 4. Create the new Details Object
            const updatedDetails = {
                ...formData.details,
                category_images: {
                    ...(formData.details?.category_images || {}),
                    [categoryName.toUpperCase()]: publicUrl
                }
            };

            // 5. AUTO-SAVE IMMEDIATELY TO DATABASE (Matches Gallery behavior)
            const response = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'updateGallery',
                    payload: { vendorId: formData.id, updatedDetails }
                })
            });

            const result = await response.json();
            if (!result.success) throw new Error("Database sync failed");

            // 6. Update local state instantly
            handleInputChange({
                target: {
                    name: 'details',
                    value: updatedDetails
                }
            });
            
            toast.success(`${categoryName} preview saved permanently!`, { id: toastId });
        } catch (error) {
            console.error('Upload/Conversion error:', error);
            toast.error(`Error: ${error.message || 'Failed to upload'}`, { id: toastId });
        }
    };

    return (
        <div className="profile-container">
            
            {/* 1. IDENTITY SECTION */}
            <div className="card">
                <div className="card-header">
                    <User className="icon" size={20} />
                    <h3>Identity & Contact</h3>
                </div>
                <div className="grid-2">
                    <div className="field">
                        <label>Business Name</label>
                        <input 
                            name="name" 
                            value={formData.name || ''} 
                            onChange={handleInputChange} 
                        />
                    </div>
                    <div className="field">
                        <label>Owner Name</label>
                        <input 
    name="owner_name" 
    value={formData.owner_name || ''} 
    onChange={handleInputChange} 
    disabled // <-- ADD THIS
    className={true ? "locked-input" : ""} // Optional CSS hook
/>
                    </div>
                    <div className="field">
                        <label>Mobile Number</label>
                        <div className="input-icon-wrap">
                            <Phone size={16} className="input-icon" />
                            <input 
                                name="mobile" 
                                value={formData.mobile || ''} 
                                onChange={handleInputChange} 
                            />
                        </div>
                    </div>
                    <div className="field">
                        <label>Email Address (Locked)</label>
                        <div className="input-icon-wrap locked">
                            <Mail size={16} className="input-icon" />
                            <input value={formData.email || ''} disabled />
                        </div>
                    </div>
                    
                    {/* --- FIXED: DYNAMIC MULTI-CATEGORY SELECTOR --- */}
                    <div className="field full-width" style={{ gridColumn: '1 / -1', marginTop: '8px' }}>
                        <label>Business Categories <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: '#64748b' }}>(Select from the list to add to your profile)</span></label>
                        
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                            <select 
                                onChange={(e) => {
                                    const selectedCat = e.target.value;
                                    if (!selectedCat) return;
                                    
                                    // 100% DEEP CLEANING PARSER
                                    let rawArray = Array.isArray(formData.category) ? formData.category : (typeof formData.category === 'string' ? formData.category.split(',') : []);
                                    let currentCats = rawArray.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
                                        
                                    if (currentCats.includes(selectedCat)) {
                                        toast.error(`${selectedCat} is already added!`);
                                    } else {
                                        handleInputChange({ target: { name: 'category', value: [...currentCats, selectedCat] } });
                                    }
                                    e.target.value = ""; 
                                }}
                                style={{ height: '42px', padding: '0 12px', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white', color: '#0f172a', flex: 1, cursor: 'pointer' }}
                            >
                                <option value="">-- Choose a Category from List --</option>
                                {VENDOR_CATEGORIES && VENDOR_CATEGORIES.map(cat => (
                                    <option key={cat.id} value={cat.label.toUpperCase()}>{cat.icon} {cat.label}</option>
                                ))}
                            </select>
                        </div>

                        {/* Renders selected categories as Capsule Buttons */}
                        <div className="pin-chips" style={{ marginTop: '8px' }}>
                            {(() => {
                                let rawArray = Array.isArray(formData.category) ? formData.category : (typeof formData.category === 'string' ? formData.category.split(',') : []);
                                let currentCats = rawArray.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
                                const inactiveCats = formData.details?.inactive_categories || [];
                                
                                if (currentCats.length === 0) return <span className="no-data" style={{ color: '#ef4444' }}>No categories selected. Please add one.</span>;

                                return currentCats.map((cat, i) => {
                                    const isInactive = inactiveCats.includes(cat);
                                    return (
                                        <div 
                                            key={i} 
                                            className="chip fade-in" 
                                            onClick={() => {
                                                if (!isInactive && currentCats.length - inactiveCats.length <= 1) {
                                                    return toast.error("You must have at least one active category.");
                                                }
                                                const updatedInactive = isInactive 
                                                    ? inactiveCats.filter(c => c !== cat) 
                                                    : [...inactiveCats, cat];
                                                
                                                handleInputChange({ target: { name: 'details', value: { ...formData.details, inactive_categories: updatedInactive } } });
                                            }}
                                            style={{ 
                                                background: isInactive ? '#f1f5f9' : '#fff1f2', 
                                                color: isInactive ? '#94a3b8' : '#d0300f', 
                                                border: `1px solid ${isInactive ? '#cbd5e1' : '#fda4af'}`, 
                                                padding: '6px 14px', 
                                                fontSize: '0.85rem', 
                                                fontWeight: '700',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}
                                            title={isInactive ? "Click to Activate" : "Click to Deactivate"}
                                        >
                                            <span style={{ textDecoration: isInactive ? 'line-through' : 'none' }}>{cat}</span>
                                            <span style={{ fontSize: '0.65rem', background: isInactive ? '#e2e8f0' : '#fecaca', color: isInactive ? '#64748b' : '#991b1b', padding: '2px 6px', borderRadius: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                {isInactive ? 'Inactive' : 'Active'}
                                            </span>
                                        </div>
                                    );
                                });
                            })()}
                        </div>

                        {/* --- NEW: CATEGORY PREVIEW UPLOADER LIST --- */}
                        {(() => {
                            let rawArray = Array.isArray(formData.category) ? formData.category : (typeof formData.category === 'string' ? formData.category.split(',') : []);
                            let currentCats = rawArray.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
                            if (currentCats.length === 0) return null;
                            
                            return (
                                <div style={{ marginTop: '20px', padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                                    <h4 style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: '#334155' }}>Category Card Previews </h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {currentCats.map((cat, i) => (
                                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                                    {formData.details?.category_images?.[cat.toUpperCase()] ? (
                                                        <img src={formData.details.category_images[cat.toUpperCase()]} alt={cat} style={{ width: '50px', height: '36px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
                                                    ) : (
                                                        <div style={{ width: '50px', height: '36px', background: '#f1f5f9', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', color: '#94a3b8', border: '1px dashed #cbd5e1' }}>None</div>
                                                    )}
                                                    <span style={{ fontSize: '0.95rem', fontWeight: '600', color: '#0f172a' }}>{cat}</span>
                                                </div>
                                                <label className="update-btn" style={{ padding: '6px 16px', fontSize: '0.85rem', margin: 0, cursor: 'pointer', background: formData.details?.category_images?.[cat.toUpperCase()] ? 'white' : '#0f172a', color: formData.details?.category_images?.[cat.toUpperCase()] ? '#0f172a' : 'white' }}>
                                                    {formData.details?.category_images?.[cat.toUpperCase()] ? 'Change' : 'Upload'}
                                                    <input type="file" accept="image/*" onChange={(e) => handleCategoryCoverUpload(e, cat)} style={{ display: 'none' }} />
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })()}
                        {/* ------------------------------------------- */}

                    </div>
                </div>
            </div>

            {/* 2. BANKING DETAILS */}
            <div className="card">
                <div className="card-header">
                    <CreditCard className="icon" size={20} />
                    <h3>Banking Information</h3>
                </div>
                <div className="grid-2">
                    <div className="field">
                        <label>Account Number</label>
                        <input 
                            value={formData.bank_details?.account_no || ''} 
                            onChange={(e) => handleNestedChange('bank_details', 'account_no', e.target.value)}
                            placeholder="XXXXXXXXXXXXXXXX"
                        />
                    </div>
                    <div className="field">
                        <label>IFSC Code</label>
                        <input 
                            value={formData.bank_details?.ifsc || ''} 
                            onChange={(e) => handleNestedChange('bank_details', 'ifsc', e.target.value)}
                            placeholder="SBIN000XXXX"
                            style={{ textTransform: 'uppercase' }}
                        />
                    </div>
                    <div className="field">
                        <label>Bank Name</label>
                        <input 
                            value={formData.bank_details?.bank_name || ''} 
                            onChange={(e) => handleNestedChange('bank_details', 'bank_name', e.target.value)}
                        />
                    </div>
                    <div className="field">
                        <label>Beneficiary Name</label>
                        <input 
                            value={formData.bank_details?.beneficiary || ''} 
                            onChange={(e) => handleNestedChange('bank_details', 'beneficiary', e.target.value)}
                        />
                    </div>
                    {/* --- NEW: UPI FIELD FOR CLAIMS --- */}
                    <div className="field full-width">
                        <label>Registered UPI ID (For Advance Claims)</label>
                        <input 
                            value={formData.bank_details?.upi_id || ''} 
                            onChange={(e) => handleNestedChange('bank_details', 'upi_id', e.target.value)}
                            placeholder="yourbusiness@okhdfc"
                        />
                    </div>
                </div>
            </div>

            {/* 3. LEGAL DOCUMENTS */}
            <div className="card">
                <div className="card-header">
                    <FileText className="icon" size={20} />
                    <h3>Legal & Agreements</h3>
                </div>
                <div className="grid-2">
                    <div className="field">
                        <label>GST Number</label>
                        <input 
                            value={formData.legal_details?.gst || ''} 
                            onChange={(e) => handleNestedChange('legal_details', 'gst', e.target.value)}
                            placeholder="22AAAAA0000A1Z5"
                        />
                    </div>
                    <div className="field">
                        <label>PAN Number</label>
                        <input 
                            value={formData.legal_details?.pan || ''} 
                            onChange={(e) => handleNestedChange('legal_details', 'pan', e.target.value)}
                            placeholder="ABCDE1234F"
                        />
                    </div>
                    <div className="field full-width">
                        <label>MSME / Udyam Registration (Optional)</label>
                        <input 
                            value={formData.legal_details?.udyam || ''} 
                            onChange={(e) => handleNestedChange('legal_details', 'udyam', e.target.value)}
                        />
                    </div>
                </div>
                
            </div>

            {/* 4. HOME LOCATION (BASE CITY) */}
            <div className="card">
                <div className="card-header">
                    <Building className="icon" size={20} />
                    <h3>Home City / Location</h3>
                </div>
                <p className="helper">Select the primary state and city where your business is based.</p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px', alignItems: 'end' }}>
                    <div className="field">
                        <label>Home State</label>
                        <select 
                            value={formData.details?.state || ''} 
                            onChange={(e) => {
                                handleInputChange({ target: { name: 'details', value: { ...formData.details, state: e.target.value, city: '' } } });
                            }}
                            style={{ height: '42px', padding: '0 12px', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white', color: '#0f172a' }}
                        >
                            <option value="">-- Select State --</option>
                            {locationData.states.map((s, i) => (
                                <option key={i} value={s.state}>{s.state}</option>
                            ))}
                        </select>
                    </div>

                    <div className="field">
                        <label>Home City / District</label>
                        <input 
                            list="home-district-list"
                            placeholder={formData.details?.state ? "Search or select city..." : "Select a state first"}
                            value={formData.details?.city || ''}
                            onChange={(e) => handleInputChange({ target: { name: 'details', value: { ...formData.details, city: e.target.value } } })}
                            disabled={!formData.details?.state}
                        />
                        <datalist id="home-district-list">
                            {availableHomeDistricts.map((d, i) => (
                                <option key={i} value={d} />
                            ))}
                        </datalist>
                    </div>
                </div>

                <div className="pin-chips">
                    {formData.details?.city && formData.details?.state ? (
                        <div className="chip" style={{ background: '#f0f9ff', color: '#0369a1', borderColor: '#bae6fd' }}>
                            <Building size={14} />
                            <span style={{ fontWeight: 600 }}>Based in: {formData.details.city}, {formData.details.state}</span>
                        </div>
                    ) : (
                        <span className="no-data">No home location added yet.</span>
                    )}
                </div>
            </div>

            {/* 5. SERVICEABLE LOCATIONS (STATE & DISTRICT) */}
            <div className="card">
                <div className="card-header">
                    <MapPin className="icon" size={20} />
                    <h3>Service Locations</h3>
                </div>
                <p className="helper">Select the State and search for the District where you provide services.</p>

                {/* --- NEW: STATE & DISTRICT SEARCH UI --- */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '12px', marginBottom: '16px', alignItems: 'end' }}>
                    <div className="field">
                        <label>State</label>
                        <select 
                            value={selectedState} 
                            onChange={(e) => {
                                setSelectedState(e.target.value);
                                setSelectedDistrict('');
                            }}
                            style={{ height: '42px', padding: '0 12px', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white', color: '#0f172a' }}
                        >
                            <option value="">-- Select State --</option>
                            {locationData.states.map((s, i) => (
                                <option key={i} value={s.state}>{s.state}</option>
                            ))}
                        </select>
                    </div>

                    <div className="field">
                        <label>District</label>
                        <input 
                            list="district-list"
                            placeholder={selectedState ? "Search or select district..." : "Select a state first"}
                            value={selectedDistrict}
                            onChange={(e) => setSelectedDistrict(e.target.value)}
                            disabled={!selectedState}
                        />
                        {/* The datalist gives us native typing search + dropdown! */}
                        <datalist id="district-list">
                            {availableDistricts.map((d, i) => (
                                <option key={i} value={d} />
                            ))}
                        </datalist>
                    </div>

                    <button 
                        onClick={addLocation}
                        disabled={!selectedState || !selectedDistrict}
                        style={{ height: '42px', width: '42px', background: '#0f172a', color: 'white', border: 'none', borderRadius: '8px', cursor: (!selectedState || !selectedDistrict) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: (!selectedState || !selectedDistrict) ? 0.5 : 1 }}
                    >
                        <Plus size={18} />
                    </button>
                </div>

                {/* Selected Locations List */}
                <div className="pin-chips">
                    {(formData.service_pincodes || []).map((pin, i) => (
                        <div key={i} className="chip">
                            <span>{pin.city}, {pin.state}</span>
                            <X size={14} className="del" onClick={() => removeLocation(pin.city, pin.state)} />
                        </div>
                    ))}
                    {(!formData.service_pincodes || formData.service_pincodes.length === 0) && (
                        <span className="no-data">No locations added yet.</span>
                    )}
                </div>
            </div>

            {/* --- NEW: PRE-SUBMISSION AGREEMENT COMPLIANCE BLOCK --- */}
            <div className="card" style={{ background: '#f8fafc !important', borderColor: '#e2e8f0 !important', padding: '16px 24px', marginTop: '10px' }}>
                {hasBeenApproved ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <ShieldCheck size={20} color="#16a34a" />
                        <span style={{ fontSize: '0.95rem', color: '#334155', lineHeight: '1.5' }}>
                            Digitally Signed & Accepted: 
                            <span 
                                style={{ color: '#d0300f', fontWeight: '700', cursor: 'pointer', marginLeft: '4px', textDecoration: 'underline' }}
                                onClick={(e) => { e.preventDefault(); setShowAgreementPopup(true); }}
                            >
                                View Master Service Agreement
                            </span>
                        </span>
                    </div>
                ) : (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <input 
                            type="checkbox" 
                            id="legalAg" 
                            checked={acceptAgreement}
                            onChange={(e) => setAcceptAgreement(e.target.checked)}
                            style={{ width: '20px', height: '20px', marginTop: '2px', cursor: 'pointer', accentColor: '#d0300f' }}
                        />
                        <label htmlFor="legalAg" style={{ fontSize: '0.95rem', color: '#334155', userSelect: 'none', lineHeight: '1.5' }}>
                            I have read and confirm that all above onboarding information is accurate. I agree to the 
                            <span 
                                style={{ color: '#d0300f', fontWeight: '700', cursor: 'pointer', marginLeft: '4px', textDecoration: 'underline' }}
                                onClick={(e) => { e.preventDefault(); setShowAgreementPopup(true); }}
                            >
                                Platform Master Service Agreement
                            </span>.
                        </label>
                    </div>
                )}
            </div>

            {/* --- ACTION BUTTONS --- */}
            <div className="action-footer">
                {formData.status === 'rejected' && (
                    <div className="alert-box error">
                        <AlertCircle size={18} /> Your profile was rejected. Please correct your details and submit again.
                    </div>
                )}
                {formData.status === 'pending' && !isDirty && (
                    <div className="alert-box warning">
                        <AlertCircle size={18} /> Your profile is under review by the Admin.
                    </div>
                )}
                {formData.status === 'updating' && !isDirty && (
                    <div className="alert-box updating">
                        <AlertCircle size={18} /> Your recent edits are under review. Your previous approved profile remains live for customers.
                    </div>
                )}
                
                {/* BUTTON MAGIC: Disabled if saving OR if not dirty and pending. Text changes automatically. */}
                <button 
                    className="submit-btn" 
                    onClick={handleValidationAndSubmit} 
                    disabled={saving || (!isDirty && isPendingStatus)}
                >
                    {saving ? 'Submitting...' : (!isDirty && isPendingStatus) ? 'Pending Review' : 'Submit for Review'}
                </button>
            </div>

            {/* --- NEW: LEGAL AGREEMENT MODAL (INDUSTRY STANDARD 0-RADIUS) --- */}
            {showAgreementPopup && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2 style={{ fontSize: '1.4rem', fontWeight: '700', textTransform: 'uppercase', margin: 0, color: '#0f172a' }}>Master Service Agreement</h2>
                            <button className="close-btn" onClick={() => setShowAgreementPopup(false)}><X size={24} /></button>
                        </div>
                        <div className="modal-body" style={{ fontFamily: 'serif', color: '#334155', fontSize: '0.95rem', lineHeight: '1.6' }}>
                            <p style={{ textAlign: 'center', color: '#64748b', fontSize: '0.85rem', marginTop: '-10px', marginBottom: '24px' }}>Digitally Accepted by Vendor during Onboarding Submission.</p>

                            <p>This Master Service Agreement ("Agreement") is entered into on this day <strong style={{color:'#d0300f'}}>{new Date().toLocaleDateString('en-GB')}</strong> ("Effective Date") between:</p>
                            
                            <div style={{ background: '#f8fafc', padding: '15px', border: '1px solid #e2e8f0', margin: '15px 0' }}>
                                <p style={{ margin: '0 0 8px 0' }}><strong>Party A:</strong> Management Baba ("Platform").</p>
                                <div style={{ borderTop: '1px dashed #cbd5e1', margin: '8px 0' }}></div>
                                <p style={{ margin: 0 }}><strong>Party B (Vendor):</strong> <strong style={{color:'#d0300f'}}>{formData.name || '[Business Name]'}</strong> ("Vendor"). POC: {formData.owner_name || '[Owner Name]'}. Contact: {formData.mobile || '[Mobile]'}. GST: {formData.legal_details?.gst || '[GST Not Provided]'}.</p>
                            </div>

                            <ol style={{ paddingLeft: '20px', margin: '20px 0' }}>
                                <li style={{ marginBottom: '12px' }}><strong style={{color:'#0f172a'}}>1. SCOPE OF SERVICES:</strong> Vendor agrees to list and provide {formData.category || 'services'} strictly within approved pincodes. Platform agrees to facilitate discovery, booking, and payment processing.</li>
                                <li style={{ marginBottom: '12px' }}><strong style={{color:'#0f172a'}}>2. PAYOUTS & COMMISSIONS:</strong> Platform fees are 10% of the base booking amount. GST is additional and passed to Govt. Vendor agrees to accept 30% online advance payouts directly to Bank Acct: *******{String(formData.bank_details?.account_no || '').slice(-4)}. 70% balance is collectable by Vendor.</li>
                                <li style={{ marginBottom: '12px' }}><strong style={{color:'#0f172a'}}>3. CANCELLATION & PENALTIES:</strong> Vendor cancellation is subject to strict financial penalties (up to maximum ₹5000/booking) depending on the time bracket of cancellation, directly debited from Vendor Wallet.</li>
                                <li style={{ marginBottom: '12px' }}><strong style={{color:'#0f172a'}}>4. CODE OF CONDUCT:</strong> Vendor must maintain service quality and behavior standards. No direct soliciting of platform customers. Platform reserves the right to suspend or delist Vendors with 3+ poor reviews.</li>
                                <li><strong style={{color:'#0f172a'}}>5. INDEMNIFICATION:</strong> Vendor agrees to indemnify, defend, and hold harmless the Platform against any liability, loss, or damage from Vendor's service default.</li>
                            </ol>

                            <div style={{ border: '1px solid #d0300f', padding: '15px', background: '#fff1f2', marginTop: '24px', color: '#be123c', fontWeight: '700', fontSize: '0.85rem' }}>
                                Disclaimer: This is a binding legal agreement. By checking the agreement box and clicking "Submit for Review," you digitally sign and accept these terms. A formalized, binding PDF copy and Certificate will be generated and issued via email upon first-time approval by our admin team.
                            </div>
                        </div>
                        <div className="modal-footer" style={{ padding: '20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                            <button 
                                onClick={() => { setAcceptAgreement(true); setShowAgreementPopup(false); }}
                                style={{ background: '#0f172a', color: 'white', border: 'none', padding: '10px 24px', fontWeight: '600', cursor: 'pointer' }}
                            >
                                I Accept
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style jsx>{`
                /* --- NEW: STRICT LEGAL MODAL CSS --- */
                .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(2px); }
                .modal-content { background: white; width: 90%; max-width: 650px; max-height: 90vh; display: flex; flex-direction: column; border-radius: 0 !important; /* NO BORDER RADIUS FOR LEGAL DOCS */ border: 1px solid #cbd5e1; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); animation: modalIn 0.3s ease-out; }
                .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
                .modal-body { padding: 20px; overflow-y: auto; flex: 1; }
                @keyframes modalIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                .close-btn { background: none; border: none; cursor: pointer; color: #64748b; padding: 4px; display: flex; }
                .close-btn:hover { color: #0f172a; }
                
                /* ISOLATION: Force box-sizing to prevent global resets from breaking layout */
                .profile-container, .profile-container * {
                    box-sizing: border-box !important;
                }

                .profile-container { 
                    display: flex; 
                    flex-direction: column; 
                    gap: 20px; 
                }

                .card { 
                    background: #ffffff !important; /* Force white background */
                    padding: 24px; 
                    border-radius: 12px; 
                    border: 1px solid #e2e8f0 !important; 
                    box-shadow: none;
                }
                
                .card-header { 
                    display: flex; 
                    align-items: center; 
                    gap: 10px; 
                    margin-bottom: 20px; 
                    padding-bottom: 15px; 
                    border-bottom: 1px solid #f1f5f9 !important; 
                }
                
                .card-header :global(.icon) { 
                    color: #d0300f !important; 
                }
                
                .card-header h3 { 
                    margin: 0; 
                    font-size: 1.1rem; 
                    color: #0f172a !important; 
                    font-weight: 700;
                }
                
                .helper { 
                    color: #64748b !important; 
                    font-size: 0.9rem; 
                    margin-top: -10px; 
                    margin-bottom: 15px; 
                }

                .grid-2 { 
                    display: grid; 
                    grid-template-columns: 1fr; 
                    gap: 16px; 
                }
                @media(min-width: 768px) { 
                    .grid-2 { grid-template-columns: 1fr 1fr; } 
                }
                
                .field { 
                    display: flex; 
                    flex-direction: column; 
                    gap: 6px; 
                    width: 100%;
                }
                .field.full-width { grid-column: 1 / -1; }
                
                .field label { 
                    font-size: 0.85rem; 
                    color: #64748b !important; 
                    font-weight: 600; 
                }
                
                /* FORCEFUL INPUT STYLING TO OVERRIDE GLOBALS */
                input { 
                    width: 100%; 
                    height: 42px !important; 
                    padding: 0 12px !important; 
                    border: 1px solid #cbd5e1 !important; 
                    border-radius: 8px !important; 
                    font-size: 0.95rem !important; 
                    outline: none; 
                    background-color: #ffffff !important; 
                    color: #0f172a !important; 
                    transition: border-color 0.2s;
                    box-shadow: none !important;
                }
                input:focus { 
                    border-color: #d0300f !important; 
                    box-shadow: 0 0 0 2px rgba(208, 48, 15, 0.1) !important;
                }
                
                /* ICON WRAPPER FIX */
                .input-icon-wrap { 
                    position: relative !important; 
                    display: flex; 
                    align-items: center; 
                    width: 100%;
                }
                
                /* Target the SVG icon strictly */
                .input-icon-wrap :global(svg) { 
                    position: absolute !important; 
                    left: 12px !important; 
                    top: 50% !important;
                    transform: translateY(-50%) !important;
                    color: #94a3b8 !important; 
                    z-index: 10 !important;
                    pointer-events: none; /* Let clicks pass through */
                }
                
                /* Padding to prevent text overlap with icon */
                .input-icon-wrap input { 
                    padding-left: 40px !important; 
                }
                
                .input-icon-wrap.locked input { 
                    background-color: #f8fafc !important; 
                    color: #94a3b8 !important; 
                    cursor: not-allowed; 
                }

                /* AGREEMENT */
                .agreement-status { 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    background: #f0fdf4 !important; 
                    padding: 12px; 
                    border-radius: 8px; 
                    margin-top: 15px; 
                    border: 1px solid #bbf7d0 !important; 
                }
                .status-badge { 
                    display: flex; 
                    align-items: center; 
                    gap: 8px; 
                    color: #166534 !important; 
                    font-weight: 600; 
                    font-size: 0.9rem; 
                }
                .link-btn { 
                    background: none !important; 
                    border: none !important; 
                    color: #16a34a !important; 
                    font-weight: 600; 
                    cursor: pointer; 
                    text-decoration: underline; 
                    font-size: 0.9rem; 
                }

                /* PINCODE SECTION */
                .pincode-search { 
                    display: flex; 
                    gap: 10px; 
                    margin-bottom: 15px; 
                }
                .pincode-search input { width: 200px; }
                
                .pincode-search button { 
                    width: 42px; 
                    height: 42px;
                    background: #0f172a !important; 
                    color: white !important; 
                    border: none !important; 
                    border-radius: 8px; 
                    cursor: pointer; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center; 
                }
                
                .pin-result { 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    background: #f8fafc !important; 
                    padding: 12px; 
                    border-radius: 8px; 
                    border: 1px solid #e2e8f0 !important; 
                    margin-bottom: 15px; 
                }
                .pin-info strong { display: block; color: #0f172a !important; font-size: 0.95rem; }
                .pin-info span { font-size: 0.85rem; color: #64748b !important; }
                
                .add-pin-btn { 
                    background: #d0300f !important; 
                    color: white !important; 
                    border: none !important; 
                    padding: 6px 12px; 
                    border-radius: 6px; 
                    cursor: pointer; 
                    display: flex; 
                    align-items: center; 
                    gap: 5px; 
                    font-size: 0.85rem; 
                }

                .pin-chips { display: flex; flex-wrap: wrap; gap: 8px; }
                .chip { 
                    display: flex; 
                    align-items: center; 
                    gap: 8px; 
                    background: #fff1f2 !important; 
                    color: #d0300f !important; 
                    padding: 6px 12px; 
                    border-radius: 20px; 
                    font-size: 0.9rem; 
                    border: 1px solid #fda4af !important; 
                }
                .chip .del { cursor: pointer; opacity: 0.6; }
                .chip .del:hover { opacity: 1; }
                .no-data { font-size: 0.9rem; color: #94a3b8; font-style: italic; }

                .fade-in { animation: fadeIn 0.3s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
                .action-footer { margin-top: 20px; display: flex; flex-direction: column; gap: 15px; align-items: flex-end; }
.submit-btn { background: #0f172a; color: white; padding: 12px 24px; border-radius: 8px; border: none; font-weight: 600; cursor: pointer; font-size: 1rem; transition: 0.2s; }
.submit-btn:hover { background: #1e293b; }
.submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.update-btn { background: white; color: #0f172a; border: 1px solid #0f172a; padding: 12px 24px; border-radius: 8px; font-weight: 600; cursor: pointer; transition: 0.2s; }
.update-btn:hover { background: #f8fafc; }
.alert-box { width: 100%; padding: 12px; border-radius: 8px; display: flex; align-items: center; gap: 10px; font-weight: 500; font-size: 0.9rem; }
.alert-box.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.alert-box.warning { background: #fffbeb; color: #92400e; border: 1px solid #fde68a; }
input:disabled { background-color: #f8fafc !important; color: #64748b !important; cursor: not-allowed; border-color: #e2e8f0 !important; }
.alert-box.updating { background: #e0e7ff; color: #4338ca; border: 1px solid #c7d2fe; }
            `}</style>
        </div>
    );
}
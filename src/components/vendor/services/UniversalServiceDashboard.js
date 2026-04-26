import { useState, useEffect } from 'react';
import { getVendorSchema } from '../../../data/vendorConfig';
import PackageBuilder from './PackageBuilder';
import MasterPackageBuilder from './MasterPackageBuilder';
import { Plus, Edit2, Trash2, Package, IndianRupee, Upload, Image as ImageIcon, Loader, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { createClient } from '@supabase/supabase-js';

export default function UniversalServiceDashboard({ formData, handleInputChange, onSave, saving }) {
    // --- FIXED: MULTI-CATEGORY STATES & SAFE PARSING ---
    let parsedCategories = ['VENUE'];
    if (Array.isArray(formData.category)) {
        parsedCategories = formData.category;
    } else if (typeof formData.category === 'string') {
        try {
            const asArray = JSON.parse(formData.category);
            if (Array.isArray(asArray)) parsedCategories = asArray;
            else throw new Error();
        } catch (e) {
            parsedCategories = formData.category.replace(/[\[\]"'}{]/g, '').split(',').map(s => s.trim()).filter(Boolean);
        }
    }
    
    const availableCategories = parsedCategories.length > 0 ? parsedCategories : ['VENUE'];
    const inactiveCats = formData.details?.inactive_categories || [];
    const activeOnlyCats = availableCategories.filter(c => !inactiveCats.includes(c));
    // Default to the first ACTIVE category, or fallback to the first one if all are inactive
    const safeActiveCat = String(activeOnlyCats.length > 0 ? activeOnlyCats[0] : availableCategories[0]).replace(/[\[\]"'}{]/g, '').trim();
    const [activeCategory, setActiveCategory] = useState(safeActiveCat);
    
    // --- 100% CRASH-PROOF SCHEMA EXTRACTOR ---
    // FIXED: Tied directly to activeCategory so the dropdown instantly updates the builder!
    const catUpper = activeCategory ? activeCategory.toUpperCase() : '';
    const formattedCat = activeCategory ? (activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1).toLowerCase()) : 'Default';
    let rawSchema = getVendorSchema(activeCategory) || getVendorSchema(catUpper) || getVendorSchema(formattedCat) || getVendorSchema('default') || {};
    
    const schema = Array.isArray(rawSchema) 
        ? { options: rawSchema } 
        : (rawSchema.options ? rawSchema : { options: ['Standard Service', 'Premium Service', 'Custom Request'] });

    const [isBuilderOpen, setIsBuilderOpen] = useState(false);
    const [isMasterBuilderOpen, setIsMasterBuilderOpen] = useState(false); // --- FIXED: ADDED MASTER STATE ---
    const [editingPackage, setEditingPackage] = useState(null);

    // --- NEW: EDIT MODE TRACKING ---
    const [savedState, setSavedState] = useState(JSON.stringify(formData));
    
    // --- NEW: DIRECT SAVE TRIGGER STATE ---
    const [pendingSave, setPendingSave] = useState(false);

    useEffect(() => {
        setSavedState(JSON.stringify(formData));
    }, [formData.status]);

    // --- NEW: EXECUTES DB SAVE AUTOMATICALLY AFTER STATE SYNC ---
    useEffect(() => {
        if (pendingSave) {
            onSave();
            setPendingSave(false);
        }
    }, [formData, pendingSave, onSave]);

    const isDirty = JSON.stringify(formData) !== savedState;
    const isPendingStatus = formData.status === 'pending' || formData.status === 'updating';

    // --- NEW: GALLERY & WEBP CONVERTER (No Admin Verify Needed) ---
    const [uploadingGallery, setUploadingGallery] = useState(false);
    const [galleryFilterCat, setGalleryFilterCat] = useState('ALL');
    const galleryImages = formData.details?.gallery || [];

    // --- NEW: ALBUM MODAL, PAGINATION & URL SYNC STATES ---
    const [activeGalleryModal, setActiveGalleryModal] = useState(null);
    const [galleryPage, setGalleryPage] = useState(1);
    const GALLERY_PER_PAGE = 20;

    // --- NEW: DELETE CONFIRMATION MODAL STATE ---
    const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, type: null, payload: null });

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const cat = params.get('gallery');
            if (cat) {
                setActiveGalleryModal(cat);
                setGalleryPage(Number(params.get('gpage')) || 1);
            }
        }
    }, []);

    const updateGalleryUrl = (cat, page) => {
        if (typeof window !== 'undefined') {
            const url = new URL(window.location);
            if (cat) {
                url.searchParams.set('gallery', cat);
                url.searchParams.set('gpage', page);
            } else {
                url.searchParams.delete('gallery');
                url.searchParams.delete('gpage');
            }
            window.history.pushState({}, '', url);
        }
    };

    const openGalleryModal = (cat) => { setActiveGalleryModal(cat); setGalleryPage(1); updateGalleryUrl(cat, 1); };
    const closeGalleryModal = () => { setActiveGalleryModal(null); updateGalleryUrl(null, 1); };
    const handleGalleryPageChange = (newPage) => { setGalleryPage(newPage); updateGalleryUrl(activeGalleryModal, newPage); };

    const handleGalleryUpload = async (e) => {
        const files = Array.from(e.target.files);
        if (!files.length) return;
        setUploadingGallery(true);
        
        const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
        try {
            let newGallery = [...galleryImages];
            for (const file of files) {
                // Browser-side WebP Conversion!
                const webpFile = await new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const img = new window.Image();
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            canvas.width = img.width; canvas.height = img.height;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0);
                            canvas.toBlob((blob) => {
                                resolve(new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".webp", { type: 'image/webp' }));
                            }, 'image/webp', 0.8);
                        };
                        img.src = event.target.result;
                    };
                    reader.readAsDataURL(file);
                });

                const fileName = `vendor-${formData.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.webp`;
                const { error: uploadErr } = await supabase.storage.from('vendor-gallery').upload(fileName, webpFile);
                if (uploadErr) throw uploadErr;
                
                const { data: publicUrlData } = supabase.storage.from('vendor-gallery').getPublicUrl(fileName);
                
                // --- FIXED: USE REACT STATE OR ACTIVE MODAL INSTEAD OF DOM GET ELEMENT ---
                const uploadCat = activeGalleryModal || galleryFilterCat || 'ALL';
                newGallery.push({ url: publicUrlData.publicUrl, category: uploadCat });
            }

            const updatedDetails = { ...formData.details, gallery: newGallery };
            
            // FIXED: Securely route through the Gateway to bypass RLS, but hit the new endpoint that ignores Admin Review!
            const apiRes = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'updateGallery',
                    payload: { vendorId: formData.id, updatedDetails }
                })
            });
            const apiData = await apiRes.json();
            if (!apiData.success) throw new Error("DB Gateway Update Failed");
            
            // --- FIXED: Pass the correct event object structure to update local state instantly! ---
            handleInputChange({ target: { name: 'details', value: updatedDetails } });
            
            setSavedState(JSON.stringify({ ...formData, details: updatedDetails })); 
            toast.success("Images uploaded & auto-saved!");
        } catch (error) {
            console.error("Upload error:", error);
            toast.error(`Upload failed: ${error.message}`);
        } finally {
            setUploadingGallery(false);
        }
    };

    const removeGalleryImage = async (imgToRemove) => {
        try {
            // --- FIXED: Safely filter both legacy string URLs and new structured objects ---
            const newGallery = galleryImages.filter(img => {
                const currentUrl = typeof img === 'object' ? img.url : img;
                const removeUrl = typeof imgToRemove === 'object' ? imgToRemove.url : imgToRemove;
                return currentUrl !== removeUrl;
            });

            const updatedDetails = { ...formData.details, gallery: newGallery };
            
            const apiRes = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'updateGallery',
                    payload: { vendorId: formData.id, updatedDetails }
                })
            });
            
            // --- FIXED: Pass the correct event object structure to update local state instantly! ---
            handleInputChange({ target: { name: 'details', value: updatedDetails } });
            
            setSavedState(JSON.stringify({ ...formData, details: updatedDetails }));
            toast.success("Image removed!");
            setDeleteConfirm({ isOpen: false, type: null, payload: null }); // --- CLOSE MODAL ---
        } catch(e) {
            console.error("Delete error:", e);
            toast.error("Failed to remove image");
        }
    };

    // Access the packages array (default to empty)
    const packages = formData.details?.packages || [];

    const handleSavePackage = (newPkg) => {
        let updatedPackages;
        // --- FIXED: Attach category from builder OR current tab ---
        const pkgWithCategory = { ...newPkg, category: newPkg.category || activeCategory };
        const pkgToSave = { ...pkgWithCategory, is_pending: true };

        if (editingPackage) {
            // Update existing package
            updatedPackages = packages.map(p => p.id === newPkg.id ? pkgToSave : p);
        } else {
            // Add new package
            updatedPackages = [...packages, pkgToSave];
        }

        // 1. Update Packages Array
        handleInputChange({
            target: { name: 'details.packages', value: updatedPackages }
        });

        // 2. Auto-calculate and instantly update Max Price
        const maxPrice = Math.max(...updatedPackages.map(p => Number(p.price) || 0), 0);
        handleInputChange({
            target: { name: 'max_price', value: maxPrice > 0 ? maxPrice : '' }
        });

        setIsBuilderOpen(false);
        setIsMasterBuilderOpen(false); // --- FIXED: CLOSE MASTER BUILDER ON SAVE ---
        setEditingPackage(null);
        setPendingSave(true);
    };

    const handleDeletePackage = (id) => {
        const updatedPackages = packages.filter(p => p.id !== id);
        
        // 1. Update Packages Array
        handleInputChange({
            target: { name: 'details.packages', value: updatedPackages }
        });

        // 2. FIXED: Auto-calculate and instantly update Max Price
        const maxPrice = Math.max(...updatedPackages.map(p => Number(p.price) || 0), 0);
        handleInputChange({
            target: { name: 'max_price', value: maxPrice > 0 ? maxPrice : '' }
        });

        setPendingSave(true);
        setDeleteConfirm({ isOpen: false, type: null, payload: null }); // --- CLOSE MODAL ---
    };

    const openEdit = (pkg) => {
        setEditingPackage(pkg);
        // --- FIXED: ROUTE TO CORRECT BUILDER FOR MASTER PACKAGES ---
        if (pkg.categories && pkg.categories.length > 0) {
            setIsMasterBuilderOpen(true);
        } else {
            setIsBuilderOpen(true);
        }
    };

    return (
        <div className="universal-dashboard premium-ui">
            <div className="grid-stack">
                
                {/* 1. BASIC INFO & PRICING RANGE (PREMIUM CARD) */}
                <div className="prem-card">
                    <div className="prem-header">
                        <h3>Basic Info & Pricing</h3>
                        <p className="helper-text">Set your base pricing range to appear on your card.</p>
                    </div>
                    
                    <div className="input-grid">
                        <div className="input-group">
                            <label>Min Price (₹)</label>
                            <div className="input-wrapper">
                                <span className="input-icon">₹</span>
                                <input 
                                    type="number" 
                                    name="min_price" 
                                    value={formData.min_price || ''} 
                                    onChange={(e) => {
                                        const newMin = Number(e.target.value);
                                        const currentMax = Number(formData.max_price || 0);
                                        if (currentMax > 0 && newMin > currentMax && e.target.value !== '') {
                                            toast.error(`Min Price must be less than Max Price (₹${currentMax})`);
                                        } else {
                                            handleInputChange(e);
                                        }
                                    }} 
                                    placeholder="e.g. 2000"
                                    className="prem-input has-icon"
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label>Max Price (₹) <span className="label-note">(Auto-fetched)</span></label>
                            <div className="input-wrapper">
                                <span className="input-icon">₹</span>
                                <input 
                                    type="number" 
                                    name="max_price" 
                                    value={formData.max_price || ''} 
                                    placeholder="Auto-calculated"
                                    readOnly
                                    className="prem-input has-icon read-only"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="input-group full-width">
                        <label>Years Experience</label>
                        <input 
                            type="number" 
                            name="details.experience" 
                            value={formData.details?.experience || ''} 
                            onChange={handleInputChange} 
                            placeholder="e.g. 5"
                            className="prem-input"
                        />
                    </div>

                    <div className="input-group full-width">
                        <label>About Business <span className="label-note">(No phone numbers allowed)</span></label>
                        <textarea 
                            name="details.about" 
                            rows="4" 
                            value={formData.details?.about || ''} 
                            onChange={(e) => {
                                if (/\d/.test(e.target.value)) {
                                    toast.error("Numbers and contact details are not allowed in the description.");
                                } else {
                                    handleInputChange(e);
                                }
                            }} 
                            placeholder="Describe your business, specialty, and what makes you unique..."
                            className="prem-input"
                        />
                    </div>
                    
                    <div className="save-action-bar">
                        {isPendingStatus && (
                            <div className="pending-alert">
                                Your profile is under review. Changes won't go live until approved.
                            </div>
                        )}
                        <button 
                            className="btn-solid green" 
                            onClick={onSave} 
                            disabled={saving || (!isDirty && isPendingStatus)}
                        >
                            {saving ? "Saving Details..." : (!isDirty && isPendingStatus) ? "Pending Review" : "Save Basic Info"}
                        </button>
                    </div>
                </div>

                {/* 2. GALLERY ALBUMS (PREMIUM UI) */}
                <div className="prem-card">
                    <div className="prem-header">
                        <h3><ImageIcon size={18} color="#d0300f" style={{ display: 'inline', verticalAlign: 'text-bottom' }} /> Portfolio Gallery</h3>
                        <p className="helper-text">Manage your photos by category. Click an album to view or upload.</p>
                    </div>
                    
                    {(() => {
                        // --- FIXED: Bucket images ONLY into Active Category Folders ---
                        const galleryBuckets = {};
                        activeOnlyCats.forEach(cat => { galleryBuckets[cat.toUpperCase()] = []; });
                        
                        galleryImages.forEach(img => {
                            const imgCat = typeof img === 'object' ? (img.category || 'GENERAL').toUpperCase() : 'GENERAL';
                            // Only add to bucket if it belongs to a currently active category
                            if (galleryBuckets[imgCat] !== undefined) {
                                galleryBuckets[imgCat].push(img);
                            }
                        });

                        return (
                            <div className="album-grid">
                                {activeOnlyCats.map(cat => {
                                    const catUpper = cat.toUpperCase();
                                    const photos = galleryBuckets[catUpper] || [];
                                    const coverPhoto = photos.length > 0 ? (typeof photos[0] === 'object' ? photos[0].url : photos[0]) : null;

                                    return (
                                        <div key={catUpper} className="album-card" onClick={() => openGalleryModal(catUpper)}>
                                            <div className="album-cover">
                                                {coverPhoto ? (
                                                    <img src={coverPhoto} alt={`${catUpper} Cover`} />
                                                ) : (
                                                    <div className="album-placeholder"><ImageIcon size={32} color="#cbd5e1" /></div>
                                                )}
                                                <div className="album-overlay">
                                                    <span className="photo-count">{photos.length} Photos</span>
                                                </div>
                                            </div>
                                            <h4 className="album-title">{catUpper}</h4>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    })()}
                </div>

                {/* --- FULL SCREEN PAGINATED GALLERY MODAL --- */}
                {activeGalleryModal && (() => {
                    const photos = galleryImages.filter(img => {
                        const imgCat = typeof img === 'object' ? (img.category || 'GENERAL').toUpperCase() : 'GENERAL';
                        return imgCat === activeGalleryModal;
                    });
                    const totalPages = Math.ceil(photos.length / GALLERY_PER_PAGE) || 1;
                    const currentPhotos = photos.slice((galleryPage - 1) * GALLERY_PER_PAGE, galleryPage * GALLERY_PER_PAGE);

                    return (
                        <div className="gallery-modal-overlay">
                            <div className="gallery-modal-content">
                                <div className="gm-header">
                                    <div className="gm-title-col">
                                        <h3>{activeGalleryModal} Gallery</h3>
                                        <span>{photos.length} Total Photos</span>
                                    </div>
                                    <div className="gm-actions">
                                        <input 
                                            type="file" 
                                            id="modal-gallery-upload" 
                                            multiple 
                                            accept="image/*" 
                                            onChange={handleGalleryUpload} 
                                            style={{ display: 'none' }} 
                                        />
                                        <label htmlFor="modal-gallery-upload" className="btn-solid dark small-btn">
                                            {uploadingGallery ? <Loader size={16} className="spin" /> : <Upload size={16} />}
                                            {uploadingGallery ? 'Uploading...' : 'Upload Photos'}
                                        </label>
                                        <button className="btn-close-modal" onClick={closeGalleryModal}><X size={24} /></button>
                                    </div>
                                </div>

                                <div className="gm-body">
                                    {currentPhotos.length > 0 ? (
                                        <div className="gallery-grid">
                                            {currentPhotos.map((img, idx) => {
                                                const imgUrl = typeof img === 'object' ? img.url : img;
                                                return (
                                                    <div key={idx} className="gallery-item">
                                                        <img src={imgUrl} alt="Gallery" />
                                                        <button className="del-img-btn" onClick={() => setDeleteConfirm({ isOpen: true, type: 'image', payload: img })}>
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="empty-gallery">No images uploaded for {activeGalleryModal} yet.</div>
                                    )}
                                </div>

                                {totalPages > 1 && (
                                    <div className="gm-footer">
                                        <div className="pagination-bar">
                                            <button className="page-btn" disabled={galleryPage === 1} onClick={() => handleGalleryPageChange(galleryPage - 1)}><ChevronLeft size={16}/></button>
                                            <span className="page-indicator">Page {galleryPage} of {totalPages}</span>
                                            <button className="page-btn" disabled={galleryPage === totalPages} onClick={() => handleGalleryPageChange(galleryPage + 1)}><ChevronRight size={16}/></button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* --- 3. PREMIUM CATEGORY SWITCHER --- */}
                {availableCategories.length > 1 && (
                    <div className="category-switcher-card">
                        <label className="switcher-label">Service Category:</label>
                        <select 
                            value={activeCategory} 
                            onChange={(e) => setActiveCategory(e.target.value)}
                            className="switcher-select"
                        >
                            {availableCategories.map(cat => {
                                const isInactive = (formData.details?.inactive_categories || []).includes(cat);
                                return (
                                    <option key={cat} value={cat} disabled={isInactive}>
                                        {cat.toUpperCase()} {isInactive ? '(INACTIVE)' : ''}
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                )}

                {/* 4. PACKAGE MANAGER (PREMIUM UI & MASTER SEPARATION) */}
                <div className="prem-card">
                    <div className="prem-header package-header">
                        <div>
                            <h3>Packages & Master Services</h3>
                            <p className="helper-text">Manage standard packages for {activeCategory.toLowerCase()} or create multi-category Master Packages.</p>
                        </div>
                        {!(isBuilderOpen || isMasterBuilderOpen) && (
                            <div className="header-actions">
                                <button className="btn-solid dark" onClick={() => { setEditingPackage(null); setIsBuilderOpen(true); }}>
                                    <Plus size={16} /> Create Standard Package
                                </button>
                                <button className="btn-solid brand" onClick={() => { setEditingPackage(null); setIsMasterBuilderOpen(true); }}>
                                    <Plus size={16} /> Master Package Builder
                                </button>
                            </div>
                        )}
                    </div>

                    {isBuilderOpen && (
                        <PackageBuilder 
                            availableCategories={availableCategories}
                            initialCategory={activeCategory}
                            schema={schema} 
                            onSave={handleSavePackage} 
                            onCancel={() => setIsBuilderOpen(false)}
                            initialData={editingPackage}
                        />
                    )}

                    {isMasterBuilderOpen && (
                        <MasterPackageBuilder 
                            availableCategories={availableCategories}
                            onSave={handleSavePackage} 
                            onCancel={() => setIsMasterBuilderOpen(false)}
                            initialData={editingPackage}
                        />
                    )}

                    {/* --- FIXED: CLEARLY SEPARATED PACKAGE GRIDS --- */}
                    {!(isBuilderOpen || isMasterBuilderOpen) && (
                        <div className="packages-container">
                            
                            {/* MASTER PACKAGES (Always visible if they exist) */}
                            {(() => {
                                const masterPkgs = packages.filter(p => p.categories && p.categories.length > 0);
                                if (masterPkgs.length === 0) return null;
                                return (
                                    <div className="pkg-section">
                                        <h4 className="section-title">Master Packages <span className="badge master-badge">MULTI-CATEGORY</span></h4>
                                        <div className="packages-grid">
                                            {masterPkgs.map(pkg => (
                                                <div key={pkg.id} className="pkg-card master">
                                                <div className="pkg-head">
                                                    <div className="pkg-title-col">
                                                        <div className="pkg-title">
                                                            <Package size={18} className="pkg-icon master-icon" />
                                                            <strong>{pkg.name}</strong>
                                                        </div>
                                                        <div className="master-cats-wrapper">
                                                            {pkg.categories.map((c, i) => (
                                                                <span key={i} className="badge cat-badge">{c}</span>
                                                            ))}
                                                        </div>
                                                        {/* --- FIXED: RESTORED STATUS BADGE FOR MASTER PACKAGES --- */}
                                                        {(() => {
                                                            const isGlobalPending = formData?.status === 'pending';
                                                            const isGlobalApproved = formData?.status === 'approved';
                                                            let pStatus = 'Active & Live';
                                                            let pClass = 'approved';
                                                            
                                                            if (isGlobalPending) {
                                                                pStatus = 'Pending Review'; pClass = 'pending';
                                                            } else if (!isGlobalApproved && pkg.is_pending) {
                                                                pStatus = formData?.status === 'rejected' ? 'Action Required' : 'Pending Review';
                                                                pClass = formData?.status === 'rejected' ? 'rejected' : 'pending';
                                                            }

                                                            return <span className={`badge status-badge ${pClass}`}>{pStatus}</span>;
                                                        })()}
                                                    </div>
                                                    <div className="pkg-price-col">
                                                        <span className="price-val">₹{parseInt(pkg.price).toLocaleString()}</span>
                                                        <span className="price-unit">/ {pkg.unit?.replace('Fixed Price', 'Pkg') || pkg.unit_type || 'Unit'}</span>
                                                    </div>
                                                </div>
                                                    
                                                    <div className="pkg-body">
                                                        {pkg.description && <p className="pkg-desc">{pkg.description}</p>}
                                                        <div className="pkg-items">
                                                            {pkg.items && pkg.items.slice(0, 5).map((item, i) => (
                                                                <span key={i} className="item-tag master-tag">
                                                                    <strong>{item.qty}</strong> {item.name}
                                                                </span>
                                                            ))}
                                                            {pkg.items && pkg.items.length > 5 && <span className="item-more">+{pkg.items.length - 5} more</span>}
                                                        </div>
                                                    </div>

                                                    <div className="pkg-actions">
                                                        <button className="btn-outline dark small" onClick={() => openEdit(pkg)}>
                                                            <Edit2 size={14} /> Edit
                                                        </button>
                                                        <button className="btn-outline red small" onClick={() => setDeleteConfirm({ isOpen: true, type: 'package', payload: pkg.id })}>
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* STANDARD CATEGORY PACKAGES */}
                            <div className="pkg-section">
                                <h4 className="section-title">{activeCategory.toUpperCase()} Packages</h4>
                                <div className="packages-grid">
                                    {(() => {
                                        const standardPkgs = packages.filter(p => p.category === activeCategory && (!p.categories || p.categories.length === 0));
                                        
                                        if (standardPkgs.length === 0) {
                                            return (
                                                <div className="empty-box" onClick={() => setIsBuilderOpen(true)}>
                                                    <Plus size={24} />
                                                    <p>Create a Standard Package</p>
                                                </div>
                                            );
                                        }

                                        return standardPkgs.map(pkg => (
                                            <div key={pkg.id} className="pkg-card">
                                                <div className="pkg-head">
                                                    <div className="pkg-title-col">
                                                        <div className="pkg-title">
                                                            <Package size={18} className="pkg-icon" />
                                                            <strong>{pkg.name}</strong>
                                                        </div>
                                                        {(() => {
                                                            const isGlobalPending = formData?.status === 'pending';
                                                            const isGlobalApproved = formData?.status === 'approved';
                                                            let pStatus = 'Active & Live';
                                                            let pClass = 'approved';
                                                            
                                                            if (isGlobalPending) {
                                                                pStatus = 'Pending Review'; pClass = 'pending';
                                                            } else if (!isGlobalApproved && pkg.is_pending) {
                                                                pStatus = formData?.status === 'rejected' ? 'Action Required' : 'Pending Review';
                                                                pClass = formData?.status === 'rejected' ? 'rejected' : 'pending';
                                                            }

                                                            return <span className={`badge status-badge ${pClass}`}>{pStatus}</span>;
                                                        })()}
                                                    </div>
                                                    <div className="pkg-price-col">
                                                        <span className="price-val">₹{parseInt(pkg.price).toLocaleString()}</span>
                                                        <span className="price-unit">/ {pkg.unit?.replace('Fixed Price', 'Pkg') || pkg.unit_type || 'Unit'}</span>
                                                    </div>
                                                </div>
                                                
                                                <div className="pkg-body">
                                                    {pkg.description && <p className="pkg-desc">{pkg.description}</p>}
                                                    <div className="pkg-items">
                                                        {pkg.items && pkg.items.slice(0, 5).map((item, i) => (
                                                            <span key={i} className="item-tag">
                                                                <strong>{item.qty}</strong> {item.name}
                                                            </span>
                                                        ))}
                                                        {pkg.items && pkg.items.length > 5 && <span className="item-more">+{pkg.items.length - 5} more</span>}
                                                    </div>
                                                </div>

                                                <div className="pkg-actions">
                                                    <button className="btn-outline dark small" onClick={() => openEdit(pkg)}>
                                                        <Edit2 size={14} /> Edit
                                                    </button>
                                                    <button className="btn-outline red small" onClick={() => setDeleteConfirm({ isOpen: true, type: 'package', payload: pkg.id })}>
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        ));
                                    })()}
                                </div>
                            </div>

                            </div>
                    )}
                </div>

                {/* --- NEW: DELETE CONFIRMATION MODAL --- */}
                {deleteConfirm.isOpen && (
                    <div className="gallery-modal-overlay" style={{ zIndex: 99999 }}>
                        <div className="gallery-modal-content" style={{ width: '90%', maxWidth: '400px', height: 'auto', minHeight: 'auto', padding: '24px', borderRadius: '12px', animation: 'scaleUp 0.2s ease' }}>
                            <h3 style={{ margin: '0 0 12px 0', color: '#0f172a', fontSize: '1.25rem', fontWeight: '700' }}>Confirm Deletion</h3>
                            <p style={{ margin: '0 0 24px 0', color: '#475569', fontSize: '0.95rem', lineHeight: '1.5' }}>
                                Are you sure you want to delete this {deleteConfirm.type}? This action cannot be undone.
                            </p>
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button 
                                    onClick={() => setDeleteConfirm({ isOpen: false, type: null, payload: null })}
                                    style={{ padding: '10px 16px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', color: '#475569', transition: '0.2s' }}
                                    onMouseOver={(e) => e.currentTarget.style.background = '#f1f5f9'}
                                    onMouseOut={(e) => e.currentTarget.style.background = '#f8fafc'}
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={() => {
                                        if (deleteConfirm.type === 'package') handleDeletePackage(deleteConfirm.payload);
                                        else if (deleteConfirm.type === 'image') removeGalleryImage(deleteConfirm.payload);
                                    }}
                                    style={{ padding: '10px 16px', background: '#dc2626', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', color: 'white', transition: '0.2s' }}
                                    onMouseOver={(e) => e.currentTarget.style.background = '#b91c1c'}
                                    onMouseOut={(e) => e.currentTarget.style.background = '#dc2626'}
                                >
                                    Yes, Delete
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
    
            <style jsx>{`
                /* --- PREMIUM UI STYLES --- */
                * { font-family: 'Inter', system-ui, sans-serif; box-sizing: border-box; }
                
                .universal-dashboard.premium-ui { width: 100%; }
                .grid-stack { display: flex; flex-direction: column; gap: 24px; }
                
                /* CARDS */
                .prem-card { background: white; border-radius: 10px; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px -10px rgba(15,23,42,0.05); padding: 24px; }
                .prem-header { border-bottom: 1px dashed #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; }
                .prem-header h3 { margin: 0 0 6px 0; color: #0f172a; font-size: 1.25rem; font-weight: 700; }
                .helper-text { margin: 0; color: #64748b; font-size: 0.9rem; font-weight: 500; }

                /* INPUTS */
                .input-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
                .input-group { display: flex; flex-direction: column; gap: 6px; }
                .input-group.full-width { margin-bottom: 16px; }
                .input-group label { font-size: 0.85rem; font-weight: 700; color: #475569; }
                .label-note { font-weight: 500; color: #94a3b8; font-size: 0.75rem; margin-left: 4px; }
                
                .input-wrapper { position: relative; display: flex; align-items: center; width: 100%; }
                .input-icon { position: absolute; left: 14px; color: #64748b; font-weight: 700; font-size: 0.95rem; pointer-events: none; }
                
                .prem-input { width: 100%; padding: 12px 16px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; font-weight: 600; color: #0f172a; background: #ffffff; outline: none; transition: 0.2s; }
                .prem-input:focus { border-color: #0f172a; box-shadow: 0 0 0 3px rgba(15,23,42,0.05); }
                .prem-input.has-icon { padding-left: 32px; }
                .prem-input.read-only { background: #f8fafc; color: #94a3b8; cursor: not-allowed; border-style: dashed; }

                /* ACTIONS & BUTTONS */
                .save-action-bar { display: flex; flex-direction: column; align-items: flex-end; margin-top: 24px; padding-top: 20px; border-top: 1px dashed #e2e8f0; }
                .pending-alert { margin-bottom: 12px; font-size: 0.85rem; font-weight: 600; color: #d97706; background: #fffbeb; padding: 10px 14px; border-radius: 8px; border: 1px dashed #fcd34d; }
                
                .btn-solid { padding: 12px 24px; border-radius: 8px; font-weight: 700; font-size: 0.95rem; border: none; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px; white-space: nowrap; }
                .btn-solid:disabled { opacity: 0.6; cursor: not-allowed; }
                .btn-solid.green { background: #16a34a; color: white; }
                .btn-solid.green:hover:not(:disabled) { background: #15803d; }
                .btn-solid.dark { background: #0f172a; color: white; }
                .btn-solid.dark:hover:not(:disabled) { background: #1e293b; }
                .btn-solid.brand { background: #d0300f; color: white; }
                .btn-solid.brand:hover:not(:disabled) { background: #b91c1c; }

                .btn-outline { padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 0.85rem; border: 1px solid; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; gap: 6px; background: white; }
                .btn-outline.dark { border-color: #cbd5e1; color: #334155; }
                .btn-outline.dark:hover { background: #f8fafc; border-color: #94a3b8; }
                .btn-outline.red { border-color: #fecaca; color: #dc2626; }
                .btn-outline.red:hover { background: #fef2f2; }
                .btn-outline.small { padding: 6px 12px; font-size: 0.8rem; }

                /* GALLERY UPLOAD UI */
                .gallery-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; margin-bottom: 20px; }
                .gh-left h3 { margin: 0 0 4px 0; display: flex; align-items: center; gap: 8px; color: #0f172a; font-size: 1.1rem; font-weight: 700; }
                .gh-right { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
                
                .prem-select { padding: 10px 16px; border-radius: 8px; border: 1px solid #cbd5e1; outline: none; font-size: 0.9rem; font-weight: 600; background: white; color: #0f172a; cursor: pointer; }
                .prem-select.large { border-width: 2px; border-color: #0f172a; padding: 12px 20px; }
                
                .upload-btn { display: flex; align-items: center; gap: 8px; background: #0f172a; color: white; padding: 10px 20px; border-radius: 8px; font-weight: 700; font-size: 0.9rem; cursor: pointer; transition: 0.2s; }
                .upload-btn:hover:not(.disabled) { background: #1e293b; }
                .upload-btn.disabled { background: #e2e8f0; color: #94a3b8; cursor: not-allowed; }
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }

                /* --- FIXED: GALLERY BUCKETS CSS --- */
                .gallery-buckets-container { display: flex; flex-direction: column; gap: 20px; }
                .gallery-bucket { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
                
                .bucket-title { margin: 0 0 12px 0; font-size: 0.95rem; font-weight: 700; color: #0f172a; text-transform: uppercase; display: flex; align-items: center; gap: 8px; }
                .bucket-count { font-size: 0.75rem; color: #64748b; font-weight: 600; background: #e2e8f0; padding: 2px 8px; border-radius: 10px; }
                
                /* Horizontal Scroll for Buckets */
                .bucket-grid { display: flex; overflow-x: auto; gap: 16px; padding-bottom: 8px; scrollbar-width: thin; }
                .bucket-grid::-webkit-scrollbar { height: 6px; }
                .bucket-grid::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 6px; }
                
                .gallery-item { flex: 0 0 130px; width: 130px; height: 130px; position: relative; border-radius: 0px; overflow: hidden; border: 1px solid #cbd5e1; background: #ffffff; }
                .gallery-item img { width: 100%; height: 100%; object-fit: cover;  }
                .del-img-btn { position: absolute; top: 6px; right: 6px; background: rgba(255,255,255,0.95); border: none; border-radius: 50%; padding: 6px; cursor: pointer; color: #ef4444; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
                .del-img-btn:hover { background: #fee2e2; }
                
                .empty-gallery { text-align: center; padding: 40px 20px; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1; color: #64748b; font-size: 0.95rem; font-weight: 500; }

                /* SWITCHER CARD */
                .switcher-card { display: flex; align-items: center; gap: 16px; background: #f8fafc; flex-wrap: wrap; }
                .switcher-label { font-size: 0.85rem; font-weight: 700; color: #475569; text-transform: uppercase; }

                /* PACKAGES MANAGER - SEPARATED SECTIONS */
                .packages-container { display: flex; flex-direction: column; gap: 32px; }
                .pkg-section { display: flex; flex-direction: column; gap: 16px; }
                .section-title { margin: 0; font-size: 1.1rem; color: #0f172a; font-weight: 700; display: flex; align-items: center; gap: 12px; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; }
                
                .package-header { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px; }
                .header-actions { display: flex; gap: 12px; flex-wrap: wrap; }
                
                .packages-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
                
                .pkg-card { background: white; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; display: flex; flex-direction: column; transition: 0.2s; position: relative; }
                .pkg-card:hover { border-color: #cbd5e1; box-shadow: 0 10px 20px -5px rgba(15,23,42,0.05); }
                
                .pkg-card.master { border: 2px solid #0ea5e9; background: #f0f9ff; }
                .pkg-card.master:hover { border-color: #0284c7; box-shadow: 0 10px 20px -5px rgba(14,165,233,0.15); }

                .pkg-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px dashed #e2e8f0; }
                .pkg-card.master .pkg-head { border-bottom-color: #bae6fd; }
                
                .pkg-title-col { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
                .pkg-title { display: flex; align-items: center; gap: 8px; color: #0f172a; font-size: 1.05rem; }
                .pkg-card.master .pkg-title strong { color: #0369a1; }
                .pkg-icon { color: #d0300f; }
                .master-icon { color: #0ea5e9; }
                
                .master-cats-wrapper { display: flex; gap: 4px; flex-wrap: wrap; }
                
                .badge { font-size: 0.65rem; font-weight: 700; padding: 3px 8px; border-radius: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
                .master-badge { background: #0ea5e9; color: white; }
                .cat-badge { background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }
                
                .status-badge.approved { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
                .status-badge.pending { background: #fffbeb; color: #d97706; border: 1px solid #fde68a; }
                .status-badge.rejected { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }

                .pkg-price-col { text-align: right; display: flex; flex-direction: column; align-items: flex-end; }
                .price-val { font-size: 1.2rem; font-weight: 700; color: #0f172a; }
                .price-unit { font-size: 0.75rem; color: #64748b; font-weight: 500; }

                .pkg-body { flex: 1; margin-bottom: 40px; }
                .pkg-desc { font-size: 0.9rem; color: #475569; margin: 0 0 16px; line-height: 1.5; }
                
                .pkg-items { display: flex; flex-wrap: wrap; gap: 8px; }
                .item-tag { background: #f8fafc; border: 1px solid #e2e8f0; padding: 4px 10px; border-radius: 10px; font-size: 0.8rem; color: #334155; font-weight: 500; }
                .item-tag strong { color: #d0300f; font-weight: 700; }
                .master-tag { background: white; border-color: #e0f2fe; }
                .master-tag strong { color: #0ea5e9; }
                .item-more { font-size: 0.75rem; color: #94a3b8; font-weight: 600; padding: 4px; }

                .pkg-actions { position: absolute; bottom: 20px; right: 20px; display: flex; gap: 10px; }

                .empty-box { grid-column: 1 / -1; border: 2px dashed #cbd5e1; border-radius: 10px; height: 160px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: #94a3b8; cursor: pointer; transition: 0.2s; background: #f8fafc; }
                .empty-box:hover { border-color: #d0300f; color: #d0300f; background: #fff1f2; }
                .empty-box p { margin: 0; font-weight: 600; font-size: 0.95rem; }
                /* --- NEW: ALBUM GRID --- */
                .album-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 20px; }
                .album-card { cursor: pointer; transition: transform 0.2s; display: flex; flex-direction: column; gap: 10px; }
                .album-card:hover { }
                .album-cover { position: relative; aspect-ratio: 4/3; border-radius: 10px; overflow: hidden; background: #f8fafc; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
                .album-cover img { width: 100%; height: 100%; object-fit: cover; }
                .album-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #f1f5f9; }
                .album-overlay { position: absolute; inset: 0; background: linear-gradient(to top, rgba(15,23,42,0.8) 0%, transparent 50%); display: flex; align-items: flex-end; padding: 12px; }
                .photo-count { color: white; font-size: 0.8rem; font-weight: 700; background: rgba(255,255,255,0.25); backdrop-filter: blur(4px); padding: 4px 10px; border-radius: 10px; }
                .album-title { margin: 0; font-size: 1rem; color: #0f172a; font-weight: 700; text-align: center; }

                /* --- NEW: FULL SCREEN GALLERY MODAL --- */
                .gallery-modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.85); backdrop-filter: blur(8px); z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; }
                .gallery-modal-content { background: white; width: 100%; max-width: 1000px; height: 90vh; border-radius: 10px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: scaleUp 0.3s ease; }
                @keyframes scaleUp { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
                
                .gm-header { padding: 20px 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc; }
                .gm-title-col h3 { margin: 0 0 4px 0; font-size: 1.25rem; color: #0f172a; }
                .gm-title-col span { font-size: 0.85rem; color: #64748b; font-weight: 600; }
                .gm-actions { display: flex; align-items: center; gap: 16px; }
                .small-btn { padding: 8px 16px; font-size: 0.85rem; cursor: pointer; border-radius: 8px; display: flex; align-items: center; gap: 8px; border: none; margin: 0; }
                .btn-close-modal { background: white; border: 1px solid #cbd5e1; border-radius: 50%; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #475569; transition: 0.2s; }
                .btn-close-modal:hover { background: #f1f5f9; color: #dc2626; border-color: #fca5a5; }

                .gm-body { flex: 1; overflow-y: auto; padding: 24px; background: white; }
                .gm-footer { padding: 16px 24px; border-top: 1px solid #e2e8f0; background: #f8fafc; display: flex; justify-content: center; }
                
                .pagination-bar { display: flex; align-items: center; gap: 16px; background: white; padding: 6px 12px; border-radius: 10px; border: 1px solid #e2e8f0; }
                .page-btn { background: #f1f5f9; border: none; padding: 6px; border-radius: 6px; cursor: pointer; display: flex; color: #0f172a; transition: 0.2s; }
                .page-btn:hover:not(:disabled) { background: #e2e8f0; }
                .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
                .page-indicator { font-size: 0.85rem; font-weight: 600; color: #475569; }
                /* --- PREMIUM CATEGORY SWITCHER --- */
                .category-switcher-card {
                    background: #ffffff;
                    padding: 24px 32px;
                    border-radius: 12px;
                    border: 1px solid #e2e8f0;
                    display: flex;
                    align-items: center;
                    gap: 24px;
                    margin-bottom: 32px;
                    box-shadow: 0 4px 10px -2px rgba(0, 0, 0, 0.02);
                }
                
                .switcher-label {
                    font-size: 0.9rem;
                    font-weight: 700;
                    color: #1e293b;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin: 0;
                }
                
                .switcher-select {
                    appearance: none;
                    -webkit-appearance: none;
                    padding: 12px 44px 12px 16px;
                    border-radius: 6px;
                    border: 1px solid #334155; /* Clean, crisp 1px dark slate border */
                    font-weight: 600;
                    color: #0f172a;
                    background-color: white;
                    /* Updated SVG: Thinner stroke matching your reference image */
                    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23334155' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
                    background-repeat: no-repeat;
                    background-position: right 16px center;
                    background-size: 16px;
                    outline: none;
                    cursor: pointer;
                    min-width: 320px;
                    font-size: 0.95rem;
                    transition: all 0.2s ease;
                }
                
                .switcher-select:focus {
                    border-color: #0f172a;
                    box-shadow: 0 0 0 3px rgba(15, 23, 42, 0.05);
                }
                
                .switcher-select:hover {
                    background-color: #f8fafc;
                }


                /* --- MOBILE RESPONSIVE (PAYMENT POPUP STYLE) --- */
                @media (max-width: 768px) {
                    .prem-card { padding: 16px; border-radius: 10px; }
                    .input-grid { grid-template-columns: 1fr; gap: 16px; }
                    
                    .save-action-bar button { width: 100%; justify-content: center; padding: 14px; }
                    
                    .gallery-header { flex-direction: column; align-items: stretch; gap: 16px; }
                    .gh-right { flex-direction: column; align-items: stretch; }
                    .gh-right select, .gh-right label { width: 100%; justify-content: center; text-align: center; }
                    .upload-btn { padding: 12px; }

                    /* Modal Mobile Fixes */
                    .gallery-modal-overlay { padding: 0; }
                    .gallery-modal-content { height: 100vh; max-height: 100dvh; border-radius: 0; }
                    .gm-header { flex-direction: column; align-items: flex-start; gap: 16px; }
                    .gm-actions { width: 100%; justify-content: space-between; flex-direction: row-reverse; }
                    .album-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
                    
                    .switcher-card { flex-direction: column; align-items: stretch; }
                    .category-switcher-card {
                        flex-direction: column;
                        align-items: stretch;
                        padding: 20px;
                        gap: 12px;
                    }
                    .switcher-select {
                        min-width: 100%;
                    }
                    
                    .package-header { flex-direction: column; }
                    .header-actions { width: 100%; display: flex; flex-direction: column; gap: 12px; }
                    .header-actions button { width: 100%; padding: 12px; font-size: 0.9rem; justify-content: center; }
                    
                    .packages-grid { grid-template-columns: 1fr; gap: 16px; }
                    .pkg-head { flex-direction: column; gap: 16px; }
                    .pkg-price-col { text-align: left; align-items: flex-start; }
                    .pkg-actions { position: relative; bottom: auto; right: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; }
                    .pkg-actions button { justify-content: center; padding: 10px; }
                    .pkg-body { margin-bottom: 0; }
                }
            `}</style>
        </div>
    );
}
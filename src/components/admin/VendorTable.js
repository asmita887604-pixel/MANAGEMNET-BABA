import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Search, Check, X, Trash2, Loader2, FileText, AlertCircle, ExternalLink, Wallet, ArrowDownLeft, ArrowUpRight, Clock, MapPin } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function VendorTable() {
    const router = useRouter();
    const [vendors, setVendors] = useState([]);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    
// --- POPUP & FINANCIAL STATE ---
const [selectedVendor, setSelectedVendor] = useState(null);
const [vendorFinancials, setVendorFinancials] = useState(null);
const [loadingFinancials, setLoadingFinancials] = useState(false);
const [showAgreement, setShowAgreement] = useState(false); // NEW: Admin Agreement Viewer
const [adminPkgFilter, setAdminPkgFilter] = useState('All');

// --- FIXED: URL SYNC PRESERVATION (RACE CONDITION RESOLVED) ---
const [initialLoadDone, setInitialLoadDone] = useState(false);

// 1. Initial Load: Read URL ONLY ONCE after vendors fetch
useEffect(() => {
    if (router.isReady && vendors.length > 0 && !initialLoadDone) {
        if (router.query.vendorId) {
            const vToOpen = vendors.find(v => v.id === router.query.vendorId);
            if (vToOpen) setSelectedVendor(vToOpen);
        }
        setInitialLoadDone(true); // Mark that we've securely read the URL
    } else if (router.isReady && vendors.length === 0 && !loading) {
        // Failsafe in case there are 0 vendors in the DB
        setInitialLoadDone(true);
    }
}, [router.isReady, vendors, initialLoadDone, loading]);

// 2. Active Sync: Only update/delete the URL AFTER initial load completes
useEffect(() => {
    if (!initialLoadDone || !router.isReady) return; // Prevent deleting URL during loading!

    const currentQuery = { ...router.query };
    
    if (selectedVendor) {
        if (currentQuery.vendorId !== selectedVendor.id) {
            currentQuery.vendorId = selectedVendor.id;
            router.replace({ pathname: router.pathname, query: currentQuery }, undefined, { shallow: true });
        }
    } else if (currentQuery.vendorId) {
        delete currentQuery.vendorId;
        router.replace({ pathname: router.pathname, query: currentQuery }, undefined, { shallow: true });
    }
}, [selectedVendor, initialLoadDone, router.isReady]);

useEffect(() => {
    if (selectedVendor && selectedVendor.id) {
        fetchFinancials(selectedVendor.id);
        setAdminPkgFilter('All'); // --- FIXED: Reset package filter when opening new vendor ---
    } else {
        setVendorFinancials(null);
    }
}, [selectedVendor]);

const fetchFinancials = async (id) => {
    setLoadingFinancials(true);
    try {
        const res = await fetch('/api/admin-gateway', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'fetchVendorFinancials', payload: { vendorId: id } })
        });
        const data = await res.json();
        if (data.success) setVendorFinancials(data);
    } catch(e) {}
    setLoadingFinancials(false);
};

    // FIX: Fetch from API Gateway instead of direct Supabase client
    const fetchVendors = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'fetchAllVendors' })
            });
            const result = await res.json();
            if (result.success) {
                setVendors(result.data);
            } else {
                toast.error("Failed to fetch vendors");
            }
        } catch (e) {
            toast.error("Connection Error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVendors();
    }, []);

    const handleStatus = async (id, newStatus) => {
        const toastId = toast.loading("Updating...");
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'updateVendorStatus', payload: { id, status: newStatus } })
            });
            const result = await res.json();
            
            toast.dismiss(toastId);
            if (result.success) {
                toast.success(`Marked as ${newStatus}`);
                fetchVendors();
            } else {
                toast.error("Update failed");
            }
        } catch(e) {
            toast.dismiss(toastId);
            toast.error("Error updating");
        }
    };

    const handleDelete = async (id) => {
        if(!confirm("Are you sure? This action is irreversible.")) return;
        
        const toastId = toast.loading("Deleting...");
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'deleteVendor', payload: { id } })
            });
            
            toast.dismiss(toastId);
            if ((await res.json()).success) {
                toast.success("Vendor deleted");
                fetchVendors();
            } else {
                toast.error("Delete failed");
            }
        } catch(e) {
            toast.dismiss(toastId);
            toast.error("Error deleting");
        }
    };

    // Filter Logic
    const filteredVendors = vendors.filter(v => {
        const matchesSearch = v.name?.toLowerCase().includes(search.toLowerCase()) || v.email?.toLowerCase().includes(search.toLowerCase());
        const matchesFilter = filter === 'all' ? true : v.status === filter;
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="table-card">
            {/* TOOLBAR */}
            <div className="toolbar">
                <div className="search-box">
                    <Search size={18} />
                    <input 
                        placeholder="Search vendors..." 
                        value={search} 
                        onChange={(e) => setSearch(e.target.value)} 
                    />
                </div>
                <div className="filters">
                    {['all', 'pending', 'approved', 'updating', 'suspended', 'rejected'].map(f => (
                        <button 
                            key={f} 
                            className={`filter-pill ${filter === f ? 'active' : ''}`}
                            onClick={() => setFilter(f)}
                        >
                            {f.charAt(0).toUpperCase() + f.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* TABLE */}
            <div className="table-responsive">
                {loading ? (
                    <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Vendor Details</th>
                                <th>Category</th>
                                <th>Status</th>
                                <th>Joined</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredVendors.map(v => {
                                // Dynamic State Booleans
                                const isUpdating = v.status === 'updating';
                                const isApproved = v.status === 'approved';
                                const isPending = v.status === 'pending';
                                const isRejected = v.status === 'rejected';
                                const isSuspended = v.status === 'suspended';

                                return (
                                    <tr key={v.id}>
                                        <td>
                                            <div className="v-info">
                                                <div className="v-avatar">{v.name?.[0] || 'V'}</div>
                                                <div>
                                                    <strong>{v.name}</strong>
                                                    <span>{v.email}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="cat-badge">
                                                {(() => {
                                                    const inactiveCats = v.details?.inactive_categories || [];
                                                    const rawCats = Array.isArray(v.category) ? v.category : String(v.category || '').split(',');
                                                    return rawCats.map(c => {
                                                        const cleanCat = String(c).replace(/[\[\]"'}{]/g, '').trim();
                                                        return inactiveCats.includes(cleanCat) ? `${cleanCat} (Inactive)` : cleanCat;
                                                    }).join(', ');
                                                })()}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`status-badge ${v.status}`}>
                                                {isUpdating ? 'Updates Pending' : v.status}
                                            </span>
                                        </td>
                                        <td className="text-gray">{new Date(v.created_at).toLocaleDateString()}</td>
                                        <td className="text-right">
                                            <div className="actions">
                                                
                                                {/* ALWAYS VISIBLE: View Details */}
                                                <button className="btn-icon blue" onClick={() => setSelectedVendor(v)} title="Verify Details">
                                                    <FileText size={16}/>
                                                </button>

                                                {/* APPROVE: Show only if Pending, Updating, or Suspended */}
                                                {(isPending || isUpdating || isSuspended) && (
                            <button className="btn-icon green" onClick={() => handleStatus(v.id, 'approved')} title="Approve">
                                <Check size={16}/>
                            </button>
                                                )}

                                                {/* REJECT: Show only if Pending or Updating */}
                                                {(isPending || isUpdating) && (
                                                    <button className="btn-icon red" onClick={() => handleStatus(v.id, 'rejected')} title="Reject">
                                                        <X size={16}/>
                                                    </button>
                                                )}

                                                {/* SUSPEND: Show only if Approved */}
                                                {isApproved && (
                                                    <button className="btn-icon orange" onClick={() => handleStatus(v.id, 'suspended')} title="Suspend">
                                                        <X size={16}/>
                                                    </button>
                                                )}
                                                
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
                {!loading && filteredVendors.length === 0 && <div className="empty">No vendors found.</div>}
            </div>

            {/* --- VENDOR DETAILS VERIFICATION MODAL --- */}
            {selectedVendor && (() => {
                const isUpdating = selectedVendor.status === 'updating' && selectedVendor.details?.draft_updates;
                const draft = isUpdating ? selectedVendor.details.draft_updates : null;

                // Safely Merge all deep data for display
                const activeData = isUpdating
                    ? { 
                        ...selectedVendor, 
                        ...draft,
                        bank_details: draft.bank_details || selectedVendor.bank_details,
                        legal_details: draft.legal_details || selectedVendor.legal_details,
                        service_pincodes: draft.service_pincodes || selectedVendor.service_pincodes,
                        details: { ...selectedVendor.details, ...(draft.details || {}) }
                      }
                    : { ...selectedVendor, details: selectedVendor.details || {} };

                // Extended helper function to detect changes across ALL new nested fields
                const hasChanged = (section, key) => {
                    if (!isUpdating || !draft) return false;
                    try {
                        if (section === 'root') return draft[key] !== undefined && draft[key] !== selectedVendor[key];
                        if (section === 'bank') return draft.bank_details?.[key] !== undefined && draft.bank_details[key] !== selectedVendor.bank_details?.[key];
                        if (section === 'legal') return draft.legal_details?.[key] !== undefined && draft.legal_details[key] !== selectedVendor.legal_details?.[key];
                        if (section === 'details') return draft.details?.[key] !== undefined && JSON.stringify(draft.details[key]) !== JSON.stringify(selectedVendor.details?.[key]);
                        if (section === 'pincodes') return JSON.stringify(draft.service_pincodes || []) !== JSON.stringify(selectedVendor.service_pincodes || []);
                    } catch(e) { return false; }
                    return false;
                };

                const EditedBadge = () => <span className="edited-badge">EDITED</span>;

                return (
                    <div className="modal-overlay">
                        <div className="modal-card fs-modal">
                            <div className="modal-header">
                                <div className="mh-left">
                                    <h3>{isUpdating ? 'Review Profile Updates' : 'Comprehensive Vendor Profile'}</h3>
                                    <span className="mh-subtitle">ID: {activeData.id}</span>
                                </div>
                                <button className="close-btn" onClick={() => setSelectedVendor(null)}><X size={24}/></button>
                            </div>
                            
                            <div className="modal-body">
                                <div className="fs-grid">
                                    
                                    {/* --- LEFT COLUMN: CORE BUSINESS & COMPLIANCE --- */}
                                    <div className="fs-col">
                                        {isUpdating && (
                                            <div className="update-alert">
                                                <AlertCircle size={18} className="mr-2"/> 
                                                <span><strong>Updates Pending Review.</strong> Highlighted fields indicate modifications by the vendor.</span>
                                            </div>
                                        )}

                                        <div className="detail-card">
                                            <div className="card-header-flex">
                                                <h4>Business Identity</h4>
                                                {activeData.slug && (
                                                    <a href={`/vendor/${activeData.slug}`} target="_blank" rel="noreferrer" className="view-profile-btn">
                                                        <ExternalLink size={14} /> View Public Profile
                                                    </a>
                                                )}
                                            </div>
                                            <div className="dc-grid">
                                                <div className="dc-item"><span>Business Name</span><strong>{activeData.name} {hasChanged('root', 'name') && <EditedBadge />}</strong></div>
                                                <div className="dc-item"><span>Owner Name</span><strong>{activeData.owner_name || 'N/A'} {hasChanged('root', 'owner_name') && <EditedBadge />}</strong></div>
                                                <div className="dc-item"><span>Email</span><strong>{activeData.email} {hasChanged('root', 'email') && <EditedBadge />}</strong></div>
                                                <div className="dc-item"><span>Mobile</span><strong>{activeData.mobile} {hasChanged('root', 'mobile') && <EditedBadge />}</strong></div>
                                                <div className="dc-item full">
                                                    <span>Category {hasChanged('root', 'category') && <EditedBadge />}</span>
                                                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                                                        {(() => {
                                                            let rawCats = [];
                                                            if (Array.isArray(activeData.category)) rawCats = activeData.category;
                                                            else if (typeof activeData.category === 'string') rawCats = activeData.category.split(',');
                                                            
                                                            const cleanCats = rawCats.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
                                                            const inactiveCats = activeData.details?.inactive_categories || [];
                                                            
                                                            return cleanCats.length > 0 ? cleanCats.map((c, idx) => {
                                                                const isInactive = inactiveCats.includes(c);
                                                                return (
                                                                    <span key={idx} style={{ background: isInactive ? '#f8fafc' : '#f1f5f9', color: isInactive ? '#94a3b8' : '#475569', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: '700', border: '1px solid #e2e8f0', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                        <span style={{ textDecoration: isInactive ? 'line-through' : 'none' }}>{c}</span>
                                                                        {isInactive && <span style={{ fontSize: '0.6rem', background: '#e2e8f0', padding: '2px 4px', borderRadius: '4px' }}>INACTIVE</span>}
                                                                    </span>
                                                                );
                                                            }) : <span style={{ color: '#94a3b8', fontSize: '0.9rem', fontStyle: 'italic' }}>N/A</span>;
                                                        })()}
                                                    </div>
                                                </div>
                                                <div className="dc-item"><span>Base Pricing</span><strong>₹{activeData.min_price || 0} - ₹{activeData.max_price || 'Open'} {(hasChanged('root', 'min_price') || hasChanged('root', 'max_price')) && <EditedBadge />}</strong></div>
                                            </div>
                                        </div>

                                        <div className="detail-card">
                                            <h4>Banking & Compliance</h4>
                                            <div className="dc-grid">
                                                <div className="dc-item full"><span>Bank Account</span><strong>{activeData.bank_details?.account_no || activeData.bank_details?.account_number || 'Pending'} {(hasChanged('bank', 'account_no') || hasChanged('bank', 'account_number')) && <EditedBadge />}</strong></div>
                                                <div className="dc-item full"><span>Beneficiary Name</span><strong>{activeData.bank_details?.beneficiary || 'Pending'} {hasChanged('bank', 'beneficiary') && <EditedBadge />}</strong></div>
                                                <div className="dc-item"><span>IFSC Code</span><strong>{activeData.bank_details?.ifsc || 'Pending'} {hasChanged('bank', 'ifsc') && <EditedBadge />}</strong></div>
                                                <div className="dc-item"><span>Bank Name</span><strong>{activeData.bank_details?.bank_name || 'Pending'} {hasChanged('bank', 'bank_name') && <EditedBadge />}</strong></div>
                                                <div className="dc-item full"><span>Registered UPI ID</span><strong>{activeData.bank_details?.upi_id || 'N/A'} {hasChanged('bank', 'upi_id') && <EditedBadge />}</strong></div>
                                                
                                                <div className="dc-item" style={{textTransform: 'uppercase'}}><span>PAN Number</span><strong>{activeData.legal_details?.pan || activeData.legal_details?.pan_number || 'Pending'} {(hasChanged('legal', 'pan') || hasChanged('legal', 'pan_number')) && <EditedBadge />}</strong></div>
                                                <div className="dc-item" style={{textTransform: 'uppercase'}}><span>GST Number</span><strong>{activeData.legal_details?.gst || activeData.legal_details?.gst_number || 'N/A'} {(hasChanged('legal', 'gst') || hasChanged('legal', 'gst_number')) && <EditedBadge />}</strong></div>
                                                <div className="dc-item full" style={{textTransform: 'uppercase'}}><span>MSME / Udyam Reg.</span><strong>{activeData.legal_details?.udyam || 'N/A'} {hasChanged('legal', 'udyam') && <EditedBadge />}</strong></div>
                                            </div>
                                            {/* --- NEW: ADMIN AGREEMENT VERIFICATION --- */}
                                            <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px dashed #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Check size={20} color="#16a34a" />
                                                    <div>
                                                        <strong style={{ display: 'block', fontSize: '0.95rem', color: '#0f172a' }}>Platform Agreement</strong>
                                                        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Digitally Accepted by Vendor</span>
                                                    </div>
                                                </div>
                                                <button 
                                                    onClick={() => setShowAgreement(true)}
                                                    style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '6px 12px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: '600', color: '#0f172a', cursor: 'pointer', transition: '0.2s' }}
                                                    onMouseOver={(e) => e.currentTarget.style.background = '#e2e8f0'}
                                                    onMouseOut={(e) => e.currentTarget.style.background = '#f8fafc'}
                                                >
                                                    View Document
                                                </button>
                                            </div>
                                        </div>

                                        <div className="detail-card">
                                            {/* --- NEW: DISPLAY HOME LOCATION FOR ADMIN --- */}
                                            <div style={{ marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px dashed #e2e8f0' }}>
                                                <h4>Home City (Base Location) {(hasChanged('details', 'city') || hasChanged('details', 'state')) && <EditedBadge />}</h4>
                                                <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px', color: '#0369a1', fontWeight: '600', fontSize: '0.95rem' }}>
                                                    <MapPin size={16} /> 
                                                    {activeData.details?.city && activeData.details?.state 
                                                        ? `${activeData.details.city}, ${activeData.details.state}` 
                                                        : <span className="empty-text">Not specified</span>}
                                                </p>
                                            </div>

                                            <h4>Service Locations (District) {hasChanged('pincodes') && <EditedBadge />}</h4>
                                            <div className="pin-wrap">
                                                {Array.isArray(activeData.service_pincodes) && activeData.service_pincodes.length > 0 
                                                    ? activeData.service_pincodes.map((p, i) => <span key={i} className="pin-badge">{typeof p === 'object' ? p.code : p}</span>)
                                                    : <span className="empty-text">No locations added.</span>}
                                            </div>
                                        </div>
                                    </div>

                                    {/* --- RIGHT COLUMN: SERVICES, PACKAGES & PORTFOLIO --- */}
                                    <div className="fs-col">
                                        
                                        <div className="detail-card">
                                            <h4>About & Experience</h4>
                                            <div className="mb-4">
                                                <span className="sub-lbl">Experience {hasChanged('details', 'experience') && <EditedBadge />}</span>
                                                <strong className="text-lg block">{activeData.details?.experience || 0} Years in Business</strong>
                                            </div>
                                            <div>
                                                <span className="sub-lbl">About Business {hasChanged('details', 'about') && <EditedBadge />}</span>
                                                <p className="desc-text">{activeData.details?.about || 'No description provided.'}</p>
                                            </div>
                                        </div>

                                        

                                        <div className="detail-card">
                                            <div className="card-header-flex" style={{ marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                                                <h4 style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>Service Packages & Inventory</h4>
                                                
                                                {/* --- FIXED: CATEGORY FILTER WITH SEPARATE MASTER PACKAGE TAB --- */}
                                                {(() => {
                                                    const pkgs = activeData.details?.packages || [];
                                                    const hasMaster = pkgs.some(p => p.categories && p.categories.length > 0);
                                                    
                                                    // Get unique standard categories
                                                    const uniqueCats = [...new Set(pkgs.filter(p => !(p.categories && p.categories.length > 0)).map(p => String(p.category || '').trim().toUpperCase()).filter(c => c !== ''))];
                                                    
                                                    // Inject Master Packages as a distinct tab if any exist
                                                    if (hasMaster) {
                                                        uniqueCats.push('MASTER PACKAGES');
                                                    }

                                                    if (uniqueCats.length > 0) {
                                                        return (
                                                            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
                                                                {['All', ...uniqueCats].map(cat => (
                                                                    <button 
                                                                        key={cat}
                                                                        onClick={() => setAdminPkgFilter(cat)}
                                                                        style={{ 
                                                                            padding: '4px 12px', border: '1px solid #cbd5e1', borderRadius: '16px', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer', transition: '0.2s', textTransform: 'uppercase', whiteSpace: 'nowrap',
                                                                            background: adminPkgFilter.toUpperCase() === cat.toUpperCase() ? '#0f172a' : '#f8fafc',
                                                                            color: adminPkgFilter.toUpperCase() === cat.toUpperCase() ? 'white' : '#475569'
                                                                        }}
                                                                    >
                                                                        {cat}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        );
                                                    }
                                                    return null;
                                                })()}
                                            </div>
                                            <div className="pkg-grid">
                                                {/* --- FIXED: STRICT FILTERING LOGIC FOR MASTER VS STANDARD PACKAGES --- */}
                                                {Array.isArray(activeData.details?.packages) && activeData.details.packages.filter(p => {
                                                        if (adminPkgFilter === 'All') return true;
                                                        const isMaster = p.categories && p.categories.length > 0;
                                                        if (adminPkgFilter.toUpperCase() === 'MASTER PACKAGES') return isMaster;
                                                        return !isMaster && String(p.category || '').trim().toUpperCase() === adminPkgFilter.toUpperCase();
                                                    }).length > 0
                                                    ? activeData.details.packages.filter(p => {
                                                        if (adminPkgFilter === 'All') return true;
                                                        const isMaster = p.categories && p.categories.length > 0;
                                                        if (adminPkgFilter.toUpperCase() === 'MASTER PACKAGES') return isMaster;
                                                        return !isMaster && String(p.category || '').trim().toUpperCase() === adminPkgFilter.toUpperCase();
                                                    }).map((pkg, i) => {
                                                        // --- 100% PRESERVED: INDIVIDUAL PACKAGE DEEP-COMPARE LOGIC ---
                                                        const originalPkg = !isUpdating ? null : (selectedVendor.details?.packages || []).find(p => p.id === pkg.id);
                                                        const isNewPkg = isUpdating && !originalPkg;
                                                        const isEditedPkg = isUpdating && originalPkg && JSON.stringify(originalPkg) !== JSON.stringify(pkg);
                                                        
                                                        // --- DYNAMICALLY IDENTIFY MASTER PACKAGE ---
                                                        const isMaster = pkg.categories && pkg.categories.length > 0;
                                                        
                                                        return (
                                                            <div key={pkg.id || i} className={`pkg-card ${isMaster ? 'master-pkg-card' : ''}`} style={{ position: 'relative' }}>
                                                                {/* Render badge floating on the specific package card */}
                                                                {(isNewPkg || isEditedPkg) && (
                                                                    <span className="edited-badge" style={{ position: 'absolute', top: '-10px', right: '-10px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', zIndex: 5 }}>
                                                                        {isNewPkg ? 'NEW PACKAGE' : 'EDITED'}
                                                                    </span>
                                                                )}
                                                               <div className="pkg-head">
                                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                                        <h5 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: isMaster ? '#0369a1' : '#0f172a' }}>
                                                                            {pkg.name || pkg.title || 'Package'}
                                                                        </h5>
                                                                        
                                                                        {/* --- FIXED: MASTER PACKAGE BADGE REPLACES CATEGORY --- */}
                                                                        {isMaster ? (
                                                                            <span className="master-badge">MASTER PACKAGE</span>
                                                                        ) : (
                                                                            pkg.category && <span style={{ fontSize: '0.65rem', background: '#e2e8f0', color: '#475569', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold', width: 'fit-content', textTransform: 'uppercase' }}>{pkg.category}</span>
                                                                        )}
                                                                    </div>
                                                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                                                        <span className="pkg-price">₹{pkg.price}</span>
                                                                        {pkg.coupon_code && pkg.discount_price && (
                                                                            <span style={{ fontSize: '0.7rem', background: '#dcfce7', color: '#166534', padding: '2px 6px', borderRadius: '4px', fontWeight: '700', border: '1px solid #bbf7d0', whiteSpace: 'nowrap' }}>
                                                                                Code: {pkg.coupon_code} (-₹{pkg.discount_price})
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <p className="pkg-desc">{pkg.description || 'No description'}</p>
                                                                
                                                                {/* --- FIXED: CATEGORY-WISE COLLAPSIBLE EXPANDABLE LIST FOR MASTER PACKAGES --- */}
                                                                {Array.isArray(pkg.items) && pkg.items.length > 0 && (
                                                                    isMaster ? (
                                                                        <div className="master-categories-list" style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                                            {Object.entries(
                                                                                pkg.items
                                                                                    .filter(item => {
                                                                                        // --- FIXED: STRICTLY REMOVE 'GENERAL' OR UNMATCHED CATEGORY ITEMS ---
                                                                                        if (!item.category) return false;
                                                                                        const pkgCats = (pkg.categories || []).map(c => String(c).toUpperCase());
                                                                                        return pkgCats.includes(String(item.category).toUpperCase());
                                                                                    })
                                                                                    .reduce((acc, item) => {
                                                                                        const cat = String(item.category).toUpperCase();
                                                                                        if (!acc[cat]) acc[cat] = [];
                                                                                        acc[cat].push(item);
                                                                                        return acc;
                                                                                    }, {})
                                                                            ).map(([catName, catItems], cIdx) => (
                                                                                <details key={cIdx} className="master-details" open={cIdx === 0}>
                                                                                    <summary className="master-summary">
                                                                                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                                            <span style={{ opacity: 0.6, fontSize: '1rem' }}>❖</span> {catName} 
                                                                                        </span>
                                                                                        <span style={{ fontSize: '0.7rem', background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                                                                                            {catItems.length} Items
                                                                                        </span>
                                                                                    </summary>
                                                                                    <div className="pkg-items-list">
                                                                                        {catItems.map((it, idx) => (
                                                                                            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.85rem', color: '#334155', marginBottom: '6px' }}>
                                                                                                <Check size={14} color="#0ea5e9" style={{ flexShrink: 0, marginTop: '2px' }} strokeWidth={2.5}/>
                                                                                                <span style={{ color: '#0f172a', fontWeight: 700 }}>{it.qty}</span>
                                                                                                <span style={{ color: '#475569', fontWeight: 500 }}>{it.name || it}</span>
                                                                                            </div>
                                                                                        ))}
                                                                                    </div>
                                                                                </details>
                                                                            ))}
                                                                        </div>
                                                                    ) : (
                                                                        <div className="pkg-items">
                                                                            <strong>Includes:</strong>
                                                                            <ul>{pkg.items.map((it, idx) => <li key={idx}>✓ {it.name || it} {it.qty ? `(x${it.qty})` : ''}</li>)}</ul>
                                                                        </div>
                                                                    )
                                                                )}
                                                            </div>
                                                        );
                                                    })
                                                    : <div className="empty-box">No packages found in this category.</div>}
                                            </div>
                                        </div>


                                    </div>

                                    {/* --- NEW: ADMIN WALLET VIEW --- */}
                                    <div className="detail-card">
                                            <h4><Wallet size={18} /> Financial Ledger & Wallet</h4>
                                            {loadingFinancials ? <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}><Loader2 size={24} className="spin" /> Loading financials...</div> : vendorFinancials ? (
                                                <div className="admin-wallet">
                                                    <div className="aw-grid">
                                                        <div className="aw-box bg-slate">
                                                            <span>Current Balance</span>
                                                            <strong>₹{vendorFinancials.stats.computedBalance.toLocaleString()}</strong>
                                                        </div>
                                                        <div className="aw-box bg-orange">
                                                            <span>Pending Claims</span>
                                                            <strong>₹{vendorFinancials.stats.claimPending.toLocaleString()}</strong>
                                                        </div>
                                                        <div className="aw-box bg-green">
                                                            <span>Total Settled</span>
                                                            <strong>₹{vendorFinancials.stats.ledgerDebits.toLocaleString()}</strong>
                                                        </div>
                                                    </div>
                                                    
                                                    {vendorFinancials.transactions.length > 0 && (
                                                        <div className="aw-ledger" style={{ marginTop: '20px', border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden', background: '#fff' }}>
                                                            <div style={{ background: '#f8fafc', padding: '12px 16px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                <FileText size={15} color="#475569"/>
                                                                <h5 style={{ margin: 0, fontSize: '0.8rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>Recent Statement Logs</h5>
                                                            </div>
                                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                                {/* Statement Headers */}
                                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr 1fr', gap: '16px', padding: '10px 16px', background: '#fcfcfc', borderBottom: '1px solid #e2e8f0', fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.5px' }}>
                                                                    <span>Date</span>
                                                                    <span>Description</span>
                                                                    <span style={{ textAlign: 'right' }}>Amount / Bal</span>
                                                                </div>
                                                                
                                                                {/* Statement Rows (Limited to 5 for the popup) */}
                                                                {vendorFinancials.transactions.slice(0, 5).map((tx, idx) => (
                                                                    <div key={tx.id || idx} style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr 1fr', gap: '16px', padding: '14px 16px', borderBottom: idx === 4 || idx === vendorFinancials.transactions.length - 1 ? 'none' : '1px solid #f1f5f9', alignItems: 'center' }}>
                                                                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                                                            {new Date(tx.created_at).toLocaleString('en-IN', { dateStyle: 'medium' })}<br/>
                                                                            <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>{new Date(tx.created_at).toLocaleString('en-IN', { timeStyle: 'short' })}</span>
                                                                        </div>
                                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                                            <strong style={{ color: '#334155', fontSize: '0.85rem', fontWeight: '600' }}>
                                                                                {tx.description || (tx.type === 'DEBIT' ? 'Platform Deduction' : 'System Transfer')}
                                                                            </strong>
                                                                            <span style={{ color: '#94a3b8', fontSize: '0.7rem', textTransform: 'uppercase' }}>{tx.type}</span>
                                                                        </div>
                                                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                                                                            <span style={{ color: tx.type === 'DEBIT' ? '#dc2626' : '#16a34a', fontWeight: '700', fontSize: '0.9rem' }}>
                                                                                {tx.type === 'DEBIT' ? '- ' : '+ '}₹{parseFloat(tx.amount).toLocaleString()}
                                                                            </span>
                                                                            {tx.running_balance !== undefined && (
                                                                                <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: '400' }}>
                                                                                    Bal: {tx.running_balance < 0 ? '-' : ''}₹{Math.abs(tx.running_balance).toLocaleString()}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : <div className="empty-box">No financial data available.</div>}
                                        </div>
                                </div>
                            </div>
                            
                            {/* --- ACTION FOOTER --- */}
                            <div className="modal-actions sticky-footer">
                                {(selectedVendor.status === 'pending' || selectedVendor.status === 'updating') && (
                                    <button className="action-btn reject" onClick={() => { handleStatus(selectedVendor.id, 'rejected'); setSelectedVendor(null); }}>
                                        <X size={18}/> Reject / Request Changes
                                    </button>
                                )}
                                {(selectedVendor.status === 'pending' || selectedVendor.status === 'updating' || selectedVendor.status === 'suspended') && (
                                    <button className="action-btn approve" onClick={() => { handleStatus(selectedVendor.id, 'approved'); setSelectedVendor(null); }}>
                                        <Check size={18}/> Approve Profile
                                    </button>
                                )}
                                {selectedVendor.status === 'approved' && (
                                    <button className="action-btn" style={{background: '#ea580c', color: 'white'}} onClick={() => { handleStatus(selectedVendor.id, 'suspended'); setSelectedVendor(null); }}>
                                        <X size={18}/> Suspend Vendor Account
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* --- NEW: ADMIN READ-ONLY AGREEMENT MODAL --- */}
                        {showAgreement && (
                            <div className="modal-overlay" style={{ zIndex: 1100 }}>
                                <div className="agreement-modal">
                                    <div className="modal-header">
                                        <h2 style={{ fontSize: '1.4rem', fontWeight: '700', textTransform: 'uppercase', margin: 0, color: '#0f172a' }}>Master Service Agreement</h2>
                                        <button className="close-btn" onClick={() => setShowAgreement(false)}><X size={24} /></button>
                                    </div>
                                    <div className="modal-body" style={{ fontFamily: 'serif', color: '#334155', fontSize: '0.95rem', lineHeight: '1.6' }}>
                                        <p style={{ textAlign: 'center', color: '#16a34a', fontSize: '0.85rem', marginTop: '-10px', marginBottom: '24px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                            <Check size={16} /> Verified Digital Signature Logged
                                        </p>

                                        <p>This Master Service Agreement ("Agreement") is entered into on <strong style={{color:'#d0300f'}}>{new Date(activeData.created_at || Date.now()).toLocaleDateString('en-GB')}</strong> ("Effective Date") between:</p>
                                        
                                        <div style={{ background: '#f8fafc', padding: '15px', border: '1px solid #e2e8f0', margin: '15px 0' }}>
                                            <p style={{ margin: '0 0 8px 0' }}><strong>Party A:</strong> Management Baba ("Platform").</p>
                                            <div style={{ borderTop: '1px dashed #cbd5e1', margin: '8px 0' }}></div>
                                            <p style={{ margin: 0 }}><strong>Party B (Vendor):</strong> <strong style={{color:'#d0300f'}}>{activeData.name || '[Business Name]'}</strong> ("Vendor"). POC: {activeData.owner_name || '[Owner Name]'}. Contact: {activeData.mobile || '[Mobile]'}. GST: {activeData.legal_details?.gst || activeData.legal_details?.gst_number || '[GST Not Provided]'}.</p>
                                        </div>

                                        <ol style={{ paddingLeft: '20px', margin: '20px 0' }}>
                                            <li style={{ marginBottom: '12px' }}><strong style={{color:'#0f172a'}}>1. SCOPE OF SERVICES:</strong> Vendor agrees to list and provide {activeData.category || 'services'} strictly within approved pincodes. Platform agrees to facilitate discovery, booking, and payment processing.</li>
                                            <li style={{ marginBottom: '12px' }}><strong style={{color:'#0f172a'}}>2. PAYOUTS & COMMISSIONS:</strong> Platform fees are 10% of the base booking amount. GST is additional and passed to Govt. Vendor agrees to accept 30% online advance payouts directly to Bank Acct: *******{String(activeData.bank_details?.account_no || activeData.bank_details?.account_number || '').slice(-4)}. 70% balance is collectable by Vendor.</li>
                                            <li style={{ marginBottom: '12px' }}><strong style={{color:'#0f172a'}}>3. CANCELLATION & PENALTIES:</strong> Vendor cancellation is subject to strict financial penalties (up to maximum ₹5000/booking) depending on the time bracket of cancellation, directly debited from Vendor Wallet.</li>
                                            <li style={{ marginBottom: '12px' }}><strong style={{color:'#0f172a'}}>4. CODE OF CONDUCT:</strong> Vendor must maintain service quality and behavior standards. No direct soliciting of platform customers. Platform reserves the right to suspend or delist Vendors with 3+ poor reviews.</li>
                                            <li><strong style={{color:'#0f172a'}}>5. INDEMNIFICATION:</strong> Vendor agrees to indemnify, defend, and hold harmless the Platform against any liability, loss, or damage from Vendor's service default.</li>
                                        </ol>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                );
            })()}
            <style jsx>{`
                /* --- NEW: AGREEMENT MODAL CSS --- */
                .agreement-modal { background: white; width: 90%; max-width: 650px; max-height: 90vh; display: flex; flex-direction: column; border-radius: 0 !important; border: 1px solid #cbd5e1; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); animation: modalIn 0.3s ease-out; margin: auto; }
                .table-card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
                
                .toolbar { padding: 20px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; gap: 15px; flex-wrap: wrap; }
                
                .search-box { display: flex; align-items: center; gap: 10px; background: #f8fafc; padding: 10px 16px; border-radius: 8px; border: 1px solid #e2e8f0; width: 300px; }
                .search-box input { border: none; background: transparent; outline: none; width: 100%; font-size: 0.9rem; }
                
                .filters { display: flex; gap: 8px; }
                .filter-pill { padding: 6px 16px; border-radius: 20px; border: 1px solid #e2e8f0; background: white; color: #64748b; font-size: 0.85rem; cursor: pointer; transition: all 0.2s; }
                .filter-pill.active { background: #0f172a; color: white; border-color: #0f172a; }

                table { width: 100%; border-collapse: collapse; }
                th { text-align: left; padding: 16px 24px; background: #f8fafc; color: #64748b; font-weight: 600; font-size: 0.85rem; border-bottom: 1px solid #e2e8f0; }
                td { padding: 16px 24px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
                
                .v-info { display: flex; align-items: center; gap: 12px; }
                .v-avatar { width: 40px; height: 40px; background: #0f172a; color: white; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: 700; }
                .v-info strong { display: block; font-size: 0.95rem; color: #0f172a; }
                .v-info span { font-size: 0.8rem; color: #64748b; }

                .cat-badge { background: #f1f5f9; padding: 4px 10px; border-radius: 6px; font-size: 0.8rem; color: #475569; font-weight: 500; }
                
                .status-badge { padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
                .status-badge.pending { background: #ffedd5; color: #c2410c; }
                .status-badge.approved { background: #dcfce7; color: #166534; }
                .status-badge.suspended { background: #fee2e2; color: #991b1b; }

                .actions { display: flex; gap: 8px; justify-content: flex-end; }
                .btn-icon { width: 32px; height: 32px; border-radius: 6px; border: 1px solid transparent; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; }
                .btn-icon.green { background: #f0fdf4; color: #16a34a; } .btn-icon.green:hover { border-color: #16a34a; }
                .btn-icon.orange { background: #fff7ed; color: #ea580c; } .btn-icon.orange:hover { border-color: #ea580c; }
                .btn-icon.red { background: #fef2f2; color: #ef4444; } .btn-icon.red:hover { border-color: #ef4444; }

                .empty { padding: 40px; text-align: center; color: #94a3b8; font-style: italic; }
                .text-right { text-align: right; }
                .text-gray { color: #64748b; font-size: 0.9rem; }
                /* Status Badge Addition */
.status-badge.rejected { background: #fef2f2; color: #dc2626; }
.btn-icon.blue { background: #eff6ff; color: #3b82f6; } .btn-icon.blue:hover { border-color: #3b82f6; }

/* --- FULL SCREEN MODAL STYLES --- */
                .modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.85); display: flex; align-items: center; justify-content: center; z-index: 1000; backdrop-filter: blur(6px); }
                .fs-modal { background: #f1f5f9 !important; width: 100vw !important; height: 100vh !important; max-width: 100vw !important; border-radius: 0 !important; display: flex; flex-direction: column; overflow: hidden; animation: slideUp 0.3s ease; }
                @keyframes slideUp { from { transform: translateY(50px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                
                .modal-header { padding: 20px 40px !important; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: white !important; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); z-index: 10; ; }
                .mh-left { display: flex; flex-direction: column; gap: 4px; }
                .modal-header h3 { margin-top: 65px; font-size: 1.4rem !important; font-weight: 700; color: #0f172a; letter-spacing: -0.5px; }
                .mh-subtitle { font-size: 0.85rem; color: #64748b; font-family: monospace; }
                .close-btn { background: #f1f5f9 !important; border: none; width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #475569 !important; transition: 0.2s; margin-top: 65px;}
                .close-btn:hover { background: #fee2e2 !important; color: #ef4444 !important; transform: rotate(90deg); }
                
                .modal-body { padding: 40px !important; overflow-y: auto; flex: 1; max-height: none !important; }
                
                /* Layout Grids */
                .fs-grid { display: grid; grid-template-columns: 1fr 1.5fr; gap: 32px; max-width: 1400px; margin: 0 auto; width: 100%; align-items: start; }
                .fs-col { display: flex; flex-direction: column; gap: 24px; }
                
                .detail-card { background: white; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
                
                /* --- NEW: HEADER FLEX FOR PROFILE BUTTON --- */
                .card-header-flex { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; }
                .card-header-flex h4 { margin: 0; font-size: 1.05rem; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 8px; border: none; padding: 0; }
                .view-profile-btn { display: flex; align-items: center; gap: 4px; font-size: 0.8rem; font-weight: 700; color: #2563eb; background: #eff6ff; padding: 6px 12px; border-radius: 20px; text-decoration: none; transition: 0.2s; border: 1px solid #bfdbfe; }
                .view-profile-btn:hover { background: #dbeafe; color: #1d4ed8; }
                
                /* Fallback for other cards without the flex header */
                .detail-card > h4 { margin: 0 0 20px 0; font-size: 1.05rem; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; }
                
                .dc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
                .dc-item { display: flex; flex-direction: column; gap: 4px; }
                .dc-item.full { grid-column: 1 / -1; }
                .dc-item span { font-size: 0.8rem; font-weight: 600; color: #64748b; text-transform: uppercase; }
                .dc-item strong { font-size: 1rem; color: #0f172a; display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
                
                .update-alert { display: flex; align-items: flex-start; gap: 12px; background: #fffbeb; padding: 16px; color: #b45309; border-radius: 12px; border: 1px solid #fde68a; font-size: 0.95rem; line-height: 1.5; }
                .edited-badge { font-size: 0.65rem; background: #fef3c7; color: #d97706; padding: 2px 6px; border-radius: 4px; font-weight: 700; border: 1px solid #fde68a; letter-spacing: 0.5px; flex-shrink: 0; }
                
                .sub-lbl { font-size: 0.8rem; font-weight: 600; color: #64748b; text-transform: uppercase; display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
                .block { display: block; }
                .text-lg { font-size: 1.15rem; color: #0f172a; }
                .desc-text { margin: 0; font-size: 0.95rem; color: #475569; line-height: 1.6; }
                
                .svc-wrap { display: flex; flex-wrap: wrap; gap: 8px; }
                .svc-tag { background: #eff6ff; color: #2563eb; padding: 6px 12px; border-radius: 8px; font-size: 0.9rem; font-weight: 600; border: 1px solid #bfdbfe; }
                .pin-wrap { display: flex; flex-wrap: wrap; gap: 8px; }
                .pin-badge { background: #f1f5f9; padding: 6px 12px; border-radius: 8px; font-size: 0.85rem; font-weight: 600; color: #475569; border: 1px solid #e2e8f0; }
                .empty-text { font-size: 0.9rem; color: #94a3b8; font-style: italic; }
                
                .pkg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
                .pkg-card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; }
                .pkg-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; gap: 12px; }
                .pkg-head h5 { margin: 0; font-size: 1.05rem; font-weight: 700; color: #0f172a; }
                .pkg-price { background: #fff7ed; color: #ea580c; padding: 4px 10px; border-radius: 6px; font-size: 0.9rem; font-weight: 700; border: 1px solid #fed7aa; flex-shrink: 0; }
                .pkg-desc { font-size: 0.85rem; color: #64748b; margin: 0 0 16px 0; line-height: 1.5; }
                .pkg-items strong { font-size: 0.8rem; text-transform: uppercase; color: #94a3b8; margin-bottom: 8px; display: block; }
                .pkg-items ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; }
                .pkg-items li { font-size: 0.85rem; color: #334155; font-weight: 500; display: flex; align-items: flex-start; gap: 6px; }
                .empty-box { background: #f8fafc; padding: 30px; border-radius: 12px; border: 1px dashed #cbd5e1; text-align: center; color: #94a3b8; font-size: 0.95rem; width: 100%; }
                
                .sticky-footer { background: white !important; padding: 20px 40px !important; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 16px; position: sticky; bottom: 0; z-index: 10; box-shadow: 0 -4px 12px rgba(0,0,0,0.02); }
                .action-btn { display: flex; align-items: center; gap: 8px; padding: 14px 28px !important; border-radius: 12px !important; border: none; font-weight: 700 !important; font-size: 1rem !important; cursor: pointer; transition: 0.2s; }
                .action-btn.reject { background: #fff1f2 !important; color: #e11d48 !important; border: 1px solid #fda4af !important; }
                .action-btn.reject:hover { background: #ffe4e6 !important; }
                .action-btn.approve { background: #16a34a !important; color: white !important; box-shadow: 0 4px 12px rgba(22,163,74,0.2); }
                .action-btn.approve:hover { background: #15803d !important; transform: translateY(-2px); }

                aw-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; } 
                .aw-box { padding: 16px; border-radius: 12px; display: flex; flex-direction: column; gap: 4px; color: white; } 
                .bg-slate { background: #0f172a; } .bg-orange { background: #ea580c; } 
                .bg-green { background: #16a34a; } 
                .aw-box span { font-size: 0.75rem; text-transform: uppercase; opacity: 0.8; font-weight: 700; } 
                .aw-box strong { font-size: 1.4rem; font-weight: 700; }
                /* --- DISTINCT MASTER PACKAGE STYLES --- */
                .master-pkg-card {
                    border: 2px solid #0ea5e9 !important; 
                    background: #f0f9ff !important;       
                }
                .master-badge {
                    background: #0ea5e9;
                    color: white;
                    font-size: 0.65rem;
                    font-weight: 700;
                    padding: 2px 8px;
                    border-radius: 12px;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    width: fit-content;
                }

                /* --- CATEGORY-WISE COLLAPSIBLE MASTER ITEMS CSS --- */
                .master-details {
                    background: #f8fafc;
                    border: 1px solid #bae6fd;
                    border-radius: 8px;
                    overflow: hidden;
                }
                .master-summary {
                    font-size: 0.8rem;
                    font-weight: 700;
                    color: #0369a1;
                    cursor: pointer;
                    list-style: none;
                    outline: none;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 10px 14px;
                    background: #f0f9ff;
                    transition: background 0.2s;
                }
                .master-summary:hover {
                    background: #e0f2fe;
                }
                .master-summary::-webkit-details-marker {
                    display: none;
                }
                .pkg-items-list {
                    padding: 12px 14px;
                    border-top: 1px solid #bae6fd;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    background: white;
                }

                @media (max-width: 1024px) {
                    .fs-grid { grid-template-columns: 1fr; }
                    .modal-header { padding: 16px 20px !important; }
                    .modal-body { padding: 20px !important; }
                    .sticky-footer { padding: 16px 20px !important; flex-direction: column; }
                    .action-btn { width: 100%; justify-content: center; }
                }
            `}</style>
        </div>
    );
}
import BookingChat from '../shared/BookingChat';
import SupportChat from '../shared/SupportChat';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { 
    Search, Trash2, ShieldAlert, ShieldCheck, X, 
    User, Store, MapPin, Calendar, Receipt, Key, 
    Check, Banknote, Package, Clock, Headset, MessageSquare,
    Filter
} from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function AdminBookingTable() {
    const router = useRouter();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    
    const [selectedBooking, setSelectedBooking] = useState(null);
    
    const [renderChats, setRenderChats] = useState(false);
    
    useEffect(() => {
        if (selectedBooking) setRenderChats(false);
    }, [selectedBooking]);

    const [initialLoadDone, setInitialLoadDone] = useState(false);

    useEffect(() => {
        if (router.isReady && bookings.length > 0 && !initialLoadDone) {
            if (router.query.bookingId) {
                const bToOpen = bookings.find(b => b.id === router.query.bookingId);
                if (bToOpen) setSelectedBooking(bToOpen);
            }
            setInitialLoadDone(true);
        } else if (router.isReady && bookings.length > 0) {
            setInitialLoadDone(true);
        }
    }, [router.isReady, bookings, router.query.bookingId, initialLoadDone]);

    useEffect(() => {
        if (!initialLoadDone) return;
        
        if (selectedBooking && selectedBooking.id) {
            router.push({
                pathname: router.pathname,
                query: { ...router.query, bookingId: selectedBooking.id }
            }, undefined, { shallow: true });
        } else {
            const newQuery = { ...router.query };
            delete newQuery.bookingId;
            router.push({
                pathname: router.pathname,
                query: newQuery
            }, undefined, { shallow: true });
        }
    }, [selectedBooking, initialLoadDone, router]);

    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 15;
    
    const [showClaimForm, setShowClaimForm] = useState(false);
    const [claimTxnId, setClaimTxnId] = useState('');
    
    const [showBalanceClaimForm, setShowBalanceClaimForm] = useState(false);
    const [balanceClaimTxnId, setBalanceClaimTxnId] = useState('');

    const handleMarkAsPaid = () => {
        if (!selectedBooking) return;
        if (!claimTxnId) return toast.error("Enter Transaction ID");
        
        let updatedDetails = typeof selectedBooking.service_details === 'string' 
            ? JSON.parse(selectedBooking.service_details) 
            : { ...selectedBooking.service_details };
            
        updatedDetails.advance_claim_paid = true;
        updatedDetails.advance_claim_txn = claimTxnId;
        
        handleAdminOverride(selectedBooking.id, 'UPDATE', { service_details: updatedDetails });
        setShowClaimForm(false);
        setClaimTxnId('');
    };

    const handleMarkBalanceAsPaid = () => {
        if (!selectedBooking) return;
        if (!balanceClaimTxnId) return toast.error("Enter Transaction ID");
        
        let updatedDetails = typeof selectedBooking.service_details === 'string' 
            ? JSON.parse(selectedBooking.service_details) 
            : { ...selectedBooking.service_details };
            
        updatedDetails.balance_claim_paid = true;
        updatedDetails.balance_claim_txn = balanceClaimTxnId;
        
        handleAdminOverride(selectedBooking.id, 'UPDATE', { service_details: updatedDetails });
        setShowBalanceClaimForm(false);
        setBalanceClaimTxnId('');
    };

    const fetchBookings = async () => {
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'fetchAllBookings' })
            });
            const result = await res.json();
            if (result.success) setBookings(result.data || []);
        } catch (error) {
            toast.error("Failed to load transactions");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchBookings(); }, []);

    useEffect(() => {
        if (selectedBooking) {
            const timer1 = setTimeout(() => {
                const modal = document.querySelector('.fs-body');
                if (modal) modal.scrollTop = 0;
            }, 50);
            const timer2 = setTimeout(() => {
                const modal = document.querySelector('.fs-body');
                if (modal) modal.scrollTop = 0;
            }, 250);
            return () => { clearTimeout(timer1); clearTimeout(timer2); };
        }
    }, [selectedBooking]);

    const handleAdminOverride = async (bookingId, actionType, updateData = null) => {
        if (actionType === 'DELETE' && !window.confirm("WARNING: This will permanently delete this booking. Proceed?")) return;

        const toastId = toast.loading("Executing Admin Override...");
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'adminOverrideBooking',
                    payload: { actionType, bookingId, updateData }
                })
            });
            const result = await res.json();

            if (result.success) {
                toast.success(result.message, { id: toastId });
                fetchBookings(); 
                
                if (actionType === 'DELETE') {
                    setSelectedBooking(null); 
                } else {
                    setSelectedBooking(prev => ({ ...prev, ...updateData }));
                }
            } else {
                toast.error(result.message, { id: toastId });
            }
        } catch (e) {
            toast.error("Override Failed", { id: toastId });
        }
    };

    const getFinances = (priceStr, cashStr, status) => {
        const total = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
        const isAdvancePaid = status === 'confirmed' || status === 'completed';
        const adv = isAdvancePaid ? Math.round(total * 0.30) : 0;
        
        const cash = parseInt(cashStr) || 0;
        let due = total - adv - cash;
        if (due < 0) due = 0;

        const basePrice = Math.round(total / 1.18);
        const totalGst = total - basePrice;
        const platformCharge = Math.round(basePrice * 0.10);
        let vendorAdvanceShare = adv - totalGst - platformCharge;
        if (vendorAdvanceShare < 0) vendorAdvanceShare = 0;

        return { total, adv, cash, due, totalGst, platformCharge, vendorAdvanceShare };
    };

    const filteredBookings = bookings.filter(b => {
        const matchesSearch = b.id.includes(searchTerm) || 
            b.customers?.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
            b.vendors?.name.toLowerCase().includes(searchTerm.toLowerCase());
            
        const matchesStatus = statusFilter === 'ALL' || 
                              b.status === statusFilter || 
                              (statusFilter === 'rejected' && b.status === 'suspended');
        
        return matchesSearch && matchesStatus;
    });

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    const totalPages = Math.ceil(filteredBookings.length / ITEMS_PER_PAGE);
    const paginatedBookings = filteredBookings.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );
                        
    const getStepStatus = (currentStatus, stepName) => {
        const flow = ['pending', 'approved', 'confirmed', 'completed'];
        const currentIndex = flow.indexOf(currentStatus);
        const stepIndex = flow.indexOf(stepName);
        
        if (currentStatus === 'suspended' || currentStatus === 'rejected') return 'error';
        if (stepIndex < currentIndex) return 'completed';
        if (stepIndex === currentIndex) return 'active';
        return 'pending';
    };

    return (
        <div className="admin-wrapper fade-in">
            {/* MAIN DIRECTORY VIEW */}
            <div className="admin-table-wrapper">
                <div className="table-toolbar">
                    <div className="search-box">
                        <Search size={18} color="#64748b" />
                        <input 
                            type="text" 
                            placeholder="Search Enquiry ID, Customer, or Vendor..." 
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    
                    <div className="filter-dropdown-wrap">
                        <Filter size={16} color="#64748b" className="filter-icon" />
                        <select 
                            className="premium-select" 
                            value={statusFilter} 
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="ALL">All Enquiries ({bookings.length})</option>
                            <option value="pending">Pending ({bookings.filter(b=>b.status==='pending').length})</option>
                            <option value="approved">Approved ({bookings.filter(b=>b.status==='approved').length})</option>
                            <option value="confirmed">Confirmed ({bookings.filter(b=>b.status==='confirmed').length})</option>
                            <option value="completed">Settled ({bookings.filter(b=>b.status==='completed').length})</option>
                            <option value="rejected">Suspended/Rejected ({bookings.filter(b=>b.status==='rejected' || b.status==='suspended').length})</option>
                        </select>
                    </div>
                </div>

                <div className="table-container">
                    <table className="clean-table">
                        <thead>
                            <tr>
                                <th>Enquiry ID & Date</th>
                                <th>Customer</th>
                                <th>Vendor Assigned</th>
                                <th>Category</th>
                                <th>Status</th>
                                <th className="align-right">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                [...Array(8)].map((_, i) => (
                                    <tr key={`sk-${i}`} className="skeleton-row">
                                        <td>
                                            <div className="sk-box w-medium"></div>
                                            <div className="sk-box w-small sk-mt"></div>
                                        </td>
                                        <td><div className="sk-box w-large"></div></td>
                                        <td><div className="sk-box w-large"></div></td>
                                        <td><div className="sk-box w-medium"></div></td>
                                        <td><div className="sk-box w-small"></div></td>
                                        <td className="align-right"><div className="sk-box w-medium" style={{ display: 'inline-block' }}></div></td>
                                    </tr>
                                ))
                            ) : paginatedBookings.length > 0 ? (
                                paginatedBookings.map(b => {
                                    const hasAdvanceReq = b.service_details?.advance_claim_requested && !b.service_details?.advance_claim_paid;
                                    const hasBalanceReq = b.service_details?.balance_claim_requested && !b.service_details?.balance_claim_paid;
                                    const hasAnyClaim = hasAdvanceReq || hasBalanceReq;

                                    return (
                                        <tr key={b.id} className="hover-row">
                                            <td>
                                                <div className="cell-col">
                                                    <strong className="id-text">#{b.id.substring(0, 8)}</strong>
                                                    <span className="sub-text">{new Date(b.created_at).toLocaleDateString()}</span>
                                                </div>
                                            </td>
                                            <td><strong>{b.customers?.name || 'Unknown'}</strong></td>
                                            <td>
                                                <div className="cell-col gap-sm">
                                                    <strong className="text-highlight">{b.vendors?.name || 'Unknown'}</strong>
                                                    {hasAnyClaim && (
                                                        <span className="mini-claim-badge">
                                                            <Banknote size={10} className="inline-icon"/> Payout Req
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                {(() => {
                                                    let exactCategory = 'SERVICE';
                                                    let s = b.service_details || {};
                                                    if (typeof s === 'string') try { s = JSON.parse(s); } catch(e){}
                                                    let pd = s.details || null;
                                                    if (typeof pd === 'string') try { pd = JSON.parse(pd); } catch(e){}

                                                    if (s.is_master_package || pd?.is_master_package || pd?.master_package_id || (Array.isArray(s.categories) && s.categories.length > 0) || (Array.isArray(pd?.categories) && pd.categories.length > 0)) {
                                                        exactCategory = 'MASTER PACKAGE';
                                                    } else if (s.id === 'custom' || s.name === 'Custom Request') {
                                                        exactCategory = 'CUSTOM';
                                                    } else if (pd?.category) {
                                                        exactCategory = String(pd.category).replace(/[\[\]"'}{]/g, '').trim();
                                                    } else if (b.vendors?.category) {
                                                        let rawCats = Array.isArray(b.vendors?.category) ? b.vendors.category : (typeof b.vendors?.category === 'string' ? b.vendors.category.split(',') : []);
                                                        exactCategory = String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim();
                                                    }
                                                    
                                                    const isMaster = exactCategory === 'MASTER PACKAGE';
                                                    return <span className={`category-pill ${isMaster ? 'master-pill' : 'standard-pill'}`}>{exactCategory}</span>;
                                                })()}
                                            </td>
                                            <td>
                                                <span className={`status-chip ${b.status} clickable-chip`} onClick={() => setStatusFilter(b.status)}>
                                                    {b.status}
                                                </span>
                                            </td>
                                            <td className="align-right">
                                                <button className="manage-btn" onClick={() => setSelectedBooking(b)}>
                                                    Manage View
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="6" className="empty-cell">No enquiries found matching your criteria.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {!loading && totalPages > 1 && (
                    <div className="pagination-wrapper">
                        <span className="page-info">Showing Page {currentPage} of {totalPages}</span>
                        <div className="page-buttons">
                            <button disabled={currentPage === 1} onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}>Previous</button>
                            <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}>Next</button>
                        </div>
                    </div>
                )}
            </div>

            {/* FULL-SCREEN GOD MODE OVERLAY */}
            {selectedBooking && (() => {
                const b = selectedBooking;
                const fin = getFinances(b.service_details?.price, b.service_details?.cash_received, b.status);
                const packageItems = b.service_details?.details?.items || b.service_details?.items || [];
                const packageDesc = b.service_details?.details?.description || b.service_details?.description || '';

                return (
                    <div className="fs-overlay fade-in-up">
                        <div className="fs-content">
                            
                            <header className="fs-header">
                                <div className="fs-header-left">
                                    <div className="fs-super-badge"><ShieldAlert size={14}/> SUPER ADMIN VIEW</div>
                                    <div className="title-row">
                                        <h2 className="fs-title">Enquiry #{b.id.substring(0, 12)}</h2>
                                        {(() => {
                                            let exactCategory = 'SERVICE';
                                            let s = b.service_details || {};
                                            if (typeof s === 'string') try { s = JSON.parse(s); } catch(e){}
                                            let pd = s.details || null;
                                            if (typeof pd === 'string') try { pd = JSON.parse(pd); } catch(e){}

                                            if (s.is_master_package || pd?.is_master_package || pd?.master_package_id || (Array.isArray(s.categories) && s.categories.length > 0) || (Array.isArray(pd?.categories) && pd.categories.length > 0)) {
                                                exactCategory = 'MASTER PACKAGE';
                                            } else if (s.id === 'custom' || s.name === 'Custom Request') {
                                                exactCategory = 'CUSTOM';
                                            } else if (pd?.category) {
                                                exactCategory = String(pd.category).replace(/[\[\]"'}{]/g, '').trim();
                                            } else if (b.vendors?.category) {
                                                let rawCats = Array.isArray(b.vendors?.category) ? b.vendors.category : (typeof b.vendors?.category === 'string' ? b.vendors.category.split(',') : []);
                                                exactCategory = String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim();
                                            }
                                            
                                            const isMaster = exactCategory === 'MASTER PACKAGE';
                                            return <span className={`header-cat-pill ${isMaster ? 'header-master' : 'header-standard'}`}>{exactCategory}</span>;
                                        })()}
                                    </div>
                                    <span className="fs-date">Created: {new Date(b.created_at).toLocaleString()}</span>
                                </div>
                                
                                <div className="fs-header-right">
                                    <div className="header-actions">
                                        <button className="btn-chat-nav" onClick={() => {
                                            setRenderChats(true);
                                            setTimeout(() => document.getElementById('admin-vendor-chat')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400);
                                        }}>
                                            <MessageSquare size={16}/> Vendor Chat
                                        </button>

                                        <button className="btn-chat-nav support-theme" onClick={() => {
                                            setRenderChats(true);
                                            setTimeout(() => document.getElementById('admin-support-chat')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400);
                                        }}>
                                            <Headset size={16}/> Support Desk
                                        </button>
                                    </div>
                                    
                                    <div className="header-divider"></div>

                                    <button className="fs-close-btn" onClick={() => setSelectedBooking(null)}>
                                        <X size={24} strokeWidth={2.5} />
                                    </button>
                                </div>
                            </header>

                            <div className="fs-body">
                                <div className="fs-max-container">

                                    {/* PROGRESS TRACKER */}
                                    <div className="tracker-card">
                                        <div className="tracker-wrapper">
                                            {[
                                                { id: 'pending', label: 'Enquiry Placed' },
                                                { id: 'approved', label: 'Vendor Accepted' },
                                                { id: 'confirmed', label: 'Advance Paid' },
                                                { id: 'completed', label: 'Service Finished' }
                                            ].map((step, index) => {
                                                const state = getStepStatus(b.status, step.id);
                                                return (
                                                    <div key={step.id} className={`tracker-step ${state}`}>
                                                        <div className="step-circle">
                                                            {state === 'completed' ? <Check size={16}/> : index + 1}
                                                        </div>
                                                        <span className="step-label">{step.label}</span>
                                                        {index < 3 && <div className="step-line"></div>}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        {(b.status === 'suspended' || b.status === 'rejected') && (
                                            <div className="status-alert">
                                                <div className="alert-header">
                                                    <ShieldAlert size={18}/> This booking is currently <strong>{b.status.toUpperCase()}</strong>
                                                </div>
                                                
                                                {b.rejection_reason && (
                                                    <div className="rejection-box">
                                                        <strong className="rej-label">Vendor Rejection Reason:</strong> 
                                                        "{b.rejection_reason}"
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* ENTITY PROFILES */}
                                    <div className="grid-2-col">
                                        <div className="data-card">
                                            <div className="dc-header"><User size={18}/> Customer Profile</div>
                                            <div className="dc-body">
                                                <div className="info-grid">
                                                    <div className="ig-item"><span>Full Name</span><strong>{b.customers?.name || b.service_details?.customer_name || 'N/A'}</strong></div>
                                                    <div className="ig-item"><span>Mobile Number</span><strong>+91 {b.customers?.phone || b.service_details?.customer_mobile || 'N/A'}</strong></div>
                                                    <div className="ig-item full-width"><span>Email Address</span><strong>{b.customers?.email || 'N/A'}</strong></div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* PREMIUM VENDOR PROFILE */}
                                        <div className="data-card vendor-premium-card">
                                            <div className="dc-header brand-dark-header"><Store size={18}/> Vendor Partner Profile</div>
                                            <div className="dc-body vendor-profile-body">
                                                <div className="vp-main-row">
                                                    <div className="vp-avatar"><Store size={28} /></div>
                                                    <div className="vp-titles">
                                                        <strong className="vp-name">{b.vendors?.name || 'N/A'}</strong>
                                                        <span className="vp-contact">+91 {b.vendors?.mobile || 'N/A'}</span>
                                                    </div>
                                                    <div className="vp-status-wrap">
                                                        <span className={`vendor-chip ${b.vendors?.status || 'unknown'}`}>{b.vendors?.status || 'Unknown'}</span>
                                                    </div>
                                                </div>
                                                <div className="vp-cats">
                                                    <span className="vp-cat-label">Categories Offered:</span>
                                                    <div className="cat-tags-wrap">
                                                        {(() => {
                                                            let rawCats = [];
                                                            if (Array.isArray(b.vendors?.category)) rawCats = b.vendors.category;
                                                            else if (typeof b.vendors?.category === 'string') rawCats = b.vendors.category.split(',');
                                                            
                                                            const cleanCats = rawCats.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
                                                            
                                                            return cleanCats.length > 0 ? cleanCats.map((c, idx) => (
                                                                <span key={idx} className="vendor-cat-tag">{c}</span>
                                                            )) : <span className="empty-italic">N/A</span>;
                                                        })()}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* PACKAGE & LOGISTICS */}
                                    <div className="data-card">
                                        <div className="dc-header text-primary"><Package size={18}/> Comprehensive Event Details</div>
                                        <div className="dc-body">
                                            <div className="logistics-grid">
                                                <div className="log-item full-width">
                                                    <span className="log-lbl">
                                                        {(() => {
                                                            let s = b.service_details || {};
                                                            if (typeof s === 'string') try { s = JSON.parse(s); } catch(e){}
                                                            let pd = s.details || null;
                                                            if (typeof pd === 'string') try { pd = JSON.parse(pd); } catch(e){}
                                                            
                                                            if (s.is_master_package || pd?.is_master_package || pd?.master_package_id || (Array.isArray(s.categories) && s.categories.length > 0) || (Array.isArray(pd?.categories) && pd.categories.length > 0)) return 'MASTER PACKAGE';
                                                            
                                                            let cat = 'SERVICE';
                                                            if (s.id === 'custom' || s.name === 'Custom Request') cat = 'CUSTOM';
                                                            else if (pd?.category) cat = String(pd.category).replace(/[\[\]"'}{]/g, '').trim();
                                                            else if (b.vendors?.category) {
                                                                let rc = Array.isArray(b.vendors?.category) ? b.vendors.category : (typeof b.vendors?.category === 'string' ? b.vendors.category.split(',') : []);
                                                                cat = String(rc[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim();
                                                            }
                                                            return cat;
                                                        })()}
                                                    </span>
                                                    <strong className="log-val-lg">{b.service_details?.name || 'Custom Request'}</strong>
                                                    
                                                    {(() => {
                                                        let sDetails = b.service_details || {};
                                                        if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
                                                        let pkgDetails = sDetails.details || null;
                                                        if (typeof pkgDetails === 'string') try { pkgDetails = JSON.parse(pkgDetails); } catch(e){}

                                                        const displayName = pkgDetails?.name || sDetails.name || '';
                                                        const isCustom = !displayName || displayName.toLowerCase().includes('custom') || displayName.toLowerCase().includes('general');

                                                        if (!isCustom) {
                                                            const getNum = (v) => parseInt(String(v).replace(/[^0-9]/g, ''), 10) || 0;
                                                            const extraQty = parseInt(pkgDetails?.extraUnits) || 0;
                                                            const baseP = getNum(pkgDetails?.price) || getNum(sDetails.price);
                                                            const addP = getNum(pkgDetails?.addon_price);
                                                            const finalP = getNum(pkgDetails?.finalPrice) || getNum(sDetails.price);

                                                            const isCouponApplied = sDetails.coupon_applied === true || pkgDetails?.coupon_applied === true;
                                                            const origP = getNum(sDetails.original_price) || getNum(pkgDetails?.original_price);
                                                            const discountAmt = getNum(sDetails.discount_amount) || getNum(pkgDetails?.discount_price);

                                                            return (
                                                                <div className="pricing-breakdown-box">
                                                                    <strong className="pb-title">Detailed Pricing & Add-on Breakdown:</strong>
                                                                    
                                                                    <div className="pb-row">
                                                                        <span className="pb-left">
                                                                            <strong>Base Package:</strong> {displayName}<br/>
                                                                            {pkgDetails && <span className="pb-sub">Includes base {pkgDetails.unit_count || 1} {pkgDetails.unit_type || 'Unit'}</span>}
                                                                        </span>
                                                                        <span className="pb-right">
                                                                            {isCouponApplied ? (
                                                                                <>
                                                                                    <span className="strike-gross">Gross: ₹{origP.toLocaleString()}</span>
                                                                                    <span className="text-success">₹{baseP.toLocaleString()} <br/><span className="coupon-note">(-₹{discountAmt.toLocaleString()} Coupon)</span></span>
                                                                                </>
                                                                            ) : (
                                                                                <span>₹{baseP.toLocaleString()}</span>
                                                                            )}
                                                                        </span>
                                                                    </div>
                                                                    
                                                                    {extraQty > 0 && (
                                                                        <div className="pb-row mt-sm">
                                                                            <span className="pb-left">
                                                                                <strong>Additional Add-on:</strong><br/>
                                                                                <span className="pb-sub">{extraQty} Extra {pkgDetails.unit_type || 'Unit'}(s) requested at ₹{addP.toLocaleString()} each.</span>
                                                                            </span>
                                                                            <span className="pb-right">+ ₹{(extraQty * addP).toLocaleString()}</span>
                                                                        </div>
                                                                    )}
                                                                    
                                                                    <div className="pb-total-row">
                                                                        <span>Total Final Price:</span>
                                                                        <span>₹{finalP.toLocaleString()}</span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        }
                                                        
                                                        return (
                                                            <div className="general-req-box">
                                                                <em>General Request / Custom Enquiry (No specific package details attached)</em>
                                                            </div>
                                                        );
                                                    })()}
                                                </div>

                                                {/* PREMIUM SCHEDULE & VENUE BOX */}
                                                <div className="premium-logistics-box full-width">
                                                    <div className="pl-item">
                                                        <div className="pl-icon"><Calendar size={20} /></div>
                                                        <div className="pl-content">
                                                            <span className="pl-label">Scheduled Date(s)</span>
                                                            <strong className="pl-value">{b.service_details?.event_dates || new Date(b.created_at).toLocaleDateString()}</strong>
                                                        </div>
                                                    </div>
                                                    <div className="pl-divider"></div>
                                                    <div className="pl-item">
                                                        <div className="pl-icon"><MapPin size={20} /></div>
                                                        <div className="pl-content">
                                                            <span className="pl-label">Full Venue Address</span>
                                                            <strong className="pl-value">
                                                                {b.service_details?.location || 'Not Specified'} 
                                                                <span className="pin-badge">PIN: {b.service_details?.pincode || 'N/A'}</span>
                                                            </strong>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                {/* PREMIUM NESTED COLLAPSIBLE INCLUSIONS */}
                                                {(packageDesc || packageItems.length > 0) && (
                                                    <div className="log-item full-width package-items-wrapper">
                                                        <span className="log-lbl">Package Description & Inclusions</span>
                                                        {packageDesc && <p className="pkg-desc">{packageDesc}</p>}
                                                        
                                                        {packageItems.length > 0 && (() => {
                                                            let sDetails = b.service_details || {};
                                                            if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
                                                            
                                                            let pkgDetails = sDetails.details || null;
                                                            if (typeof pkgDetails === 'string') try { pkgDetails = JSON.parse(pkgDetails); } catch(e){}

                                                            const isMasterPkg = sDetails.is_master_package || pkgDetails?.is_master_package || pkgDetails?.master_package_id || (Array.isArray(sDetails.categories) && sDetails.categories.length > 0) || (Array.isArray(pkgDetails?.categories) && pkgDetails.categories.length > 0);

                                                            return (
                                                                <details className="inclusions-main-details" open>
                                                                    <summary className="inclusions-summary">
                                                                        <div className="flex-center gap-sm">
                                                                            <Package size={16} color="#d0300f"/> View Package Inclusions
                                                                        </div>
                                                                        <span className="arrow-down">▾</span>
                                                                    </summary>
                                                                    <div className={`inclusions-body ${isMasterPkg ? 'bg-master' : 'bg-standard'}`}>
                                                                        {(() => {
                                                                            if (isMasterPkg) {
                                                                                const grouped = packageItems.reduce((acc, item) => {
                                                                                    const cat = item.category || item.category_name;
                                                                                    if (cat) {
                                                                                        if (!acc[cat]) acc[cat] = [];
                                                                                        acc[cat].push(item);
                                                                                    }
                                                                                    return acc;
                                                                                }, {});

                                                                                return Object.entries(grouped).map(([category, items], idx) => (
                                                                                    <details key={idx} open={idx === 0} className="nested-cat-details">
                                                                                        <summary className="nested-cat-summary">
                                                                                            <div className="flex-center gap-sm">
                                                                                                <span className="cat-marker-red"></span>
                                                                                                {category}
                                                                                            </div>
                                                                                            <span className="arrow-down">▾</span>
                                                                                        </summary>
                                                                                        <div className="nested-cat-body">
                                                                                            {items.map((item, i) => (
                                                                                                <div key={i} className="inc-item-row">
                                                                                                    <span className="inc-qty-tag">{item.qty || 1}</span>
                                                                                                    <span className="inc-name">{item.name}</span>
                                                                                                </div>
                                                                                            ))}
                                                                                        </div>
                                                                                    </details>
                                                                                ));
                                                                            } else {
                                                                                return packageItems.map((item, i) => (
                                                                                    <div key={i} className="inc-item-row">
                                                                                        <span className="inc-qty-tag">{item.qty || 1}</span>
                                                                                        <span className="inc-name">{item.name}</span>
                                                                                    </div>
                                                                                ));
                                                                            }
                                                                        })()}
                                                                    </div>
                                                                </details>
                                                            );
                                                        })()}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* FINANCIALS & SECURITY (GRID) */}
                                    <div className="grid-2-col-unbalanced">
                                        
                                        <div className="data-card ledger-card">
                                            <div className="dc-header text-success"><Receipt size={18}/> Payment Terms & Ledger</div>
                                            <div className="dc-body no-pad">
                                                <div className="ledger-table">
                                                    
                                                    {/* CUSTOMER PAYMENTS LEDGER */}
                                                    <div className="statement-box">
                                                        <div className="statement-header">
                                                            <Banknote size={15} color="#475569"/>
                                                            <h5>Customer Statement</h5>
                                                        </div>
                                                        
                                                        {b.status === 'cancelled' && b.service_details?.cancellation_log ? (
                                                            b.service_details.cancellation_log.cancelled_by === 'VENDOR' ? (
                                                                <div className="flex-col">
                                                                    <div className="statement-grid-header error-bg border-error text-danger">
                                                                        <span>Date</span><span>Vendor Cancelled (Breach)</span><span className="align-right">Amount</span>
                                                                    </div>
                                                                    
                                                                    <div className="statement-grid-row">
                                                                        <div className="sg-date">{new Date(b.service_details.cancellation_log.cancelled_at).toLocaleString('en-IN', { dateStyle: 'medium' })}</div>
                                                                        <div className="flex-col gap-xs"><strong className="text-dark fw-bold">Advance Paid by Customer</strong></div>
                                                                        <div className="sg-val text-dark fw-bold">₹{b.service_details.cancellation_log.advance_paid?.toLocaleString()}</div>
                                                                    </div>

                                                                    <div className="statement-grid-row error-bg-light border-error">
                                                                        <div className="sg-date">-</div>
                                                                        <div className="flex-col gap-xs"><strong className="text-danger">Penalty Deducted from Vendor</strong></div>
                                                                        <div className="sg-val text-danger fw-bold">+ ₹{b.service_details.cancellation_log.vendor_penalty_charged?.toLocaleString()}</div>
                                                                    </div>

                                                                    <div className="statement-grid-row success-bg">
                                                                        <div className="sg-date">Refund</div>
                                                                        <div className="flex-col gap-xs"><strong className="text-success fw-bold lg-txt">Total Refund to Customer</strong></div>
                                                                        <div className="sg-val text-success fw-bold xl-txt">₹{b.service_details.cancellation_log.refund_issued?.toLocaleString()}</div>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div className="flex-col">
                                                                    <div className="statement-grid-header error-bg border-error text-danger">
                                                                        <span>Date</span><span>Cancellation Math</span><span className="align-right">Amount</span>
                                                                    </div>
                                                                    <div className="statement-grid-row">
                                                                        <div className="sg-date">{new Date(b.service_details.cancellation_log.cancelled_at).toLocaleString('en-IN', { dateStyle: 'medium' })}</div>
                                                                        <div className="flex-col gap-xs"><strong className="text-dark fw-bold">Advance Originally Paid</strong></div>
                                                                        <div className="sg-val text-success fw-bold">₹{b.service_details.cancellation_log.advance_paid?.toLocaleString()}</div>
                                                                    </div>
                                                                    <div className="statement-grid-row">
                                                                        <div className="sg-date">-</div>
                                                                        <div className="flex-col gap-xs"><strong className="text-danger fw-bold">Total Cancellation Penalty</strong></div>
                                                                        <div className="sg-val text-danger fw-bold">- ₹{b.service_details.cancellation_log.penalty_charged?.toLocaleString()}</div>
                                                                    </div>
                                                                    <div className="statement-grid-row subtle-bg">
                                                                        <div className="sg-date align-right">↳ Split</div>
                                                                        <div className="flex-col gap-xs"><strong className="text-muted fw-bold">Vendor Compensation</strong></div>
                                                                        <div className="sg-val text-highlight fw-bold">₹{b.service_details.cancellation_log.vendor_compensation?.toLocaleString()}</div>
                                                                    </div>
                                                                    <div className="statement-grid-row subtle-bg">
                                                                        <div className="sg-date align-right">↳ Split</div>
                                                                        <div className="flex-col gap-xs"><strong className="text-muted fw-bold">Platform Commission Retained</strong></div>
                                                                        <div className="sg-val text-primary fw-bold">₹{b.service_details.cancellation_log.platform_fee?.toLocaleString()}</div>
                                                                    </div>
                                                                    <div className="statement-grid-row success-bg">
                                                                        <div className="sg-date">Refund</div>
                                                                        <div className="flex-col gap-xs"><strong className="text-success fw-bold lg-txt">Refunded to Customer Wallet</strong></div>
                                                                        <div className="sg-val text-success fw-bold xl-txt">₹{b.service_details.cancellation_log.refund_issued?.toLocaleString()}</div>
                                                                    </div>
                                                                </div>
                                                            )
                                                        ) : (!b.advance_payment_id && (!b.service_details?.cash_transactions || b.service_details?.cash_transactions.length === 0)) ? (
                                                            <div className="statement-empty">No customer transactions recorded.</div>
                                                        ) : (
                                                            <div className="flex-col">
                                                                <div className="statement-grid-header subtle-bg border-default text-muted">
                                                                    <span>Date & Time</span>
                                                                    <span>Transaction Details</span>
                                                                    <span className="align-right">Amount</span>
                                                                </div>

                                                                {b.advance_payment_id && (
                                                                    <div className="statement-grid-row">
                                                                        <div className="sg-date">
                                                                            {new Date(b.created_at).toLocaleString('en-IN', { dateStyle: 'medium' })}<br/>
                                                                            <span className="sg-time">{new Date(b.created_at).toLocaleString('en-IN', { timeStyle: 'short' })}</span>
                                                                        </div>
                                                                        <div className="flex-col gap-xs">
                                                                            <strong className="text-dark fw-bold">Advance Paid</strong>
                                                                            <span className="sg-ref font-mono">Ref: {b.advance_payment_id}</span>
                                                                        </div>
                                                                        <div className="sg-val text-success fw-bold">
                                                                            + ₹{fin.adv.toLocaleString()}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                
                                                                {Array.isArray(b.service_details?.cash_transactions) && b.service_details.cash_transactions.map((tx, idx) => (
                                                                    <div key={idx} className={`statement-grid-row ${idx === b.service_details.cash_transactions.length - 1 ? 'no-border' : ''}`}>
                                                                        <div className="sg-date">
                                                                            {new Date(tx.date).toLocaleString('en-IN', { dateStyle: 'medium' })}<br/>
                                                                            <span className="sg-time">{new Date(tx.date).toLocaleString('en-IN', { timeStyle: 'short' })}</span>
                                                                        </div>
                                                                        <div className="flex-col gap-xs">
                                                                            <strong className="text-dark fw-bold">Balance Settled</strong>
                                                                            <span className="sg-ref">Via {tx.type === 'ONLINE' ? 'Gateway' : 'Vendor App Cash'}</span>
                                                                        </div>
                                                                        <div className={`sg-val fw-bold ${tx.type === 'ONLINE' ? 'text-success' : 'text-dark'}`}>
                                                                            + ₹{parseInt(tx.amount).toLocaleString()}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="lt-row total-row">
                                                        <span>Total Event Value <span className="gst-inc-note">(Incl. 18% GST)</span></span>
                                                        <strong>₹{fin.total.toLocaleString()}</strong>
                                                    </div>
                                                    
                                                    {fin.adv > 0 && (
                                                        <div className="admin-dist-box">
                                                            <div className="dist-header">Advance Distribution & Vendor Payout</div>
                                                            <div className="dist-row">
                                                                <span>18% GST Collected</span>
                                                                <span className="text-highlight">₹{fin.totalGst.toLocaleString()}</span>
                                                            </div>
                                                            <div className="dist-row">
                                                                <span>Platform Commission (10%)</span>
                                                                <span className="text-success">₹{fin.platformCharge.toLocaleString()}</span>
                                                            </div>
                                                            <div className="dist-row net-share">
                                                                <span>Vendor's Advance Share</span>
                                                                <strong>₹{fin.vendorAdvanceShare.toLocaleString()}</strong>
                                                            </div>
                                                            
                                                            <div className="claim-action-area">
                                                                {b.service_details?.advance_claim_paid ? (
                                                                    <div className="claim-settled-badge">
                                                                        <ShieldCheck size={14} /> 
                                                                        Settled (Txn: {b.service_details.advance_claim_txn})
                                                                    </div>
                                                                ) : b.service_details?.advance_claim_requested ? (
                                                                    <div className="claim-pending-area">
                                                                        <div className="claim-req-info">
                                                                            <span className="cri-lbl">Vendor Requested Claim Via UPI:</span>
                                                                            <span className="cri-val font-mono">{b.service_details.vendor_upi_id}</span>
                                                                        </div>

                                                                        {!showClaimForm ? (
                                                                            <button className="btn-approve-claim" onClick={() => setShowClaimForm(true)}>
                                                                                Approve & Pay Vendor
                                                                            </button>
                                                                        ) : (
                                                                            <div className="claim-form">
                                                                                <input 
                                                                                    type="text" 
                                                                                    placeholder="Enter Bank UTR / Txn ID" 
                                                                                    value={claimTxnId}
                                                                                    onChange={e => setClaimTxnId(e.target.value)}
                                                                                    className="txn-input"
                                                                                />
                                                                                <div className="claim-form-actions">
                                                                                    <button className="btn-cancel-sm" onClick={() => { setShowClaimForm(false); setClaimTxnId(''); }}>Cancel</button>
                                                                                    <button className="btn-confirm-sm" onClick={handleMarkAsPaid}>Mark as Paid</button>
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <div className="unclaimed-note">Vendor has not claimed this advance yet.</div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {b.service_details?.balance_claim_requested && (
                                                        <div className="admin-dist-box merged-top">
                                                            <div className="dist-header text-primary">Online Balance Payout</div>
                                                            <div className="dist-row net-share">
                                                                <span>Vendor's Online Balance</span>
                                                                <strong>₹{b.service_details.cash_transactions?.find(t => t.type === 'ONLINE')?.amount?.toLocaleString()}</strong>
                                                            </div>
                                                            
                                                            <div className="claim-action-area">
                                                                {b.service_details?.balance_claim_paid ? (
                                                                    <div className="claim-settled-badge">
                                                                        <ShieldCheck size={14} /> 
                                                                        Settled (Txn: {b.service_details.balance_claim_txn})
                                                                    </div>
                                                                ) : (
                                                                    <div className="claim-pending-area">
                                                                        <div className="claim-req-info">
                                                                            <span className="cri-lbl">Vendor Requested Balance Claim Via UPI:</span>
                                                                            <span className="cri-val font-mono">{b.service_details.vendor_balance_upi_id}</span>
                                                                        </div>

                                                                        {!showBalanceClaimForm ? (
                                                                            <button className="btn-approve-claim blue-bg" onClick={() => setShowBalanceClaimForm(true)}>
                                                                                Approve & Pay Balance
                                                                            </button>
                                                                        ) : (
                                                                            <div className="claim-form">
                                                                                <input type="text" placeholder="Enter Bank UTR / Txn ID" value={balanceClaimTxnId} onChange={e => setBalanceClaimTxnId(e.target.value)} className="txn-input" />
                                                                                <div className="claim-form-actions">
                                                                                    <button className="btn-cancel-sm" onClick={() => { setShowBalanceClaimForm(false); setBalanceClaimTxnId(''); }}>Cancel</button>
                                                                                    <button className="btn-confirm-sm" onClick={handleMarkBalanceAsPaid}>Mark as Paid</button>
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="lt-row final-due"><span>Current Balance Due</span><strong>₹{fin.due.toLocaleString()}</strong></div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* SECURITY PIN */}
                                        <div className="data-card pin-card">
                                            <div className="dc-header text-danger"><Key size={18}/> Venue Verification</div>
                                            <div className="dc-body center-all">
                                                <span className="sec-label">CUSTOMER SECURE PIN</span>
                                                <div className="sec-pin font-mono">{b.verification_pin || '----'}</div>
                                                <p className="sec-desc">This PIN is required by the vendor at the venue to unlock final payment features.</p>
                                                
                                                {b.service_details?.venue_verified ? (
                                                    <div className="sec-status status-success"><ShieldCheck size={18}/> Customer Verified at Venue</div>
                                                ) : (
                                                    <div className="sec-status status-pending"><Clock size={18}/> Awaiting Venue Verification</div>
                                                )}
                                            </div>
                                        </div>

                                        {/* COMMUNICATION HUB */}
                                        {!renderChats ? (
                                            <div className="data-card chat-placeholder">
                                                <MessageSquare size={32} color="#94a3b8" className="cp-icon" />
                                                <p className="cp-text">Chats are hidden by default to prevent auto-scrolling.</p>
                                                <button className="btn-force-sm" onClick={() => setRenderChats(true)}>Load All Chats Now</button>
                                            </div>
                                        ) : (
                                            <div className="chat-split-grid full-width">
                                                <div id="admin-vendor-chat" className="data-card no-margin">
                                                    <div className="dc-header"><MessageSquare size={18}/> Vendor & Customer Chat</div>
                                                    <BookingChat 
                                                        bookingId={b.id} 
                                                        currentUserType="ADMIN" 
                                                        currentUserId="00000000-0000-0000-0000-000000000000" 
                                                        currentUserName="Platform Support" 
                                                    />
                                                </div>

                                                <div id="admin-support-chat" className="data-card no-margin support-card-border">
                                                    <div className="dc-header support-header">
                                                        <Headset size={18}/> Private Customer Support Desk
                                                    </div>
                                                    <div className="dc-body no-pad">
                                                        <SupportChat 
                                                            bookingId={b.id} 
                                                            currentUserType="ADMIN" 
                                                            currentUserId="00000000-0000-0000-0000-000000000000" 
                                                            currentUserName="Platform Support" 
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}

            <style jsx>{`
                /* CORE LAYOUT */
                .admin-wrapper { width: 100%; font-family: 'Inter', system-ui, -apple-system, sans-serif; }
                .fade-in { animation: fadeIn 0.3s ease; }
                .fade-in-up { animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }

                /* TYPOGRAPHY UTILS */
                .fw-bold { font-weight: 700; }
                .font-mono { font-family: monospace; letter-spacing: -0.5px; }
                .text-primary { color: #2563eb; }
                .text-danger { color: #dc2626; }
                .text-success { color: #15803d; }
                .text-highlight { color: #ea580c; }
                .text-muted { color: #64748b; }
                .text-dark { color: #0f172a; }
                .align-right { text-align: right; }
                .flex-col { display: flex; flex-direction: column; }
                .gap-xs { gap: 2px; }
                .gap-sm { gap: 6px; }
                .flex-center { display: flex; align-items: center; }
                .inline-icon { display: inline; vertical-align: middle; margin-right: 4px; }
                .full-width { grid-column: 1 / -1; }
                .no-margin { margin: 0; }

                /* TOOLBAR & FILTERS */
                .admin-table-wrapper { background: white; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 12px rgba(15,23,42,0.03); overflow: hidden; }
                .table-toolbar { display: flex; justify-content: space-between; align-items: center; padding: 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
                
                .search-box { display: flex; align-items: center; gap: 10px; background: white; padding: 10px 16px; border-radius: 8px; border: 1px solid #cbd5e1; width: 350px; max-width: 100%; transition: border-color 0.2s; }
                .search-box:focus-within { border-color: #0f172a; }
                .search-box input { border: none; background: transparent; outline: none; width: 100%; font-size: 0.95rem; color: #0f172a; font-family: inherit; }
                .search-box input::placeholder { color: #94a3b8; }
                
                .filter-dropdown-wrap { position: relative; display: flex; align-items: center; background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding: 0 16px 0 36px; transition: border-color 0.2s; }
                .filter-dropdown-wrap:focus-within { border-color: #0f172a; }
                .filter-icon { position: absolute; left: 12px; pointer-events: none; }
                .premium-select { border: none; background: transparent; outline: none; padding: 10px 0; font-size: 0.9rem; font-weight: 700; color: #0f172a; cursor: pointer; min-width: 180px; appearance: none; font-family: inherit; }
                
                /* MAIN TABLE */
                .table-container { overflow-x: auto; min-height: 50vh; background: white; }
                .clean-table { width: 100%; border-collapse: collapse; text-align: left; }
                .clean-table th { background: #f8fafc; padding: 16px 24px; font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; }
                .clean-table td { padding: 16px 24px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
                .hover-row:hover { background: #f8fafc; }
                .empty-cell { text-align: center; padding: 40px; color: #64748b; font-size: 0.95rem; }

                /* TABLE DATA STYLES */
                .cell-col { display: flex; flex-direction: column; gap: 2px; }
                .id-text { font-family: monospace; font-size: 1.05rem; color: #0f172a; font-weight: 700; }
                .sub-text { font-size: 0.8rem; color: #64748b; }
                
                .category-pill { font-size: 0.7rem; padding: 4px 10px; border-radius: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
                .master-pill { background: #fef08a; color: #854d0e; border: 1px solid #fde047; }
                .standard-pill { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }

                .status-chip { display: inline-block; padding: 6px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
                .status-chip.pending { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
                .status-chip.approved { background: #fdf4ff; color: #a21caf; border: 1px solid #f5d0fe; }
                .status-chip.confirmed { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
                .status-chip.completed { background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; }
                .status-chip.suspended, .status-chip.rejected { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
                .clickable-chip { cursor: pointer; transition: transform 0.2s; }
                .clickable-chip:hover { transform: scale(1.05); }

                .mini-claim-badge { display: inline-block; width: fit-content; background: #eff6ff; color: #2563eb; padding: 2px 8px; border-radius: 4px; font-size: 0.65rem; font-weight: 700; border: 1px solid #bfdbfe; text-transform: uppercase; letter-spacing: 0.5px; }

                .manage-btn { background: #0f172a; border: none; color: white; font-weight: 700; padding: 8px 16px; border-radius: 8px; cursor: pointer; transition: 0.2s; font-size: 0.85rem; }
                .manage-btn:hover { background: #d0300f; }

                /* PAGINATION */
                .pagination-wrapper { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; border-top: 1px solid #e2e8f0; background: white; border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
                .page-info { font-size: 0.85rem; color: #64748b; font-weight: 700; }
                .page-buttons { display: flex; gap: 8px; }
                .page-buttons button { background: white; border: 1px solid #cbd5e1; color: #0f172a; padding: 6px 14px; border-radius: 6px; font-size: 0.85rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
                .page-buttons button:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
                .page-buttons button:disabled { opacity: 0.5; cursor: not-allowed; }

                /* FULL SCREEN OVERLAY */
                .fs-overlay { position: fixed; inset: 0; background: #f1f5f9; z-index: 1000; display: flex; flex-direction: column; overflow: hidden; }
                .fs-content { flex: 1; display: flex; flex-direction: column; height: 100%; width: 100%; }

                .fs-header { background: white; padding: 20px 32px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.03); z-index: 10;  margin-top: 60px }
                .fs-header-left { display: flex; flex-direction: column; gap: 6px; }
                .fs-super-badge { display: inline-flex; align-items: center; gap: 6px; background: #fef2f2; color: #dc2626; padding: 4px 10px; border-radius: 4px; font-size: 0.7rem; font-weight: 700; letter-spacing: 1px; width: fit-content; border: 1px solid #fca5a5; }
                
                .title-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
                .fs-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #0f172a; font-family: monospace; letter-spacing: -0.5px; }
                .header-cat-pill { font-size: 0.75rem; padding: 4px 12px; border-radius: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
                .header-master { background: #facc15; color: #422006; }
                .header-standard { background: #0f172a; color: white; }
                .fs-date { font-size: 0.85rem; color: #64748b; font-weight: 600; }
                
                .fs-header-right { display: flex; align-items: center; gap: 16px; }
                .header-actions { display: flex; align-items: center; gap: 8px; }
                .btn-chat-nav { background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; padding: 8px 12px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 0.85rem; transition: 0.2s; }
                .btn-chat-nav:hover { background: #dbeafe; }
                .support-theme { background: #f0fdf4; color: #16a34a; border-color: #bbf7d0; }
                .support-theme:hover { background: #dcfce7; }
                
                .header-divider { width: 1px; height: 30px; background: #e2e8f0; margin: 0 4px; }
                .fs-close-btn { background: #f1f5f9; border: none; color: #475569; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
                .fs-close-btn:hover { background: #fee2e2; color: #ef4444; transform: rotate(90deg); }

                .fs-body { flex: 1; overflow-y: auto; padding: 32px 24px; background: #f8fafc; }
                .fs-max-container { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }

                /* TRACKER */
                .tracker-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; box-shadow: 0 2px 4px rgba(15,23,42,0.02); }
                .tracker-wrapper { display: flex; align-items: center; justify-content: space-between; width: 100%; max-width: 700px; margin: 0 auto; }
                .tracker-step { display: flex; flex-direction: column; align-items: center; gap: 8px; position: relative; flex: 1; text-align: center; }
                .step-circle { width: 32px; height: 32px; border-radius: 50%; background: #f1f5f9; color: #94a3b8; display: flex; align-items: center; justify-content: center; font-weight: 700; z-index: 2; border: 4px solid white; box-shadow: 0 0 0 1px #e2e8f0; }
                .step-label { font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; }
                .step-line { position: absolute; top: 16px; left: 50%; width: 100%; height: 2px; background: #e2e8f0; z-index: 1; }
                
                .tracker-step.completed .step-circle { background: #16a34a; color: white; box-shadow: 0 0 0 1px #16a34a; }
                .tracker-step.completed .step-label { color: #16a34a; }
                .tracker-step.completed .step-line { background: #16a34a; }
                
                .tracker-step.active .step-circle { background: #2563eb; color: white; box-shadow: 0 0 0 2px #bfdbfe; }
                .tracker-step.active .step-label { color: #2563eb; }
                
                .tracker-step.error .step-circle { background: #ef4444; color: white; box-shadow: 0 0 0 1px #ef4444; }
                
                .status-alert { margin-top: 20px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 16px 20px; border-radius: 8px; display: flex; flex-direction: column; align-items: flex-start; }
                .alert-header { display: flex; align-items: center; gap: 8px; }
                .rejection-box { margin-top: 12px; padding: 12px 16px; background: white; border-radius: 8px; border: 1px dashed #fca5a5; width: 100%; font-size: 0.95rem; color: #991b1b; box-sizing: border-box; }
                .rej-label { display: block; margin-bottom: 4px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.5px; color: #dc2626; font-weight: 700; }

                /* DATA CARDS & GRIDS */
                .grid-2-col { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
                .grid-2-col-unbalanced { display: grid; grid-template-columns: 3fr 2fr; gap: 24px; }
                
                .data-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 4px rgba(15,23,42,0.02); }
                .dc-header { background: #f8fafc; padding: 16px 20px; font-size: 0.95rem; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px; }
                .dc-body { padding: 24px; }
                .no-pad { padding: 0; }

                .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
                .ig-item { display: flex; flex-direction: column; gap: 4px; }
                .ig-item span { font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; }
                .ig-item strong { font-size: 1rem; color: #0f172a; }

                /* PREMIUM VENDOR PROFILE UPDATES */
                .vendor-premium-card { border: 2px solid #0f172a; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05); }
                .brand-dark-header { background: #0f172a; color: white; border-bottom: none; }
                .brand-dark-header svg { color: #facc15; }
                
                .vendor-profile-body { display: flex; flex-direction: column; gap: 20px; }
                .vp-main-row { display: flex; align-items: center; gap: 16px; border-bottom: 1px dashed #e2e8f0; padding-bottom: 20px; }
                .vp-avatar { width: 56px; height: 56px; border-radius: 12px; background: #fff1f2; border: 1px solid #ffe4e6; display: flex; align-items: center; justify-content: center; color: #d0300f; flex-shrink: 0; }
                .vp-titles { display: flex; flex-direction: column; gap: 4px; flex: 1; }
                .vp-name { font-size: 1.25rem; font-weight: 700; color: #0f172a; line-height: 1.2; }
                .vp-contact { font-size: 0.95rem; color: #64748b; font-weight: 700; }
                .vp-status-wrap { display: flex; justify-content: flex-end; }
                
                .vp-cats { display: flex; flex-direction: column; gap: 8px; }
                .vp-cat-label { font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }

                .cat-tags-wrap { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
                .vendor-cat-tag { background: #fef2f2; color: #dc2626; padding: 4px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 700; border: 1px solid #fca5a5; text-transform: uppercase; }
                .empty-italic { color: #94a3b8; font-size: 0.9rem; font-style: italic; }

                .vendor-chip { display: inline-block; padding: 6px 12px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: white; }
                .vendor-chip.approved { background: #15803d; }
                .vendor-chip.pending { background: #d97706; }
                .vendor-chip.updating { background: #4338ca; }
                .vendor-chip.suspended { background: #991b1b; }
                .vendor-chip.rejected { background: #b91c1c; }
                .vendor-chip.unknown { background: #475569; }

                /* LOGISTICS & INCLUSIONS */
                .logistics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
                .log-item { display: flex; flex-direction: column; gap: 6px; }
                .log-lbl { font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; }
                .log-val-lg { font-size: 1.15rem; color: #0f172a; margin-bottom: 8px; font-weight: 700; }
                
                .pricing-breakdown-box { padding: 14px 16px; background: #fffbeb; border-radius: 8px; border: 1px dashed #fcd34d; font-size: 0.85rem; color: #b45309; max-width: 600px; }
                .pb-title { display: block; margin-bottom: 10px; font-size: 0.9rem; border-bottom: 1px dashed #fde68a; padding-bottom: 6px; }
                .pb-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
                .mt-sm { margin-top: 10px; }
                .pb-left { flex: 1; padding-right: 10px; }
                .pb-sub { font-size: 0.75rem; opacity: 0.85; display: block; margin-top: 2px; }
                .pb-right { font-weight: 700; white-space: nowrap; text-align: right; }
                .strike-gross { text-decoration: line-through; color: #b45309; opacity: 0.7; font-size: 0.8rem; display: block; }
                .coupon-note { font-size: 0.7rem; color: #16a34a; }
                .pb-total-row { display: flex; justify-content: space-between; padding-top: 10px; border-top: 1px dashed #fde68a; font-weight: 700; margin-top: 4px; font-size: 0.95rem; }
                .general-req-box { padding: 10px 14px; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; font-size: 0.85rem; color: #64748b; max-width: 600px; }

                /* PREMIUM LOGISTICS BOX (DATES & VENUE) */
                .premium-logistics-box { display: flex; flex-direction: column; gap: 16px; background: #fff1f2; border: 1px solid #ffe4e6;  border-radius: 8px; padding: 20px; margin: 16px 0; }
                .pl-item { display: flex; align-items: flex-start; gap: 12px; }
                .pl-icon { color: #d0300f; background: white; padding: 10px; border-radius: 50%; box-shadow: 0 2px 4px rgba(208,48,15,0.1); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
                .pl-content { display: flex; flex-direction: column; gap: 4px; }
                .pl-label { font-size: 0.75rem; font-weight: 700; color: #b91c1c; text-transform: uppercase; letter-spacing: 0.5px; }
                .pl-value { font-size: 1rem; color: #0f172a; font-weight: 700; line-height: 1.4; }
                .pin-badge { font-size: 0.75rem; background: white; border: 1px solid #fca5a5; color: #d0300f; padding: 2px 8px; border-radius: 12px; margin-left: 8px; vertical-align: middle; white-space: nowrap; }

                /* NESTED COLLAPSIBLES (PREMIUM UI) */
                .package-items-wrapper { background: #f8fafc; padding: 20px; border-radius: 8px; border: 1px dashed #cbd5e1; margin-top: 8px; }
                .pkg-desc { font-size: 0.9rem; color: #475569; margin: 0 0 16px 0; line-height: 1.5; }
                
                .inclusions-main-details { margin-top: 12px; background: white; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
                .inclusions-summary { list-style: none; font-size: 0.85rem; color: #0f172a; display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; cursor: pointer; font-weight: 700; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
                .arrow-down { font-size: 1.2rem; line-height: 0.5; color: #64748b; }
                .inclusions-body { padding: 16px; display: flex; flex-direction: column; }
                .bg-master { gap: 12px; background: #f8fafc; }
                .bg-standard { gap: 10px; background: white; }

                .nested-cat-details { background: white; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
                .nested-cat-summary { list-style: none; font-size: 0.8rem; color: #0f172a; text-transform: uppercase; display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; letter-spacing: 0.5px; cursor: pointer; user-select: none; font-weight: 700; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
                .cat-marker-red { background: #d0300f; width: 4px; height: 14px; border-radius: 4px; }
                .nested-cat-body { padding: 16px; background: white; display: flex; flex-direction: column; gap: 12px; }

                .inc-item-row { display: flex; align-items: center; gap: 12px; }
                .inc-qty-tag { background: #fff1f2; color: #d0300f; border: 1px solid #ffe4e6; padding: 4px 8px; border-radius: 4px; font-size: 0.85rem; font-weight: 700; min-width: 45px; text-align: center; display: inline-block; }
                .inc-name { font-weight: 600; color: #334155; font-size: 0.95rem; }

                /* LEDGER & FINANCE */
                .ledger-table { display: flex; flex-direction: column; }
                .statement-box { margin: 16px 24px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: white; }
                .statement-header { background: #f8fafc; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; gap: 8px; }
                .statement-header h5 { margin: 0; font-size: 0.8rem; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; }
                
                .statement-grid-header { display: grid; grid-template-columns: 1.2fr 2fr 1fr; gap: 16px; padding: 10px 16px; font-size: 0.7rem; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px; }
                .statement-grid-row { display: grid; grid-template-columns: 1.2fr 2fr 1fr; gap: 16px; padding: 14px 16px; border-bottom: 1px solid #f1f5f9; align-items: center; }
                .no-border { border-bottom: none; }
                .sg-date { font-size: 0.75rem; color: #64748b; }
                .sg-time { font-size: 0.65rem; opacity: 0.8; }
                .sg-ref { color: #94a3b8; font-size: 0.7rem; text-transform: uppercase; }
                .sg-val { text-align: right; font-size: 0.9rem; }
                .lg-txt { font-size: 0.9rem; }
                .xl-txt { font-size: 1rem; }
                
                .error-bg { background: #fef2f2; }
                .error-bg-light { background: #fff5f5; }
                .border-error { border-bottom: 1px solid #fca5a5; }
                .success-bg { background: #f0fdf4; }
                .subtle-bg { background: #fcfcfc; }
                .border-default { border-bottom: 1px solid #e2e8f0; }

                .statement-empty { padding: 24px; text-align: center; color: #94a3b8; font-size: 0.85rem; font-style: italic; }

                .lt-row { display: flex; justify-content: space-between; padding: 16px 24px; border-bottom: 1px solid #f1f5f9; font-size: 1rem; color: #475569; }
                .total-row { background: #f8fafc; color: #0f172a; font-weight: 700; font-size: 1.1rem; }
                .gst-inc-note { font-size: 0.75rem; color: #16a34a; font-weight: 700; margin-left: 6px; }
                
                .admin-dist-box { background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px dashed #cbd5e1; margin: 12px 24px; }
                .merged-top { margin-top: 0; border-top: none; border-top-left-radius: 0; border-top-right-radius: 0; }
                .dist-header { font-size: 0.75rem; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 12px; letter-spacing: 0.5px; }
                .dist-row { display: flex; justify-content: space-between; font-size: 0.85rem; color: #64748b; margin-bottom: 8px; }
                .net-share { border-top: 1px dashed #cbd5e1; padding-top: 10px; margin-top: 6px; font-size: 0.95rem; font-weight: 700; color: #0f172a; }
                
                .claim-action-area { margin-top: 16px; padding-top: 16px; border-top: 1px solid #e2e8f0; }
                .claim-settled-badge { display: flex; align-items: center; justify-content: center; gap: 8px; background: #f0fdf4; color: #15803d; padding: 10px; border-radius: 8px; font-size: 0.85rem; font-weight: 700; border: 1px solid #bbf7d0; }
                .claim-req-info { margin-bottom: 12px; padding: 10px; background: #eff6ff; border-radius: 8px; border: 1px dashed #bfdbfe; font-size: 0.85rem; }
                .cri-lbl { font-weight: 700; display: block; margin-bottom: 4px; color: #1e40af; }
                .cri-val { color: #1e3a8a; font-size: 1rem; font-weight: 700; }
                .btn-approve-claim { width: 100%; background: #0f172a; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 0.85rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
                .btn-approve-claim:hover { background: #1e293b; }
                .blue-bg { background: #2563eb; }
                .blue-bg:hover { background: #1d4ed8; }
                
                .claim-form { display: flex; flex-direction: column; gap: 10px; animation: fadeIn 0.3s ease; }
                .txn-input { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.85rem; outline: none; box-sizing: border-box; }
                .txn-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
                .claim-form-actions { display: flex; gap: 8px; }
                .btn-cancel-sm { flex: 1; background: white; border: 1px solid #cbd5e1; color: #475569; padding: 8px; border-radius: 6px; font-weight: 700; cursor: pointer; }
                .btn-confirm-sm { flex: 2; background: #16a34a; border: none; color: white; padding: 8px; border-radius: 6px; font-weight: 700; cursor: pointer; }
                .unclaimed-note { text-align: center; color: #64748b; font-size: 0.85rem; font-style: italic; padding: 8px 0; }

                .final-due { background: #fff7ed; border-top: 2px dashed #fdba74; font-size: 1.25rem; font-weight: 700; color: #c2410c; }

                /* SECURITY PIN */
                .pin-card { border-color: #fecaca; }
                .pin-card .dc-header { background: #fef2f2; border-color: #fecaca; }
                .center-all { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; padding: 40px 24px; }
                .sec-label { font-size: 0.8rem; font-weight: 700; color: #dc2626; margin-bottom: 12px; letter-spacing: 1px; }
                .sec-pin { font-size: 3rem; font-weight: 700; color: #b91c1c; letter-spacing: 8px; margin-bottom: 16px; background: #fff5f5; padding: 10px 40px; border-radius: 12px; border: 2px dashed #fca5a5; }
                .sec-desc { color: #ef4444; font-size: 0.9rem; margin: 0 0 24px 0; max-width: 250px; line-height: 1.5; }
                .sec-status { display: flex; align-items: center; gap: 8px; font-size: 0.95rem; font-weight: 700; padding: 10px 20px; border-radius: 8px; width: 100%; justify-content: center; box-sizing: border-box; }
                .status-success { background: #dcfce7; color: #166534; }
                .status-pending { background: #ffedd5; color: #b45309; }

                /* CHAT HUB */
                .chat-placeholder { padding: 32px; text-align: center; border: 1px dashed #cbd5e1; background: transparent; }
                .cp-icon { margin: 0 auto 12px auto; }
                .cp-text { color: #64748b; margin-bottom: 16px; font-size: 0.9rem; }
                .btn-force-sm { background: #0f172a; color: white; border: none; font-weight: 700; padding: 8px 16px; border-radius: 8px; cursor: pointer; transition: 0.2s; font-size: 0.85rem; }
                .btn-force-sm:hover { background: #d0300f; }
                .chat-split-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 12px; }
                .support-card-border { border-color: #bfdbfe; }
                .support-header { background: #eff6ff; border-color: #bfdbfe; color: #2563eb; }

                /* SKELETON LOADER */
                .skeleton-row td { padding: 16px 24px; border-bottom: 1px solid #f1f5f9; }
                .sk-box { height: 14px; background: #e2e8f0; border-radius: 4px; animation: pulse 1.5s infinite ease-in-out; }
                .sk-mt { margin-top: 8px; }
                .w-small { width: 4rem; }
                .w-medium { width: 6rem; }
                .w-large { width: 8rem; }
                @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }

                /* MOBILE RESPONSIVENESS */
                @media (min-width: 768px) {
                    .premium-logistics-box { flex-direction: row; align-items: center; justify-content: space-between; }
                    .pl-item { flex: 1; align-items: center; }
                    .pl-divider { width: 1px; height: 40px; background: #fca5a5; margin: 0 20px; flex-shrink: 0; }
                }

                @media (max-width: 1024px) {
                    .grid-2-col, .grid-2-col-unbalanced, .chat-split-grid { grid-template-columns: 1fr; }
                    .logistics-grid { grid-template-columns: 1fr; }
                }

                @media (max-width: 768px) {
                    .table-toolbar { flex-direction: column; gap: 12px; align-items: stretch; padding: 16px; }
                    .search-box { width: 100%; }
                    .filter-dropdown-wrap { width: 100%; }
                    .premium-select { width: 100%; }
                    
                    .fs-header { padding: 16px 20px; flex-direction: column; align-items: flex-start; gap: 16px; }
                    .fs-header-right { width: 100%; justify-content: space-between; }
                    .fs-title { font-size: 1.4rem; }
                    .fs-body { padding: 20px 16px; }
                    .info-grid { grid-template-columns: 1fr; }
                    
                    .tracker-wrapper { flex-direction: column; align-items: flex-start; gap: 20px; padding-left: 20px; }
                    .tracker-step { flex-direction: row; text-align: left; }
                    .step-line { width: 2px; height: 100%; top: 32px; left: 15px; }

                    .vp-main-row { flex-direction: column; align-items: flex-start; text-align: left; }
                    .vp-status-wrap { width: 100%; justify-content: flex-start; margin-top: 8px; }

                    .premium-logistics-box { padding: 16px; gap: 16px; }
                    .pl-divider { display: none; }

                    .statement-grid-header { font-size: 0.65rem; padding: 10px 12px; gap: 10px; }
                    .statement-grid-row { padding: 12px; gap: 10px; }
                    .sg-val { font-size: 0.8rem; }
                    .xl-txt { font-size: 0.9rem; }
                    
                    .pb-row { flex-direction: column; gap: 4px; }
                    .pb-right { text-align: left; }
                }
            `}</style>
        </div>
    );
}
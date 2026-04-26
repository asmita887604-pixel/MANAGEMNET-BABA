import { useState, useEffect } from 'react';
import { Package, MapPin, Calendar, Check, AlertCircle, Clock, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/router';

export default function BookingList({ bookings }) {
    const router = useRouter();
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 3;

    // --- URL SYNC FOR PAGINATION ---
    const [initialLoad, setInitialLoad] = useState(false);

    useEffect(() => {
        if (router.isReady && !initialLoad) {
            if (router.query.page) setCurrentPage(Number(router.query.page) || 1);
            if (router.query.filter) setStatusFilter(router.query.filter);
            setInitialLoad(true);
        }
    }, [router.isReady, router.query, initialLoad]);

    const handleFilterChange = (newFilter) => {
        setStatusFilter(newFilter);
        setCurrentPage(1);
        router.push({
            pathname: router.pathname,
            query: { ...router.query, filter: newFilter, page: 1 }
        }, undefined, { shallow: true });
    };

    const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
        router.push({
            pathname: router.pathname,
            query: { ...router.query, page: newPage }
        }, undefined, { shallow: true });
    };

    // --- LOGIC: FILTERING ---
    const activeBookings = bookings?.filter(b => b.status !== 'confirmed' && b.status !== 'completed') || [];

    const filteredBookings = activeBookings.filter(b => {
        if (statusFilter === 'ALL') return true;
        return b.status === statusFilter;
    });

    // --- LOGIC: PAGINATION COMPUTATION ---
    const totalPages = Math.ceil(filteredBookings.length / ITEMS_PER_PAGE) || 1;
    const paginatedBookings = filteredBookings.slice(
        (currentPage - 1) * ITEMS_PER_PAGE, 
        currentPage * ITEMS_PER_PAGE
    );

    if (!activeBookings || activeBookings.length === 0) {
        return (
            <div className="empty-container">
                <div className="empty-card">
                    <p className="empty-text">No active enquiries found. Explore services to get started.</p>
                </div>
            </div>
        );
    }

    const handleActionNeeded = (b) => {
        let exactCategory = 'SERVICE';

        let s = b.service_details || {};
        if (typeof s === 'string') try { s = JSON.parse(s); } catch(e){}
        let pd = s.details || null;
        if (typeof pd === 'string') try { pd = JSON.parse(pd); } catch(e){}

        const isMaster = s.is_master_package || pd?.is_master_package || pd?.master_package_id || (Array.isArray(s.categories) && s.categories.length > 0) || (Array.isArray(pd?.categories) && pd.categories.length > 0);
        const isCustom = s.id === 'custom' || String(s.name).toLowerCase().includes('custom') || String(pd?.name).toLowerCase().includes('custom') || s.description || s.price_range;

        if (isMaster) {
            exactCategory = 'MASTER PACKAGE';
        } else if (isCustom) {
            exactCategory = 'CUSTOM';
        } else if (pd?.category) {
            exactCategory = String(pd.category).replace(/[\[\]"'}{]/g, '').trim();
        } else if (s.category) {
            exactCategory = String(s.category).replace(/[\[\]"'}{]/g, '').trim();
        } else if (b.vendors?.category) {
            let rawCats = Array.isArray(b.vendors?.category) ? b.vendors.category : (typeof b.vendors?.category === 'string' ? b.vendors.category.split(',') : []);
            exactCategory = String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim();
        }

        const excludedVendorId = b.vendors?.id || '';
        const reason = b.rejection_reason || 'The vendor is currently unavailable for this request.';
        
        router.push(`/customer/action-needed?bookingId=${b.id}&category=${encodeURIComponent(exactCategory)}&excluded=${excludedVendorId}&reason=${encodeURIComponent(reason)}`);
    };

    return (
        <div className="bl-wrapper">
            
            {/* FILTER TABS */}
            <div className="tab-container">
                <button className={`tab-btn ${statusFilter === 'ALL' ? 'active' : ''}`} onClick={() => handleFilterChange('ALL')}>
                    All ({activeBookings.length})
                </button>
                <button className={`tab-btn ${statusFilter === 'pending' ? 'active' : ''}`} onClick={() => handleFilterChange('pending')}>
                    Pending ({activeBookings.filter(b => b.status === 'pending').length})
                </button>
                <button className={`tab-btn ${statusFilter === 'approved' ? 'active' : ''}`} onClick={() => handleFilterChange('approved')}>
                    Approved ({activeBookings.filter(b => b.status === 'approved').length})
                </button>
                <button className={`tab-btn ${statusFilter === 'rejected' ? 'active-error' : ''}`} onClick={() => handleFilterChange('rejected')}>
                    Action Needed ({activeBookings.filter(b => b.status === 'rejected').length})
                </button>
            </div>

            <div className="bl-grid">
                {paginatedBookings.length > 0 ? paginatedBookings.map(b => (
                    <div key={b.id} className="bl-card">
                        
                        {/* HEADER: Vendor & Status */}
                        <div className="card-header">
                            <div className="vendor-block">
                                {/* --- NEW: BOOKING ID BADGE --- */}
                                <div className="booking-id-tag">Booking ID: #{String(b.id).split('-')[0].toUpperCase()}</div>
                                <h4 className="vendor-name">{b.vendors?.name || 'Unknown Vendor'}</h4>
                                {(() => {
                                    let s = b.service_details || {};
                                    if (typeof s === 'string') try { s = JSON.parse(s); } catch(e){}
                                    let pd = s.details || null;
                                    if (typeof pd === 'string') try { pd = JSON.parse(pd); } catch(e){}

                                    let exactCategory = 'SERVICE';
                                    const isMaster = s.is_master_package || pd?.is_master_package || pd?.master_package_id || (Array.isArray(s.categories) && s.categories.length > 0) || (Array.isArray(pd?.categories) && pd.categories.length > 0);
                                    const isCustom = s.id === 'custom' || String(s.name).toLowerCase().includes('custom') || String(pd?.name).toLowerCase().includes('custom') || s.description || s.price_range;

                                    if (isMaster) {
                                        exactCategory = 'MASTER PACKAGE';
                                    } else if (isCustom) {
                                        exactCategory = 'CUSTOM';
                                    } else if (pd?.category) {
                                        exactCategory = String(pd.category).replace(/[\[\]"'}{]/g, '').trim();
                                    } else if (s.category) {
                                        exactCategory = String(s.category).replace(/[\[\]"'}{]/g, '').trim();
                                    } else if (b.vendors?.category) {
                                        let rawCats = Array.isArray(b.vendors?.category) ? b.vendors.category : (typeof b.vendors?.category === 'string' ? b.vendors.category.split(',') : []);
                                        exactCategory = String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim();
                                    }
                                    
                                    return <span className={`cat-badge ${isMaster ? 'master-badge' : ''}`}>{exactCategory}</span>;
                                })()}
                            </div>
                            <div className={`status-pill ${b.status}`}>
                                {b.status === 'approved' && <Check size={14} />}
                                {b.status === 'pending' && <Clock size={14} />}
                                {b.status === 'rejected' && <AlertCircle size={14} />}
                                <span>{b.status}</span>
                            </div>
                        </div>

                        {/* BODY: Enquiry Details */}
                        <div className="card-body">
                            <div className="data-group">
                                <label className="data-label">Package</label>
                                <div className="data-box">
                                    <Package size={16} className="data-icon" />
                                    <span className="data-val">{b.service_details?.name || 'Custom Enquiry'}</span>
                                </div>
                            </div>

                            {/* --- NEW: CUSTOM ENQUIRY INFO (CATEGORY & BUDGET) --- */}
                            {(() => {
                                let sDetails = b.service_details || {};
                                if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
                                
                                if (sDetails.price_range || sDetails.category) {
                                    return (
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                            <div className="data-group">
                                                <label className="data-label">Category</label>
                                                <div className="data-box" style={{ padding: '8px 10px' }}>
                                                    <span className="data-val" style={{ fontSize: '0.85rem' }}>{sDetails.category || 'N/A'}</span>
                                                </div>
                                            </div>
                                            <div className="data-group">
                                                <label className="data-label">Budget</label>
                                                <div className="data-box" style={{ padding: '8px 10px' }}>
                                                    <span className="data-val" style={{ fontSize: '0.85rem' }}>{sDetails.price_range || 'N/A'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                }
                                return null;
                            })()}
                            
                            <div className="data-group">
                                <label className="data-label">Event Date</label>
                                <div className="data-box">
                                    <Calendar size={16} className="data-icon" />
                                    <span className="data-val wrap-text">{b.service_details?.event_dates || 'Date TBA'}</span>
                                </div>
                            </div>

                            <div className="data-group">
                                {/* --- HIDE FINAL PRICE IF PENDING CUSTOM REQUEST (Since Budget is already shown) --- */}
                                {!(b.status === 'pending' && b.service_details?.price_range) && (
                                    <>
                                        <label className="data-label">Final Price</label>
                                        <div className="val-box">
                                            {b.service_details?.price && b.service_details.price !== 'On Request' ? (
                                                String(b.service_details.price).includes('₹') 
                                                    ? b.service_details.price 
                                                    : `₹${parseInt(b.service_details.price).toLocaleString()}`
                                            ) : 'To Be Decided'}
                                        </div>
                                    </>
                                )}
                                
                                {/* CUSTOMER DETAILED BREAKDOWN */}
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
                                        
                                        const packageItems = pkgDetails?.items || sDetails.items || [];
                                        const isMasterPkg = sDetails.is_master_package || pkgDetails?.is_master_package || pkgDetails?.master_package_id || (Array.isArray(sDetails.categories) && sDetails.categories.length > 0) || (Array.isArray(pkgDetails?.categories) && pkgDetails.categories.length > 0);

                                        return (
                                            <div className="breakdown-box">
                                                <div className="bd-row head-row">
                                                    <span className="bd-title">{displayName}</span>
                                                    <span>₹{baseP.toLocaleString()}</span>
                                                </div>
                                                
                                                {extraQty > 0 && (
                                                    <div className="bd-addon">
                                                        <div className="bd-row">
                                                            <span className="bd-title">+{extraQty} Extra {pkgDetails.unit_type || 'Unit'}(s):</span>
                                                            <span>+ ₹{(extraQty * addP).toLocaleString()}</span>
                                                        </div>
                                                        <span className="bd-note">(Extra units at ₹{addP.toLocaleString()} each)</span>
                                                    </div>
                                                )}

                                                {packageItems.length > 0 && (
                                                    <details className="inclusions-details" open={false}>
                                                        <summary className="inclusions-summary">
                                                            <div className="inc-title">
                                                                <Package size={14} className="inc-icon"/> View Package
                                                            </div>
                                                            <span className="inc-arrow">▾</span>
                                                        </summary>
                                                        <div className={`inc-body ${isMasterPkg ? 'inc-master-bg' : ''}`}>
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
                                                                        <details key={idx} open={idx === 0} className="nested-details">
                                                                            <summary className="nested-summary">
                                                                                <div className="cat-title-wrap">
                                                                                    <span className="cat-marker"></span>
                                                                                    {category}
                                                                                </div>
                                                                                <span className="inc-arrow">▾</span>
                                                                            </summary>
                                                                            <div className="nested-body">
                                                                                {items.map((item, i) => (
                                                                                    <div key={i} className="item-row">
                                                                                        <span className="qty-tag">{item.qty || 1}</span>
                                                                                        <span className="item-name">{item.name}</span>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </details>
                                                                    ));
                                                                } else {
                                                                    return packageItems.map((item, i) => (
                                                                        <div key={i} className="item-row std-row">
                                                                            <span className="qty-tag">{item.qty || 1}</span>
                                                                            <span className="item-name">{item.name}</span>
                                                                        </div>
                                                                    ));
                                                                }
                                                            })()}
                                                        </div>
                                                    </details>
                                                )}
                                            </div>
                                        );
                                    }
                                    return null;
                                })()}
                            </div>
                        </div>

                        {/* FOOTER: Contextual Actions */}
                        <div className="card-footer">
                            {b.status === 'approved' && (
                                <button className="action-btn btn-primary" onClick={() => router.push('/customer/payment')}>
                                    <Check size={16} /> Pay and Confirm
                                </button>
                            )}
                            
                            {b.status === 'rejected' && (
                                <button className="action-btn btn-error" onClick={() => handleActionNeeded(b)}>
                                    Action Needed <ChevronRight size={16} />
                                </button>
                            )}

                            {b.status === 'pending' && (
                                <button className="action-btn btn-disabled" disabled>
                                    Awaiting Vendor
                                </button>
                            )}
                        </div>
                    </div>
                )) : (
                    <div className="empty-container span-full">
                        <div className="empty-card">
                            <p className="empty-text">No records match the selected filter.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* PAGINATION CONTROLS */}
            {totalPages > 1 && (
                <div className="pagination-bar">
                    <span className="page-indicator">Page {currentPage} of {totalPages}</span>
                    <div className="page-controls">
                        <button 
                            className="page-btn" 
                            disabled={currentPage === 1} 
                            onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                        >
                            Previous
                        </button>
                        <button 
                            className="page-btn" 
                            disabled={currentPage === totalPages} 
                            onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            <style jsx>{`
                /* --- BASE CONFIG & VARIABLES --- */
                .bl-wrapper {
                    width: 100%;
                    font-family: 'Inter', system-ui, -apple-system, sans-serif;
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                }

                /* --- TABS --- */
                .tab-container {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                    margin-bottom: 8px;
                }
                .tab-btn {
                    padding: 8px 16px;
                    border-radius: 24px;
                    font-size: 0.85rem;
                    font-weight: 700;
                    cursor: pointer;
                    border: 1px solid #e2e8f0;
                    background: #ffffff;
                    color: #475569;
                    transition: all 0.2s ease;
                }
                .tab-btn:hover {
                    background: #f8fafc;
                    border-color: #cbd5e1;
                }
                .tab-btn.active {
                    background: #0f172a;
                    color: #ffffff;
                    border-color: #0f172a;
                }
                .tab-btn.active-error {
                    background: #d0300f;
                    color: #ffffff;
                    border-color: #d0300f;
                }

                /* --- GRID --- */
                .bl-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
                    gap: 20px;
                }

                /* --- CARD STRUCTURE --- */
                .bl-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 20px;
                    display: flex;
                    flex-direction: column;
                    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
                    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.02);
                }
                .bl-card:hover {
                    border-color: #cbd5e1;
                }

                /* --- CARD HEADER --- */
                .card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                    margin-bottom: 16px;
                    gap: 12px;
                }
                .vendor-block {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    align-items: flex-start;
                }
                .booking-id-tag { font-size: 0.65rem; color: #64748b; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; display: inline-block; border: 1px solid #e2e8f0; margin-bottom: -2px; }
                .vendor-name {
                    margin: 0;
                    color: #0f172a;
                    font-size: 1.1rem;
                    font-weight: 700;
                    line-height: 1.2;
                }
                .cat-badge {
                    font-size: 0.7rem;
                    background: #f1f5f9;
                    color: #475569;
                    padding: 3px 10px;
                    border-radius: 12px;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    border: 1px solid #e2e8f0;
                }
                .master-badge {
                    background: #d0300f;
                    color: #ffffff;
                    border-color: #d0300f;
                }

                .status-pill {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 5px 12px;
                    border-radius: 8px;
                    font-weight: 700;
                    font-size: 0.75rem;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    white-space: nowrap;
                }
                .status-pill.pending { background: #fff7ed; color: #ea580c; border: 1px solid #fed7aa; }
                .status-pill.approved { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
                .status-pill.rejected { background: #fef2f2; color: #d0300f; border: 1px solid #fecaca; }

                /* --- CARD BODY --- */
                .card-body {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    flex: 1;
                    margin-bottom: 20px;
                }
                .data-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }
                .data-label {
                    font-size: 0.75rem;
                    color: #64748b;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .data-box {
                    background: #f8fafc;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                }
                .data-icon {
                    color: #94a3b8;
                    flex-shrink: 0;
                    margin-top: 1px;
                }
                .data-val {
                    font-size: 0.9rem;
                    color: #0f172a;
                    font-weight: 600;
                    line-height: 1.4;
                }
                .wrap-text {
                    white-space: normal;
                    word-break: break-word;
                }
                .val-box {
                    background: #ffffff;
                    padding: 10px 12px;
                    border: 2px solid #f1f5f9;
                    border-radius: 8px;
                    font-size: 1rem;
                    font-weight: 700;
                    color: #0f172a;
                }

                /* --- DETAILED BREAKDOWN & COLLAPSIBLES (PREMIUM UI) --- */
                .breakdown-box {
                    background: #fffdf5;
                    border: 1px dashed #fde047;
                    border-radius: 8px;
                    padding: 12px;
                    margin-top: 4px;
                }
                .bd-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 0.85rem;
                    color: #0f172a;
                }
                .head-row {
                    border-bottom: 1px dashed #fde68a;
                    padding-bottom: 6px;
                    margin-bottom: 6px;
                    font-weight: 700;
                }
                .bd-title {
                    font-weight: 700;
                    max-width: 70%;
                }
                .bd-addon {
                    margin-top: 4px;
                }
                .bd-note {
                    display: block;
                    font-size: 0.7rem;
                    color: #64748b;
                    margin-top: 2px;
                }

                /* Parent Collapsible */
                .inclusions-details {
                    margin-top: 10px;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 6px;
                    overflow: hidden;
                }
                .inclusions-summary {
                    list-style: none;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 10px 12px;
                    cursor: pointer;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }
                .inc-title {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 0.8rem;
                    font-weight: 700;
                    color: #0f172a;
                }
                .inc-icon {
                    color: #d0300f;
                }
                .inc-arrow {
                    font-size: 1rem;
                    line-height: 0.5;
                    color: #64748b;
                }
                .inc-body {
                    padding: 12px;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                .inc-master-bg {
                    background: #f8fafc;
                }

                /* Nested Collapsible */
                .nested-details {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 6px;
                    overflow: hidden;
                }
                .nested-summary {
                    list-style: none;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 10px 12px;
                    cursor: pointer;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }
                .cat-title-wrap {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 0.75rem;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    color: #0f172a;
                }
                .cat-marker {
                    background: #d0300f;
                    width: 3px;
                    height: 12px;
                    border-radius: 4px;
                }
                .nested-body {
                    padding: 12px;
                    background: #ffffff;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                /* Items */
                .item-row {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .std-row {
                    padding: 0 4px;
                }
                .qty-tag {
                    background: #fff1f2;
                    color: #d0300f;
                    border: 1px solid #ffe4e6;
                    padding: 3px 6px;
                    border-radius: 4px;
                    font-size: 0.75rem;
                    font-weight: 700;
                    min-width: 35px;
                    text-align: center;
                }
                .item-name {
                    font-size: 0.85rem;
                    font-weight: 600;
                    color: #334155;
                }

                /* --- CARD FOOTER --- */
                .card-footer {
                    display: flex;
                    justify-content: flex-end;
                    padding-top: 16px;
                    border-top: 1px solid #f1f5f9;
                }
                .action-btn {
                    padding: 10px 16px;
                    border-radius: 8px;
                    font-size: 0.9rem;
                    font-weight: 700;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    cursor: pointer;
                    width: 100%;
                    justify-content: center;
                    border: none;
                    transition: all 0.2s ease;
                }
                .btn-primary {
                    background: #d0300f;
                    color: #ffffff;
                }
                .btn-primary:hover {
                    background: #b91c1c;
                    box-shadow: 0 4px 12px rgba(208, 48, 15, 0.2);
                }
                .btn-error {
                    background: #ffffff;
                    color: #d0300f;
                    border: 1px solid #d0300f;
                }
                .btn-error:hover {
                    background: #fff1f2;
                }
                .btn-disabled {
                    background: #f1f5f9;
                    color: #94a3b8;
                    cursor: not-allowed;
                }

                /* --- EMPTY STATE --- */
                .empty-container {
                    padding: 20px 0;
                }
                .span-full {
                    grid-column: 1 / -1;
                }
                .empty-card {
                    background: #f8fafc;
                    border: 2px dashed #cbd5e1;
                    border-radius: 12px;
                    padding: 40px 20px;
                    text-align: center;
                }
                .empty-text {
                    font-size: 0.95rem;
                    color: #64748b;
                    font-weight: 600;
                    margin: 0;
                }

                /* --- PAGINATION BAR --- */
                .pagination-bar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 16px 20px;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    margin-top: 10px;
                }
                .page-indicator {
                    font-size: 0.85rem;
                    color: #64748b;
                    font-weight: 700;
                }
                .page-controls {
                    display: flex;
                    gap: 8px;
                }
                .page-btn {
                    padding: 6px 14px;
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    font-size: 0.85rem;
                    font-weight: 700;
                    color: #0f172a;
                    cursor: pointer;
                    transition: 0.2s ease;
                }
                .page-btn:hover:not(:disabled) {
                    background: #f8fafc;
                    border-color: #94a3b8;
                }
                .page-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                /* --- MOBILE RESPONSIVENESS --- */
                @media (max-width: 768px) {
                    .bl-wrapper {
                        gap: 16px;
                    }
                    .tab-container {
                        justify-content: flex-start;
                        padding-bottom: 4px;
                        overflow-x: auto;
                        flex-wrap: nowrap;
                        -webkit-overflow-scrolling: touch;
                        scrollbar-width: none; /* Hide scrollbar */
                    }
                    .tab-container::-webkit-scrollbar {
                        display: none;
                    }
                    .tab-btn {
                        white-space: nowrap;
                        font-size: 0.8rem;
                        padding: 6px 14px;
                    }
                    .bl-grid {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                    .bl-card {
                        padding: 16px;
                    }
                    .card-header {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 12px;
                    }
                    .vendor-name {
                        font-size: 1rem;
                    }
                    .status-pill {
                        width: 100%;
                        justify-content: center;
                    }
                    .data-val, .val-box {
                        font-size: 0.85rem;
                    }
                    .pagination-bar {
                        flex-direction: column;
                        gap: 12px;
                        align-items: stretch;
                        text-align: center;
                    }
                    .page-controls {
                        justify-content: center;
                    }
                    .page-btn {
                        flex: 1;
                    }
                }
            `}</style>
        </div>
    );
}
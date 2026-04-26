import { useState, useEffect } from 'react';
import { Calendar, MapPin, Eye, Package, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

import PackageBuilder from './services/PackageBuilder';
import { getVendorSchema } from '../../data/vendorConfig';
import EnquiryModal from './EnquiryModal';

export default function Enquiry({ vendorId, setActiveTab }) {
    const [inquiries, setInquiries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedInquiry, setSelectedInquiry] = useState(null);
    const [vendorCategory, setVendorCategory] = useState('VENUE');

    // --- FIXED: LOCAL PAGINATION ONLY (Prevents Dashboard Freeze) ---
    const ITEMS_PER_PAGE = 9;
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        const fetchInquiries = async () => {
            if (!vendorId) return;
            try {
                const res = await fetch('/api/vendor-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getVendorBookings', payload: { vendorId } })
                });
                const data = await res.json();
                if (data.success) {
                    setInquiries(data.bookings || []);
                }
            } catch (error) {
                toast.error("Failed to load enquiries");
            } finally {
                setLoading(false);
            }
        };

        const fetchVendorData = async () => {
            if (!vendorId) return;
            try {
                const res = await fetch('/api/vendor-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getVendorProfile', payload: { vendorId } })
                });
                const data = await res.json();
                if (data.success && data.vendor) {
                    let rawCats = [];
                    if (Array.isArray(data.vendor.category)) rawCats = data.vendor.category;
                    else if (typeof data.vendor.category === 'string') {
                        try {
                            const asArray = JSON.parse(data.vendor.category);
                            rawCats = Array.isArray(asArray) ? asArray : [asArray];
                        } catch (e) {
                            rawCats = data.vendor.category.split(',');
                        }
                    }
                    const parsedCats = rawCats.map(cat => String(cat).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
                    if (parsedCats.length > 0) setVendorCategory(parsedCats[0]);
                }
            } catch(e) { }
        };

        fetchInquiries();
        fetchVendorData();
    }, [vendorId]);

    const handleModalSuccess = (bookingId, status, rejectReason, customPkg) => {
        setInquiries(inquiries.map(inq => {
            if (inq.id === bookingId) {
                return { 
                    ...inq, 
                    status, 
                    rejection_reason: rejectReason,
                    service_details: customPkg ? JSON.stringify(customPkg) : inq.service_details 
                };
            }
            return inq;
        }));
    };

    // --- SAFE JSON PARSER (Prevents render lag) ---
    const getServiceDetails = (inq) => {
        let details = inq.service_details || {};
        if (typeof details === 'string') {
            try { details = JSON.parse(details) || {}; } 
            catch(e) { details = {}; }
        }
        return details;
    };

    // --- PAGINATION COMPUTATION ---
    const totalPages = Math.ceil(inquiries.length / ITEMS_PER_PAGE) || 1;
    const paginatedInquiries = inquiries.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    return (
        <div className="enquiry-wrapper fade-in">
            <div className="header-section">
                <div className="header-text">
                    <h2>Enquiries & Leads</h2>
                    
                </div>
                <div className="header-badge">
                    <span>Total: {inquiries.length}</span>
                </div>
            </div>

            {loading ? (
                <div className="inq-grid">
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className="sk-card">
                            <div className="sk-head">
                                <div className="sk-title"></div>
                                <div className="sk-pill"></div>
                            </div>
                            <div className="sk-body">
                                <div className="sk-line"></div>
                                <div className="sk-line short"></div>
                            </div>
                            <div className="sk-foot">
                                <div className="sk-btn"></div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : inquiries.length === 0 ? (
                <div className="empty-state">
                    <Package size={36} color="#94a3b8" style={{ marginBottom: '12px' }} />
                    <h3>No Enquiries Yet</h3>
                    <p>When customers send you booking requests, they will appear here.</p>
                </div>
            ) : (
                <>
                    <div className="inq-grid">
                        {paginatedInquiries.map(inq => {
                            const sDetails = getServiceDetails(inq);
                            
                            // --- NEW: INTELLIGENTLY DETECT CUSTOM ENQUIRY ---
                            const pd = sDetails.details || null;
                            const isCustom = sDetails.id === 'custom' || String(sDetails.name).toLowerCase().includes('custom') || String(pd?.name).toLowerCase().includes('custom') || sDetails.description || sDetails.price_range;

                            return (
                                <div key={inq.id} className="inq-card">
                                    <div className="inq-header">
                                        <div className="inq-cust-info">
                                            {/* --- NEW: ENQUIRY ID BADGE --- */}
                                            <span className="booking-id-tag">Enquiry ID: #{String(inq.id).split('-')[0].toUpperCase()}</span>
                                            <span className="inq-name">{inq.customers?.name || 'Guest User'}</span>
                                            <span className="inq-date">Enquiry at: {new Date(inq.created_at).toLocaleDateString()}</span>
                                        </div>
                                        <div className={`status-pill ${inq.status}`}>{inq.status}</div>
                                    </div>
                                    
                                    <div className="inq-body">
                                        <div className="inq-package">
                                            <Package size={14} color="#d0300f" className="flex-shrink-0" />
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                <strong>{sDetails.name || 'Custom Request'}</strong>
                                                {/* --- THE CUSTOM TAG BADGE --- */}
                                                {isCustom && <span className="custom-tag">Custom Enquiry</span>}
                                            </div>
                                        </div>
                                        <div className="inq-logistics">
                                            <div className="log-item">
                                                <Calendar size={12} color="#64748b" />
                                                <span>{sDetails.event_dates || 'TBA'}</span>
                                            </div>
                                            <div className="log-item">
                                                <MapPin size={12} color="#64748b" />
                                                <span>{sDetails.location || 'TBA'}</span>
                                            </div>
                                        </div>

                                        {/* --- HIGHLIGHTED STATUS ALERTS --- */}
                                        {inq.status === 'approved' && (
                                            <div className="status-alert alert-warning">
                                                <AlertCircle size={12} className="flex-shrink-0"/>
                                                <span><strong>Awaiting Payment:</strong> The customer has been notified to pay for advance.</span>
                                            </div>
                                        )}

                                        {inq.status === 'rejected' && (
                                            <div className="status-alert alert-danger">
                                                <AlertCircle size={12} className="flex-shrink-0"/>
                                                <span><strong>Reason for Rejection:</strong> {inq.rejection_reason || 'Not specified'}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="inq-footer">
                                        {inq.status === 'pending' ? (
                                            <button className="btn-view" onClick={() => setSelectedInquiry(inq)}>
                                                <Eye size={14} /> Review & Action
                                            </button>
                                        ) : inq.status === 'confirmed' || inq.status === 'completed' ? (
                                            <button className="btn-view btn-secondary" onClick={() => {
                                                if (setActiveTab) setActiveTab('booking-management');
                                            }}>
                                                Manage Event Logistics
                                            </button>
                                        ) : inq.status === 'cancelled' ? (
                                            <button className="btn-view btn-danger" onClick={() => {
                                                if (setActiveTab) setActiveTab('cancelled');
                                            }}>
                                                View in Cancelled History
                                            </button>
                                        ) : (
                                            <button className="btn-view btn-secondary" onClick={() => setSelectedInquiry(inq)}>
                                                <Eye size={14} /> View Details
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* --- LOCAL PAGINATION BAR --- */}
                    {totalPages > 1 && (
                        <div className="pagination-bar">
                            <span className="page-indicator">Page {currentPage} of {totalPages}</span>
                            <div className="page-controls">
                                <button 
                                    className="page-btn" 
                                    disabled={currentPage === 1} 
                                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                >
                                    Previous
                                </button>
                                <button 
                                    className="page-btn" 
                                    disabled={currentPage === totalPages} 
                                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* The Extracted Modal Component */}
            <EnquiryModal 
                inquiry={selectedInquiry}
                onClose={() => setSelectedInquiry(null)}
                onSuccess={handleModalSuccess}
                vendorCategory={vendorCategory}
            />

            <style jsx>{`
                .enquiry-wrapper { width: 100%; font-family: 'Inter', system-ui, sans-serif; padding-bottom: 20px; }
                .fade-in { animation: fadeIn 0.2s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

                .header-section { margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; flex-wrap: wrap; gap: 12px; }
                .header-text h2 { margin: 0 0 4px 0; color: #0f172a; font-size: 1.25rem; font-weight: 700; letter-spacing: -0.5px; }
                .header-text p { margin: 0; color: #64748b; font-size: 0.85rem; }
                .header-badge { background: #f8fafc; padding: 4px 10px; border-radius: 12px; border: 1px solid #e2e8f0; font-size: 0.75rem; font-weight: 700; color: #0f172a; }

                .empty-state { text-align: center; padding: 40px 16px; background: white; border-radius: 8px; border: 1px dashed #cbd5e1; display: flex; flex-direction: column; align-items: center; }
                .empty-state h3 { margin: 0 0 6px; color: #0f172a; font-size: 1rem; }
                .empty-state p { margin: 0; color: #64748b; font-size: 0.85rem; }

                /* --- ULTRA COMPACT PREMIUM GRID & CARDS --- */
                .inq-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
                
                .inq-card { background: white; border-radius: 8px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; box-shadow: 0 2px 8px rgba(15,23,42,0.02); transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s; overflow: hidden; }
                .inq-card:hover {  border-color: #cbd5e1; }

                .inq-header { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; background: #fdfdfd; }
                .inq-cust-info { display: flex; flex-direction: column; gap: 2px; }
                .booking-id-tag { font-size: 0.65rem; color: #64748b; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; display: inline-block; border: 1px solid #e2e8f0; width: fit-content; margin-bottom: 2px; }
                .inq-name { font-weight: 700; color: #0f172a; font-size: 0.9rem; line-height: 1.1; }
                .inq-date { font-size: 0.65rem; color: #64748b; font-weight: 500; }

                .status-pill { display: inline-flex; padding: 4px 8px; border-radius: 12px; font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid; white-space: nowrap; line-height: 1; }
                .status-pill.pending { background: #fffbeb; color: #b45309; border-color: #fde68a; }
                .status-pill.approved { background: #fdf4ff; color: #a21caf; border-color: #f5d0fe; }
                .status-pill.confirmed { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
                .status-pill.completed { background: #f0fdf4; color: #15803d; border-color: #bbf7d0; }
                .status-pill.suspended, .status-pill.rejected { background: #fef2f2; color: #b91c1c; border-color: #fecaca; }
                .status-pill.cancelled { background: #fef2f2; color: #dc2626; border-color: #fca5a5; }

                .inq-body { padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
                
                .inq-package { display: flex; align-items: flex-start; gap: 6px; background: #fff1f2; padding: 8px 10px; border-radius: 6px; border: 1px solid #ffe4e6; }
                .inq-package strong { color: #9f1239; font-size: 0.8rem; font-weight: 700; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
                
                /* --- NEW CUSTOM TAG CSS --- */
                .custom-tag { background: #d0300f; color: white; font-size: 0.6rem; font-weight: 800; padding: 2px 6px; border-radius: 4px; letter-spacing: 0.5px; width: fit-content; text-transform: uppercase; }
                
                .flex-shrink-0 { flex-shrink: 0; margin-top: 1px; }

                .inq-logistics { display: flex; flex-direction: column; gap: 4px; }
                .log-item { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; color: #475569; font-weight: 500; }
                .log-item span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

                /* --- STATUS ALERTS --- */
                .status-alert { display: flex; align-items: flex-start; gap: 6px; padding: 8px 10px; border-radius: 6px; font-size: 0.75rem; line-height: 1.3; margin-top: 2px; }
                .alert-warning { background: #fffbeb; border: 1px solid #fde68a; color: #b45309; }
                .alert-warning strong { color: #92400e; }
                .alert-danger { background: #fef2f2; border: 1px solid #fca5a5; color: #b91c1c; }
                .alert-danger strong { color: #991b1b; }

                .inq-footer { padding: 10px 12px; border-top: 1px solid #f1f5f9; background: #fdfdfd; }
                .btn-view { width: 100%; background: #0f172a; border: 1px solid #0f172a; color: white; font-weight: 700; padding: 8px; border-radius: 6px; cursor: pointer; transition: 0.2s; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; gap: 6px; }
                .btn-view:hover { background: #d0300f ; border-color: #d0300f ; }
                
                .btn-view.btn-secondary { background: white; color: #0f172a; border-color: #cbd5e1; }
                .btn-view.btn-secondary:hover { background: #f8fafc; border-color: #94a3b8; }
                
                .btn-view.btn-danger { background: #fff1f2; color: #e11d48; border-color: #fda4af; }
                .btn-view.btn-danger:hover { background: #ffe4e6; border-color: #fca5a5; }

                /* --- SKELETON LOADER --- */
                .sk-card { background: white; border-radius: 8px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; padding: 12px; gap: 12px; }
                .sk-head { display: flex; justify-content: space-between; }
                .sk-title { height: 16px; width: 60%; background: #e2e8f0; border-radius: 4px; animation: pulse 1.5s infinite; }
                .sk-pill { height: 18px; width: 60px; background: #f1f5f9; border-radius: 8px; animation: pulse 1.5s infinite; }
                .sk-body { display: flex; flex-direction: column; gap: 8px; flex: 1; }
                .sk-line { height: 32px; background: #f8fafc; border-radius: 6px; animation: pulse 1.5s infinite; }
                .sk-line.short { height: 12px; width: 80%; background: #e2e8f0; border-radius: 4px; }
                .sk-foot { border-top: 1px solid #f1f5f9; padding-top: 10px; }
                .sk-btn { height: 32px; background: #e2e8f0; border-radius: 6px; width: 100%; animation: pulse 1.5s infinite; }
                @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }

                /* --- PAGINATION --- */
                .pagination-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; margin-top: 16px; box-shadow: 0 2px 4px rgba(15,23,42,0.01); }
                .page-indicator { font-size: 0.8rem; color: #475569; font-weight: 700; }
                .page-controls { display: flex; gap: 6px; }
                .page-btn { padding: 6px 12px; background: white; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.75rem; font-weight: 700; color: #0f172a; cursor: pointer; transition: 0.2s; }
                .page-btn:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
                .page-btn:disabled { opacity: 0.5; cursor: not-allowed; }

                @media (max-width: 768px) {
                    .header-section { flex-direction: column; align-items: flex-start; gap: 8px; padding-bottom: 10px; margin-bottom: 12px; }
                    .inq-grid { grid-template-columns: 1fr; gap: 10px; }
                    .pagination-bar { flex-direction: column; gap: 12px; align-items: stretch; text-align: center; padding: 12px; }
                    .page-controls { justify-content: center; }
                    .page-btn { flex: 1; padding: 8px; }
                }
            `}</style>
        </div>
    );
}
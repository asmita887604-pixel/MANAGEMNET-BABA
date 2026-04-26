import DashboardLayout from '../../../components/customer/DashboardLayout';
import { useState, useEffect } from 'react';
import { Star, MessageSquare, Loader2, Edit3, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/router';

export default function CustomerReviewList() {
    const router = useRouter();
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- PAGINATION STATES ---
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 6;

    useEffect(() => {
        const fetchReviews = async () => {
            const stored = localStorage.getItem('customer_data');
            if (!stored) { router.push('/login'); return; }
            const customer = JSON.parse(stored);

            try {
                const res = await fetch('/api/customer-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getCustomerReviews', payload: { customerId: customer.id } })
                });
                const data = await res.json();
                if (data.success) {
                    // Sort latest reviews first
                    const sorted = (data.reviews || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                    setReviews(sorted);
                }
            } catch (e) {
                toast.error("Failed to load reviews");
            } finally {
                setLoading(false);
            }
        };
        fetchReviews();
    }, [router]);

    const renderStars = (rating) => {
        return [...Array(5)].map((_, i) => (
            <Star key={i} size={16} fill={i < rating ? "#ea580c" : "none"} color={i < rating ? "#ea580c" : "#cbd5e1"} />
        ));
    };

    // --- PAGINATION MATH ---
    const totalPages = Math.ceil(reviews.length / ITEMS_PER_PAGE) || 1;
    const paginatedReviews = reviews.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    // --- CATEGORY PARSER ---
    const getCategoryBadge = (r) => {
        // Check if bookings data is attached
        if (r.bookings?.service_details) {
            let sDetails = r.bookings.service_details;
            if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
            if (sDetails.id === 'custom' || String(sDetails.name).toLowerCase().includes('custom') || sDetails.is_custom) return 'CUSTOM REQUEST';
            let innerDetails = sDetails.details || {};
            if (typeof innerDetails === 'string') try { innerDetails = JSON.parse(innerDetails); } catch(e){}
            const pkgCategoriesArray = sDetails.categories || innerDetails.categories;
            if (Array.isArray(pkgCategoriesArray) && pkgCategoriesArray.length > 1) return 'MASTER PACKAGE';
            const pkgCat = sDetails.category || (Array.isArray(pkgCategoriesArray) ? pkgCategoriesArray[0] : null) || innerDetails.category;
            if (pkgCat) return String(pkgCat).replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
        }
        
        // Fallback to vendor category
        if (r.vendors?.category) {
            let rawCats = [];
            if (Array.isArray(r.vendors.category)) rawCats = r.vendors.category;
            else if (typeof r.vendors.category === 'string') {
                try { const parsed = JSON.parse(r.vendors.category); rawCats = Array.isArray(parsed) ? parsed : [parsed]; }
                catch(e) { rawCats = r.vendors.category.split(','); }
            }
            return String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
        }
        return 'SERVICE';
    };

    return (
        <DashboardLayout title="My Reviews">
            <div className="bookings-container">
                <div className="page-header">
                    <h2>My Posted Reviews</h2>
                    <p>Manage the feedback and ratings you've shared with vendors.</p>
                </div>

                {loading ? (
                    <div className="loader">
                        <Loader2 className="spinner" size={32} color="#0f172a" />
                        <span>Loading reviews...</span>
                    </div>
                ) : reviews.length === 0 ? (
                    <div className="empty-state">
                        <MessageSquare size={48} className="empty-icon" />
                        <h3>No Reviews Yet</h3>
                        <p>You haven't posted any reviews. Once your events are completed, you can rate vendors here.</p>
                    </div>
                ) : (
                    <>
                        <div className="cards-grid">
                            {paginatedReviews.map(r => (
                                <div key={r.id} className="prem-card">
                                <div className="prem-header">
                                    <div className="header-top">
                                        {/* --- FIXED: ADDED BOOKING ID & BADGE ROW --- */}
                                        <div className="badge-row">
                                            <span className="booking-id">#{String(r.booking_id).split('-')[0].toUpperCase()}</span>
                                            <span className="cat-badge">{getCategoryBadge(r)}</span>
                                        </div>
                                        <span className="timestamp"><Calendar size={12}/> {new Date(r.created_at).toLocaleDateString()}</span>
                                    </div>
                                    <div className="header-main">
                                        <h3 className="vendor-name">{r.vendors?.name || 'Unknown Vendor'}</h3>
                                        <div className="star-row">{renderStars(r.rating)}</div>
                                    </div>
                                    
                                    {/* --- FIXED: ADDED REVIEWER NAME --- */}
                                    <div className="reviewer-tag" style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #e2e8f0', display: 'flex', alignItems: 'center' }}>
                                        <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>
                                            Reviewed by: <strong style={{ color: '#0f172a' }}>You {r.customers?.name ? `(${r.customers.name})` : ''}</strong>
                                        </span>
                                    </div>
                                </div>
                                    
                                    <div className="card-body">
                                        <div className="review-text-box">
                                            <MessageSquare size={16} className="quote-icon" />
                                            <p>"{r.review_text}"</p>
                                        </div>
                                    </div>

                                    <div className="card-footer">
                                        <button 
                                            className="action-btn outline dark"
                                            onClick={() => router.push(`/customer/review/create?bookingId=${r.booking_id}`)}
                                        >
                                            <Edit3 size={16} /> <span className="act-lbl">Edit Review</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* --- PAGINATION --- */}
                        {totalPages > 1 && (
                            <div className="pagination-bar">
                                <span className="page-indicator">Page {currentPage} of {totalPages}</span>
                                <div className="page-controls">
                                    <button className="page-btn" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}><ChevronLeft size={16}/></button>
                                    <button className="page-btn" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}><ChevronRight size={16}/></button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            <style jsx>{`
                /* TYPOGRAPHY STRICT LIMIT: Max font-weight 700 */
                * { font-family: 'Inter', system-ui, sans-serif; }
                
                .bookings-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
                .page-header { margin-bottom: 24px; }
                .page-header h2 { margin: 0 0 6px; font-size: 1.5rem; font-weight: 700; color: #0f172a; }
                .page-header p { margin: 0; color: #64748b; font-size: 0.95rem; font-weight: 500; }

                /* LOADER & EMPTY STATE */
                .loader { padding: 60px; display: flex; flex-direction: column; align-items: center; gap: 16px; color: #64748b; font-weight: 600; }
                .spinner { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }
                
                .empty-state { padding: 80px 20px; text-align: center; background: white; border: 1px dashed #cbd5e1; border-radius: 12px; grid-column: 1 / -1; }
                .empty-icon { color: #cbd5e1; margin-bottom: 16px; }
                .empty-state h3 { margin: 0 0 8px; color: #0f172a; font-size: 1.25rem; font-weight: 700; }
                .empty-state p { margin: 0; color: #64748b; font-weight: 500; font-size: 0.95rem; }

                /* GRID */
                .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 24px; margin-bottom: 24px; }

                /* PREMIUM CARD UI */
                .prem-card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px -10px rgba(15,23,42,0.05); overflow: hidden; display: flex; flex-direction: column; transition: 0.2s; }
                .prem-card:hover { border-color: #cbd5e1; box-shadow: 0 15px 35px -10px rgba(15,23,42,0.08); }
                
               /* HEADER */
                .prem-header { padding: 20px; border-bottom: 1px solid #f1f5f9; background: #ffffff; }
                .header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
                
                /* --- ADDED CSS FOR BADGE ROW & BOOKING ID --- */
                .badge-row { display: flex; gap: 8px; align-items: center; }
                .booking-id { font-size: 0.7rem; font-weight: 700; color: #64748b; background: #f8fafc; padding: 4px 8px; border-radius: 6px; border: 1px solid #e2e8f0; }
                
                .cat-badge { font-size: 0.7rem; font-weight: 700; color: #d0300f; background: rgba(208,48,15,0.1); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(208,48,15,0.2); letter-spacing: 0.5px; }
                .timestamp { font-size: 0.75rem; color: #64748b; font-weight: 600; display: flex; align-items: center; gap: 4px; } 
                .header-main { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-direction: column; }
                .vendor-name { margin: 0; font-size: 1.2rem; font-weight: 700; color: #0f172a; line-height: 1.2; }
                .star-row { display: flex; gap: 2px; }

                /* BODY */
                .card-body { padding: 20px; flex: 1; background: #fafafa; }
                .review-text-box { display: flex; align-items: flex-start; gap: 10px; }
                .quote-icon { color: #cbd5e1; flex-shrink: 0; margin-top: 4px; }
                .review-text-box p { margin: 0; color: #475569; font-size: 0.95rem; line-height: 1.6; font-style: italic; }

                /* ACTIONS */
                .card-footer { padding: 16px 20px; background: white; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end; }
                .action-btn { padding: 8px 16px; border-radius: 8px; font-size: 0.85rem; font-weight: 600; display: flex; align-items: center; gap: 6px; cursor: pointer; transition: 0.2s; white-space: nowrap; }
                .outline { background: white; border: 1px solid; }
                .outline.dark { border-color: #cbd5e1; color: #0f172a; } 
                .outline.dark:hover { background: #f8fafc; border-color: #94a3b8; }

                /* PAGINATION */
                .pagination-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; background: white; border-radius: 12px; border: 1px solid #e2e8f0; }
                .page-indicator { font-size: 0.85rem; font-weight: 700; color: #475569; }
                .page-controls { display: flex; gap: 8px; }
                .page-btn { background: white; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; cursor: pointer; color: #0f172a; transition: 0.2s; }
                .page-btn:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
                .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }

                /* MOBILE RESPONSIVE */
                @media (max-width: 768px) {
                    .bookings-container { padding: 16px 10px; }
                    .cards-grid { grid-template-columns: 1fr; gap: 16px; }
                    .header-main { flex-direction: row; align-items: center; justify-content: space-between; }
                    
                    .pagination-bar { flex-direction: column; gap: 12px; padding: 16px; text-align: center; }
                    .page-controls { width: 100%; justify-content: space-between; }
                    .page-btn { flex: 1; justify-content: center; padding: 10px; }
                }
            `}</style>
        </DashboardLayout>
    );
}
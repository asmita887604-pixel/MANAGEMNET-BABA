import Head from 'next/head';
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { Star, ArrowLeft, MessageSquare, Calendar, ChevronLeft, ChevronRight, Loader2, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function PublicReviews() {
    const router = useRouter();
    const { slug } = router.query;

    const [vendor, setVendor] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- FILTER & PAGINATION STATES (100% PRESERVED) ---
    const [activeFilter, setActiveFilter] = useState('ALL');
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 8; // --- FIXED: Display 8 cards per page ---

    useEffect(() => {
        if (!slug) return;

        const fetchVendorAndReviews = async () => {
            setLoading(true);
            try {
                // 1. Get Vendor Details
                const { data: vData, error: vErr } = await supabase
                    .from('vendors')
                    .select('id, name, category')
                    .eq('slug', slug)
                    .single();

                if (vErr || !vData) throw new Error("Vendor not found");
                setVendor(vData);

                // 2. Get Verified Reviews with Booking Context
                const { data: rData, error: rErr } = await supabase
                    .from('reviews')
                    .select('*, customers(name), bookings(service_details)')
                    .eq('vendor_id', vData.id)
                    .order('created_at', { ascending: false });

                if (rData) {
                    // --- FIXED: Sort by Highest Rating first, then by Newest ---
                    const sortedReviews = [...rData].sort((a, b) => 
                        b.rating - a.rating || new Date(b.created_at) - new Date(a.created_at)
                    );
                    setReviews(sortedReviews);
                }
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        fetchVendorAndReviews();
    }, [slug]);

    // --- SMART CATEGORY PARSER (100% PRESERVED) ---
    const getCategoryBadge = (r) => {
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
        
        // Fallback to Vendor Category
        if (vendor?.category) {
            let rawCats = [];
            if (Array.isArray(vendor.category)) rawCats = vendor.category;
            else if (typeof vendor.category === 'string') {
                try { const parsed = JSON.parse(vendor.category); rawCats = Array.isArray(parsed) ? parsed : [parsed]; }
                catch(e) { rawCats = vendor.category.split(','); }
            }
            return String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
        }
        return 'SERVICE';
    };

    // --- COMPUTED STATS & FILTERS (100% PRESERVED) ---
    const totalReviews = reviews.length;
    const avgRating = totalReviews > 0 ? (reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews).toFixed(1) : 0;
    
    // --- NEW: STAR DISTRIBUTION MATH ---
    const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => { if (starCounts[r.rating] !== undefined) starCounts[r.rating]++; });
    const starPercentages = {
        5: totalReviews > 0 ? Math.round((starCounts[5] / totalReviews) * 100) : 0,
        4: totalReviews > 0 ? Math.round((starCounts[4] / totalReviews) * 100) : 0,
        3: totalReviews > 0 ? Math.round((starCounts[3] / totalReviews) * 100) : 0,
        2: totalReviews > 0 ? Math.round((starCounts[2] / totalReviews) * 100) : 0,
        1: totalReviews > 0 ? Math.round((starCounts[1] / totalReviews) * 100) : 0,
    };
    
    // Extract unique categories for Dynamic Filter Tabs
    const availableCategories = ['ALL', ...new Set(reviews.map(r => getCategoryBadge(r)))];

    const filteredReviews = activeFilter === 'ALL' 
        ? reviews 
        : reviews.filter(r => getCategoryBadge(r) === activeFilter);

    // --- PAGINATION MATH (100% PRESERVED) ---
    const totalPages = Math.ceil(filteredReviews.length / ITEMS_PER_PAGE) || 1;
    const paginatedReviews = filteredReviews.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    const renderStars = (rating) => {
        return [...Array(5)].map((_, i) => (
            <Star key={i} size={16} fill={i < rating ? "#ea580c" : "none"} color={i < rating ? "#ea580c" : "#cbd5e1"} strokeWidth={1.5} />
        ));
    };

    return (
        <div className="public-reviews-page">
            <Head>
                <title>{vendor?.name || slug} - Customer Reviews | Management Baba</title>
            </Head>
            
            <div className="content-container">
                
                {loading ? (
                    <div className="skeleton-container">
                        {/* --- SKELETON: HEADER --- */}
                        <div className="aggregate-box premium-header-bar skeleton-header">
                            <div className="agg-left">
                                <div className="skel-rect skel-title"></div>
                                <div className="skel-rect skel-subtitle"></div>
                            </div>
                            <div className="agg-right rating-card-wrapper">
                                <div className="big-rating" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                    <div className="skel-rect skel-score"></div>
                                    <div className="rating-col">
                                        <div className="skel-rect skel-stars"></div>
                                        <div className="skel-rect skel-count"></div>
                                    </div>
                                </div>
                                <div className="dist-graph">
                                    {[1, 2, 3, 4, 5].map(i => (
                                        <div key={i} className="dist-row">
                                            <div className="skel-rect skel-dist-label"></div>
                                            <div className="skel-rect skel-dist-bar"></div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* --- SKELETON: FILTER TABS --- */}
                        <div className="filter-tabs">
                            {[1, 2, 3, 4].map(i => <div key={i} className="skel-rect skel-tab"></div>)}
                        </div>

                        {/* --- SKELETON: CARDS GRID --- */}
                        <div className="cards-grid">
                            {[1, 2, 3, 4, 5, 6].map(i => (
                                <div key={i} className="prem-card skel-card">
                                    <div className="prem-header">
                                        <div className="header-top">
                                            <div className="skel-rect skel-badge"></div>
                                            <div className="skel-rect skel-date"></div>
                                        </div>
                                        <div className="header-main">
                                            <div className="skel-rect skel-name"></div>
                                            <div className="skel-rect skel-card-stars"></div>
                                        </div>
                                    </div>
                                    <div className="card-body">
                                        <div className="skel-rect skel-line full"></div>
                                        <div className="skel-rect skel-line"></div>
                                        <div className="skel-rect skel-line short"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <>
                        {/* --- PREMIUM AGGREGATE HEADER (WITH GRADUAL FADE) --- */}
                        <div className="aggregate-box premium-header-bar">
                            <div className="agg-left">
                                <Link href={`/vendor/${slug}`} className="vendor-profile-link">
                                    
                                    <h1>{vendor?.name}</h1>
                                </Link>
                                <span className="sub-title">Verified Customer Reviews</span>
                            </div>
                            <div className="agg-right rating-card-wrapper">
                                <div className="big-rating">
                                    <span className="rating-num">{avgRating}</span>
                                    <div className="rating-col">
                                        <div className="stars-lg">
                                            {[...Array(5)].map((_, i) => (
                                                <Star key={i} size={20} fill={i < Math.round(avgRating) ? "#ffffff" : "none"} color={i < Math.round(avgRating) ? "#ffffff" : "rgba(255,255,255,0.3)"} />
                                            ))}
                                        </div>
                                        <span className="total-revs">{totalReviews} ratings</span>
                                    </div>
                                </div>

                                {/* --- NEW: EXACT STAR DISTRIBUTION GRAPH --- */}
                                <div className="dist-graph">
                                    {[5, 4, 3, 2, 1].map(star => (
                                        <div key={star} className="dist-row">
                                            <span className="dist-label">{star} star</span>
                                            <div className="dist-bar-bg">
                                                <div className="dist-bar-fill" style={{ width: `${starPercentages[star]}%` }}></div>
                                            </div>
                                            <span className="dist-pct">{starPercentages[star]}%</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* --- DYNAMIC CATEGORY FILTERS (100% PRESERVED) --- */}
                        {availableCategories.length > 1 && (
                            <div className="filter-tabs">
                                {availableCategories.map(cat => (
                                    <button 
                                        key={cat} 
                                        className={`tab-btn ${activeFilter === cat ? 'active' : ''}`}
                                        onClick={() => { setActiveFilter(cat); setCurrentPage(1); }}
                                    >
                                        {cat}
                                    </button>
                                )) }
                            </div>
                        )}

                        {/* --- REVIEWS GRID (100% PRESERVED) --- */}
                        {filteredReviews.length === 0 ? (
                            <div className="empty-state">
                                <MessageSquare size={48} className="empty-icon" />
                                <h3>No Reviews Yet</h3>
                                <p>There are no reviews matching this category.</p>
                            </div>
                        ) : (
                            <div className="cards-grid">
                                {paginatedReviews.map(r => (
                                    <div key={r.id} className="prem-card">
                                        <div className="prem-header">
                                            <div className="header-top">
                                                <span className="cat-badge">{getCategoryBadge(r)}</span>
                                                <span className="timestamp"><Calendar size={12}/> {new Date(r.created_at).toLocaleDateString()}</span>
                                            </div>
                                            <div className="header-main">
                                                <h3 className="customer-name">{r.customers?.name || 'Verified Customer'}</h3>
                                                <div className="star-row">{renderStars(r.rating)}</div>
                                            </div>
                                            <div className="verified-tag">
                                                <CheckCircle size={12} /> Verified Booking
                                            </div>
                                        </div>
                                        
                                        <div className="card-body">
                                            <div className="review-text-box">
                                                <MessageSquare size={16} className="quote-icon" />
                                                <p>"{r.review_text}"</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* --- PAGINATION (100% PRESERVED) --- */}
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
                
                .public-reviews-page { min-height: 100vh; background-color: #f8fafc; padding: 40px 20px; }
                .content-container { max-width: 1000px; margin: 0 auto; }

                /* --- PROFESSIONAL SKELETON LOADER --- */
                .skeleton-container { width: 100%; display: flex; flex-direction: column; }
                .skel-rect { background: #e2e8f0; border-radius: 4px; position: relative; overflow: hidden; }
                .skel-rect::after {
                    content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0;
                    transform: translateX(-100%);
                    background-image: linear-gradient(90deg, rgba(255,255,255,0) 0, rgba(255,255,255,0.5) 20%, rgba(255,255,255,0.7) 60%, rgba(255,255,255,0));
                    animation: shimmer 1.5s infinite;
                }
                @keyframes shimmer { 100% { transform: translateX(100%); } }

                /* Header Skeleton Overrides (Darker for red bg) */
                .skeleton-header { padding: 32px; }
                .skeleton-header .skel-rect { background: rgba(255,255,255,0.15); }
                .skeleton-header .skel-rect::after { background-image: linear-gradient(90deg, rgba(255,255,255,0) 0, rgba(255,255,255,0.1) 20%, rgba(255,255,255,0.2) 60%, rgba(255,255,255,0)); }
                
                .skel-title { width: 280px; height: 38px; border-radius: 8px; margin-bottom: 8px; margin-top: 32px; }
                .skel-subtitle { width: 200px; height: 18px; border-radius: 4px; margin-left: 36px; }
                
                .skel-score { width: 60px; height: 50px; border-radius: 8px; }
                .skel-stars { width: 100px; height: 18px; margin-bottom: 8px; }
                .skel-count { width: 130px; height: 12px; }
                .skel-dist-label { width: 45px; height: 14px; }
                .skel-dist-bar { flex: 1; height: 16px; border-radius: 4px; }

                /* Body Skeletons */
                .skel-tab { width: 90px; height: 34px; border-radius: 20px; }
                .skel-card { box-shadow: none; border-color: #f1f5f9; pointer-events: none; }
                .skel-badge { width: 70px; height: 22px; border-radius: 6px; }
                .skel-date { width: 90px; height: 14px; }
                .skel-name { width: 160px; height: 18px; margin-bottom: 8px; }
                .skel-card-stars { width: 80px; height: 14px; }
                .skel-line { height: 14px; margin-bottom: 10px; border-radius: 4px; width: 90%; }
                .skel-line.full { width: 100%; }
                .skel-line.short { width: 60%; margin-bottom: 0; }

                @media (max-width: 768px) {
                    .skel-title { margin-top: 0; margin-bottom: 16px; margin-left: auto; margin-right: auto; }
                    .skel-subtitle { margin: 0 auto; }
                }
                
                /* LOADER & EMPTY STATE */
                .loader { padding: 100px 20px; display: flex; flex-direction: column; align-items: center; gap: 16px; color: #64748b; font-weight: 600; }
                .spinner { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }

                .empty-state { padding: 80px 20px; text-align: center; background: white; border: 1px dashed #cbd5e1; border-radius: 16px; }
                .empty-icon { color: #cbd5e1; margin-bottom: 16px; }
                .empty-state h3 { margin: 0 0 8px; color: #0f172a; font-size: 1.25rem; font-weight: 700; }
                .empty-state p { margin: 0; color: #64748b; font-weight: 500; font-size: 0.95rem; }

                /* --- AGGREGATE HEADER (GRADUAL FADE FIX) --- */
                .aggregate-box.premium-header-bar { 
                    border-radius: 10px; 
                    padding: 32px; 
                    color: white; 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    margin-bottom: 32px; 
                    position: relative;
                    overflow: hidden;
                    background-color: #d0300f; /* Base Brand Color */
                    /* FIXED: Ultra-smooth, gradual gradient from left to right using #d0300f */
                    background-image: linear-gradient(to right, rgba(208, 48, 15, 0) 0%, rgba(208, 48, 15, 0.4) 40%, rgba(208, 48, 15, 0.9) 75%, rgba(208, 48, 15, 1) 100%), url('/floral-box.webp');
                    background-size: cover;
                    background-position: center;
                    background-repeat: no-repeat;
                }
                
                .agg-left {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start;
                    z-index: 2;
                }

                .vendor-profile-link {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    text-decoration: none;
                    color: white;
                    cursor: pointer;
                    margin-bottom: 8px;
                    transition: transform 0.2s ease;
                }
                .vendor-profile-link:hover {
                    transform: translateX(-4px);
                }
                .back-arrow {
                    color: rgba(255,255,255,0.9);
                    transition: color 0.2s;
                    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));
                }
                .vendor-profile-link:hover .back-arrow {
                    color: white;
                }
                .agg-left h1 { 
                    margin: 0; 
                    font-size: 2.2rem; 
                    font-weight: 700; 
                    line-height: 1.2; 
                    color: #d0300f;

                }

                .sub-title { font-size: 1.05rem; color: #d0300f; font-weight: 600; margin-left: 36px;  }
                
                .agg-right.rating-card-wrapper { 
                    background: rgba(255,255,255,0.1); 
                    border: 1px solid rgba(255,255,255,0.25); 
                    padding: 16px 28px; 
                    border-radius: 10px; 
                    z-index: 2;
                    backdrop-filter: blur(8px);
                }
                .big-rating { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.2); }
                .rating-num { font-size: 3.2rem; font-weight: 700; color: white; line-height: 1; text-shadow: 0 2px 4px rgba(0,0,0,0.2); }
                .rating-col { display: flex; flex-direction: column; gap: 4px; }
                .stars-lg { display: flex; gap: 2px; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.2)); }
                .total-revs { font-size: 0.9rem; color: rgba(255,255,255,0.9); font-weight: 600; }

                /* --- NEW GRAPH CSS --- */
                .dist-graph { display: flex; flex-direction: column; gap: 8px; width: 100%; min-width: 250px; }
                .dist-row { display: flex; align-items: center; gap: 12px; font-size: 0.85rem; font-weight: 600; color: white; }
                .dist-label { width: 45px; color: #ffffff; cursor: pointer; }
                .dist-label:hover { text-decoration: underline; }
                .dist-bar-bg { flex: 1; height: 16px; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.3); border-radius: 4px; overflow: hidden; }
                .dist-bar-fill { height: 100%; background: #ffffff; border-radius: 2px; }
                .dist-pct { width: 35px; text-align: right; color: #ffffff; }

                /* FILTER TABS */
                .filter-tabs { display: flex; gap: 8px; margin-bottom: 24px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
                .filter-tabs::-webkit-scrollbar { display: none; }
                .tab-btn { padding: 8px 16px; border-radius: 20px; border: 1px solid #e2e8f0; background: white; color: #475569; font-size: 0.8rem; font-weight: 700; cursor: pointer; white-space: nowrap; transition: 0.2s; letter-spacing: 0.5px; }
                .tab-btn:hover { background: #f8fafc; border-color: #cbd5e1; }
                .tab-btn.active { background: #d0300f; color: white; border-color: #d0300f; }

                /* CARDS GRID */
                .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 24px; margin-bottom: 32px; }

                /* PREMIUM CARD UI */
                .prem-card { background: white; border-radius: 10px; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px -10px rgba(15,23,42,0.05); overflow: hidden; display: flex; flex-direction: column; transition: transform 0.2s; }
                .prem-card:hover {  border-color: #cbd5e1; }
                
                .prem-header { padding: 20px; border-bottom: 1px solid #f1f5f9; }
                .header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
                .cat-badge { font-size: 0.65rem; font-weight: 700; color: #0f172a; background: #f1f5f9; padding: 4px 8px; border-radius: 6px; letter-spacing: 0.5px; }
                .timestamp { font-size: 0.75rem; color: #64748b; font-weight: 600; display: flex; align-items: center; gap: 4px; }
                
                .header-main { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-direction: column; margin-bottom: 8px; }
                .customer-name { margin: 0; font-size: 1.1rem; font-weight: 700; color: #0f172a; line-height: 1.2; }
                .star-row { display: flex; gap: 2px; }

                .verified-tag { display: inline-flex; align-items: center; gap: 4px; font-size: 0.7rem; color: #16a34a; font-weight: 700; background: #f0fdf4; padding: 4px 8px; border-radius: 4px; margin-top: 8px; }

                .card-body { padding: 20px; flex: 1; background: #fafafa; }
                .review-text-box { display: flex; align-items: flex-start; gap: 10px; }
                .quote-icon { color: #cbd5e1; flex-shrink: 0; margin-top: 2px; }
                .review-text-box p { margin: 0; color: #334155; font-size: 0.95rem; line-height: 1.6; font-style: italic; }

                /* PAGINATION */
                .pagination-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; background: white; border-radius: 12px; border: 1px solid #e2e8f0; }
                .page-indicator { font-size: 0.85rem; font-weight: 700; color: #475569; }
                .page-controls { display: flex; gap: 8px; }
                .page-btn { background: white; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; cursor: pointer; color: #0f172a; transition: 0.2s; }
                .page-btn:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
                .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }

                /* --- NEW PREMIUM MOBILE RESPONSIVE --- */
                @media (max-width: 768px) {
                    .public-reviews-page { padding: 16px 12px; }
                    
                    .aggregate-box.premium-header-bar { 
                        flex-direction: column; 
                        text-align: center; 
                        gap: 24px; 
                        padding: 30px 20px; 
                        /* FIXED: Ultra-smooth vertical fade for Mobile */
                        background-image: linear-gradient(to bottom, rgba(208, 48, 15, 0) 0%, rgba(208, 48, 15, 0.5) 40%, rgba(208, 48, 15, 0.95) 75%, rgba(208, 48, 15, 1) 100%);
                    }
                    .agg-left { align-items: center; width: 100%; }
                    .vendor-profile-link { justify-content: center; margin-bottom: 8px; }
                    .agg-left h1 { font-size: 1.8rem; color: white;  }
                    .sub-title { margin-left: 0; font-size: 1rem; color: white;  }

                    .agg-right.rating-card-wrapper { width: 100%; display: flex; flex-direction: column; align-items: center; padding: 20px;
                        background: rgba(255,255,255,0.12); /* Brighter glass on mobile */
                        border: 1px solid rgba(255,255,255,0.3);
                        box-shadow: 0 10px 25px rgba(0,0,0,0.1);
                    }
                    
                    .cards-grid { grid-template-columns: 1fr; gap: 16px; margin-bottom: 24px; }
                    .header-main { flex-direction: row; align-items: center; justify-content: space-between; }
                    
                    .pagination-bar { flex-direction: column; gap: 12px; padding: 16px; text-align: center; }
                    .page-controls { width: 100%; justify-content: space-between; }
                    .page-btn { flex: 1; justify-content: center; padding: 10px; }
                }
            `}</style>
        </div>
    );
}
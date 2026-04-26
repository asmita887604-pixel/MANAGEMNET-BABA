import { Star, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/router';

export default function VendorRatingSidebar({ reviewsInfo, vendorSlug }) {
    const router = useRouter();

    // --- SAFE DATA PARSING ---
    const totalReviews = reviewsInfo?.totalReviews || 0;
    const avgRating = reviewsInfo?.averageRating || "0.0";
    const reviews = reviewsInfo?.reviews || [];

    // --- DISTRIBUTION MATH ---
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => {
        if (counts[r.rating] !== undefined) counts[r.rating]++;
    });

    const getPct = (star) => totalReviews > 0 ? Math.round((counts[star] / totalReviews) * 100) : 0;

    if (totalReviews === 0) return null; // Hide if no reviews exist

    return (
        <div className="sidebar-rating-card">
            
            {/* --- TOP SECTION: AGGREGATE --- */}
            <div className="agg-top">
                <div className="big-score">{avgRating}</div>
                <div className="agg-meta">
                    <div className="stars-row">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Star 
                                key={star} 
                                size={16} 
                                fill={star <= Math.round(avgRating) ? "#eab308" : "none"} 
                                color={star <= Math.round(avgRating) ? "#eab308" : "#cbd5e1"} 
                                strokeWidth={1.5}
                            />
                        ))}
                    </div>
                    <span className="global-count">{totalReviews} ratings</span>
                </div>
            </div>

            <div className="divider"></div>

            {/* --- BOTTOM SECTION: DISTRIBUTION BARS --- */}
            <div className="dist-list">
                {[5, 4, 3, 2, 1].map(star => {
                    const pct = getPct(star);
                    return (
                        <div key={star} className="dist-row">
                            <span className="dist-label">{star} star</span>
                            <div className="dist-bar-wrapper">
                                <div className="dist-bar-fill" style={{ width: `${pct}%` }}></div>
                            </div>
                            <span className="dist-pct">{pct}%</span>
                        </div>
                    );
                })}
            </div>

            {/* --- FIXED: READ ALL REVIEWS (NO <a> TAG, USES ROUTER) --- */}
            {vendorSlug && (
                <div 
                    className="see-all-link" 
                    onClick={() => router.push(`/${vendorSlug}/reviews`)}
                >
                    Read all reviews <ChevronRight size={16} className="arrow-icon" />
                </div>
            )}

            <style jsx>{`
                .sidebar-rating-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    padding: 24px;
                    margin-top: 24px; 
                    font-family: 'Inter', system-ui, sans-serif;
                }

                /* TOP SECTION */
                .agg-top {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-bottom: 20px;
                }
                .big-score {
                    font-size: 3.5rem;
                    font-weight: 700;
                    color: #0f172a; 
                    line-height: 1;
                    letter-spacing: -1px;
                }
                .agg-meta {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }
                .stars-row {
                    display: flex;
                    gap: 2px;
                }
                .global-count {
                    font-size: 0.85rem;
                    color: #64748b;
                    font-weight: 600;
                }

                /* DIVIDER */
                .divider {
                    height: 1px;
                    background: #f1f5f9;
                    margin-bottom: 20px;
                }

                /* DISTRIBUTION BARS */
                .dist-list {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .dist-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                .dist-label {
                    font-size: 0.85rem;
                    font-weight: 600;
                    color: #475569;
                    width: 45px; 
                }
                .dist-bar-wrapper {
                    flex: 1;
                    height: 12px;
                    background: #f1f5f9; 
                    border-radius: 12px;
                    overflow: hidden;
                    display: flex;
                    border: 1px solid #e2e8f0;
                }
                .dist-bar-fill {
                    height: 100%;
                    background: #d0300f; 
                    border-radius: 12px;
                    transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .dist-pct {
                    font-size: 0.85rem;
                    font-weight: 600;
                    color: #475569;
                    width: 40px; 
                    text-align: right;
                }

                /* --- FIXED BUTTON CSS --- */
                .see-all-link {
                    display: flex;
                    align-items: center;
                    justify-content: flex-start;
                    gap: 2px;
                    margin-top: 16px;
                    color: #0f172a;
                    font-size: 0.95rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: color 0.2s ease;
                }
                .see-all-link:hover {
                    color: #d0300f;
                }
                /* Smooth arrow slide animation on hover */
                .see-all-link:hover :global(.arrow-icon) {
                    transform: translateX(4px);
                }
                :global(.arrow-icon) {
                    margin-top: 2px;
                    transition: transform 0.2s ease;
                }
            `}</style>
        </div>
    );
}
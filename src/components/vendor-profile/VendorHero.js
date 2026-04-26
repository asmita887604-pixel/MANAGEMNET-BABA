import { useState, useEffect } from 'react';
import Image from 'next/image';

import { ChevronLeft, ChevronRight, Star, Heart, Crown, ImageIcon, MoreVertical, X, Maximize2, Share2, Check, Package, MapPin } from 'lucide-react'; 

export default function VendorHero({ vendor, imagesForSlider, availableCategories, activeCategoryTab, handleCategoryChange, displayPrice, reviewsInfo, setShowReviewsModal, onOpenEnquiry, onAddToShortlist, details, liveStats, contextLocation }) {
    
    // --- FIXED: LOCAL FALLBACK IMAGE ---
    const finalImages = imagesForSlider.length > 0 ? imagesForSlider : ['/images/static/mb-fallback-large.webp'];
 
    const [currentIndex, setCurrentIndex] = useState(0);
    // --- NEW: FULLSCREEN MODAL STATE ---
    const [isFullscreen, setIsFullscreen] = useState(false);

    // --- NEW: SHARE DROPDOWN STATE ---
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    // --- NEW: FETCH PAGE VIEWS (Accurately calculates last 7 days) ---
    const [pageViews, setPageViews] = useState(0);
    useEffect(() => {
        if (vendor?.id) {
            fetch(`/api/analytics?vendorId=${vendor.id}`)
                .then(r => r.json())
                .then(d => { 
                    if (d.success && d.rawData) {
                        // Create a cutoff date for exactly 7 days ago
                        const cutoffDate = new Date();
                        cutoffDate.setDate(cutoffDate.getDate() - 7);
                        
                        // Filter for only recent days, then add them up
                        const recentViews = d.rawData
                            .filter(row => new Date(row.date) >= cutoffDate)
                            .reduce((sum, row) => sum + (row.page_view || 0), 0);
                            
                        setPageViews(recentViews); 
                    }
                })
                .catch(e => console.error("Analytics fetch error:", e));
        }
    }, [vendor?.id]);

    // --- UPDATED: NATIVE DEVICE SHARE WITH FALLBACK & TRACKING ---
    const handleShare = async () => {
        const shareData = {
            title: vendor.name ? `${vendor.name} on Management Baba` : 'Vendor Profile',
            text: `Check out ${vendor.name}'s profile, packages, and pricing on Management Baba!`,
            url: window.location.href
        };

        // --- NEW: TRACK PROFILE SHARE ANALYTICS ---
        // This securely pings your new Daily Aggregation API to add +1 to today's shares!
        if (vendor?.id) {
            fetch('/api/analytics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ vendorId: vendor.id, eventType: 'share' })
            }).catch(err => console.error("Failed to track share", err));
        }

        if (navigator.share) {
            try {
                await navigator.share(shareData);
                setIsDropdownOpen(false);
            } catch (err) {
                console.log('User cancelled share or error:', err);
                setIsDropdownOpen(false);
            }
        } else {
            // Fallback for browsers that don't support native sharing
            navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => {
                setCopied(false);
                setIsDropdownOpen(false);
            }, 2000);
        }
    };

    useEffect(() => {
        setCurrentIndex(0);
    }, [imagesForSlider]);

    const nextSlide = () => setCurrentIndex((prev) => (prev + 1) % finalImages.length);
    const prevSlide = () => setCurrentIndex((prev) => (prev === 0 ? finalImages.length - 1 : prev - 1));

    const ratingLabel = reviewsInfo?.averageRating >= 4.5 ? 'Excellent' : (reviewsInfo?.averageRating >= 4 ? 'Good' : 'Average');

    // --- ENHANCED LOCATION LOGIC (Home vs Service Context) ---
    const homeCity = vendor.details?.city || vendor.city;
    const homeState = vendor.details?.state || vendor.state;
    
    let displayLocation = homeCity && homeState ? `${homeCity}, ${homeState}` : (homeCity || 'India');

    if (contextLocation) {
        let rawPins = [];
        if (Array.isArray(vendor.service_pincodes)) rawPins = vendor.service_pincodes;
        else if (typeof vendor.service_pincodes === 'string') {
            try { rawPins = JSON.parse(vendor.service_pincodes); } catch(e) {}
        }
        
        if (rawPins.length > 0) {
            const matchedPin = rawPins.find(p => {
                const locStr = typeof p === 'object' ? (p.city || p.district || p.code || '') : String(p);
                return locStr.toLowerCase().includes(contextLocation.toLowerCase().trim());
            });
            
            if (matchedPin) {
                const pinCity = typeof matchedPin === 'object' ? (matchedPin.city || matchedPin.district || matchedPin.code) : String(matchedPin);
                if (pinCity) {
                    displayLocation = pinCity;
                }
            }
        }
    }

    return (
        <div className="hero-card">
            
            {/* TOP HALF: SLIDER & INFO */}
            <div className="hero-top-split">
                
                {/* LEFT: MANUAL IMAGE SLIDER */}
                <div className="slider-section" onClick={() => setIsFullscreen(true)}>
                    
                    {/* --- FIXED: Next.js Image with 'fill' and 'cover' for fastest loading --- */}
                    <Image 
                        src={finalImages[currentIndex]} 
                        alt={`${vendor.name} preview`} 
                        fill
                        priority // Forces fastest loading for hero image
                        className="slider-img"
                    />

                    {/* Expand icon indicator */}
                    <div className="expand-icon"><Maximize2 size={20} color="white" /></div>
                    
                    {finalImages.length > 1 && (
                        <>
                            {/* Prevent click from opening modal when navigating */}
                            <button className="nav-btn prev" onClick={(e) => { e.stopPropagation(); prevSlide(); }}><ChevronLeft size={20} /></button>
                            <button className="nav-btn next" onClick={(e) => { e.stopPropagation(); nextSlide(); }}><ChevronRight size={20} /></button>
                            
                            <div className="photo-count">
                                <ImageIcon size={14} /> {currentIndex + 1}/{finalImages.length}
                            </div>
                            
                            <div className="dots-container">
                                {finalImages.slice(0, 5).map((_, idx) => (
                                    <span key={idx} className={`dot ${idx === currentIndex % 5 ? 'active' : ''}`}></span>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                {/* RIGHT: VENDOR DETAILS & ACTIONS */}
                <div className="content-section">
                    
                    {/* CATEGORY BUTTONS (Matched to Shortlist UI) */}
                    <div className="tab-container-hero">
                        {['All', ...availableCategories].map(cat => (
                            <button 
                                key={cat}
                                onClick={() => handleCategoryChange(cat)}
                                className={`tab-btn-hero ${activeCategoryTab.toUpperCase() === cat.toUpperCase() ? 'active' : ''}`}
                            >
                                {cat}
                            </button>
                        ))}
                        {/* --- NEW: MASTER PACKAGE BUTTON --- */}
                        <button 
                            onClick={() => handleCategoryChange('Master')} 
                            className={`tab-btn-hero ${activeCategoryTab.toUpperCase() === 'MASTER' ? 'active' : ''}`}
                            style={{ 
                                borderColor: '#d0300f', 
                                color: activeCategoryTab.toUpperCase() === 'MASTER' ? 'white' : '#d0300f', 
                                fontWeight: '700',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                             MASTER PACKAGES
                        </button>
                    </div>

                    {/* Top Action Bar */}
                    <div className="top-bar">
                        <span className="badge-preferred">
                            <Crown size={14} /> Most Preferred
                        </span>
                        <div className="actions-right">
                        <button className="btn-shortlist" onClick={() => onAddToShortlist(null)}>
                            <Heart size={14} color="#f43f5e" /> Shortlist
                        </button>
                        
                        {/* --- NEW: WRAPPED MORE BUTTON WITH DROPDOWN --- */}
                        <div style={{ position: 'relative' }}>
                            <button 
                                className="btn-more" 
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                onBlur={() => setTimeout(() => setIsDropdownOpen(false), 200)} // Delay so click registers
                            >
                                <MoreVertical size={18} />
                            </button>

                            {isDropdownOpen && (
                                <div className="more-dropdown">
                                    <button className="dropdown-item" onClick={handleShare}>
                                        {copied ? <Check size={16} color="#16a34a" /> : <Share2 size={16} />}
                                        {copied ? 'Link Copied!' : 'Share Profile'}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                    </div>

                    {/* Title & Location */}
                    <h1 className="vendor-title">{vendor.name}</h1>
                    <p className="vendor-location" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', }}>
                        <MapPin size={12} /> {displayLocation}
                    </p>
                    
                    {/* Yellow Rating Box */}
                    {reviewsInfo?.totalReviews > 0 && (
                        <div className="rating-box" onClick={() => window.location.href = `/${vendor.slug}/reviews`}>
                            <div className="r-left">
                                <span className="r-score">{reviewsInfo.averageRating}</span>
                                <span className="r-lbl">Ratings</span>
                            </div>
                            <div className="r-divider"></div>
                            <div className="r-right">
                                <span className="r-quality">{ratingLabel}</span>
                                <div className="r-stars">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} size={14} fill={i < Math.round(reviewsInfo.averageRating) ? "#eab308" : "none"} color={i < Math.round(reviewsInfo.averageRating) ? "#eab308" : "#cbd5e1"} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Pricing Area */}
                    <div className="pricing-box">
                        <span className="p-amount">{displayPrice}</span>
                        <span className="p-desc">Estimated Price Range</span>
                    </div>

                    {/* Bottom Action Buttons */}
                    <div className="bottom-actions">
                        <button className="btn-enquiry" onClick={() => onOpenEnquiry(null)}>Send Enquiry</button>
                        <button className="btn-contact" onClick={() => window.location.href = `tel:${vendor.mobile || vendor.phone}`}>View contact</button>
                    </div>

                </div>
            </div>

            {/* BOTTOM HALF: ABOUT & STATS (Monolithic Integration) */}
            <div className="hero-bottom-about">
                <h3 className="section-title">Business Overview</h3>
                <p className="about-text">{details?.about || "No description provided by the vendor."}</p>
                
                <div className="divider"></div>
                
                <div className="stats-row">
                    <div className="stat-item">
                        <span className="stat-lbl">EXPERIENCE</span>
                        <span className="stat-val">{details?.experience || 'N/A'} Years</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-lbl">RESPONSE TIME</span>
                        <span className="stat-val">{liveStats?.responseTimeString || '~ 1 Hour'}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-lbl">ONGOING</span>
                        <span className="stat-val">{liveStats?.ongoingCount || 0} Events</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-lbl">COMPLETED</span>
                        <span className="stat-val">{liveStats?.completedCount || 0} Events</span>
                    </div>
                    {/* --- NEW: PAGE VIEWS TRACKER --- */}
                    <div className="stat-item views-stat">
                        <span className="stat-lbl">TRENDING</span>
                        <span className="stat-val highlight-views">🔥 {pageViews} People checked out this Vendor Profile in last 7 Days</span>
                    </div>
                </div>
            </div>


            {/* --- NEW: FULLSCREEN IMAGE MODAL --- */}
            {isFullscreen && (
                <div className="fullscreen-overlay" onClick={() => setIsFullscreen(false)}>
                    <button className="close-fs-btn" onClick={() => setIsFullscreen(false)}>
                        <X size={28} />
                    </button>
                    
                    <div className="fs-image-wrapper" onClick={(e) => e.stopPropagation()}>
                        <Image 
                            src={finalImages[currentIndex]} 
                            alt={`${vendor.name} fullscreen`} 
                            fill
                            className="fs-img"
                        />
                        {finalImages.length > 1 && (
                            <>
                                <button className="nav-btn prev fs-nav" onClick={(e) => { e.stopPropagation(); prevSlide(); }}><ChevronLeft size={36} /></button>
                                <button className="nav-btn next fs-nav" onClick={(e) => { e.stopPropagation(); nextSlide(); }}><ChevronRight size={36} /></button>
                            </>
                        )}
                    </div>
                </div>
            )}

            <style jsx>{`
                /* CARD WRAPPER */
                .hero-card { display: flex; flex-direction: column; background: white; border-radius: 10px; overflow: hidden; margin-bottom: 24px; border: 1px solid #e2e8f0; }
                
                /* TOP SPLIT */
                .hero-top-split { display: flex; height: 440px; }
                
                /* --- UPDATED CSS --- */
                .slider-section { width: 55%; position: relative; background: #0f172a; display: flex; align-items: center; justify-content: center; overflow: hidden; cursor: pointer; }
                .slider-img { object-fit: cover; object-position: center; transition: transform 0.3s ease; }
                .slider-section:hover .slider-img { transform: scale(1.03); }
                .expand-icon { position: absolute; top: 16px; left: 16px; background: rgba(0,0,0,0.4); padding: 8px; border-radius: 8px; z-index: 5; backdrop-filter: blur(4px); opacity: 0; transition: opacity 0.2s; }
                .slider-section:hover .expand-icon { opacity: 1; }

                /* --- NEW FULLSCREEN MODAL CSS --- */
                .fullscreen-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.95); z-index: 999999; display: flex; align-items: center; justify-content: center; }
                .close-fs-btn { position: absolute; top: 20px; right: 20px; background: rgba(255,255,255,0.1); border: none; color: white; padding: 10px; border-radius: 50%; cursor: pointer; z-index: 10; transition: 0.2s; display: flex; }
                .close-fs-btn:hover { background: rgba(255,255,255,0.25); }
                .fs-image-wrapper { position: relative; width: 90vw; height: 90vh; display: flex; align-items: center; justify-content: center; }
                .fs-img { object-fit: contain; } /* Keep contain for fullscreen so no parts are cut off */
                .fs-nav { width: 50px; height: 50px; background: rgba(255,255,255,0.1); }
                .fs-nav:hover { background: rgba(255,255,255,0.25); }
                
                .nav-btn { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(0,0,0,0.4); border: none; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; backdrop-filter: blur(4px); transition: 0.2s; z-index: 5; }
                .nav-btn:hover { background: rgba(0,0,0,0.7); }
                .nav-btn.prev { left: 16px; }
                .nav-btn.next { right: 16px; }
                
                .photo-count { position: absolute; bottom: 16px; right: 16px; background: rgba(0,0,0,0.7); color: white; font-size: 0.75rem; font-weight: 600; padding: 4px 10px; border-radius: 6px; display: flex; align-items: center; gap: 6px; z-index: 5; }
                
                .dots-container { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); display: flex; gap: 6px; z-index: 5; }
                .dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(255,255,255,0.4); transition: 0.2s; }
                .dot.active { background: white; width: 8px; height: 8px; }

                /* CONTENT RIGHT */
                .content-section { width: 45%; padding: 24px 30px; display: flex; flex-direction: column; height: 100%; box-sizing: border-box; }
                
                /* TABS (Shortlist-style UI) */
                .tab-container-hero { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
                .tab-btn-hero { background: white; border: 1px solid #e2e8f0; padding: 6px 14px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; color: #475569; cursor: pointer; transition: 0.2s; text-transform: uppercase; white-space: nowrap; }
                .tab-btn-hero:hover { background: #f8fafc; border-color: #cbd5e1; }
                .tab-btn-hero.active { background: #d0300f; color: white; border-color: #d0300f; }

                /* INFO BARS */
                .top-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
                .badge-preferred { display: flex; align-items: center; gap: 6px; background: #0f766e; color: white; font-size: 0.75rem; font-weight: 600; padding: 4px 12px; border-radius: 4px; text-transform: uppercase; }
                .actions-right { display: flex; align-items: center; gap: 10px; }
                .btn-shortlist { display: flex; align-items: center; gap: 6px; background: white; border: 1px solid #e2e8f0; padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 600; color: #475569; cursor: pointer; transition: 0.2s; }
                .btn-shortlist:hover { background: #fff1f2; border-color: #fecdd3; }
                .btn-more { background: none; border: none; color: #64748b; cursor: pointer; padding: 4px; }

                .vendor-title { font-size: 1.7rem; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; letter-spacing: -0.5px; }
                .vendor-location { font-size: 0.95rem; color: #475569; margin: 0 0 16px 0; }

                .rating-box { display: inline-flex; background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 10px 16px; align-items: center; gap: 16px; cursor: pointer; transition: 0.2s; margin-bottom: 20px; width: fit-content; margin-top: auto; }
                .rating-box:hover { box-shadow: 0 4px 6px rgba(0,0,0,0.02); border-color: #fde68a; }
                .r-left { display: flex; flex-direction: column; align-items: center; }
                .r-score { font-size: 1.25rem; font-weight: 700; color: #0f172a; }
                .r-lbl { font-size: 0.7rem; color: #475569; font-weight: 600; }
                .r-divider { width: 1px; height: 24px; background: #fde68a; }
                .r-right { display: flex; flex-direction: column; gap: 2px; }
                .r-quality { font-size: 0.9rem; font-weight: 700; color: #0f172a; }
                .r-stars { display: flex; gap: 2px; }

                .pricing-box { margin-bottom: 16px; margin-top: auto; }
                .p-amount { font-size: 1.6rem; font-weight: 700; color: #0f172a; display: block; margin-bottom: 2px; }
                .p-desc { font-size: 0.85rem; color: #64748b; font-weight: 500; }

                .bottom-actions { display: flex; gap: 16px; margin-top: auto; }
                .btn-enquiry { flex: 1; padding: 10px; background: white; border: 1px solid #d0300f; color: #d0300f; font-weight: 700; border-radius: 8px; font-size: 0.95rem; cursor: pointer; transition: 0.2s; }
                .btn-enquiry:hover { background: #fff1f2; }
                .btn-contact { flex: 1; padding: 10px; background: #d0300f; border: 0px solid #d0300f; color: white; font-weight: 700; border-radius: 8px; font-size: 0.95rem; cursor: pointer; transition: 0.2s; }
                .btn-contact:hover { background: #0f172a; }

                /* BOTTOM ABOUT SECTION (Monolithic Integration) */
                .hero-bottom-about { padding: 30px; border-top: 1px solid #e2e8f0; background: white; }
                .section-title { font-size: 1.2rem; font-weight: 700; color: #0f172a; margin: 0 0 12px 0; }
                .about-text { font-size: 0.95rem; color: #475569; line-height: 1.6; margin: 0; }
                .divider { height: 1px; background: #e2e8f0; margin: 24px 0; }
                .stats-row { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 20px; }
                .stat-item { display: flex; flex-direction: column; gap: 4px; }
                .stat-lbl { font-size: 0.75rem; text-transform: uppercase; color: #94a3b8; font-weight: 600; letter-spacing: 0.5px; }
                .stat-val { font-size: 1.05rem; color: #0f172a; font-weight: 700; }
                .highlight-views { color: #d0300f; font-size: 0.95rem; margin-top: 2px; }

                /* --- NEW: SHARE DROPDOWN CSS --- */
                .more-dropdown { position: absolute; top: 100%; right: 0; background: white; border: 1px solid #e2e8f0; border-radius: 6px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); padding: 6px; margin-top: 8px; z-index: 50; min-width: 160px; }
                .dropdown-item { display: flex; align-items: center; gap: 10px; width: 100%; background: none; border: none; padding: 10px 12px; font-size: 0.9rem; font-weight: 600; color: #475569; cursor: pointer; border-radius: 6px; transition: 0.2s; text-align: left; }
                .dropdown-item:hover { background: #f8fafc; color: #0f172a; }

                /* RESPONSIVE SCALING */
                @media (max-width: 900px) {
                    .hero-top-split { flex-direction: column; height: auto; }
                    .slider-section { width: 100%; height: 300px; }
                    .content-section { width: 100%; padding: 15px 15px; }
                    .tab-container-hero { overflow-x: auto; padding-bottom: 8px; margin-bottom: 16px; flex-wrap: nowrap; }
                    .tab-btn-hero { font-size: 0.7rem; padding: 6px 12px; }
                    
                    /* Scaled down text for mobile */
                    .vendor-title { font-size: 1.4rem; }
                    .p-amount { font-size: 1.35rem; }
                    .section-title { font-size: 1.1rem; }
                    .about-text { font-size: 0.9rem; line-height: 1.5; }
                    .stat-val { font-size: 0.95rem; }
                    
                    .bottom-actions { flex-direction: column; gap: 12px; margin-top: 15px; }
                    .bottom-actions button { width: 100%; padding: 12px; }
                    .hero-bottom-about { padding: 20px; }
                    .stats-row { grid-template-columns: 1fr 1fr; display: grid; gap: 16px; }
                    
                    /* SNAP TO FULL WIDTH ON MOBILE ROW 3 */
                    .views-stat { grid-column: span 2; background: #fff1f2; padding: 12px 16px; border-radius: 8px; border: 1px dashed #fecaca; }
                }
            `}</style>
        </div>
    );
}
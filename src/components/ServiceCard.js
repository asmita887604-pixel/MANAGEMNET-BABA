import { MapPin, Star, IndianRupee, ArrowRight, Building, CircleDot, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

// Setup Supabase directly inside the card component
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function ServiceCard({ vendor, contextCategory, contextLocation, customRating }) {
    const router = useRouter();

    // 1. Safe Image Handling
    const defaultImage = vendor.details?.images?.[0] || '/images/static/mb-fallback-large.webp'; 
    
    let image = defaultImage;
    if (contextCategory && vendor.details?.category_images) {
        const specificCover = vendor.details.category_images[contextCategory.toUpperCase()];
        if (specificCover) image = specificCover;
    }
    
    // 2. DYNAMIC CATEGORY LOGIC
    let displayCategory = 'Service';
    if (contextCategory) {
        displayCategory = contextCategory; 
    } else if (vendor.category) {
        if (Array.isArray(vendor.category)) {
            displayCategory = String(vendor.category[0]).replace(/[\[\]"'}{]/g, '').trim();
        } else if (typeof vendor.category === 'string') {
            try {
                const parsed = JSON.parse(vendor.category);
                displayCategory = Array.isArray(parsed) ? String(parsed[0]).replace(/[\[\]"'}{]/g, '').trim() : vendor.category;
            } catch(e) {
                displayCategory = vendor.category.split(',')[0].replace(/[\[\]"'}{]/g, '').trim();
            }
        }
    }

    // 3. ENHANCED LOCATION LOGIC (Home vs Service Context)
    const homeCity = vendor.details?.city || vendor.city;
    const homeState = vendor.details?.state || vendor.state;
    
    let displayLocation = homeCity && homeState ? `${homeCity}, ${homeState}` : (homeCity || 'India');
    let locationContextLabel = "Based in";
    let LocationIcon = Building;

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
                    locationContextLabel = "Serves";
                    LocationIcon = MapPin;
                }
            }
        }
    }
    
    // 4. CATEGORY-SPECIFIC PACKAGE & PRICING LOGIC
    let categoryPackages = [];
    if (vendor.details?.packages && Array.isArray(vendor.details.packages)) {
        categoryPackages = vendor.details.packages.filter(p => {
            if (!displayCategory) return true;
            const isMaster = p.categories && p.categories.length > 0;
            if (isMaster) {
                return p.categories.some(c => String(c).toUpperCase() === displayCategory.toUpperCase());
            }
            return String(p.category || '').toUpperCase() === displayCategory.toUpperCase();
        });
    }

    let displayPrice = 'On Request';
    let priceLabel = 'Starting from';

    if (categoryPackages.length > 0) {
        const prices = categoryPackages.map(p => parseInt(p.price) || 0).filter(p => p > 0);
        if (prices.length > 0) {
            const minP = Math.min(...prices);
            const maxP = Math.max(...prices);
            if (minP === maxP) {
                displayPrice = minP.toLocaleString('en-IN');
                priceLabel = 'Starting from';
            } else {
                displayPrice = `${minP.toLocaleString('en-IN')} - ${maxP.toLocaleString('en-IN')}`;
                priceLabel = 'Price Range';
            }
        }
    }

    if (displayPrice === 'On Request') {
        if (vendor.min_price && vendor.max_price) {
            const min = parseInt(vendor.min_price).toLocaleString('en-IN');
            const max = parseInt(vendor.max_price).toLocaleString('en-IN');
            displayPrice = `${min} - ${max}`;
            priceLabel = 'Price Range';
        } else if (vendor.min_price) {
            displayPrice = parseInt(vendor.min_price).toLocaleString('en-IN');
        } else if (vendor.starting_price) {
            const parsed = parseInt(vendor.starting_price);
            if (!isNaN(parsed)) {
                displayPrice = parsed.toLocaleString('en-IN');
            }
        }
    }
    
    // --- LIVE DATABASE FETCH FOR OVERALL RATING ---
    const [displayRating, setDisplayRating] = useState('New');

    useEffect(() => {
        const fetchRating = async () => {
            // 1. If rating was passed manually, use it
            if (customRating) return setDisplayRating(customRating);
            
            // 2. If parent page passed the joined reviews, calculate it instantly
            if (vendor.reviews && Array.isArray(vendor.reviews) && vendor.reviews.length > 0) {
                const totalScore = vendor.reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
                return setDisplayRating((totalScore / vendor.reviews.length).toFixed(1));
            }

            // 3. BULLETPROOF FALLBACK: Fetch directly from the reviews table like reviews.js!
            if (vendor?.id) {
                const { data: reviewsData } = await supabase
                    .from('reviews')
                    .select('rating')
                    .eq('vendor_id', vendor.id);
                
                if (reviewsData && reviewsData.length > 0) {
                    const avg = (reviewsData.reduce((acc, r) => acc + r.rating, 0) / reviewsData.length).toFixed(1);
                    setDisplayRating(avg);
                }
            }
        };
        
        fetchRating();
    }, [vendor?.id, customRating, vendor.reviews]);

    // 5. PROGRAMMATIC ROUTING LOGIC
    const handleCardClick = (e) => {
        // Prevent navigation if the user is clicking the tooltip dot
        if (e.target.closest('.pkg-tooltip-wrapper')) {
            return;
        }

        // Build URL parameters safely
        const queryParams = new URLSearchParams();
        if (contextCategory) queryParams.append('category', contextCategory.toLowerCase());
        if (contextLocation) queryParams.append('location', contextLocation.toLowerCase());
        
        const queryString = queryParams.toString();
        const finalUrl = queryString ? `/vendor/${vendor.slug}?${queryString}` : `/vendor/${vendor.slug}`;
        
        router.push(finalUrl);
    };


    return (
        <div 
            className="card-link-wrapper" 
            onClick={handleCardClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') handleCardClick(e) }}
        >
            <div className="service-card group">
                
                {/* --- IMAGE CONTAINER --- */}
                <div className="image-container">
                    <img src={image} alt={vendor.name} loading="lazy" className="card-image" />
                    {/* <div className="floating-badge">{displayCategory}</div> */}
                </div>
                
                {/* --- CONTENT CONTAINER --- */}
                <div className="content-container">
                    <div className="header-info">
                        <div className="title-row">
                            <h3 className="vendor-name truncate-1-line" title={vendor.name}>{vendor.name}</h3>
                            <div className="rating-pill">
                                <Star size={12} fill="#d0300f" color="#d0300f" />
                                <span>{displayRating}</span>
                            </div>
                        </div>
                    </div>

                    {/* --- CATEGORY (Replaces Description, exactly same font/weight) --- */}
                    <p className="vendor-desc truncate-1-line" style={{ marginBottom: '6px' }}>
                        {displayCategory}
                    </p>

                    {/* --- LOCATION ROW (Visible, No Prefix, No Icon) --- */}
                    <div className="location-row" style={{ marginBottom: '16px' }}>
                        <span className="loc-value truncate">{displayLocation}</span>
                    </div>

                    {/* --- FOOTER / PRICING --- */}
                    <div className="card-footer">
                        <div className="price-block">
                            <div className="price-label-row">
                                <span className="price-label">{priceLabel}</span>
                                
                                {/* --- TOOLTIP --- */}
                                {categoryPackages.length > 0 && (
                                    <div 
                                        className="pkg-tooltip-wrapper"
                                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }} 
                                    >
                                        <div className="pkg-info-btn" role="button" aria-label="View Packages">
                                            <CircleDot size={12} strokeWidth={3} />
                                        </div>
                                        
                                        <div className="pkg-tooltip">
                                            <div className="pkg-tooltip-header">
                                                <span className="pkg-tooltip-title">{displayCategory} Packages</span>
                                            </div>
                                            <div className="pkg-tooltip-body">
                                                <ul className="pkg-tooltip-list">
                                                    {categoryPackages.map((p, idx) => (
                                                        <li key={p.id || idx} className="pkg-tooltip-item">
                                                            <div className="pkg-check-icon">
                                                                <Check size={12} strokeWidth={3} color="#d0300f" />
                                                            </div>
                                                            <span className="pkg-tooltip-name">{p.name || p.title || 'Package'}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="price-value">
                                <IndianRupee size={15} strokeWidth={2.5} className="rupee-icon" />
                                {displayPrice}
                            </div>
                        </div>
                        
                        <div className="view-details-btn">
                            Book Now 
                             {/* <ArrowRight size={14} strokeWidth={2.5} style={{ marginLeft: '6px' }} /> */}
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                /* ISOLATION & WRAPPER */
                .card-link-wrapper {
                    display: block;
                    text-decoration: none;
                    height: 100%;
                    color: inherit;
                    outline: none;
                    cursor: pointer; 
                }

                /* PREMIUM CARD CONTAINER */
                .service-card { 
                    background:rgb(255, 255, 255);
                    border: 1px solid #e2e8f0; 
                    border-radius: 4px;
                    padding: 12px; 
                    display: flex; 
                    flex-direction: column; 
                    transition: all 0.3s ease; 
                    height: 100%; 
                    box-sizing: border-box;
                    position: relative;
                }
                
                /* HOVER EFFECTS - CARD ONLY */
                .card-link-wrapper:hover .service-card { 
                    background: #ffffff;
                    box-shadow: 5px 10px 15px -3px rgba(79, 15, 3, 0.08);
                }
                
                /* IMAGE SECTION */
                .image-container { 
                    position: relative; 
                    height: 180px; 
                    width: 100%;
                    border-radius: 4px; 
                    overflow: hidden; 
                    background: #f1f5f9; 
                    margin-bottom: 16px;
                }
                
                .card-image { 
                    width: 100%; 
                    height: 100%; 
                    object-fit: cover; 
                    transition: transform 0.5s ease; 
                }
                
                /* HOVER EFFECTS - IMAGE ONLY */
                .image-container:hover .card-image { 
                    transform: scale(1.04); 
                }

                /* FLOATING CATEGORY BADGE */
                .floating-badge {
                    position: absolute;
                    bottom: 12px;
                    left: 12px;
                    background: rgba(255, 255, 255, 0.95);
                    color: #d0300f; 
                    padding: 6px 12px;
                    border-radius: 10px; 
                    font-size: 0.75rem;
                    font-weight: 700;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                    z-index: 2;
                }

                /* CONTENT SECTION */
                .content-container { 
                    display: flex; 
                    flex-direction: column; 
                    flex: 1;
                    padding: 0 4px; 
                }
                
                .title-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 12px;
                    margin-bottom: 8px;
                }

                .vendor-name { 
                    margin: 0; 
                    font-size: 1.1rem; 
                    font-weight: 600; 
                    color: #0f172a; 
                    line-height: 1.3; 
                    transition: color 0.2s ease;
                }
                .card-link-wrapper:hover .vendor-name {

                }
                
                .truncate-1-line {
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .rating-pill { 
                    display: flex; 
                    align-items: center; 
                    gap: 4px; 
                    background: #fff1f2; 
                    color: #d0300f; 
                    padding: 4px 8px; 
                    border-radius: 4px; 
                    font-weight: 600; 
                    font-size: 0.75rem; 
                    flex-shrink: 0;
                }

                /* LOCATION ROW */
                .location-row { 
                    display: flex; 
                    align-items: center; 
                    gap: 6px; 
                    color: #64748b;
                    margin-bottom: 10px;
                }
                .loc-icon { 
                    color: #d0300f; 
                    flex-shrink: 0; 
                }
                .loc-value { 
                    font-size: 0.85rem;
                    font-weight: 400;
                }
                .truncate { 
                    white-space: nowrap; 
                    overflow: hidden; 
                    text-overflow: ellipsis; 
                }

                /* DESCRIPTION */
                .vendor-desc {
                    margin: 0 0 16px 0;
                    font-size: 0.85rem;
                    color: #64748b;
                    line-height: 1.5;
                }

                .truncate-2-lines {
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                /* FOOTER / PRICING SECTION */
                .card-footer { 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    margin-top: auto;
                    padding-top: 16px;
                    border-top: 1px solid #e2e8f0;
                    transition: border-color 0.3s ease;
                }

                .price-block { 
                    display: flex; 
                    flex-direction: column; 
                    gap: 4px; 
                }
                .price-label-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .price-label { 
                    font-size: 0.75rem; 
                    color: #64748b; 
                    font-weight: 500; 
                }

                /* --- FLOATING TOOLTIP WRAPPER --- */
                .pkg-tooltip-wrapper {
                    position: relative;
                    display: flex;
                    align-items: center;
                    z-index: 10;
                }

                /* PURE CIRCLE ICON BUTTON WITH DOTS */
                .pkg-info-btn {
                    background: #fff1f2;
                    color: #475569;
                    border-radius: 50%; 
                    width: 14px; 
                    height: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                }
                .pkg-info-btn:hover {
                    background: #d0300f;
                    color: white;
                }

                /* BRAND COLORED MULTI-COLUMN POPOVER */
                .pkg-tooltip {
                    position: absolute;
                    bottom: calc(100% + 12px); 
                    left: 50%;
                    transform: translateX(-50%) translateY(8px);
                    width: max-content; 
                    max-width: 90vw; 
                    background: transparent;
                    border-radius: 0px; 
                    opacity: 0;
                    visibility: hidden;
                    pointer-events: none;

                    z-index: 100; 
                }

                .pkg-tooltip-wrapper:hover .pkg-tooltip {
                    opacity: 1;
                    visibility: visible;
                    transform: translateX(-50%) translateY(0);
                    pointer-events: auto;
                }

                /* Brand Header */
                .pkg-tooltip-header {
                    background: #d0300f; 
                    padding: 10px 16px;
                    border-top-left-radius: 4px;
                    border-top-right-radius: 4px;
                    border: 1px solid #d0300f;
                }
                .pkg-tooltip-title {
                    display: block;
                    font-size: 0.75rem;
                    text-transform: uppercase;
                    font-weight: 700;
                    color: #ffffff;
                    letter-spacing: 0.5px;
                    margin: 0;
                    text-align: center;
                }

                /* Body Setup */
                .pkg-tooltip-body {
                    background: #ffffff;
                    padding: 12px 16px;
                    border: 1px solid #fca5a5;
                    border-top: none;
                    border-bottom-left-radius: 4px;
                    border-bottom-right-radius: 4px;
                }

                /* GRID: 5 ITEMS PER COLUMN, AUTO ADD COLUMNS RIGHT */
                .pkg-tooltip-list {
                    list-style: none;
                    margin: 0;
                    padding: 0;
                    display: grid;
                    grid-template-rows: repeat(5, auto); 
                    grid-auto-flow: column; 
                    gap: 8px 24px; 
                }
                
                /* Compact List Item */
                .pkg-tooltip-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                /* Small Check Icon Box */
                .pkg-check-icon {
                    width: 20px;
                    height: 20px;
                    background: #fff1f2;
                    border-radius: 6px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }

                /* Compact Name */
                .pkg-tooltip-name {
                    font-size: 0.8rem;
                    font-weight: 500;
                    color: #0f172a;
                    white-space: nowrap; 
                }

                /* Directional Caret */
                .pkg-tooltip::after, .pkg-tooltip::before {
                    content: '';
                    position: absolute;
                    top: 100%;
                    left: 50%;
                    transform: translateX(-50%);
                    border-style: solid;
                }
                .pkg-tooltip::after {
                    border-width: 6px;
                    border-color: #ffffff transparent transparent transparent;
                    margin-top: -1px;
                    z-index: 2;
                }
                .pkg-tooltip::before {
                    border-width: 7px;
                    border-color: #fca5a5 transparent transparent transparent;
                    z-index: 1;
                }
                /* -------------------------- */

                .price-value { 
                    font-weight: 600; 
                    color: #111; 
                    font-size: 1rem; 
                    display: flex; 
                    align-items: center; 
                }
                .rupee-icon {
                    margin-right: 2px;
                    color: #d0300f; 
                }
                
                /* VIEW DETAILS RECTANGULAR BUTTON */
                .view-details-btn {
                    position: relative;
                    z-index: 2; 
                    font-size: 0.8rem;
                    font-weight: 700;
                    color: #ffffff;
                    background: #d0300f; 
                    padding: 8px 16px;
                    border-radius: 4px; 
                    display: flex;
                    align-items: center;
                }
                
                /* HOVER EFFECTS - BUTTON ONLY */
                .view-details-btn:hover {
                    background: #0f172a; 
                    color: #ffffff; 
                }
            `}</style>
        </div>
    );
}
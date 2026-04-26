import { useState, useEffect, useRef } from 'react'; // --- FIXED: ADDED useRef ---
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function AdBanner() {
    const [activeAds, setActiveAds] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const trackedAds = useRef(new Set()); // --- NEW: Remembers which ads have been viewed ---

    useEffect(() => {
        const fetchActiveAds = async () => {
            // Fetch APPROVED ads
            const { data } = await supabase
                .from('vendor_ads')
                .select('*, vendors(slug)')
                .eq('ad_type', 'HOMEPAGE_BANNER')
                .eq('status', 'APPROVED');

            if (data) {
                // Filter out expired ads mathematically via JavaScript
                const now = new Date();
                const validAds = data.filter(ad => {
                    if (!ad.approved_at) return false;
                    const approvedDate = new Date(ad.approved_at);
                    // Add duration_days to approved_at
                    const expirationDate = new Date(approvedDate.setDate(approvedDate.getDate() + ad.duration_days));
                    return now < expirationDate;
                });
                setActiveAds(validAds);
            }
        };
        fetchActiveAds();
    }, []);

    // Auto-rotate ads every 5 seconds (Resets if user manually swipes)
    useEffect(() => {
        if (activeAds.length <= 1) return;
        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % activeAds.length);
        }, 5000);
        return () => clearInterval(interval);
    }, [activeAds.length, currentIndex]); // --- FIXED: Adding currentIndex resets the timer on manual swipe ---

    // --- NEW: NATIVE MOBILE SWIPE LOGIC ---
    const touchStartX = useRef(0);
    const touchEndX = useRef(0);

    const handleTouchStart = (e) => { touchStartX.current = e.targetTouches[0].clientX; };
    const handleTouchMove = (e) => { touchEndX.current = e.targetTouches[0].clientX; };
    const handleTouchEnd = () => {
        if (!touchStartX.current || !touchEndX.current) return;
        const distance = touchStartX.current - touchEndX.current;
        
        if (distance > 50) {
            // Swiped Left (Next Ad)
            setCurrentIndex((prev) => (prev + 1) % activeAds.length);
        } else if (distance < -50) {
            // Swiped Right (Previous Ad)
            setCurrentIndex((prev) => (prev - 1 + activeAds.length) % activeAds.length);
        }
        
        // Reset touch coordinates
        touchStartX.current = 0; 
        touchEndX.current = 0;
    };

    // --- FIXED: SECURE GATEWAY TRACKING FOR IMPRESSIONS (VIEWS) ---
    useEffect(() => {
        if (activeAds.length > 0 && activeAds[currentIndex]) {
            const currentAdId = activeAds[currentIndex].id;

            // Only track if we haven't already seen this specific ad during this page load
            if (!trackedAds.current.has(currentAdId)) {
                
                fetch('/api/vendor-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        action: 'trackAdMetric', 
                        payload: { adId: currentAdId, metricType: 'views' } 
                    })
                }).catch(e => console.error("Tracking error", e));

                // Add to our Set so we never count it again until the user refreshes the page
                trackedAds.current.add(currentAdId);
            }
        }
    }, [currentIndex, activeAds]);

    // --- FIXED: SECURE GATEWAY TRACKING FOR CLICKS ---
    const handleAdClick = (adId) => {
        fetch('/api/vendor-gateway', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                action: 'trackAdMetric', 
                payload: { adId, metricType: 'clicks' } 
            })
        }).catch(e => console.error("Tracking error", e));
    };

    if (activeAds.length === 0) return null; // Don't render anything if no ads are running

    const currentAd = activeAds[currentIndex];

    return (
        <div className="container" style={{ marginTop: '30px', marginBottom: '20px' }}>
            
            {/* --- NEW: Outer wrapper to hold connected badge and banner --- */}
            <div className="ad-outer">
                <div className="sponsor-badge">Sponsored</div>
                
                <Link href={`/vendor/${currentAd.vendors?.slug}`} onClick={() => handleAdClick(currentAd.id)}>
                    <div className="banner-wrapper">
                        <img 
                            src={currentAd.image_url} 
                            alt="Sponsored Banner" 
                            style={{ 
                                objectPosition: currentAd.image_position || '50% 50%',
                                objectFit: 'cover',
                                width: '100%',
                                height: '100%',
                                position: 'absolute',
                                top: 0,
                                left: 0
                            }} 
                            className="banner-img"
                        />
                    </div>
                </Link>
            </div>

            

            <style jsx>{`
                .container { position: relative; max-width: 1200px; margin: 0 auto; padding: 1rem 1.5rem; }
                
                .ad-outer { 
                    position: relative; 
                    width: 100%; 
                    margin-top: 20px; /* Space for the badge sticking out */
                }

                .ad-outer { 
                    position: relative; 
                    width: 100%; 
                    margin-top: 25px; /* Space for the top badge */
                }

                .sponsor-badge {
                    position: absolute; 
                    bottom: 100%; /* Pushes it exactly above the banner */
                    left: 0;      /* --- NEW: Stretches all the way left --- */
                    right: 0;     /* --- NEW: Stretches all the way right --- */
                    text-align: center; /* --- NEW: Centers the text --- */
                    background: #d0300f; 
                    color: #ffffff; 
                    padding: 5px 14px;
                    border-radius: 4px 4px 0 0; /* Rounded top corners, flat bottom to connect */
                    font-size: 0.75rem; 
                    font-weight: 500; 
                    letter-spacing: 1px;
                    text-transform: uppercase;
                    z-index: 10;
                }

                .banner-wrapper {
                    width: 100%;
                    padding-bottom: 12.5%; /* 8:1 Aspect Ratio */
                    position: relative;
                    border-radius: 0 0 4px 4px; /* --- NEW: Flat top edge to merge seamlessly with the full-width badge --- */
                    overflow: hidden;
                    cursor: pointer;
                    background: #e2e8f0;
                }

                .banner-img {
                    position: absolute; top: 0; left: 0;
                    width: 100%; height: 100%;
                    object-fit: cover;
                    transition: transform 0.3s ease;
                }
                .banner-wrapper:hover .banner-img { transform: scale(1.0); }
                
                .dots { display: flex; justify-content: center; gap: 8px; margin-top: 12px; }
                .dot { width: 8px; height: 8px; border-radius: 50%; background: #cbd5e1; transition: 0.3s; }
                .dot.active { background: #0f172a; width: 24px; border-radius: 10px; }

                @media (max-width: 768px) {
    .container {
        padding: 0 1rem; /* Adjust outer container padding slightly for smaller screens */
    }

    .ad-outer {
        margin-top: 25px; /* Adjust spacing above banner for full-width badge */
    }

    .sponsor-badge {
        left: 0; /* Forces full width when paired with existing right: 0 */
        right: 0;
        text-align: center;
        border-radius: 2px 2px 0 0; /* Flatten corners for a clean, fully connected full-width connection to the image wrapper */
        font-size: 0.7rem; /* Adjust font size for mobile readability */
        padding: 1px 14px; /* Adjust padding for better look on mobile */
        font-size: 0.5rem;
    }

    .banner-wrapper {
        border-radius: 0 0 2px 2px; /* Completely flatten top edge of the image wrapper to meet the full-width badge seamlessly */
    }
}
            `}</style>
        </div>
    );
}
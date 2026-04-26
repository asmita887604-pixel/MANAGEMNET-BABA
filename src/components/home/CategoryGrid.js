import Link from 'next/link';
import { VENDOR_CATEGORIES } from '@/data/vendorConfig';

// --- ZERO-DEPENDENCY AUTO-PASTEL GENERATOR ---
// Generates a beautiful, consistent light palette color based on the category name
const generatePastelColor = (name) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    // HSL: Hue (0-360), Saturation (70%), Lightness (90% for that perfect light pastel look)
    const h = Math.abs(hash) % 360;
    return `hsl(${h}, 70%, 90%)`;
};

export default function CategoryGrid({ counts = {}, locationFilter = '', showAll = false }) {
    // Failsafe: Ensure VENDOR_CATEGORIES exists and is an array
    if (!VENDOR_CATEGORIES || !Array.isArray(VENDOR_CATEGORIES)) return null;

    // --- SORT BY MOST LISTED VENDORS (TOP TO BOTTOM) ---
    const sortedCategories = [...VENDOR_CATEGORIES].sort((a, b) => {
        if (!a || !b) return 0;
        const countA = counts[(a.label || '').toUpperCase()] || counts[(a.id || '').toUpperCase()] || 0;
        const countB = counts[(b.label || '').toUpperCase()] || counts[(b.id || '').toUpperCase()] || 0;
        return countB - countA; 
    });

    // --- LOGIC PRESERVED: Strictly show only top 6 cards unless showAll is passed ---
    const visibleCategories = showAll ? sortedCategories : sortedCategories.slice(0, 6);

    return (
        <div className="category-grid-wrapper">
            <div className="premium-categories-grid">
                {visibleCategories.map((cat, idx) => {
                    if (!cat) return null;
                    
                    const catId = cat.id || `category-${idx}`;
                    const catLabel = cat.label || cat.id || 'Category';
                    
                    const dbLabel = (cat.label || '').toUpperCase();
                    const dbId = (cat.id || '').toUpperCase();
                    const vendorCount = counts[dbLabel] || counts[dbId] || 0;
                    
                    // --- PATHS & COLORS ---
                    // Looks for cat.image in config, otherwise falls back to formatted name
                    const imagePath = cat.image ? `/images/categories/${cat.image}` : `/images/categories/${String(catId).toLowerCase().replace(/\s+/g, '-')}.webp`; 
                    
                    // --- FIXED: LOCAL FALLBACK IMAGE ---
                    const fallbackImage = '/images/static/mb-fallback.webp';

                    // Uses the color from your VendorConfig, OR automatically generates a light pastel one!
                    const cardBgColor = cat.bgColor || generatePastelColor(catLabel);

                    return (
                        <div key={catId} className="cat-premium-card" style={{ backgroundColor: cardBgColor }}>
                            
                            {/* Left Side: Text & Explore Button */}
                            <div className="cat-card-left">
                                <h3 className="cat-title">{catLabel}</h3>
                                <p className="listed-count">{vendorCount} vendors</p>
                                
                                <Link 
                                    href={`/services/${catId.toLowerCase()}${locationFilter ? `?location=${encodeURIComponent(locationFilter)}` : ''}`} 
                                    passHref 
                                    legacyBehavior
                                >
                                    <a className="cat-card-btn">
                                        Explore &rarr;
                                    </a>
                                </Link>
                            </div>
                            
                            {/* Right Side: Image with Big Curve */}
                            <div className="cat-card-right">
                                <div className="cat-curvy-frame">
                                    <img 
                                        src={imagePath} 
                                        alt={catLabel}
                                        onError={(e) => { e.target.src = fallbackImage; }}
                                        loading="lazy"
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <style jsx>{`
                .category-grid-wrapper { width: 100%; }

                .premium-categories-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 20px;
                    width: 100%;
                }

                .cat-premium-card {
                    border-radius: 4px;
                    display: flex;
                    align-items: center;
                    overflow: hidden;
                    transition: transform 0.2s ease, box-shadow 0.2s ease;
                    height: 160px; /* Matched to screenshot proportions */
                    border: 1px solid rgba(0,0,0,0.05);
                }
                .cat-premium-card:hover {
                }

                /* --- EXACT TEXT LAYOUT FROM SCREENSHOT --- */
                .cat-card-left {
                    flex: 1;
                    padding: 20px 24px;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                }
                .cat-title {
                    font-size: 1.4rem;
                    color: #0f172a;
                    margin: 0 0 8px 0;
                    font-weight: 700;
                    letter-spacing: -0.5px;
                }
                .listed-count {
                    color: #d0300f; /* Red vendor count */
                    font-size: 0.95rem;
                    font-weight: 700;
                    margin: 0 0 16px 0;
                }
                .cat-card-btn {
                    color: #475569; /* Grayish link */
                    font-weight: 700;
                    font-size: 1rem;
                    text-decoration: none;
                    transition: color 0.2s;
                    width: fit-content;
                }
                .cat-card-btn:hover { color: #d0300f; }

                /* --- BIG CURVED IMAGE RIGHT SIDE --- */
                .cat-card-right {
                    width: 45%;
                    height: 100%;
                    position: relative;
                }
                .cat-curvy-frame {
                    width: 100%;
                    height: 100%;
                }
                .cat-curvy-frame img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    border-radius: 120px 0 0 120px; /* Creates that deep sweeping curve */
                }

                /* RESPONSIVE */
                @media (max-width: 1024px) {
                    .premium-categories-grid { grid-template-columns: repeat(2, 1fr); }
                    .cat-premium-card { height: 140px; }
                }

                @media (max-width: 768px) {
                    .premium-categories-grid { grid-template-columns: 1fr; gap: 16px; }
                    .cat-premium-card { height: 130px; }
                    .cat-card-left { padding: 16px 20px; }
                    .cat-title { font-size: 1.25rem; margin-bottom: 4px; }
                    .listed-count { font-size: 0.9rem; margin-bottom: 12px; }
                    .cat-card-btn { font-size: 0.95rem; }
                    .cat-card-right { width: 45%; }
                    .cat-curvy-frame img { border-radius: 90px 0 0 90px; }
                }
            `}</style>
        </div>
    );
}
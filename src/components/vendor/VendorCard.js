import Image from 'next/image';
import Link from 'next/link';
import { MapPin, Star, Heart, Car, Home, Image as ImageIcon, Crown } from 'lucide-react';

export default function VendorCard({ data }) {
    const { 
        slug, name, location, image, rating, reviews, 
        price, priceUnit, capacity, parking, isPreferred, photosCount 
    } = data;

    // Brand Colors
    const BRAND_COLOR = '#d0300f'; 

    return (
        <div className="vendor-card">
            <Link href={`/vendor/${slug}`} className="card-link-wrapper">
                
                {/* --- Image Section --- */}
                <div className="image-container">
                    <Image 
                        src={image} 
                        alt={name} 
                        fill 
                        style={{ objectFit: 'cover' }}
                        className="card-img"
                        sizes="(max-width: 768px) 100vw, 400px"
                    />
                    
                    {/* "Most Preferred" Ribbon */}
                    {isPreferred && (
                        <div className="ribbon-preferred">
                            <Crown size={12} fill="currentColor" /> Most Preferred
                        </div>
                    )}
                    
                    {/* Shortlist Button */}
                    <button className="btn-shortlist" onClick={(e) => { e.preventDefault(); /* Add logic */ }}>
                        <Heart size={16} className="heart-icon" /> 
                        <span>Shortlist</span>
                    </button>

                    {/* Photos Count */}
                    <div className="badge-photos">
                        <ImageIcon size={12} /> {photosCount}+
                    </div>
                </div>

                {/* --- Content Section --- */}
                <div className="card-content">
                    
                    {/* Header Row: Name & Price */}
                    <div className="header-row">
                        <div className="name-block">
                            <h3 className="vendor-name">{name}</h3>
                            <div className="location">
                                {location}
                            </div>
                        </div>
                        <div className="price-block">
                            <span className="price">₹{price.toLocaleString()}</span>
                            <span className="unit">{priceUnit}</span>
                        </div>
                    </div>

                    {/* Rating Row */}
                    <div className="rating-row">
                        <span className="star-badge">
                            <Star size={10} fill="currentColor" /> {rating}
                        </span>
                        <span className="reviews">{reviews} Reviews</span>
                    </div>

                    {/* Amenities Pills */}
                    <div className="amenities-row">
                        {parking && (
                            <div className="pill">
                                <Car size={14} className="pill-icon"/> {parking}
                            </div>
                        )}
                        {capacity && (
                            <div className="pill">
                                <Home size={14} className="pill-icon"/> {capacity}
                            </div>
                        )}
                    </div>
                </div>
            </Link>

            {/* --- Footer Buttons (Fixed Layout) --- */}
            <div className="card-footer">
                <button className="btn-check">Check availability</button>
                
                {/* Force Link to behave like a standard anchor tag */}
                <Link href={`/vendor/${slug}`} legacyBehavior>
                    <a className="btn-contact-link">View contact</a>
                </Link>
            </div>

            <style jsx>{`
                .vendor-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    overflow: hidden;
                    transition: transform 0.2s, box-shadow 0.2s;
                    display: flex;
                    flex-direction: column;
                    height: 100%;
                }
                .vendor-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
                }

                .card-link-wrapper {
                    text-decoration: none; color: inherit; flex: 1; display: flex; flex-direction: column;
                }

                /* IMAGE AREA */
                .image-container {
                    position: relative;
                    width: 100%;
                    height: 240px;
                    background: #f1f5f9;
                }
                
                .ribbon-preferred {
                    position: absolute; top: 16px; left: 0;
                    background: #0f766e; /* Dark Teal */
                    color: white;
                    font-size: 0.75rem; font-weight: 600;
                    padding: 6px 12px 6px 10px;
                    border-top-right-radius: 4px;
                    border-bottom-right-radius: 4px;
                    display: flex; align-items: center; gap: 6px;
                    z-index: 10;
                }
                
                .btn-shortlist {
                    position: absolute; top: 16px; right: 16px;
                    background: white; border: none;
                    padding: 6px 12px; border-radius: 6px;
                    font-size: 0.8rem; font-weight: 600; color: #475569;
                    display: flex; align-items: center; gap: 6px; cursor: pointer;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
                    z-index: 10;
                }
                .heart-icon { color: inherit; }

                .badge-photos {
                    position: absolute; bottom: 12px; left: 12px;
                    background: rgba(0,0,0,0.6); color: white;
                    font-size: 0.75rem; padding: 4px 8px; border-radius: 4px;
                    display: flex; align-items: center; gap: 4px; backdrop-filter: blur(4px);
                    font-weight: 600;
                }

                /* CONTENT AREA */
                .card-content { padding: 1.25rem; flex: 1; }

                .header-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
                
                .name-block { flex: 1; padding-right: 10px; }
                .vendor-name { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin: 0 0 4px; line-height: 1.3; }
                .location { font-size: 0.9rem; color: #64748b; margin-top: 2px; }

                .price-block { text-align: right; min-width: 80px; }
                .price { display: block; font-size: 1.15rem; font-weight: 700; color: #0f172a; }
                .unit { font-size: 0.75rem; color: #64748b; font-weight: 500; }

                .rating-row { display: flex; align-items: center; gap: 10px; margin-bottom: 1.25rem; }
                .star-badge { 
                    background: #f59e0b; color: white; 
                    font-size: 0.75rem; font-weight: 700; padding: 2px 6px; 
                    border-radius: 4px; display: flex; align-items: center; gap: 3px;
                }
                .reviews { font-size: 0.85rem; color: #94a3b8; }

                .amenities-row { display: flex; gap: 10px; flex-wrap: wrap; }
                .pill {
                    display: flex; align-items: center; gap: 6px;
                    font-size: 0.8rem; color: #334155;
                    border: 1px solid #e2e8f0;
                    padding: 6px 10px; border-radius: 6px;
                    background: white; font-weight: 500;
                }
                .pill-icon { color: #64748b; }

                /* --- FOOTER LAYOUT (FLEXBOX) --- */
                .card-footer {
                    padding: 1rem 1.25rem;
                    border-top: 1px solid #f1f5f9;
                    display: flex; 
                    align-items: center; 
                    justify-content: space-between; /* Pushes items to edges */
                    gap: 1rem;
                }

                /* Left Button: Check Availability */
                .btn-check {
                    background: white; 
                    color: #0f172a;
                    border: 1px solid #cbd5e1;
                    padding: 10px 16px; 
                    border-radius: 8px;
                    font-size: 0.95rem; 
                    font-weight: 600; 
                    cursor: pointer;
                    transition: all 0.2s;
                    flex: 0 0 auto; /* Don't shrink/grow */
                }
                .btn-check:hover { background: #f8fafc; border-color: #94a3b8; }

                /* Right Link: View Contact (Plain Text) */
                .btn-contact-link {
                    color: #334155;
                    font-size: 1rem; 
                    font-weight: 500; 
                    text-decoration: none; 
                    cursor: pointer;
                    white-space: nowrap;
                    transition: color 0.2s;
                }
                .btn-contact-link:hover {
                    color: ${BRAND_COLOR};
                    text-decoration: underline;
                }
            `}</style>
        </div>
    );
}
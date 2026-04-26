import Image from 'next/image';
import { Star } from 'lucide-react';

export default function PackageCard({ title, price, rating, image, tags }) {
    return (
        <div className="pkg-card">
            <div className="pkg-img">
                <Image 
                    src={image} 
                    alt={title} 
                    fill 
                    style={{objectFit:'cover'}} 
                    sizes="(max-width: 768px) 100vw, 400px"
                />
                <span className="rating-tag">
                    <Star size={12} fill="currentColor" className="star-icon"/> {rating}
                </span>
            </div>
            
            <div className="pkg-content">
                <h3>{title}</h3>
                <div className="pkg-meta">
                    {tags.map((tag, i) => (
                        <span key={i}>
                            {tag} {i < tags.length - 1 && <span className="dot">•</span>}
                        </span>
                    ))}
                </div>
                <div className="pkg-footer">
                    <div className="price">Starting at <strong>{price}</strong></div>
                    <button className="btn-outline">View Details</button>
                </div>
            </div>

            <style jsx>{`
                .pkg-card { 
                    background: white; 
                    border-radius: 16px; 
                    overflow: hidden; 
                    border: 1px solid #e2e8f0; 
                    transition: 0.2s; 
                    display: flex; flex-direction: column;
                }
                .pkg-card:hover { box-shadow: 0 10px 30px rgba(0,0,0,0.08); transform: translateY(-2px); }
                
                .pkg-img { position: relative; height: 220px; background: #f1f5f9; }
                
                .rating-tag { 
                    position: absolute; top: 12px; right: 12px; 
                    background: white; padding: 4px 8px; 
                    border-radius: 20px; font-size: 0.8rem; font-weight: 700; 
                    display: flex; align-items: center; gap: 4px; color: #0f172a;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                }
                .star-icon { color: #eab308; }

                .pkg-content { padding: 1.5rem; flex: 1; display: flex; flex-direction: column; }
                
                h3 { font-size: 1.25rem; margin: 0 0 0.5rem; color: #0f172a; font-weight: 700; }
                
                .pkg-meta { font-size: 0.85rem; color: #64748b; font-weight: 500; margin-bottom: 1.5rem; }
                .dot { margin: 0 6px; color: #cbd5e1; }
                
                .pkg-footer { margin-top: auto; display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #f1f5f9; padding-top: 1.25rem; }
                
                .price { font-size: 0.95rem; color: #64748b; }
                .price strong { display: block; font-size: 1.2rem; color: #0f172a; }
                
                .btn-outline { 
                    background: transparent; border: 1px solid #cbd5e1; 
                    padding: 8px 16px; border-radius: 6px; 
                    cursor: pointer; font-size: 0.9rem; font-weight: 600; color: #475569;
                    transition: all 0.2s;
                }
                .btn-outline:hover { border-color: #0f172a; color: #0f172a; }
            `}</style>
        </div>
    );
}
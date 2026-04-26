import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Star, MapPin, Store } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function AlternativeVendors({ category, excludedVendorId }) {
    const router = useRouter();
    const [vendors, setVendors] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAlternatives = async () => {
            if (!category) {
                setLoading(false);
                return;
            }
            try {
                const { data, error } = await supabase
                    .from('vendors')
                    .select('id, name, location, rating, price_range, details')
                    .eq('category', category)
                    .neq('id', excludedVendorId) 
                    .limit(6);

                if (!error && data) {
                    setVendors(data);
                }
            } catch (err) {
                console.error("Error fetching alternatives", err);
            } finally {
                setLoading(false);
            }
        };
        fetchAlternatives();
    }, [category, excludedVendorId]);

    return (
        <div className="alt-container">
            {loading ? (
                /* --- PREMIUM SKELETON LOADING STATE --- */
                <div className="alt-vendors-grid">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="sk-card">
                            <div className="sk-img"></div>
                            <div className="sk-body">
                                <div className="sk-title"></div>
                                <div className="sk-subtitle"></div>
                                <div className="sk-footer-wrap">
                                    <div className="sk-price"></div>
                                    <div className="sk-btn"></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : vendors.length === 0 ? (
                /* --- EMPTY STATE --- */
                <div className="empty-state">
                    <Store size={40} className="empty-icon" />
                    <h3 className="empty-title">No Exact Matches Found</h3>
                    <p className="empty-desc">We couldn't find exact matches for "{category}" right now.</p>
                    <button className="explore-btn" onClick={() => router.push('/services')}>
                        Explore All Services
                    </button>
                </div>
            ) : (
                /* --- LOADED VENDORS STATE --- */
                <div className="alt-vendors-grid">
                    {vendors.map(v => (
                        <div key={v.id} className="alt-card" onClick={() => router.push(`/${v.name.toLowerCase().replace(/\s+/g, '-')}`)}>
                            <div className="img-wrapper">
                                <img 
                                    src={v.details?.images?.[0] || "https://images.unsplash.com/photo-1519167758481-83f550bb4904?auto=format&fit=crop&q=80&w=400"} 
                                    alt={v.name} 
                                    className="alt-img"
                                />
                                <div className="rating-badge">
                                    <Star size={14} fill="#eab308" color="#eab308"/> 
                                    <span>{v.rating || '4.5'}</span>
                                </div>
                            </div>

                            <div className="alt-body">
                                <h4 className="v-name" title={v.name}>{v.name}</h4>
                                <div className="location-row">
                                    <MapPin size={14} color="#d0300f" /> 
                                    <span className="loc-text">{v.location || 'Location upon request'}</span>
                                </div>
                                
                                <div className="alt-footer">
                                    <div className="price-col">
                                        <span className="price-lbl">Starting at</span>
                                        <strong className="price-val">{v.price_range || 'On Request'}</strong>
                                    </div>
                                    <button className="view-btn">
                                        View Profile
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <style jsx>{`
                .alt-container { 
                    width: 100%; 
                    font-family: 'Inter', system-ui, sans-serif;
                }
                
                .alt-vendors-grid { 
                    display: grid; 
                    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); 
                    gap: 20px; 
                }
                
                /* CARD STYLES */
                .alt-card { 
                    background: white; 
                    border: 1px solid #e2e8f0; 
                    border-radius: 12px; 
                    overflow: hidden; 
                    display: flex; 
                    flex-direction: column;
                    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.02); 
                    transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
                    cursor: pointer;
                }
                .alt-card:hover { 
                    border-color: #cbd5e1; 
                    box-shadow: 0 8px 20px rgba(15, 23, 42, 0.06); 
                    transform: translateY(-2px);
                }
                
                /* Image Area */
                .img-wrapper { 
                    position: relative; 
                    width: 100%; 
                    height: 180px; 
                    flex-shrink: 0;
                    background: #f8fafc;
                }
                .alt-img { 
                    width: 100%; 
                    height: 100%; 
                    object-fit: cover; 
                }
                .rating-badge { 
                    position: absolute; 
                    top: 12px; 
                    right: 12px; 
                    display: flex; 
                    align-items: center; 
                    gap: 6px; 
                    background: white; 
                    color: #0f172a; 
                    padding: 4px 10px; 
                    border-radius: 8px; 
                    font-size: 0.8rem; 
                    font-weight: 700;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.1); 
                }
                
                /* Body Area */
                .alt-body { 
                    padding: 20px; 
                    display: flex; 
                    flex-direction: column; 
                    flex: 1; 
                }
                .v-name { 
                    margin: 0 0 8px 0; 
                    font-size: 1.1rem; 
                    font-weight: 700; 
                    color: #0f172a; 
                    white-space: nowrap; 
                    overflow: hidden; 
                    text-overflow: ellipsis; 
                }
                .location-row { 
                    display: flex; 
                    align-items: center; 
                    gap: 6px; 
                    margin: 0 0 20px 0; 
                }
                .loc-text {
                    font-size: 0.85rem; 
                    color: #64748b; 
                    font-weight: 600;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                
                /* Footer / Action */
                .alt-footer { 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: flex-end; 
                    margin-top: auto; 
                    border-top: 1px solid #f1f5f9;
                    padding-top: 16px;
                }
                .price-col { 
                    display: flex; 
                    flex-direction: column; 
                    gap: 2px;
                }
                .price-lbl { 
                    font-size: 0.7rem; 
                    color: #64748b; 
                    font-weight: 700; 
                    text-transform: uppercase; 
                    letter-spacing: 0.5px;
                }
                .price-val { 
                    font-size: 1rem; 
                    font-weight: 700; 
                    color: #0f172a; 
                }
                
                .view-btn { 
                    background: #0f172a; 
                    color: white; 
                    border: none; 
                    padding: 10px 16px; 
                    border-radius: 8px; 
                    font-weight: 600; 
                    font-size: 0.85rem; 
                    cursor: pointer; 
                    transition: all 0.2s; 
                }
                .alt-card:hover .view-btn {
                    background: #d0300f;
                }

                /* EMPTY STATE */
                .empty-state { 
                    text-align: center; 
                    padding: 50px 20px; 
                    background: #f8fafc; 
                    border-radius: 12px; 
                    border: 1px dashed #cbd5e1; 
                }
                .empty-state :global(.empty-icon) { 
                    color: #94a3b8; 
                    margin-bottom: 16px; 
                }
                .empty-title { 
                    margin: 0 0 8px 0; 
                    font-size: 1.2rem; 
                    font-weight: 700; 
                    color: #0f172a; 
                }
                .empty-desc { 
                    margin: 0 0 24px 0;
                    color: #64748b; 
                    font-size: 0.95rem; 
                }
                .explore-btn { 
                    padding: 12px 24px; 
                    background: #d0300f; 
                    color: white; 
                    border-radius: 8px; 
                    border: none; 
                    cursor: pointer; 
                    font-weight: 700; 
                    font-size: 0.95rem; 
                    transition: 0.2s; 
                }
                .explore-btn:hover { 
                    background: #b91c1c; 
                }

                /* SKELETON LOADING */
                .sk-card { 
                    background: white; 
                    border-radius: 12px; 
                    border: 1px solid #e2e8f0; 
                    overflow: hidden; 
                }
                .sk-img { 
                    width: 100%; 
                    height: 180px; 
                    background: #e2e8f0; 
                    animation: pulse 1.5s infinite ease-in-out; 
                }
                .sk-body { 
                    padding: 20px; 
                }
                .sk-title { 
                    height: 18px; 
                    width: 70%; 
                    background: #e2e8f0; 
                    border-radius: 4px; 
                    margin-bottom: 12px; 
                    animation: pulse 1.5s infinite ease-in-out; 
                }
                .sk-subtitle { 
                    height: 14px; 
                    width: 40%; 
                    background: #f1f5f9; 
                    border-radius: 4px; 
                    margin-bottom: 24px; 
                    animation: pulse 1.5s infinite ease-in-out; 
                }
                .sk-footer-wrap {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-end;
                    border-top: 1px solid #f1f5f9;
                    padding-top: 16px;
                }
                .sk-price {
                    height: 16px; 
                    width: 60px; 
                    background: #f1f5f9; 
                    border-radius: 4px; 
                    animation: pulse 1.5s infinite ease-in-out; 
                }
                .sk-btn { 
                    height: 36px; 
                    width: 100px; 
                    background: #e2e8f0; 
                    border-radius: 8px; 
                    animation: pulse 1.5s infinite ease-in-out; 
                }
                
                @keyframes pulse { 
                    0% { opacity: 1; } 
                    50% { opacity: 0.5; } 
                    100% { opacity: 1; } 
                }

                /* MOBILE RESPONSIVENESS */
                @media (max-width: 768px) {
                    .alt-vendors-grid { 
                        grid-template-columns: 1fr; 
                        gap: 16px;
                    }
                    .img-wrapper { 
                        height: 160px; 
                    }
                    .alt-body { 
                        padding: 16px; 
                    }
                    .v-name { 
                        font-size: 1.05rem; 
                    }
                    .loc-text { 
                        font-size: 0.8rem; 
                    }
                    .price-val { 
                        font-size: 0.95rem; 
                    }
                    .view-btn { 
                        padding: 8px 14px; 
                        font-size: 0.8rem; 
                    }
                    .sk-img { 
                        height: 160px; 
                    }
                    .sk-body { 
                        padding: 16px; 
                    }
                }
            `}</style>
        </div>
    );
}
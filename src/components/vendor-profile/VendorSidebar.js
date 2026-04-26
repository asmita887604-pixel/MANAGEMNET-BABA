import Link from 'next/link';
import { MapPin, Building } from 'lucide-react';

export default function VendorSidebar({ similarVendors, contextLocation }) {
    
    if (!similarVendors || similarVendors.length === 0) {
        return (
            <div style={{ position: 'sticky', top: '20px' }}>
                <div className="similar-card">
                    <h3 className="section-title">You May Also Like</h3>
                    <p className="no-similar">No similar vendors found in this area yet.</p>
                </div>
                <style jsx>{`
                    .similar-card { background: white; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 15px rgba(0,0,0,0.03); }
                    .section-title { margin: 0 0 16px 0; font-size: 1.15rem; color: #0f172a; font-weight: 700; }
                    .no-similar { color: #64748b; font-size: 0.9rem; font-style: italic; margin: 0; }
                `}</style>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', position: 'sticky', top: '20px' }}>
            
            <div className="similar-card">
                <h3 className="section-title">You May Also Like</h3>
                
                <div className="similar-list">
                    {similarVendors.map((v, idx) => {
                        const image = v.details?.images?.[0] || 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=700&auto=format&fit=crop';
                        
                        // --- ENHANCED LOCATION LOGIC (Home vs Service Context) ---
                        const homeCity = v.details?.city || v.city;
                        const homeState = v.details?.state || v.state;
                        
                        let displayLocation = homeCity && homeState ? `${homeCity}, ${homeState}` : (homeCity || 'India');
                        let locationContextLabel = "Based in";
                        let LocationIcon = Building;

                        if (contextLocation) {
                            let rawPins = [];
                            if (Array.isArray(v.service_pincodes)) rawPins = v.service_pincodes;
                            else if (typeof v.service_pincodes === 'string') {
                                try { rawPins = JSON.parse(v.service_pincodes); } catch(e) {}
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

                        // --- PRICING LOGIC ---
                        let displayPrice = 'On Request';
                        if (v.min_price && v.max_price) {
                            displayPrice = `${parseInt(v.min_price).toLocaleString('en-IN')} - ${parseInt(v.max_price).toLocaleString('en-IN')}`;
                        } else if (v.min_price) {
                            displayPrice = parseInt(v.min_price).toLocaleString('en-IN');
                        } else if (v.starting_price) {
                            const parsed = parseInt(v.starting_price);
                            if (!isNaN(parsed)) displayPrice = parsed.toLocaleString('en-IN');
                        }

                        return (
                            <Link key={v.id || idx} href={`/vendor/${v.slug}`} className="sim-item">
                                <div className="sim-img-wrap">
                                    <img src={image} alt={v.name} loading="lazy" />
                                </div>
                                <div className="sim-info">
                                    <h4>{v.name}</h4>
                                    <div className="sim-loc">
                                        <LocationIcon size={12} style={{ flexShrink: 0 }} />
                                        <span className="truncate">{locationContextLabel}: {displayLocation}</span>
                                    </div>
                                    <div className="sim-price">₹{displayPrice}</div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* --- STRICT STRUCTURAL CSS --- */}
            <style jsx>{`
                .similar-card { background: white; padding: 24px; border-radius: 10px; border: 1px solid #e2e8f0; }
                .section-title { margin: 0 0 20px 0; font-size: 1.15rem; color: #0f172a; font-weight: 700; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; }
                
                .similar-list { display: flex; flex-direction: column; gap: 12px; }
                
                /* STRICT ROW LAYOUT */
                .similar-item { 
                    display: flex !important; 
                    flex-direction: row !important; 
                    gap: 14px !important; 
                    align-items: center !important; 
                    padding: 8px; 
                    border-radius: 8px; 
                    transition: 0.2s; 
                    background: transparent;
                }
                .similar-item:hover { background: #f8fafc; }
                
                /* LEFT: IMAGE WRAPPER */
                .sim-img-wrap { 
                    width: 72px !important; 
                    min-width: 72px !important; 
                    height: 72px !important; 
                    border-radius: 8px; 
                    overflow: hidden; 
                    flex-shrink: 0 !important; 
                    background: #f1f5f9; 
                }
                .sim-img-wrap img { 
                    width: 100% !important; 
                    height: 100% !important; 
                    object-fit: cover !important; 
                    display: block !important;
                }
                
                /* RIGHT: TEXT INFO */
                .sim-info { 
                    display: flex !important; 
                    flex-direction: column !important; 
                    gap: 4px !important; 
                    overflow: hidden !important; 
                    flex: 1 !important; 
                    min-width: 0 !important; /* Critical for text truncation in flexbox */
                }
                .sim-info h4 { 
                    margin: 0 !important; 
                    font-size: 0.95rem !important; 
                    color: #0f172a !important; 
                    font-weight: 700 !important; 
                    white-space: nowrap !important; 
                    overflow: hidden !important; 
                    text-overflow: ellipsis !important; 
                }
                
                .sim-loc { display: flex; align-items: center; gap: 4px; font-size: 0.8rem; color: #64748b; font-weight: 500; }
                .sim-price { font-size: 0.85rem; color: #d0300f; font-weight: 700; margin-top: 2px; }
            `}</style>
        </div>
    );
}
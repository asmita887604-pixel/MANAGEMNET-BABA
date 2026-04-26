import ServiceCard from './ServiceCard';

export default function SuggestedVendors({ vendors, categoryLabel, searchedLocation }) {
    // If there are absolutely no vendors in this category anywhere, don't show the section
    if (!vendors || vendors.length === 0) return null;

    // Limit to the top 6 suggestions to keep the UI clean
    const suggestions = vendors.slice(0, 6);

    return (
        <div className="suggested-vendors-section">
            <div className="suggested-header">
                <h3>{categoryLabel} vendors from other locations</h3>
                <p>
                    We couldn't find matches in {searchedLocation ? searchedLocation.charAt(0).toUpperCase() + searchedLocation.slice(1) : 'your selected location'}, 
                    but here are top vendors from other areas.
                </p>
            </div>
            
            <div className="cards-grid">
                {suggestions.map(vendor => (
                    <ServiceCard 
                        key={vendor.id} 
                        vendor={vendor} 
                        contextCategory={categoryLabel} 
                    />
                ))}
            </div>

            <style jsx>{`
                .suggested-vendors-section {
                    margin-top: 40px;
                    padding-top: 40px;
                    border-top: 1px dashed #cbd5e1;
                    width: 100%;
                    animation: fadeIn 0.5s ease-out;
                }
                .suggested-header {
                    margin-bottom: 24px;
                    text-align: left;
                }
                .suggested-header h3 {
                    margin: 0 0 8px 0;
                    color: #0f172a;
                    font-size: 1.5rem;
                    font-weight: 700;
                }
                .suggested-header p {
                    margin: 0;
                    color: #64748b;
                    font-size: 1.05rem;
                }
                
                /* --- FIXED: RESPONSIVE GRID FOR SUGGESTED CARDS --- */
                .cards-grid { 
                    display: grid; 
                    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); 
                    gap: 24px; 
                }

                @media (max-width: 768px) {
                    .cards-grid { 
                        grid-template-columns: 1fr; 
                    }

                    .suggested-header h3 {
                    font-size: 1.1rem;
                    font-weight: 700;
                }
                    .suggested-header p {
                    font-size: 0.9rem;
                }
                }

                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
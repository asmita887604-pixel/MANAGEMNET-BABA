export default function VendorGallery({ gallery, activeCategoryTab }) {
    if (!gallery || gallery.length === 0) return null;

    const filteredGallery = gallery.filter(img => {
        if (activeCategoryTab === 'All') return true;
        if (typeof img === 'string') return true;
        if (typeof img === 'object' && img.category) {
            return img.category.toUpperCase() === 'ALL' || img.category.toUpperCase() === activeCategoryTab.toUpperCase();
        }
        return true;
    });

    if (filteredGallery.length === 0) return null;

    return (
        <div className="content-card gallery-card section-card">
            <h3 style={{ margin: '0 0 16px 0', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                Portfolio Gallery 
                {activeCategoryTab !== 'All' && <span style={{ color: '#d0300f', fontSize: '1.1rem' }}>({activeCategoryTab})</span>}
            </h3>
            <div className="gallery-grid">
                {filteredGallery.map((img, idx) => {
                    const imgUrl = typeof img === 'object' ? img.url : img;
                    return (
                        <div key={idx} className="img-wrapper">
                            <img src={imgUrl} alt={`Gallery ${idx+1}`} loading="lazy" />
                        </div>
                    );
                })}
            </div>

            <style jsx>{`
                .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
                .img-wrapper { aspect-ratio: 1; border-radius: 8px; overflow: hidden; border: 1px solid #f1f5f9; cursor: pointer; transition: transform 0.2s; }
                .img-wrapper:hover { transform: scale(1.02); }
                .img-wrapper img { width: 100%; height: 100%; object-fit: cover; }
            `}</style>
        </div>
    );
}
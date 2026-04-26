import Head from 'next/head';
import { createClient } from '@supabase/supabase-js';
import { MapPin } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import CategoryGrid from '@/components/home/CategoryGrid';
import { VENDOR_CATEGORIES } from '../../data/vendorConfig';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default function ServicesPage({ sections, initialCounts }) {
    const router = useRouter();
    const [locationFilter, setLocationFilter] = useState('');

    // --- BULLETPROOF URL SYNC FOR LOCATION ---
    useEffect(() => {
        if (router.isReady && router.query.location) {
            setLocationFilter(router.query.location);
        }
    }, [router.isReady, router.query.location]);

    // --- ADVANCED MULTI-LOCATION FILTERING ---
    const displayedSections = sections.map(section => {
        const filteredVendors = section.vendors.filter(v => {
            if (!locationFilter) return true;
            const searchLoc = locationFilter.toLowerCase().trim();
            
            if (v.city && v.city.toLowerCase().includes(searchLoc)) return true;
            
            let rawPins = [];
            if (Array.isArray(v.service_pincodes)) rawPins = v.service_pincodes;
            else if (typeof v.service_pincodes === 'string') {
                try { rawPins = JSON.parse(v.service_pincodes); } catch(e) {}
            }

            if (rawPins.length > 0) {
                return rawPins.some(p => {
                    if (!p) return false;
                    const locString = typeof p === 'object' ? (p.city || p.district || p.code || p.state || '') : String(p);
                    return locString.toLowerCase().includes(searchLoc);
                });
            }
            return false;
        });
        return { ...section, vendors: filteredVendors };
    }).filter(section => section.vendors.length > 0);

    // --- DYNAMIC COUNTS FOR CATEGORY GRID ---
    // This accurately recalculates how many vendors are left in each category after location filtering
    const dynamicCounts = {};
    displayedSections.forEach(sec => {
        dynamicCounts[sec.id.toUpperCase()] = sec.vendors.length;
    });

    const activeCounts = locationFilter ? dynamicCounts : initialCounts;

    return (
        <div className="page-wrapper">
            <Head><title>Explore Services | Management Baba</title></Head>

            {/* HERO SEARCH SECTION - CLEAN UI WITHOUT PILLS */}
            <div className="hero-wrapper">
                <div className="hero-card">
                    <h1>
                        Find Your Perfect Vendor
                        {locationFilter && (
                            <span className="loc-text">
                                {' '}in {locationFilter.charAt(0).toUpperCase() + locationFilter.slice(1)}
                            </span>
                        )}
                    </h1>
                    <p>Search through thousands of verified professionals.</p>
                </div>
            </div>

            <div className="container">
                {/* --- PREMIUM LOCATION FILTER TOOLBAR --- */}
                <div className="filter-toolbar">
                    <div className="premium-bar">
                        <div className="input-group">
                            <MapPin size={22} className="input-icon left-icon" />
                            <input 
                                type="text" 
                                placeholder="Filter by City or District..." 
                                value={locationFilter}
                                onChange={(e) => setLocationFilter(e.target.value)}
                                className="loc-input"
                            />
                        </div>
                        {locationFilter && (
                            <button onClick={() => setLocationFilter('')} className="premium-btn">
                                Clear Filter
                            </button>
                        )}
                    </div>
                </div>

                {/* --- CATEGORY GRID SECTION --- */}
                {Object.keys(activeCounts).length > 0 ? (
                    <div className="category-section">
                        <div className="section-header">
                            <h2>{locationFilter ? 'Available Categories in your area' : 'Explore Popular Categories'}</h2>
                        </div>
                        {/* showAll={true} ensures the 6-card limit in the component is bypassed here! */}
                        <CategoryGrid counts={activeCounts} locationFilter={locationFilter} showAll={true} />
                    </div>
                ) : (
                    <div className="no-data">No verified services found at the moment in this location.</div>
                )}
            </div>

            <style jsx>{`
                .page-wrapper { background: #ffffff; min-height: 100vh; padding-bottom: 80px; font-family: 'Inter', sans-serif; }
                .container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }

                .hero-wrapper { padding: 60px 20px; background: white; border-bottom: 1px solid #e2e8f0; margin-bottom: 40px; }
                .hero-card { max-width: 900px; margin: 0 auto; text-align: center; }
                .hero-card h1 { font-size: 2.8rem; font-weight: 600; color: #0f172a; margin: 0 0 16px; letter-spacing: -0.5px; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; }
                .loc-text { color: #d0300f; font-weight: 600; }
                .hero-card p { font-size: 1.15rem; color: #64748b; margin: 0; }

                /* --- FILTER TOOLBAR CSS --- */
                .filter-toolbar { margin-bottom: 40px; display: flex; justify-content: flex-end; width: 100%; }
                
                .premium-bar {
                    display: flex; align-items: center; background: white;
                    border-radius: 10px; padding: 6px 6px 6px 16px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;
                    width: 100%; max-width: 450px; transition: all 0.3s ease;
                }

                .input-group {
                    position: relative; flex: 1; display: flex; align-items: center;
                    background: transparent; height: 48px; transition: all 0.2s; border-radius: 8px;
                }
                .input-group:hover, .input-group:focus-within { background: #ffffff; }

                .input-icon { position: absolute; top: 50%; transform: translateY(-50%); pointer-events: none; color: #64748b; z-index: 1; }
                .left-icon { left: 16px; }

                .loc-input {
                    width: 100%; height: 100%; padding: 0 16px 0 46px; 
                    border: none; background: transparent; font-size: 1rem;
                    color: #1e293b; outline: none; font-family: inherit; font-weight: 500; z-index: 2;
                }
                .loc-input::placeholder { color: #94a3b8; font-weight: 400; }

                .premium-btn {
                    color: white; background-color: #0f172a; border: none;
                    padding: 0 24px; border-radius: 8px; font-weight: 700; font-size: 0.95rem;
                    height: 48px; cursor: pointer; transition: all 0s ease; margin-left: 8px; white-space: nowrap;
                }
                .premium-btn:hover { background-color: #d0300f; }

                .category-section { margin-bottom: 50px; }
                .section-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 24px; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; }
                .section-header h2 { margin: 0; font-size: 1.6rem; font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 10px; }
                
                .no-data { font-size: 1.1rem; color: #94a3b8; text-align: center; padding: 60px 20px; background: white; border-radius: 16px; border: 1px dashed #cbd5e1; }

                @media (max-width: 768px) {
                    .hero-wrapper { padding: 40px 20px; }
                    .hero-card h1 { font-size: 1.8rem; font-weight: 600; }
                    .section-header h2 { font-size: 1.3rem; }
                    
                    .filter-toolbar { justify-content: center; margin-bottom: 24px; }
                    .premium-bar { flex-direction: row; padding: 6px 6px 6px 12px; border-radius: 10px; max-width: 100%; gap: 0; }
                    .input-group { height: 46px; }
                    .left-icon { left: 12px; }
                    .loc-input { font-size: 0.95rem; padding: 0 10px 0 40px; }
                    .premium-btn { width: auto; height: 46px; border-radius: 8px; margin-left: 8px; margin-top: 0; font-size: 0.9rem; padding: 0 16px; }
                }
            `}</style>
        </div>
    );
}

export async function getStaticProps() {
    try {
        // --- 100% EFFICIENT: Fetch ALL approved vendors exactly ONCE ---
        const { data: allVendors } = await supabase
            .from('vendors')
            .select('id, name, slug, city, category, min_price, max_price, starting_price, service_pincodes, details')
            .eq('status', 'approved')
            .order('created_at', { ascending: false });

        const vendors = allVendors || [];
        const sections = [];
        const initialCounts = {};

        // --- FIXED: USE ALL CONFIG CATEGORIES INSTEAD OF A HARDCODED LIST ---
        for (const cat of VENDOR_CATEGORIES) {
            
            // FIXED: Look for BOTH id and label since the database might save either
            const validMatchTerms = [cat.id.toUpperCase(), cat.label.toUpperCase()];

            const catVendors = vendors.filter(v => {
                // 1. STRICT FILTER: Must have at least one package
                const packages = v.details?.packages || [];
                if (packages.length === 0) return false;

                // 2. Parse category array safely
                let rawCats = [];
                if (Array.isArray(v.category)) rawCats = v.category;
                else if (typeof v.category === 'string') {
                    try { const parsed = JSON.parse(v.category); rawCats = Array.isArray(parsed) ? parsed : [parsed]; } 
                    catch(e) { rawCats = v.category.split(','); }
                }
                const cleanCats = rawCats.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim().toUpperCase());
                
                // 3. Check inactive status against BOTH id and label
                const inactiveCats = v.details?.inactive_categories || [];
                const isInactive = inactiveCats.map(c => String(c).trim().toUpperCase()).some(c => validMatchTerms.includes(c));

                // 4. Return true if vendor matches either the ID or the Label
                return cleanCats.some(c => validMatchTerms.includes(c)) && !isInactive;
            });

            // FIXED: Set counts using BOTH ID and Label to make CategoryGrid bulletproof
            initialCounts[cat.id.toUpperCase()] = catVendors.length;
            initialCounts[cat.label.toUpperCase()] = catVendors.length;

            if (catVendors.length > 0) {
                sections.push({
                    id: cat.id,
                    title: cat.label,
                    icon: cat.icon,
                    vendors: catVendors 
                });
            }
        }

        return {
            props: { sections, initialCounts },
            revalidate: 60 
        };
    } catch (error) {
        return { props: { sections: [], initialCounts: {} }, revalidate: 60 };
    }
}
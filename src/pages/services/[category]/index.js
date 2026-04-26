import { useRouter } from 'next/router';
import { createClient } from '@supabase/supabase-js';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Layers, MapPin } from 'lucide-react';
import ServiceCard from '../../../components/ServiceCard';
import SuggestedVendors from '../../../components/SuggestedVendors';
import { VENDOR_CATEGORIES } from '../../../data/vendorConfig'; // --- FIXED: IMPORT CONFIG FOR SERVER SIDE MATCHING ---

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

import { useState, useEffect } from 'react';

export default function CategoryPage({ vendors, category, initialLocation }) {
    const router = useRouter();
    const [locationFilter, setLocationFilter] = useState(initialLocation || '');

    // --- FIXED: BULLETPROOF URL SYNC ---
    // Automatically picks up the location from the URL instantly via SSR!
    useEffect(() => {
        if (initialLocation !== undefined) {
            setLocationFilter(initialLocation);
        }
    }, [initialLocation]);

    if (router.isFallback) return <div className="loading-state">Loading...</div>;

    // --- FIXED: RESOLVE EXACT CATEGORY LABEL FOR IMAGES & SLUG REDIRECTION ---
    const selectedCatConfig = VENDOR_CATEGORIES.find(c => c.id.toLowerCase() === category.toLowerCase());
    const resolvedCategoryLabel = selectedCatConfig ? selectedCatConfig.label : (category.charAt(0).toUpperCase() + category.slice(1));
    
    const displayCategory = resolvedCategoryLabel;

    // --- NEW: ADVANCED MULTI-LOCATION FILTERING ---
    const displayedVendors = vendors.filter(v => {
        if (!locationFilter) return true;
        const searchLoc = locationFilter.toLowerCase().trim();
        
        // 1. Check primary registration city
        if (v.city && v.city.toLowerCase().includes(searchLoc)) return true;
        
        // 2. Safely parse service_pincodes (handles both JSON string and native Array)
        let rawPins = [];
        if (Array.isArray(v.service_pincodes)) rawPins = v.service_pincodes;
        else if (typeof v.service_pincodes === 'string') {
            try { rawPins = JSON.parse(v.service_pincodes); } catch(e) {}
        }

        // 3. Check deep inside the verified locations
        if (rawPins.length > 0) {
            return rawPins.some(p => {
                if (!p) return false;
                const locString = typeof p === 'object' ? (p.city || p.district || p.code || p.state || '') : String(p);
                return locString.toLowerCase().includes(searchLoc);
            });
        }
        
        return false;
    });

    return (
        <div className="page-wrapper">
            <Head><title>{displayCategory} Services | Management Baba</title></Head>

            <div className="container">
                {/* HEADER CARD */}
                {/* --- FIXED: PREMIUM HEADER CARD WITH DYNAMIC LOCATION --- */}
                <div className="header-card">
                    {/* FIXED: Changed to button to prevent <a> tag layout breaking */}
                    <button onClick={() => router.push('/services')} className="back-btn">
                        <ArrowLeft size={18} /> All Categories
                    </button>
                    <div className="header-content">
                        <div className="title-row">
                            <div className="icon-wrapper">
                                <Layers className="icon text-orange" size={26} />
                            </div>
                            <h1>
                                {displayCategory} Vendors 
                                {initialLocation && (
                                    <span className="loc-text">
                                        {' '}in {initialLocation.charAt(0).toUpperCase() + initialLocation.slice(1)}
                                    </span>
                                )}
                            </h1>
                        </div>
                        {/* FIXED: Dynamic Count */}
                        <span className="count-badge">{displayedVendors.length} Vendors Available</span>
                    </div>
                </div>

                {/* --- FIXED: PREMIUM LOCATION FILTER TOOLBAR (HERO STYLE) --- */}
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

                {/* CONTENT GRID */}
                <div className="content-area">
                    {displayedVendors.length > 0 ? (
                        <div className="cards-grid">
                            {displayedVendors.map(vendor => (
                                <ServiceCard 
                                    key={vendor.id} 
                                    vendor={vendor} 
                                    contextCategory={resolvedCategoryLabel} 
                                    contextLocation={locationFilter} 
                                />
                            ))}
                        </div>
                    ) : (
                        <>
                            <div className="no-data">
                                <MapPin size={40} color="#cbd5e1" style={{ marginBottom: '16px' }}/>
                                <h3>No vendor available</h3>
                                <p>We couldn't find any professionals for {displayCategory}{locationFilter ? ` in ${locationFilter.charAt(0).toUpperCase() + locationFilter.slice(1)}` : ''}.</p>
                            </div>

                            {/* --- NEW: SUGGESTED VENDORS (IGNORES LOCATION FILTER) --- */}
                            <SuggestedVendors 
                                vendors={vendors} 
                                categoryLabel={displayCategory} 
                                searchedLocation={locationFilter} 
                            />
                        </>
                    )}
                </div>
            </div>

            <style jsx>{`
                .page-wrapper {background: #ffffff; min-height: 100vh; padding: 40px 0; font-family: 'Inter', sans-serif; }
                .container { max-width: 1400px; margin: 0 auto; padding: 0 24px; background: #ffffff }

                /* --- FIXED: PREMIUM HEADER CARD UI --- */
                .header-card { 
                    background: white; 
                    border-radius: 10px; 
                    padding: 32px; 
                    /* box-shadow: 0 10px 40px rgba(0,0,0,0.04);  */
                    margin-bottom: 30px; 
                    border: 0px solid #e2e8f0; 
                }
                .back-btn { 
                    display: inline-flex; align-items: center; gap: 8px; 
                    color: #64748b; text-decoration: none; font-weight: 700; font-size: 0.95rem; 
                    margin-bottom: 24px; transition: all 0.2s ease; 
                    background: white; padding: 10px 20px; border-radius: 4px; border: 1px solid #e2e8f0;
                    box-shadow: 0 4px 10px rgba(0,0,0,0.02);
                    cursor: pointer;
                }
                .back-btn:hover { 
                    color: #0f172a; border-color: #cbd5e1; transform: translateX(0px); 
                    ; 
                }
                
                .header-content { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px; }
                .title-row { display: flex; align-items: center; gap: 16px; }
                
                .icon-wrapper { 
                    background: #fff5f5; padding: 12px; border-radius: 4px; 
                    display: flex; align-items: center; justify-content: center; 
                }
                .text-orange { color: #d0300f; }
                
                .title-row h1 { 
                    margin: 0; font-size: 2.2rem; font-weight: 600; color: #0f172a; 
                    letter-spacing: -0.5px; text-transform: capitalize; 
                    display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
                }
                .loc-text { color: #d0300f; font-weight: 600; }

                @media (max-width: 768px) {
                    .header-card { padding: 24px; border-radius: 10px; }
                    .title-row h1 { font-size: 1.6rem; font-weight: 600; }
                    .icon-wrapper { padding: 10px; border-radius: 10px; }
                }

                .count-badge { background: #fef2f2; color: #dc2626; padding: 6px 14px; border-radius: 4px; font-size: 0.8rem; font-weight: 700; border: 1px solid #fecdd3; display: inline-flex; align-items: center; justify-content: center; height: fit-content; }

                /* --- FIXED: PREMIUM FILTER TOOLBAR CSS (10PX BOX STYLE) --- */
                .filter-toolbar { margin-bottom: 40px; display: flex; justify-content: flex-end; width: 100%; }
                
                .premium-bar {
                    display: flex;
                    align-items: center;
                    background: white;
                    border-radius: 10px; /* FIXED: 10px Box Model */
                    padding: 6px 6px 6px 16px;
                    border: 1px solid #e2e8f0;
                    width: 100%;
                    max-width: 450px;
                    transition: all 0.3s ease;
                }

                .input-group {
                    position: relative;
                    flex: 1;
                    display: flex;
                    align-items: center;
                    background: transparent;
                    height: 48px;
                    transition: all 0.2s;
                    border-radius: 8px;
                }
                .input-group:hover, .input-group:focus-within {
                    background: #f8fafc;
                }

                .input-icon {
                    position: absolute;
                    top: 50%;
                    transform: translateY(-50%);
                    pointer-events: none;
                    color: #64748b;
                    z-index: 1;
                }
                .left-icon { left: 16px; }

                .loc-input {
                    width: 100%;
                    height: 100%;
                    padding: 0 16px 0 46px; 
                    border: none;
                    background: transparent;
                    font-size: 1rem;
                    color: #1e293b;
                    outline: none;
                    font-family: inherit;
                    font-weight: 500;
                    z-index: 2;
                }
                .loc-input::placeholder { color: #94a3b8; font-weight: 400; }

                .premium-btn {
                    color: white;
                    background-color: #0f172a; 
                    border: none;
                    padding: 0 24px;
                    border-radius: 8px; /* Slightly smaller than 10px so it perfectly nests inside */
                    font-weight: 700;
                    font-size: 0.95rem;
                    height: 48px;
                    cursor: pointer;

                    margin-left: 8px;
                    white-space: nowrap;
                }
                .premium-btn:hover { background-color: #d0300f; transform: scale(1); }

                @media (max-width: 768px) {
                    .filter-toolbar { justify-content: center; margin-bottom: 24px; }
                    
                    /* FIXED: Forced to stay Inline (Horizontal) on Mobile */
                    .premium-bar {
                        flex-direction: row;
                        padding: 6px 6px 6px 12px;
                        border-radius: 10px;
                        max-width: 100%;
                        gap: 0;
                    }
                    
                    .input-group { 
                        height: 46px;
                    }
                    .left-icon { left: 12px; }
                    .loc-input {
                        font-size: 0.95rem;
                        padding: 0 10px 0 40px;
                    }

                    .premium-btn { 
                        width: auto; 
                        height: 46px;
                        border-radius: 8px;
                        margin-left: 8px;
                        margin-top: 0;
                        font-size: 0.9rem;
                        padding: 0 16px;
                    }
                }

                .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 4fr)); gap: 24px; }
                
                .no-data { text-align: center; padding: 40px 20px; background: white; border-radius: 10px; border: 1px dashed #cbd5e1; display: flex; flex-direction: column; align-items: center; }
                .no-data h3 { margin: 0 0 8px 0; color: #334155; font-size: 1.4rem; font-weight: 700; }
                .no-data p { margin: 0; color: #94a3b8; font-size: 1rem; }

                .loading-state { padding: 100px; text-align: center; font-size: 1.2rem; color: #64748b; font-weight: 600; }

                @media (max-width: 768px) {
                    .page-wrapper { padding: 20px 0; }
                    .header-card { padding: 24px; border-radius: 10px; }
                    .title-row h1 { 
                    margin: 0; font-size: 1.4rem; font-weight: 600;
                }
                    .premium-bar {
                    border-radius: 4px; /* FIXED: 10px Box Model */
                }
                    .premium-btn {
                    border-radius: 4px;
                    }
                    .input-group {
                    border-radius: 4px;
                }

                    .title-row h1 { font-size: 1.6rem; }
                    .cards-grid { grid-template-columns: 1fr; }
                    .no-data { text-align: center; padding: 20px 20px; background: white; border-radius: 4px; border: 1px dashed #cbd5e1; display: flex; flex-direction: column; align-items: center; }
                    .no-data h3 { font-size: 1rem; font-weight: 700; }
                .no-data p { font-size: 0.9rem; max-width: 300px }

                }
            `}</style>
        </div>
    );
}

export async function getServerSideProps({ params, query }) {
    const category = params.category; 
    const initialLocation = query.location || ''; // Extract location right from the Hero URL!
    
    // --- 100% EFFICIENT: Fetch ALL approved vendors for evaluation ---
    const { data: allVendors } = await supabase
        .from('vendors')
        .select('id, name, slug, city, category, min_price, max_price, starting_price, service_pincodes, details')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

    const vendors = allVendors || [];

    // --- FIXED: CROSS-MATCH ID AND LABEL ---
    const urlCat = category.toUpperCase();
    const selectedCatConfig = VENDOR_CATEGORIES.find(c => c.id.toUpperCase() === urlCat);
    const validMatchTerms = selectedCatConfig 
        ? [selectedCatConfig.id.toUpperCase(), selectedCatConfig.label.toUpperCase()]
        : [urlCat];

    // --- DYNAMIC MULTI-CATEGORY PARSER ---
    const filteredVendors = vendors.filter(v => {
        // --- NEW: STRICT FILTER RULE (MUST HAVE AT LEAST ONE PACKAGE) ---
        // This ensures empty profiles aren't shown on the category listing page
        const packages = v.details?.packages || [];
        if (packages.length === 0) return false;

        let rawCats = [];
        if (Array.isArray(v.category)) rawCats = v.category;
        else if (typeof v.category === 'string') {
            try { const parsed = JSON.parse(v.category); rawCats = Array.isArray(parsed) ? parsed : [parsed]; } 
            catch(e) { rawCats = v.category.split(','); }
        }
        const cleanCats = rawCats.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim().toUpperCase());
        
        // Exclude if the vendor manually marked this category as inactive
        const inactiveCats = v.details?.inactive_categories || [];
        const isInactive = inactiveCats.map(c => String(c).trim().toUpperCase()).some(c => validMatchTerms.includes(c));

        return cleanCats.some(c => validMatchTerms.includes(c)) && !isInactive;
    });

    return {
        props: {
            vendors: filteredVendors,
            category,
            initialLocation
        }
    };
}
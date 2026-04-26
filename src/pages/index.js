import Head from 'next/head';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, ChevronRight as ArrowIcon } from 'lucide-react';
import { createClient } from '@supabase/supabase-js'; // --- NEW: DATABASE CLIENT ---

// Components
import Hero from '../components/home/Hero';
import AdBanner from '../components/home/AdBanner';
import CategoryGrid from '../components/home/CategoryGrid';
import PackageCard from '../components/common/PackageCard';
import AppDownloadCard from '../components/home/AppDownloadCard';
import WhyChooseUs from '@/components/home/WhyChooseUs';

export default function HomePage({ categoryCounts = {} }) { // --- FIXED: RECEIVES LIVE DATA ---
    const BRAND_COLOR = '#d0300f';

    return (
        <div className="page-wrapper">
            <Head>
                <title>Management Baba | India's Largest Wedding Planner</title>
                <meta name="viewport" content="width=device-width, initial-scale=1" />
            </Head>



            <main>
                <Hero />
                <AdBanner />
                

                {/* --- 1. CATEGORY SECTION (Dynamic Grid) --- */}
                <section className="category-section">
                    <div className="container">
                        <div className="section-header">
                            <div>
                                <h2>Vendor Categories</h2>
                                
                            </div>
                            <Link href="/services" passHref legacyBehavior>
                                <a className="view-all-link">
                                    View All Categories <ChevronRight size={18} />
                                </a>
                            </Link>
                        </div>
                        
                        {/* --- NEW: Dynamic Category Grid --- */}
                        <CategoryGrid counts={categoryCounts} />
                    </div>
                </section>
                <AppDownloadCard/>
                <WhyChooseUs/>
            </main>


            <style jsx global>{`
                body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff; color: #1e293b; }
                * { box-sizing: border-box; }
            `}</style>

            <style jsx>{`
                .container { max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; }
                .section-pad { padding: 4rem 0; }
                .bg-light { background: #fafafa; border-top: 1px solid #e2e8f0; }

                .category-section { padding: 3rem 0; background: #ffffff; }

                /* --- Premium Headers --- */
                .section-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-end;
                    margin-bottom: 24px;
                    border-bottom: 2px solid #f1f5f9;
                    padding-bottom: 16px;
                }
                h2 { font-size: 1.8rem; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; letter-spacing: -0.5px; }
                .section-sub { color: #64748b; margin: 0; font-size: 1.05rem; }
                
                .view-all-link { 
                    display: flex; align-items: center; gap: 4px; 
                    color: #d0300f; text-decoration: none; font-weight: 700; 
                    font-size: 1rem; transition: transform 0.2s, color 0.2s;
                }
                .view-all-link:hover { color: #b91c1c; }

                /* --- MOBILE RESPONSIVE --- */
                @media (max-width: 768px) {
                    .category-section { padding: 2rem 0; }
                    .section-header { align-items: flex-start; flex-direction: column; gap: 12px; border-bottom: none; padding-bottom: 0; margin-bottom: 20px; }
                    h2 { font-size: 1.6rem; }
                    .section-sub { font-size: 0.95rem; }
                }
            `}</style>
        </div>
    );
}

// --- FIXED: SECURE SERVER-SIDE DATA FETCHING (INDUSTRY STANDARD) ---
export async function getStaticProps() {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    // 1. Fetch only Approved Vendors
    const { data: vendors } = await supabase
        .from('vendors')
        .select('category, details')
        .eq('status', 'approved');

    const categoryCounts = {};

    if (vendors) {
        vendors.forEach(v => {
            // 2. Strict Filter: Vendor MUST have at least one package listed
            const packages = v.details?.packages || [];
            if (packages.length === 0) return;

            // 3. Safely parse category string/array
            let rawCats = [];
            if (Array.isArray(v.category)) rawCats = v.category;
            else if (typeof v.category === 'string') {
                try { const parsed = JSON.parse(v.category); rawCats = Array.isArray(parsed) ? parsed : [parsed]; }
                catch(e) { rawCats = v.category.split(','); }
            }
            
            const cleanCats = rawCats.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim().toUpperCase());
            const inactiveCats = (v.details?.inactive_categories || []).map(c => String(c).toUpperCase());

            // 4. Count the active categories safely
            cleanCats.forEach(c => {
                if (!inactiveCats.includes(c)) {
                    categoryCounts[c] = (categoryCounts[c] || 0) + 1;
                }
            });
        });
    }

    return {
        props: { categoryCounts },
        revalidate: 60 // Rebuilds the live counts in the background every 60 seconds!
    };
}
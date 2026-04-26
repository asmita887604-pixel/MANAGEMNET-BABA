// pages/search.js
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import ServiceCard from '../components/ServiceCard'; // Adjust path if your ServiceCard is elsewhere

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function SearchPage() {
    const router = useRouter();
    const { q } = router.query;
    const [vendors, setVendors] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!router.isReady) return;
        
        const fetchResults = async () => {
            setLoading(true);
            try {
                let query = supabase
                    .from('vendors')
                    // Fetching all necessary fields for the ServiceCard
                    .select('id, name, slug, city, state, category, min_price, max_price, starting_price, service_pincodes, details, rating, average_rating')
                    .eq('status', 'approved');

                // 1. Ask Supabase to find matches
                if (q) {
                    const queryLower = q.toLowerCase();
                    const queryWords = queryLower.split(' ').filter(w => w !== 'in' && w !== 'for' && w !== 'and' && w.trim() !== '');
                    
                    queryWords.forEach(word => {
                        query = query.or(`name.ilike.%${word}%,category.ilike.%${word}%,city.ilike.%${word}%,state.ilike.%${word}%`);
                    });
                }

                const { data, error } = await query;
                if (error) throw error;
                
                let finalData = data || [];

                // 2. Strict Javascript filtering to ensure ALL typed words are found
                if (q) {
                    const queryLower = q.toLowerCase();
                    const queryWords = queryLower.split(' ').filter(w => w !== 'in' && w !== 'for' && w !== 'and' && w.trim() !== '');
                    
                    finalData = finalData.filter(v => {
                        const searchableText = `${v.name || ''} ${v.city || ''} ${v.state || ''} ${typeof v.category === 'string' ? v.category : JSON.stringify(v.category)}`.toLowerCase();
                        return queryWords.every(word => searchableText.includes(word));
                    });
                }

                // 3. Strict rule: MUST HAVE AT LEAST ONE PACKAGE
                finalData = finalData.filter(v => {
                    const packages = v.details?.packages || [];
                    return packages.length > 0;
                });

                setVendors(finalData);
            } catch (err) {
                console.error("Search error:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchResults();
    }, [router.isReady, q]);

    return (
        <div className="page-wrapper">
            <Head>
                <title>Search Results for "{q}" | Management Baba</title>
            </Head>
            
            <div className="search-header">
                <div className="container">
                    <h1>Search Results</h1>
                    <p>Showing results for <strong>"{q}"</strong></p>
                </div>
            </div>

            <div className="container">
                {loading ? (
                    <div className="loading">Searching for the best vendors...</div>
                ) : vendors.length > 0 ? (
                    <div className="results-grid">
                        {vendors.map(vendor => (
                            <ServiceCard key={vendor.id} vendor={vendor} />
                        ))}
                    </div>
                ) : (
                    <div className="no-results">
                        <h3>No exact matches found for "{q}"</h3>
                        <p>Try searching for a different category or city.</p>
                    </div>
                )}
            </div>

            <style jsx>{`
                .page-wrapper { min-height: 100vh; background: #f8fafc; padding-bottom: 80px; font-family: 'Inter', sans-serif; }
                .container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
                .search-header { background: white; padding: 40px 0; border-bottom: 1px solid #e2e8f0; margin-bottom: 40px; }
                .search-header h1 { margin: 0 0 8px 0; font-size: 2rem; color: #0f172a; font-weight: 700; }
                .search-header p { margin: 0; color: #64748b; font-size: 1.1rem; }
                .loading { text-align: center; padding: 60px; color: #64748b; font-size: 1.2rem; }
                .results-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 24px; }
                .no-results { text-align: center; padding: 60px 20px; background: white; border-radius: 12px; border: 1px dashed #cbd5e1; margin-top: 20px; }
                .no-results h3 { color: #0f172a; margin: 0 0 8px 0; font-size: 1.5rem; font-weight: 700; }
                .no-results p { color: #64748b; margin: 0; }
                @media (max-width: 768px) {
                    .search-header { padding: 30px 0; }
                    .search-header h1 { font-size: 1.5rem; }
                    .results-grid { grid-template-columns: 1fr; }
                }
            `}</style>
        </div>
    );
}
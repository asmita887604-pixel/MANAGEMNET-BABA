import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { ChevronDown, X } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function SearchModal({ isOpen, onClose }) {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [searchType, setSearchType] = useState('Vendors'); // 'Vendors' or 'Services'
    const [showTypeDropdown, setShowTypeDropdown] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const searchInputRef = useRef(null);

    // --- 100% BULLETPROOF SEARCH SUGGESTION LOGIC ---
    useEffect(() => {
        const fetchSearchResults = async () => {
            if (!searchQuery.trim() || searchQuery.length < 2) {
                setSearchResults([]);
                return;
            }
            setIsSearching(true);
            try {
                // 1. Clean and split query (e.g. "Catering in Lucknow" -> ["catering", "lucknow"])
                const words = searchQuery.toLowerCase().split(' ').filter(w => w !== 'in' && w !== 'for' && w !== 'and' && w !== 'at' && w.trim() !== '');
                
                if (words.length === 0) {
                    setSearchResults([]);
                    setIsSearching(false);
                    return;
                }

                // 2. Build ONE massive OR string for Supabase to catch ANY potential match
                let orConditions = [];
                words.forEach(word => {
                    const safeWord = word.endsWith('s') && word.length > 3 ? word.slice(0, -1) : word;
                    orConditions.push(`name.ilike.%${safeWord}%`);
                    orConditions.push(`category.ilike.%${safeWord}%`);
                    orConditions.push(`city.ilike.%${safeWord}%`);
                    orConditions.push(`state.ilike.%${safeWord}%`);
                });
                const orString = orConditions.join(',');

                // 3. Fetch a broad batch from Supabase
                const { data, error } = await supabase
                    .from('vendors')
                    .select('id, name, slug, category, city, state, service_pincodes, details')
                    .eq('status', 'approved')
                    .or(orString)
                    .limit(50); // Fetch up to 50 broadly matching records
                
                if (!error && data) {
                    // 4. STRICT JS FILTERING: Ensure EVERY typed word is found SOMEWHERE in the vendor profile
                    const exactMatches = data.filter(v => {
                        const searchableText = `${v.name || ''} ${v.city || ''} ${v.state || ''} ${typeof v.category === 'string' ? v.category : JSON.stringify(v.category)}`.toLowerCase();
                        
                        return words.every(word => {
                            const safeWord = word.endsWith('s') && word.length > 3 ? word.slice(0, -1) : word;
                            return searchableText.includes(safeWord);
                        });
                    });

                    // 5. Strict Rule: Must have at least one package to be visible
                    const activeMatches = exactMatches.filter(v => {
                        const packages = v.details?.packages || [];
                        return packages.length > 0;
                    });

                    setSearchResults(activeMatches.slice(0, 6)); // Display top 6 matches
                }
            } catch (e) { 
                console.error(e); 
            } finally { 
                setIsSearching(false); 
            }
        };

        const delayDebounceFn = setTimeout(() => { fetchSearchResults(); }, 300);
        return () => clearTimeout(delayDebounceFn);
    }, [searchQuery]); // Removed searchType dependency to make the search truly "Smart"

    // Auto-focus input when modal opens
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            setTimeout(() => searchInputRef.current.focus(), 100);
        }
    }, [isOpen]);

    const handleSuggestionClick = (slug) => {
        onClose();
        router.push(`/vendor/${slug}`);
    };

    const handleSeeAllResults = () => {
        onClose();
        router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    };

    const popularSearches = ["Photographers", "Makeup", "Jewellery", "Wedding plans", "Invitation cards", "Wedding ideas", "Decorations"];

    if (!isOpen) return null;

    return (
        <div className="search-modal-overlay" onClick={onClose}>
            <div className="search-modal-content" onClick={(e) => e.stopPropagation()}>
                <button className="close-modal-btn" onClick={onClose}>
                    <X size={24} />
                </button>
                
                <div className="search-modal-header">
                    <h2>Planning an event now made easy</h2>
                </div>

                <div className="search-input-wrapper">
                    <div className="search-type-selector" onClick={() => setShowTypeDropdown(!showTypeDropdown)}>
                        <span>{searchType}</span>
                        <ChevronDown size={16} />
                        {showTypeDropdown && (
                            <div className="type-dropdown">
                                <div onClick={(e) => { e.stopPropagation(); setSearchType('Vendors'); setShowTypeDropdown(false); }}>Vendors</div>
                                <div onClick={(e) => { e.stopPropagation(); setSearchType('Services'); setShowTypeDropdown(false); }}>Services</div>
                            </div>
                        )}
                    </div>
                    <div className="search-divider"></div>
                    <input 
                        ref={searchInputRef}
                        type="text" 
                        placeholder="Search for vendors, Ideas, Inspirations" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && searchQuery.trim()) {
                                handleSeeAllResults();
                            }
                        }}
                    />
                    
                    {/* --- SUGGESTIONS DROPDOWN --- */}
                    {searchQuery.length >= 2 && (
                        <div className="search-suggestions">
                            {isSearching ? (
                                <div className="suggestion-item text-muted">Searching...</div>
                            ) : searchResults.length > 0 ? (
                                <>
                                    {searchResults.map(res => {
                                        // --- EXACT LOCATION LOGIC MATCHING SERVICECARD.JS ---
                                        const homeCity = res.details?.city || res.city;
                                        const homeState = res.details?.state || res.state;
                                        let displayLocation = homeCity && homeState ? `${homeCity}, ${homeState}` : (homeCity || 'India');

                                        // Service Area Matching
                                        let rawPins = [];
                                        if (Array.isArray(res.service_pincodes)) rawPins = res.service_pincodes;
                                        else if (typeof res.service_pincodes === 'string') {
                                            try { rawPins = JSON.parse(res.service_pincodes); } catch(e) {}
                                        }
                                        
                                        if (rawPins.length > 0 && searchQuery) {
                                            const searchWords = searchQuery.toLowerCase().split(' ');
                                            const matchedPin = rawPins.find(p => {
                                                const locStr = typeof p === 'object' ? (p.city || p.district || p.code || '') : String(p);
                                                return searchWords.some(w => w.length > 2 && locStr.toLowerCase().includes(w));
                                            });
                                            
                                            if (matchedPin) {
                                                const pinCity = typeof matchedPin === 'object' ? (matchedPin.city || matchedPin.district || matchedPin.code) : String(matchedPin);
                                                if (pinCity) displayLocation = pinCity;
                                            }
                                        }

                                        // --- EXACT CATEGORY LOGIC MATCHING SERVICECARD.JS ---
                                        let displayCategory = 'Vendor';
                                        if (Array.isArray(res.category)) displayCategory = String(res.category[0]).replace(/[\[\]"'}{]/g, '').trim();
                                        else if (typeof res.category === 'string') {
                                            try { displayCategory = Array.isArray(JSON.parse(res.category)) ? String(JSON.parse(res.category)[0]).replace(/[\[\]"'}{]/g, '').trim() : res.category; } 
                                            catch(e) { displayCategory = res.category.split(',')[0].replace(/[\[\]"'}{]/g, '').trim(); }
                                        }

                                        return (
                                            <div key={res.id} className="suggestion-item" onClick={() => handleSuggestionClick(res.slug)}>
                                                <div className="sugg-name">{res.name}</div>
                                                <div className="sugg-meta">
                                                    {displayCategory} • {displayLocation}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div 
                                        className="suggestion-item" 
                                        style={{ textAlign: 'center', fontWeight: '700', color: '#d0300f', borderTop: '1px solid #e2e8f0', background: '#fff1f2' }}
                                        onClick={handleSeeAllResults}
                                    >
                                        See all results for "{searchQuery}"
                                    </div>
                                </>
                            ) : (
                                <div className="suggestion-item text-muted">No results found</div>
                            )}
                        </div>
                    )}
                </div>

                <div className="popular-searches-section">
                    <h3>Popular searches</h3>
                    <div className="popular-pills">
                        {popularSearches.map(term => (
                            <button 
                                key={term} 
                                className="popular-pill"
                                onClick={() => {
                                    setSearchType('Services');
                                    setSearchQuery(term);
                                }}
                            >
                                {term}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <style jsx>{`
                .search-modal-overlay {
                    position: fixed; inset: 0; background: rgba(255,255,255,0.98); z-index: 10000;
                    display: flex; flex-direction: column; align-items: center; padding-top: 10vh;
                    animation: fadeIn 0.2s ease-out; overflow-y: auto;
                }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                
                .search-modal-content { width: 100%; max-width: 800px; padding: 0 24px; position: relative; }
                
                .close-modal-btn {
                    position: absolute; top: -60px; right: 24px; background: #f1f5f9; border: none;
                    width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center;
                    justify-content: center; cursor: pointer; color: #0f172a; transition: 0.2s;
                }
                .close-modal-btn:hover { background: #e2e8f0; }
                
                .search-modal-header { text-align: center; margin-bottom: 30px; }
                .search-modal-header h2 { font-size: 2rem; font-weight: 700; color: #0f172a; margin: 0; letter-spacing: -0.5px; }
                
                .search-input-wrapper {
                    display: flex; align-items: center; background: white; border: 1px solid #cbd5e1;
                    border-radius: 8px; height: 60px; padding: 0 8px; position: relative;
                    box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05);
                }
                
                .search-type-selector {
                    display: flex; align-items: center; gap: 8px; padding: 0 16px; background: #f8fafc;
                    height: 44px; border-radius: 6px; font-weight: 600; color: #0f172a; cursor: pointer;
                    position: relative; user-select: none; transition: 0.2s;
                }
                .search-type-selector:hover { background: #f1f5f9; }
                
                .type-dropdown {
                    position: absolute; top: 110%; left: 0; background: white; border: 1px solid #e2e8f0;
                    border-radius: 6px; box-shadow: 0 4px 10px rgba(0,0,0,0.1); width: 120px; z-index: 10;
                    overflow: hidden;
                }
                .type-dropdown div { padding: 10px 16px; transition: 0.2s; font-size: 0.95rem; cursor: pointer;}
                .type-dropdown div:hover { background: #f8fafc; color: #d0300f; }
                
                .search-divider { width: 1px; height: 30px; background: #e2e8f0; margin: 0 16px; }
                
                .search-input-wrapper input {
                    flex: 1; height: 100%; border: none; outline: none; font-size: 1.1rem;
                    color: #0f172a; background: transparent; padding-right: 16px;
                }
                .search-input-wrapper input::placeholder { color: #94a3b8; }
                
                .search-suggestions {
                    position: absolute; top: 110%; left: 0; right: 0; background: white;
                    border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);
                    overflow: hidden; z-index: 10; max-height: 300px; overflow-y: auto;
                }
                .suggestion-item { padding: 12px 20px; border-bottom: 1px solid #f1f5f9; cursor: pointer; transition: 0.2s; }
                .suggestion-item:last-child { border-bottom: none; }
                .suggestion-item:hover { background: #f8fafc; }
                .sugg-name { font-weight: 600; color: #0f172a; font-size: 1rem; margin-bottom: 4px; }
                .sugg-meta { font-size: 0.8rem; color: #64748b; font-weight: 500; }
                .text-muted { color: #94a3b8; font-style: italic; }
                
                .popular-searches-section { margin-top: 40px; }
                .popular-searches-section h3 { font-size: 1.2rem; font-weight: 700; color: #0f172a; margin: 0 0 20px; }
                .popular-pills { display: flex; flex-wrap: wrap; gap: 12px; }
                .popular-pill {
                    background: white; border: 1px solid #e2e8f0; padding: 10px 20px; border-radius: 30px;
                    font-size: 0.95rem; font-weight: 500; color: #0f172a; cursor: pointer; transition: 0.2s;
                }
                .popular-pill:hover { border-color: #cbd5e1; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
                
                @media (max-width: 768px) {
                    .search-modal-overlay { padding-top: 20px; }
                    .close-modal-btn { top: 10px; right: 16px; background: transparent; }
                    .search-modal-header { margin-top: 40px; margin-bottom: 20px; }
                    .search-modal-header h2 { font-size: 1.5rem; }
                    .search-input-wrapper { flex-direction: column; height: auto; padding: 8px; border-radius: 12px; }
                    .search-type-selector { width: 100%; justify-content: space-between; margin-bottom: 8px; }
                    .type-dropdown { width: 100%; }
                    .search-divider { display: none; }
                    .search-input-wrapper input { height: 50px; width: 100%; padding: 0 8px; border-top: 1px solid #f1f5f9; }
                    .search-suggestions { top: 105%; }
                    .popular-searches-section { margin-top: 30px; }
                }
            `}</style>
        </div>
    );
}
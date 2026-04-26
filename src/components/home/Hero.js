import Image from 'next/image';
import { Search, MapPin, ChevronDown, X } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { createClient } from '@supabase/supabase-js';
import { VENDOR_CATEGORIES } from '../../data/vendorConfig';
import locationData from '../../data/states-and-districts.json'; // --- FIXED: IMPORT DISTRICTS ---

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Hero() {
    const router = useRouter();
    const [vendorType, setVendorType] = useState('');
    const [city, setCity] = useState('');
    const [availableCities, setAvailableCities] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    // --- NEW: DROPDOWN & SEARCH STATES ---
    const [showCityDropdown, setShowCityDropdown] = useState(false);
    const [showVendorDropdown, setShowVendorDropdown] = useState(false);
    const [citySearchTerm, setCitySearchTerm] = useState('');
    const [vendorSearchTerm, setVendorSearchTerm] = useState('');

    // --- FIXED: AUTO-CLOSE ON CLICK OUTSIDE ---
    const searchBarRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchBarRef.current && !searchBarRef.current.contains(event.target)) {
                setShowCityDropdown(false);
                setShowVendorDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, []);

    // --- FILTERED LISTS ---
    const filteredCities = availableCities.filter(c => 
        String(c).toLowerCase().includes(citySearchTerm.toLowerCase())
    ).slice(0, 100);

    const filteredVendors = VENDOR_CATEGORIES.filter(v => 
        v.label.toLowerCase().includes(vendorSearchTerm.toLowerCase())
    );

    // --- FIXED: LOAD ALL DISTRICTS GLOBALLY FOR SEARCHABLE DROPDOWN ---
    useEffect(() => {
        try {
            // Flatten all districts from the JSON and sort them alphabetically
            const allDistricts = locationData.states.flatMap(s => s.districts).sort();
            setAvailableCities(allDistricts);
        } catch (e) {
            console.error("Failed to load locations");
        }
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        setIsSearching(true); // --- TRIGGER LOADING ANIMATION ---
        
        if (vendorType) {
            // FIXED: Next.js standard query object routing ensures perfect URL encoding and matching
            router.push({
                pathname: '/services/[category]',
                query: { 
                    category: vendorType.toLowerCase(),
                    ...(city ? { location: city } : {})
                }
            });
        } else if (city) {
            router.push({
                pathname: '/services',
                query: { location: city }
            });
        } else {
            router.push('/services');
        }
    };

    const BRAND_COLOR_PRIMARY = '#d0300f';

    return (
        <section className="hero">
            {/* Background Image */}
            <div className="hero-bg">
                <Image 
                    src="/wedding-hero.png" 
                    alt="Indian Wedding Couple" 
                    fill 
                    priority
                    style={{objectFit: 'cover', objectPosition: 'center center'}} 
                />
                {/* <div className="hero-overlay"></div> */}
            </div>
            
            <div className="container hero-container">
                {/* Search Box */}
                <div className="search-box">
                    <h1 className="hero-title">
                        India's Largest <span style={{color: BRAND_COLOR_PRIMARY}}>Event Management</span> Platform
                    </h1>
                    <p className="hero-subtitle">
                        Book best vendors such as photographers, makeup artists, Mandap, Caterers etc.
                    </p>

                    {/* Search Form Inputs */}
                    <div className="search-form premium-bar" ref={searchBarRef}>
                        
                        {/* --- 1. VENDOR SEARCH --- */}
                        <div className="input-group" onClick={() => setShowVendorDropdown(true)}>
                            <Search className="input-icon left-icon" size={22} />
                            <input 
                                type="text"
                                placeholder="Search for vendors..."
                                className="hero-select hero-input-field"
                                value={vendorType ? VENDOR_CATEGORIES.find(v => v.id === vendorType)?.label : vendorSearchTerm}
                                onChange={(e) => {
                                    setVendorSearchTerm(e.target.value);
                                    if (!e.target.value) setVendorType('');
                                }}
                                readOnly={typeof window !== 'undefined' && window.innerWidth <= 768}
                            />
                            <ChevronDown className="input-icon right-icon dropdown-arrow" size={20} />

                            {showVendorDropdown && (
                                <div className="custom-dropdown-overlay" onClick={(e) => { e.stopPropagation(); setShowVendorDropdown(false); }}>
                                    <div className="dropdown-list-container" onClick={e => e.stopPropagation()}>
                                        <div className="mobile-popup-header">
                                            <span>Select Vendor Category</span>
                                            <button onClick={() => setShowVendorDropdown(false)}><X size={20}/></button>
                                        </div>
                                        <div className="search-box-mobile">
                                            <input 
                                                type="text" 
                                                placeholder="Filter categories..." 
                                                value={vendorSearchTerm}
                                                onChange={(e) => setVendorSearchTerm(e.target.value)}
                                                autoFocus
                                            />
                                        </div>
                                        <div className="dropdown-scroll-area">
                                            {filteredVendors.map(cat => (
                                                <div key={cat.id} className="dropdown-item" onClick={() => {
                                                    setVendorType(cat.id);
                                                    setVendorSearchTerm('');
                                                    setShowVendorDropdown(false);
                                                }}>
                                                    <span className="item-icon">{cat.icon}</span>
                                                    <span className="item-label">{cat.label}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="premium-divider"></div>

                        {/* --- 2. CITY SEARCH --- */}
                        <div className="input-group" onClick={() => setShowCityDropdown(true)}>
                            <MapPin className="input-icon left-icon" size={22} />
                            <input 
                                type="text"
                                placeholder="Search City / District..."
                                className="hero-select hero-input-field"
                                value={city || citySearchTerm}
                                onChange={(e) => {
                                    setCitySearchTerm(e.target.value);
                                    if (!e.target.value) setCity('');
                                }}
                                readOnly={typeof window !== 'undefined' && window.innerWidth <= 768}
                            />
                            <ChevronDown className="input-icon right-icon dropdown-arrow" size={20} />

                            {showCityDropdown && (
                                <div className="custom-dropdown-overlay" onClick={(e) => { e.stopPropagation(); setShowCityDropdown(false); }}>
                                    <div className="dropdown-list-container" onClick={e => e.stopPropagation()}>
                                        <div className="mobile-popup-header">
                                            <span>Select Location</span>
                                            <button onClick={() => setShowCityDropdown(false)}><X size={20}/></button>
                                        </div>
                                        <div className="search-box-mobile">
                                            <input 
                                                type="text" 
                                                placeholder="Type city or district..." 
                                                value={citySearchTerm}
                                                onChange={(e) => setCitySearchTerm(e.target.value)}
                                                autoFocus
                                            />
                                        </div>
                                        <div className="dropdown-scroll-area">
                                            {filteredCities.map((loc, idx) => (
                                                <div key={idx} className="dropdown-item" onClick={() => {
                                                    setCity(loc);
                                                    setCitySearchTerm('');
                                                    setShowCityDropdown(false);
                                                }}>
                                                    <MapPin size={14} style={{opacity: 0.5}} />
                                                    <span className="item-label">{loc}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 3. Search Button */}
                        <button className="search-btn premium-btn" onClick={handleSearch} style={{backgroundColor: BRAND_COLOR_PRIMARY}} disabled={isSearching}>
                            {isSearching ? <span className="loading-dots">Find vendors</span> : 'Find vendors'}
                        </button>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .hero { 
                    position: relative; 
                    height: 740px; 
                    display: flex; 
                    /* Align content to bottom */
                    align-items: flex-end; 
                    justify-content: center; 
                    /* overflow: hidden;  <-- REMOVED TO ALLOW DROPDOWN TO OVERLAP THE SCREEN */
                    padding-bottom: 7rem; /* Bottom padding for desktop */
                    z-index: 40; /* Ensures the dropdown sits above the next page section */
                }
                .hero-bg { 
                    position: absolute; 
                    inset: 0; 
                    z-index: 0; 
                    overflow: hidden; /* Moved here to safely contain the background image */
                    border-bottom-left-radius: 0px; /* Optional: smooth edge if desired */
                    border-bottom-right-radius: 0px;
                }
                .hero-overlay {
                    position: absolute; inset: 0;
                    background: linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.6));
                }
                
                .container { 
                    max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; 
                    position: relative; z-index: 10; width: 100%;
                }
                .hero-container { display: flex; justify-content: center; }

                /* --- Search Box --- */
                .search-box {
                    background: white;
                    padding: 2.5rem; 
                    border-radius: 10px;

                    text-align: center;
                    max-width: 950px;
                    width: 100%;
                }

                .hero-title { 
                    font-size: 2.5rem; 
                    font-weight: 800; 
                    color: #1e293b; 
                    margin: 0 0 0.75rem; 
                    line-height: 1.2;
                }
                .hero-subtitle { 
                    font-size: 1.05rem; 
                    color: #64748b; 
                    margin: 0 auto 2rem; 
                    max-width: 700px;
                }

                /* --- PREMIUM SEARCH FORM ROW --- */
                .premium-bar {
                    display: flex;
                    align-items: center;
                    background: white;
                    border-radius: 50px;
                    padding: 8px 8px 8px 20px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.08);
                    border: 1px solid #e2e8f0;
                    gap: 0;
                }

                .input-group {
                    position: relative;
                    flex: 1;
                    display: flex;
                    align-items: center;
                    background: transparent;
                    height: 56px;
                    transition: all 0.2s;
                    border-radius: 40px;
                }
                .input-group:hover, .input-group:focus-within {
                    background: #f8fafc;
                }
                
                .disabled-group {
                    cursor: not-allowed;
                    opacity: 0.6;
                }
                .disabled-group:hover { background: transparent; }

                .premium-divider {
                    width: 1px;
                    height: 36px;
                    background-color: #e2e8f0;
                    margin: 0 10px;
                }

                /* Dropdown Styling */
                .hero-select {
                    width: 100%;
                    height: 100%;
                    padding: 0 45px 0 54px; 
                    border: none;
                    background: transparent;
                    font-size: 1.05rem;
                    color: #1e293b;
                    outline: none;
                    appearance: none;
                    cursor: pointer;
                    font-family: inherit;
                    font-weight: 500;
                    white-space: nowrap;
                    text-overflow: ellipsis;
                    position: relative;
                    z-index: 2;
                }
                .disabled-group .hero-select { cursor: not-allowed; color: #94a3b8; }

                /* Icon Positioning */
                .input-icon {
                    position: absolute;
                    top: 50%;
                    transform: translateY(-50%);
                    pointer-events: none;
                    color: #64748b;
                    z-index: 1;
                }
                .left-icon { left: 18px; }
                .right-icon { right: 18px; }

                /* --- DESKTOP & MOBILE DROPDOWN BEHAVIOR --- */
                .hero-input-field {
                    cursor: pointer !important;
                }
                .custom-dropdown-overlay {
                    position: absolute;
                    bottom: calc(100% + 8px); /* --- FIXED: OPENS UPWARDS INTO THE HERO SPACE --- */
                    left: 0;
                    width: 100%;
                    z-index: 1000;
                    text-align: left;
                }
                .dropdown-list-container {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 0px;
                    box-shadow: 0 -10px 25px -5px rgba(0,0,0,0.1); /* --- FIXED: SHADOW FLIPPED FOR UPWARD MENU --- */
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                }
                .dropdown-scroll-area {
                    max-height: 300px;
                    overflow-y: auto;
                    scrollbar-width: none;
                }
                .dropdown-scroll-area::-webkit-scrollbar { display: none; }
                
                .dropdown-item {
                    padding: 8px 16px; /* --- FIXED: Reduced vertical padding for a tighter list --- */
                    display: flex;
                    align-items: center;
                    gap: 10px; /* --- FIXED: Brought icons and text closer together --- */
                    cursor: pointer;
                    transition: background 0.2s;
                    border-bottom: 1px solid #f8fafc;
                    color: #1e293b;
                    min-height: 40px; /* --- FIXED: Consistent, compact row height --- */
                }
                .dropdown-item:hover { background: #f1f5f9; }
                .item-icon { font-size: 1.05rem; display: flex; align-items: center; } /* --- FIXED: Scaled down icon to match text --- */
                .item-label { font-size: 0.9rem; font-weight: 600; color: #334155; } /* --- FIXED: Text sized to match the input fields better --- */

                .mobile-popup-header, .search-box-mobile { display: none; }

                /* --- MOBILE RESPONSIVE POPUP (BOTTOM SHEET) --- */
                @media (max-width: 768px) {
                    .custom-dropdown-overlay {
                        position: fixed;
                        inset: 0;
                        background: rgba(15, 23, 42, 0.4);
                        backdrop-filter: blur(4px);
                        display: flex;
                        align-items: flex-end;
                        padding: 0;
                        top: 0; /* Reset top for fixed */
                    }
                    .dropdown-list-container {
                        width: 100%;
                        border-radius: 20px 20px 0 0;
                        max-height: 85vh;
                        animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                    }
                    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }

                    .mobile-popup-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        padding: 16px 20px;
                        border-bottom: 1px solid #f1f5f9;
                        font-weight: 700;
                        color: #0f172a;
                    }
                    .mobile-popup-header button { background: none; border: none; color: #64748b; cursor: pointer; padding: 4px; }

                    .search-box-mobile {
                        display: block;
                        padding: 12px 20px;
                        background: #f8fafc;
                    }
                    .search-box-mobile input {
                        width: 100%;
                        padding: 12px 16px;
                        border: 1px solid #cbd5e1;
                        border-radius: 10px;
                        font-size: 1rem;
                        font-weight: 600;
                        outline: none;
                    }
                    
                    .dropdown-scroll-area {
                        max-height: calc(85vh - 140px);
                        /* --- FIXED: ADDED 90px PADDING TO CLEAR THE BOTTOM MOBILE NAVBAR --- */
                        padding-bottom: calc(env(safe-area-inset-bottom, 20px) + 90px); 
                    }
                    .dropdown-item {
                        padding: 16px 20px;
                        font-size: 1.05rem;
                    }
                }

                /* Premium Search Button */
                .premium-btn {
                    color: white;
                    border: none;
                    padding: 0 40px;
                    border-radius: 40px;
                    font-weight: 700;
                    font-size: 1.05rem;
                    height: 56px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    white-space: nowrap;
                    margin-left: 10px;
                }
                .premium-btn:hover { filter: brightness(1.1); transform: scale(1); }
                .premium-btn:disabled { opacity: 0.8; cursor: wait; transform: none; }

                /* Loading Dots Animation */
                .loading-dots::after {
                    content: ' .';
                    animation: dots 1.5s steps(4, end) infinite;
                }
                @keyframes dots {
                    0%, 20% { color: rgba(0,0,0,0); text-shadow: .25em 0 0 rgba(0,0,0,0), .5em 0 0 rgba(0,0,0,0); }
                    40% { color: white; text-shadow: .25em 0 0 rgba(0,0,0,0), .5em 0 0 rgba(0,0,0,0); }
                    60% { text-shadow: .25em 0 0 white, .5em 0 0 rgba(0,0,0,0); }
                    80%, 100% { text-shadow: .25em 0 0 white, .5em 0 0 white; }
                }

                /* --- MOBILE RESPONSIVE (STACKED PREMIUM BLOCKS) --- */
                @media (max-width: 768px) {
                    .hero { 
                        height: auto; 
                        min-height: 88vh; 
                        padding-bottom: 0rem; 
                        align-items: flex-end; 
                    }
                    
                    .hero-container {
                        width: 100%;
                        padding: 5 1rem;
                    }

                    .search-box {
                        padding: 1rem 1rem;
                        margin-bottom: 1rem; 
                        width: 100%;
                        border-radius: 10px;
                    }
                    
                    .hero-title { font-size: 1.8rem; }
                    .hero-subtitle { font-size: 0.95rem; margin-bottom: 1.4rem; max-width: 300; }

                    /* --- FIXED: Unified Mobile Block (Matches Desktop) --- */
                    .premium-bar {
                        flex-direction: column;
                        background: #ffffff;
                        border: 1px solid #cbd5e1;
                        padding: 18px; /* Increased overall breathing room */
                        border-radius: 10px;
                        box-shadow: 0 8px 30px rgba(0,0,0,0.08);
                        gap: 4px; /* Slight gap to un-squish the inputs */
                    }
                    
                    /* FIXED: Sleek horizontal line with vertical spacing */
                    .premium-divider { 
                        display: block;
                        width: calc(100% - 32px);
                        height: 1px;
                        background-color: #e2e8f0;
                        margin: 4px auto; /* Adds spacing above and below the line */
                    }

                    .input-group { 
                        width: 100%; 
                        height: 60px; /* Taller touch targets */
                        background: transparent;
                        border: none;
                        border-radius: 10px;
                    }
                    .input-group:hover, .input-group:focus-within {
                        background: #f8fafc;
                        border: none;
                    }

                    .disabled-group {
                        background: transparent;
                        opacity: 0.6;
                        border: none;
                    }
                    
                    .hero-select {
                         font-size: 1.1rem; /* Slightly larger text */
                    }

                    .premium-btn { 
                        width: 100%; 
                        height: 60px; /* Taller button to match inputs */
                        border-radius: 10px; /* Smoother corners */
                        margin-left: 0;
                        margin-top: 12px; /* Pulls the button slightly away from the input block */
                        font-size: 1.15rem;
                    }
                        /* --- MOBILE RESPONSIVE NAV GAP FIX --- */
                @media (max-width: 768px) {
                    .hero-container {
                        bottom: 80px !important; /* Pushes the container above the mobile nav */
                        padding-bottom: env(safe-area-inset-bottom, 10px) !important; /* Safe area support for modern phones */
                    }
                }
                
            `}</style>
        </section>
    );
}
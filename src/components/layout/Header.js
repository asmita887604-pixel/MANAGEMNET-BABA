import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import { Search, Home, FileText, ChevronDown, User, LogOut, LayoutDashboard, Wallet, ExternalLink, ShoppingCart, ShoppingBag } from 'lucide-react'; // --- FIXED: ADDED EXTERNAL LINK ICON ---
import { createClient } from '@supabase/supabase-js';
import SearchModal from '@/components/home/SearchModal'; // --- IMPORT NEW COMPONENT ---

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Header() {
    const router = useRouter();
    const BRAND_COLOR = '#d0300f';
    
    // --- STATE MANAGEMENT ---
    const [userRole, setUserRole] = useState(null); // 'customer', 'vendor', 'admin'
    const [showLoginMenu, setShowLoginMenu] = useState(false);
    const [vendorSlug, setVendorSlug] = useState(null); // --- NEW: Track vendor slug ---
    
    // Refs for click detection
    const desktopDropdownRef = useRef(null);
    const mobileDropdownRef = useRef(null);

    // --- NEW: SEARCH MODAL STATE ---
    const [showSearchModal, setShowSearchModal] = useState(false);

// --- CHECK LOGIN STATUS (Auto-updates on route change) ---
useEffect(() => {
    const checkAuth = async () => {
        // 1. Check ADMIN first
        if (localStorage.getItem('admin_token')) {
            setUserRole('admin');
        } 
        // 2. Check VENDOR next 
        else if (
            localStorage.getItem('vendor_data') || 
            localStorage.getItem('vendor_token') || 
            localStorage.getItem('vendor_id') ||
            localStorage.getItem('vendor')
        ) {
            setUserRole('vendor');
            
            let foundSlug = null;
            let vendorId = localStorage.getItem('vendor_id');

            // A. Try parsing from localStorage first
            try {
                const rawVData = localStorage.getItem('vendor_data') || localStorage.getItem('vendor');
                if (rawVData) {
                    const vData = JSON.parse(rawVData);
                    foundSlug = vData?.slug || vData?.details?.slug || vData?.vendor?.slug || vData?.user?.slug;
                    if (!vendorId) vendorId = vData?.id || vData?.vendor?.id || vData?.user?.id;
                }
            } catch(e) {}

            // B. If still no slug but we have an ID, fetch it directly from Supabase!
            if (!foundSlug && vendorId) {
                try {
                    const { data } = await supabase
                        .from('vendors')
                        .select('slug')
                        .eq('id', vendorId)
                        .single();
                    
                    if (data && data.slug) {
                        foundSlug = data.slug;
                        localStorage.setItem('vendor_slug_cache', data.slug); // Cache it
                    }
                } catch(e) { console.error("Failed to fetch vendor slug"); }
            }

            // C. Fallback to cache if offline
            if (!foundSlug) {
                foundSlug = localStorage.getItem('vendor_slug_cache');
            }

            if (foundSlug) setVendorSlug(foundSlug);
        } 
        // 3. Check CUSTOMER last
        else if (localStorage.getItem('customer_data')) {
            setUserRole('customer');
        } 
        // 4. No tokens found
        else {
            setUserRole(null);
        }
    };

    checkAuth();
    window.addEventListener('storage', checkAuth);
    return () => window.removeEventListener('storage', checkAuth);

}, [router.pathname]);

    // --- CLICK OUTSIDE TO CLOSE MENU (FIXED LOGIC) ---
    useEffect(() => {
        const handleClickOutside = (event) => {
            // If menu isn't open, do nothing
            if (!showLoginMenu) return;

            // Check if click is inside Desktop Dropdown
            if (desktopDropdownRef.current && desktopDropdownRef.current.contains(event.target)) {
                return;
            }

            // Check if click is inside Mobile Dropdown
            if (mobileDropdownRef.current && mobileDropdownRef.current.contains(event.target)) {
                return;
            }

            // If click is outside BOTH, close the menu
            setShowLoginMenu(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showLoginMenu]);

    // Helper to handle navigation
    const navigate = (path) => {
        setShowLoginMenu(false); // Close menu on navigation
        router.push(path);
    };

    // --- LOGOUT LOGIC ---
    const handleLogout = () => {
        // Clear all potential auth keys
        localStorage.removeItem('customer_data');
        localStorage.removeItem('vendor_data');
        localStorage.removeItem('vendor_token');
        localStorage.removeItem('vendor_id'); // Added this key
        localStorage.removeItem('admin_token');
        
        setUserRole(null);
        setShowLoginMenu(false);
        router.push('/');
    };

    // --- DASHBOARD ROUTING LOGIC ---
    const getDashboardRoute = () => {
        switch (userRole) {
            case 'customer': return '/customer/dashboard';
            case 'vendor': return '/dashboard/vendor';
            case 'admin': return '/admin';
            default: return '/';
        }
    };

    // --- RENDER DROPDOWN CONTENT (Reusable) ---
    const DropdownContent = () => (
        <div className="dropdown-menu">
            {!userRole ? (
                // LOGGED OUT OPTIONS
                <>
                    <div onClick={() => navigate('/customer/login')} className="dd-item">
                        Customer Login
                    </div>
                    <div onClick={() => navigate('/vendor/login')} className="dd-item">
                        Vendor Login
                    </div>
                    {/* <div onClick={() => navigate('/admin/login')} className="dd-item"> Admin Login </div> */}
                </>
            ) : (
                // LOGGED IN OPTIONS
                <>
                    <div onClick={() => navigate(getDashboardRoute())} className="dd-item">
                        <LayoutDashboard size={16} /> Dashboard
                    </div>
                    <div onClick={handleLogout} className="dd-item logout">
                        <LogOut size={16} /> Logout
                    </div>
                </>
            )}
        </div>
    );

    return (
        <>
            {/* --- FIXED: Spacer prevents page content from hiding under the fixed header --- */}
            <div className="header-spacer"></div>

            {/* --- TOP HEADER --- */}
            <header className="header">
                <div className="container header-flex">
                    
                    {/* 1. Logo */}
                    <div onClick={() => navigate('/')} className="logo-wrapper">
                        <div className="logo-container">
                            <Image 
                                src="/Management-Baba.png" 
                                alt="Management Baba" 
                                fill 
                                priority
                                style={{ objectFit: 'contain', objectPosition: 'left' }}
                            />
                        </div>
                    </div>

                    {/* 2. Desktop Navigation */}
                    <nav className="desktop-nav">
                    <div onClick={() => navigate('/services')} className="nav-item">
                            <span>Services</span>
                            
                        </div>
                        
                        <div onClick={() => navigate('/blog')} className="nav-item">
                            Blog
                        </div>

                        <div className="nav-item" onClick={() => setShowSearchModal(true)}>
                            <span>Search</span>
                            <Search size={14} style={{ marginTop: '2px' }} />
                        </div>
                        
                        {/* --- DESKTOP LOGIN/ACCOUNT --- */}
                        <div className="nav-item relative-container" ref={desktopDropdownRef}>
                            <div 
                                className="login-trigger" 
                                onClick={() => setShowLoginMenu(!showLoginMenu)}
                            >
                                <span>{userRole ? 'My Account' : 'Login'}</span>

                            </div>

                            {/* Show only on Desktop here */}
                            {showLoginMenu && <DropdownContent />}
                        </div>
                        
                        {/* --- FIXED: STRICT REDIRECTION TO VENDOR SLUG --- */}
                        {userRole === 'vendor' ? (
                            <a 
                                href={vendorSlug ? `/vendor/${vendorSlug}` : '#'} 
                                target={vendorSlug ? "_blank" : "_self"} 
                                rel="noreferrer" 
                                className="nav-item capsule-btn" 
                                style={{ textDecoration: 'none', opacity: vendorSlug ? 1 : 0.6, pointerEvents: vendorSlug ? 'auto' : 'none' }}
                            >
                                <ExternalLink size={16} /> View Page
                            </a>
                        ) : userRole === 'customer' ? (
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                <div onClick={() => navigate('/customer/shortlist')} className="nav-item capsule-btn" style={{ background: '#0f172a' }}>
                                    <ShoppingCart size={16} /> My Cart
                                </div>
                                <div onClick={() => navigate('/customer/wallet')} className="nav-item capsule-btn">
                                    <Wallet size={16} /> Wallet
                                </div>
                            </div>
                        ) : userRole === 'admin' ? null : (
                            <div onClick={() => navigate('/services/register')} className="nav-item capsule-btn">
                                Are you a vendor?
                            </div>
                        )}
                    </nav>

                    {/* 3. Mobile Actions */}
                    <div className="mobile-top-actions">
                        {/* --- MOBILE LOGIN/ACCOUNT --- */}
                        <div 
                            className="mobile-auth relative-container"
                            ref={mobileDropdownRef}
                        >
                            <div 
                                className="mobile-trigger"
                                onClick={(e) => {
                                    e.stopPropagation(); // Prevent immediate close
                                    setShowLoginMenu(!showLoginMenu);
                                }}
                            >
                                {userRole ? 'My Account' : 'Login'}
                            </div>

                            {/* Mobile Dropdown Positioned Here */}
                            {showLoginMenu && (
                                <div className="mobile-menu-wrapper">
                                    <DropdownContent />
                                    </div>
                            )}
                        </div>

                        {/* --- FIXED: STRICT REDIRECTION TO VENDOR SLUG (MOBILE) --- */}
                        {userRole === 'vendor' ? (
                            <a 
                                href={vendorSlug ? `/vendor/${vendorSlug}` : '#'} 
                                target={vendorSlug ? "_blank" : "_self"} 
                                rel="noreferrer" 
                                className="mobile-vendor capsule-btn" 
                                style={{ textDecoration: 'none', opacity: vendorSlug ? 1 : 0.6, pointerEvents: vendorSlug ? 'auto' : 'none' }}
                            >
                                <ExternalLink size={14} /> View Page
                            </a>
                        ) : userRole === 'customer' ? (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <div onClick={() => navigate('/customer/shortlist')} className="mobile-vendor capsule-btn" style={{ background: '#0f172a', padding: '6px 10px' }} title="Shortlist">
                                    <ShoppingCart size={14} />
                                </div>
                                <div onClick={() => navigate('/customer/wallet')} className="mobile-vendor capsule-btn">
                                    <Wallet size={14} /> Wallet
                                </div>
                            </div>
                        ) : userRole === 'admin' ? null : (
                            <div onClick={() => navigate('/services/register')} className="mobile-vendor capsule-btn">
                                Are You a Vendor?
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* --- MOBILE BOTTOM NAV --- */}
            <nav className="mobile-bottom-nav">
                <div 
                    onClick={() => navigate('/')} 
                    className={`bottom-nav-item ${router.pathname === '/' ? 'active' : ''}`}
                >
                    <Home size={24} />
                    <span>Home</span>
                </div>

                <div 
                    onClick={() => setShowSearchModal(true)} 
                    className={`bottom-nav-item ${showSearchModal ? 'active' : ''}`}
                >
                    <Search size={24} />
                    <span>Search</span>
                </div>

                <div 
                    onClick={() => navigate('/services')} 
                    className={`bottom-nav-item ${router.pathname === '/services' ? 'active' : ''}`}
                >
                    <ShoppingBag size={24} />
                    <span>Services</span>
                </div>
            </nav>

            <style jsx>{`
                /* --- HEADER LAYOUT --- */
                .header-spacer { height: 70px; width: 100%; } /* Prevents layout jump */
                .header { 
                    height: 70px; 
                    background: white; 
                    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
                    position: fixed; top: 0; left: 0; right: 0; z-index: 9999;
                    display: flex; align-items: center;
                    width: 100%;
                }
                .container { 
                    max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; width: 100%;
                }
                .header-flex { 
                    display: flex; align-items: center; justify-content: space-between; 
                }

                /* LOGO */
                .logo-wrapper { cursor: pointer; }
                .logo-container { position: relative; width: 180px; height: 45px; }

                /* --- DESKTOP NAV --- */
                .desktop-nav { display: flex; align-items: center; gap: 2rem; }
                .nav-item { 
                    color: #1e293b; font-size: 0.95rem; font-weight: 600; cursor: pointer;
                    display: flex; align-items: center; gap: 6px; transition: color 0.2s ease;
                    user-select: none;
                }
                .nav-item:hover { color: ${BRAND_COLOR}; }
                .nav-item.active { color: #d0300f; }
                .nav-item.active span { font-weight: 600; }
                
                /* --- FIXED: CAPSULE BUTTON STYLES --- */
                .capsule-btn { 
                    background: #d0300f; color: #ffffff; 
                    padding: 8px 18px; border-radius: 24px; 
                    font-weight: 700; font-size: 0.9rem; 
                    display: flex; align-items: center; gap: 6px;
                }
                .capsule-btn:hover { background: #0f172a !important; color: white !important; border-color: #0f172a; }

                /* --- DROPDOWN STYLES --- */
                .relative-container { position: relative; }
                .login-trigger { display: flex; align-items: center; gap: 4px; }
                
                /* The actual dropdown box */
                :global(.dropdown-menu) {
                    position: absolute;
                    top: 140%; 
                    right: 0;
                    width: 180px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
                    padding: 8px 0;
                    display: flex; flex-direction: column;
                    z-index: 1002; /* Higher than header */
                }

                :global(.dd-item) {
                    padding: 10px 16px;
                    font-size: 0.9rem;
                    color: #475569;
                    cursor: pointer;
                    transition: background 0.1s;
                    display: flex; align-items: center; gap: 8px;
                }
                :global(.dd-item:hover) { background: #f8fafc; color: ${BRAND_COLOR}; }
                :global(.dd-item.logout) { color: #ef4444; border-top: 1px solid #f1f5f9; margin-top: 4px; padding-top: 12px; }
                :global(.dd-item.logout:hover) { background: #fef2f2; }

                /* --- MOBILE ACTIONS --- */
                .mobile-top-actions { display: none; }
                .mobile-bottom-nav { display: none; }

                /* --- RESPONSIVE --- */
                @media (max-width: 768px) {
                    .header-spacer { height: 60px; }
                    .header { height: 60px; padding: 0; }
                    .container { padding: 0 1rem; }
                    .logo-container { width: 140px; height: 35px; }
                    .desktop-nav { display: none; }

                    .mobile-top-actions { 
                        display: flex; align-items: center; gap: 15px; 
                    }
                    
                    /* Mobile Auth Button */
                    .mobile-auth { 
                        position: relative;
                        font-size: 0.9rem; color: #1e293b; font-weight: 600; cursor: pointer;
                    }
                    .mobile-trigger {
                        display: flex; align-items: center; gap: 4px; padding: 5px;
                    }

                    /* Wrapper to position dropdown correctly on mobile */
                    .mobile-menu-wrapper {
                        position: absolute;
                        top: 100%;
                        right: -10px; /* Slight offset */
                        width: 180px;
                    }

                    .mobile-vendor { 
                        font-size: 0.8rem; font-weight: 700; cursor: pointer;
                        padding: 6px 12px; border-radius: 20px;
                    }

                    /* --- FIXED BOTTOM NAV --- */
                    .mobile-bottom-nav {
                        display: flex;
                        position: fixed; bottom: 0; left: 0; right: 0;
                        height: 65px;
                        background: white;
                        border-top: 1px solid #e2e8f0;
                        z-index: 1000;
                        justify-content: space-around;
                        align-items: center;
                        padding-bottom: 5px;
                        box-shadow: 0 -4px 10px rgba(0,0,0,0.05);
                    }

                    .bottom-nav-item {
                        display: flex; flex-direction: column; align-items: center; justify-content: center;
                        color: #64748b; font-size: 0.75rem; gap: 4px;
                        flex: 1; height: 100%; cursor: pointer; user-select: none;
                    }
                       .bottom-nav-item:hover { color: ${BRAND_COLOR}; }
                    .bottom-nav-item.active { color: ${BRAND_COLOR}; }
                    .bottom-nav-item.active span { font-weight: 600; }
                }
            `}</style>
            
            {/* Render the Search Modal outside of the Header CSS flow */}
            <SearchModal isOpen={showSearchModal} onClose={() => setShowSearchModal(false)} />
        </>
    );
}
import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Toaster } from 'react-hot-toast';
import { 
    Calendar, 
    ShoppingBag, 
    LogOut, 
    Menu, 
    X, 
    LayoutDashboard,
    IndianRupee,
    Home, 
    Wallet, 
    Gift,
    Star 
  } from 'lucide-react';

export default function DashboardLayout({ children, title = "My Events" }) {
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [customer, setCustomer] = useState(null);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('customer_data');
            if (!stored) {
                router.push('/customer/login');
            } else {
                setCustomer(JSON.parse(stored));
            }
        }
    }, [router]);

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth < 1024) setSidebarOpen(false);
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('customer_data');
        router.push('/');
    };

    const isActive = (path) => router.pathname === path ? 'active' : '';

    const NAV_ITEMS = [
        { name: 'Overview', href: '/customer/dashboard', icon: LayoutDashboard },
        { name: 'My Cart', href: '/customer/shortlist', icon: ShoppingBag },
        { name: 'Booking Management', href: '/customer/booking-management', icon: Calendar },
        { name: 'Payment', href: '/customer/payment', icon: IndianRupee },
        { name: 'My Events', href: '/customer/my-bookings', icon: Home },
        { name: 'Cancelled', href: '/customer/cancelled-bookings', icon: X },
        { name: 'Wallet', href: '/customer/wallet', icon: Wallet  },
        { name: 'Refer & Earn', href: '/customer/refer', path: '/customer/refer', link: '/customer/refer', icon: Gift },
        { name: 'Review', href: '/customer/review', icon: Star }
    ];


    return (
        <div className="layout-wrapper">
            <Head><title>{title} | Management Baba</title></Head>
            <Toaster position="bottom-right" />

            {/* MOBILE BACKDROP */}
            <div 
                className={`mobile-backdrop ${sidebarOpen ? 'visible' : ''}`} 
                onClick={() => setSidebarOpen(false)} 
            />

            {/* --- SIDEBAR --- */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
                <div className="sidebar-head">
                    <div className="logo">My<span>Plan</span>.</div>
                    <button className="close-btn" onClick={() => setSidebarOpen(false)}>
                        <X size={24} />
                    </button>
                </div>
                
                <nav className="sidebar-nav">
                    <p className="nav-label">MENU</p>
                    
                    {NAV_ITEMS.map((item) => (
                        <Link 
                            key={item.href} 
                            href={item.href}
                            className={`dash-nav-item ${isActive(item.href)}`}
                        >
                            <item.icon size={20} /> 
                            <span>{item.name}</span>
                        </Link>
                    ))}

                    <p className="nav-label mt-4">ACCOUNT</p>
                    <button className="dash-nav-item logout" onClick={handleLogout}>
                        <LogOut size={20} /> <span>Logout</span>
                    </button>
                </nav>
                
                <div className="user-profile">
                    {/* SAFELY RENDER AVATAR WHILE LOADING */}
                    <div className="avatar">{customer?.name?.charAt(0).toUpperCase() || '-'}</div>
                    <div className="u-info">
                        <span className="u-name">{customer?.name || 'Loading...'}</span>
                        <span className="u-email">{customer?.email || ''}</span>
                    </div>
                </div>
            </aside>

            {/* --- MAIN CONTENT --- */}
            <main className="main-content">
                <header className="top-navbar">
                    <div className="nav-left">
                        <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
                            {sidebarOpen ? <X size={20}/> : <Menu size={20}/>}
                        </button>
                        <h2 className="page-title">{title}</h2>
                    </div>
                </header>

                {/* ADDED FADE-IN CLASS HERE */}
                <div className="content-area fade-in">
                    {children}
                </div>
            </main>

            <style jsx>{`
                /* FIXED: Removed 'position: fixed' so Header/Footer reappear */
                .layout-wrapper { display: flex; height: 100vh; overflow: hidden; background-color: #f8fafc; font-family: 'Inter', sans-serif; }

                /* --- SIDEBAR --- */
                .sidebar { 
                    width: 260px; 
                    background: white; 
                    border-right: 1px solid #e2e8f0; 
                    display: flex; 
                    flex-direction: column;
                    transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    z-index: 50;
                    white-space: nowrap;
                    overflow: hidden;
                }
                .sidebar.closed { width: 78px; }

                .sidebar-head { height: 70px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; border-bottom: 1px solid #f1f5f9; flex-shrink: 0; }
                
                .logo { font-size: 1.5rem; font-weight: 700; color: #0f172a; white-space: nowrap; }
                .logo span { color: #d0300f; }
                .sidebar.closed .logo { display: none; }
                .sidebar.closed .sidebar-head { justify-content: center; padding: 0; }
                
                .close-btn { display: none; background: none; border: none; color: #64748b; cursor: pointer; }

                .sidebar-nav { flex: 1; padding: 20px 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }

                .nav-label { font-size: 0.75rem; font-weight: 700; color: #94a3b8; padding: 0 12px; margin-bottom: 8px; letter-spacing: 0.05em; }
                .sidebar.closed .nav-label { display: none; }
                .mt-4 { margin-top: 32px; }

                /* GLOBAL TARGETING FOR LINK STYLES */
                .sidebar :global(.dash-nav-item) {
                    display: flex; align-items: center; gap: 12px;
                    width: 100%; padding: 12px 16px;
                    border-radius: 8px; text-decoration: none !important; 
                    color: #64748b; font-weight: 500; font-size: 0.95rem;
                    transition: all 0.2s; background: transparent; border: none; cursor: pointer;
                    white-space: nowrap;
                }
                .sidebar :global(.dash-nav-item:hover) { background-color: #f1f5f9; color: #0f172a; }
                .sidebar :global(.dash-nav-item.active) { background-color: #fff1f2; color: #d0300f; font-weight: 600; }
                .sidebar :global(.dash-nav-item.logout) { color: #ef4444; }
                .sidebar :global(.dash-nav-item.logout:hover) { background-color: #fef2f2; }

                .sidebar.closed :global(.dash-nav-item) { justify-content: center; padding: 12px; }
                .sidebar.closed :global(.dash-nav-item span) { display: none; }

                .user-profile { padding: 16px; border-top: 1px solid #f1f5f9; display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
                .avatar { width: 40px; height: 40px; background: #0f172a; color: white; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; }
                .u-info { display: flex; flex-direction: column; overflow: hidden; }
                .sidebar.closed .u-info { display: none; }
                .u-name { font-size: 0.9rem; font-weight: 600; color: #0f172a; }
                .u-email { font-size: 0.75rem; color: #64748b; text-overflow: ellipsis; overflow: hidden; }

                /* --- MAIN CONTENT --- */
                .main-content { flex: 1; display: flex; flex-direction: column; min-width: 0; overflow: hidden; }

                .top-navbar { height: 70px; background: white; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; padding: 0 32px; flex-shrink: 0; }
                .nav-left { display: flex; align-items: center; gap: 16px; }
                .menu-toggle { border: none; background: transparent; cursor: pointer; color: #64748b; display: flex; align-items: center; padding: 4px; }
                .page-title { margin: 0; font-size: 1.25rem; font-weight: 700; color: #0f172a; }
                
                /* Main Page Content */
                .content-area { 
                    padding: 32px; 
                    flex: 1; 
                    overflow-y: auto; 
                    scrollbar-width: none; 
                    -ms-overflow-style: none; 
                }
                .content-area::-webkit-scrollbar { 
                    display: none; 
                    width: 0; 
                    height: 0; 
                }

                /* --- NEW: SMOOTH PAGE TRANSITION --- */
                .fade-in { animation: fadeIn 0.3s ease-in-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

                @media (max-width: 1024px) {
                    .sidebar { position: fixed; height: 100vh; transform: translateX(-100%); width: 260px !important; box-shadow: 10px 0 20px rgba(0,0,0,0.05); }
                    .sidebar.open { transform: translateX(0); }
                    .close-btn { display: block; }
                    .mobile-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 45; opacity: 0; pointer-events: none; transition: opacity 0.3s; backdrop-filter: blur(2px); }
                    .mobile-backdrop.visible { opacity: 1; pointer-events: auto; }
                    .content-area { padding: 20px; }
                    .top-navbar { padding: 0 20px; }
                }
            `}</style>
        </div>
    );
}
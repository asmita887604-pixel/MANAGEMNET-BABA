import Head from 'next/head';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { createClient } from '@supabase/supabase-js';
import { 
    LayoutDashboard, User, LogOut, Menu, X, Bell, 
    Settings, Star, Save, Loader, Briefcase, Calendar, Calculator, Lock, 
    Wallet, Share2, Megaphone
} from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';

// IMPORT YOUR SERVICE COMPONENTS
import UniversalServiceDashboard from '../../../components/vendor/services/UniversalServiceDashboard'; 
import BusinessProfile from '../../../components/vendor/BusinessProfile';
import VendorOverview from '../../../components/vendor/VendorOverview'; 
import Enquiry from '../../../components/vendor/Enquiry'; 
import VendorBookingManagement from '../../../components/vendor/VendorBookingManagement';
import VendorWallet from '../../../components/vendor/VendorWallet';
import EarningsCalculator from '../../../components/vendor/EarningsCalculator';
import VendorCancelledHistory from '../../../components/vendor/VendorCancelledHistory';
import ReferAndEarn from '../../../components/vendor/ReferAndEarn'; // <-- NEW
import EnquiryModal from '../../../components/vendor/EnquiryModal';
import CreateAd from '../../../components/vendor/CreateAd'; // --- NEW: Ad Creator Component ---

// Initialize Supabase Client (For client-side operations if needed)
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function VendorDashboard() {
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');
    
    // --- NEW: URL TAB SYNC LOGIC ---
    useEffect(() => {
        if (router.isReady && router.query.tab) {
            setActiveTab(router.query.tab);
        }
    }, [router.isReady, router.query.tab]);

    const handleTabChange = (tabId) => {
        // --- ONLY LOCKED IF PENDING OR REJECTED (First-timers) ---
        const isLocked = user && user.status !== 'approved' && user.status !== 'updating';
        // FIXED: Removed 'overview' from lockedTabs
        const lockedTabs = ['inquiries', 'booking-management', 'services', 'calculator'];
        
        if (isLocked && lockedTabs.includes(tabId)) {
            toast.error("Please submit your profile and wait for Admin Approval first.");
            return;
        }

        setActiveTab(tabId);
        router.push({ pathname: router.pathname, query: { tab: tabId } }, undefined, { shallow: true });
        if (window.innerWidth < 768) setSidebarOpen(false);
    };

    // DATA STATE
    const [loading, setLoading] = useState(true);
    const [globalSelectedInquiry, setGlobalSelectedInquiry] = useState(null);
    const [saving, setSaving] = useState(false);
    const [user, setUser] = useState(null);
    const [bookings, setBookings] = useState([]); // Store bookings here

    // 1. FETCH VENDOR DATA & BOOKINGS
    useEffect(() => {
        const fetchDashboardData = async () => {
            const vendorId = localStorage.getItem('vendor_id');
            
            if (!vendorId) {
                toast.error("Please login first");
                router.push('/vendor/login');
                return;
            }

            try {
                // Fetch Profile + Bookings via Gateway (Bypasses RLS)
                const res = await fetch('/api/vendor-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        action: 'getDashboardData', 
                        payload: { vendorId } 
                    })
                });
                const result = await res.json();

                if (result.success) {
                    setUser(result.vendor);
                    setBookings(result.bookings || []);
                    
                    const v = result.vendor;
                    // Locked if they have never been approved yet
                    const isLocked = v.status !== 'approved' && v.status !== 'updating';
                    
                    // Identify if they were just approved but haven't added any services yet
                    const firstTimeApproved = v.status === 'approved' && (!v.details?.services || v.details.services.length === 0);

                    if (isLocked) {
                        // FIXED: Removed 'overview' from lockedTabs
                        const lockedTabs = ['inquiries', 'booking-management', 'services', 'calculator'];
                        if (lockedTabs.includes(router.query.tab) || !router.query.tab) {
                            setActiveTab('profile');
                            router.push({ pathname: router.pathname, query: { tab: 'profile' } }, undefined, { shallow: true });
                        }
                    } else if (firstTimeApproved && !router.query.tab) {
                        // FIXED: Redirect to Services ONLY on fresh login (when no tab is in the URL).
                        // This allows them to freely click and open the 'overview' tab at any time!
                        setActiveTab('services');
                        router.push({ pathname: router.pathname, query: { tab: 'services' } }, undefined, { shallow: true });
                    }
                } else {
                    throw new Error(result.message || "Failed to load data");
                }
            } catch (error) {
                console.error("Fetch Error:", error);
                toast.error("Failed to load dashboard");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
        
        // Auto-close sidebar on mobile
        if (window.innerWidth < 768) {
            setSidebarOpen(false);
        }
    }, [router.isReady]);

    // 2. HANDLE INPUTS (For Profile & Services)
    const handleInput = (e) => {
        const { name, value } = e.target;
        
        if (name.includes('details.')) {
            const field = name.split('.')[1];
            setUser(prev => ({ 
                ...prev, 
                details: { ...prev.details, [field]: value } 
            }));
        } else {
            setUser(prev => ({ ...prev, [name]: value }));
        }
    };

    // 3. SAVE CHANGES TO GATEWAY
    const saveChanges = async () => {
        setSaving(true);
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    action: 'updateVendorProfile', 
                    payload: user 
                })
            });
            const result = await res.json();
            
            if (result.success) {
                toast.success("Details Saved Successfully!");
                
                // --- FIXED: UPDATE LOCAL STATUS FOR BOTH TABS ---
                if (activeTab === 'profile' || activeTab === 'services') {
                    setUser(prev => {
                        const isOnboarded = prev?.status === 'approved' || prev?.status === 'updating' || prev?.details?.is_onboarded;
                        return { 
                            ...prev, 
                            status: isOnboarded ? 'updating' : 'pending' 
                        };
                    });
                }
            } else {
                toast.error(result.message || "Update Failed");
            }
        } catch (e) {
            toast.error("Network Error");
        } finally {
            setSaving(false);
        }
    };

    /// 4. HANDLE BOOKING STATUS UPDATE (Approve/Reject)
    const handleStatusUpdate = async (bookingId, newStatus, reason = '') => {
        const toastId = toast.loading("Updating status...");
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'updateBookingStatus',
                    payload: { 
                        bookingId, 
                        status: newStatus, 
                        rejection_reason: reason // <-- NEW: Added reason to payload 
                    }
                })
            });
            const result = await res.json();
            
            if (result.success) {
                toast.success(`Request ${newStatus}`, { id: toastId });
                // Update local state immediately to reflect change in UI
                setBookings(prev => prev.map(b => 
                    b.id === bookingId ? { ...b, status: newStatus, rejection_reason: reason } : b
                ));
            } else {
                toast.error("Failed to update", { id: toastId });
            }
        } catch (e) {
            toast.error("Connection Error", { id: toastId });
        }
    };

    // 5. LOGOUT
    const handleLogout = () => {
        localStorage.removeItem('vendor_id');
        router.push('/vendor/login');
    };

    // 6. DYNAMIC COMPONENT SWITCHER
    const renderServiceContent = () => {
        if (!user) return null;
        
        // --- FIXED: Define vendorId so the Overview component doesn't crash! ---
        const vendorId = user.id; 
        
        switch(activeTab) {
            case 'overview':
                return <VendorOverview user={user} bookings={bookings} vendorId={vendorId} setActiveTab={setActiveTab} onOpenEnquiry={setGlobalSelectedInquiry} />;

                case 'services': return (
                    <div className="tab-container fade-in">
                        
                        {/* FIXED: Now passing onSave and saving props so the bottom button works! */}
                        <UniversalServiceDashboard 
                            formData={user} 
                            handleInputChange={handleInput} 
                            onSave={saveChanges}
                            saving={saving}
                        />
                    </div>
                );

            case 'profile':
                return (
                    <div className="tab-container fade-in">
                        
                        <BusinessProfile 
    formData={user} 
    handleInputChange={handleInput} 
    onSave={saveChanges}
    saving={saving}
/>
                    </div>
                );

                case 'wallet': return <VendorWallet user={user} />;

                case 'calculator':
                return (
                    <div className="tab-container fade-in">
                        <div className="tab-header mb-6">
                            <h2>Pricing Calculator</h2>
                            <p className="text-gray-500">Calculate your net earnings after GST and platform fees.</p>
                        </div>
                        <EarningsCalculator />
                    </div>
                );

                case 'refer':
                return (
                    <div className="tab-container fade-in">
                        <ReferAndEarn user={user} />
                    </div>
                );

                case 'ads':
                return (
                    <div className="tab-container fade-in">
                        <CreateAd vendorId={user?.id} />
                    </div>
                );

                case 'inquiries':
                    return (
                        <div className="tab-container fade-in">
                            <Enquiry vendorId={localStorage.getItem('vendor_id')} setActiveTab={handleTabChange} />
                        </div>
                    );

                    case 'booking-management':
                        return (
                            <div className="tab-container fade-in">
                                <VendorBookingManagement vendorId={localStorage.getItem('vendor_id')} />
                            </div>
                        );
                        
                        case 'cancelled':
                            return (
                                <div className="tab-container fade-in">
                                    <VendorCancelledHistory vendorId={localStorage.getItem('vendor_id')} />
                                </div>
                            );  
                            default:
                                return <VendorOverview user={user} bookings={bookings} vendorId={vendorId} setActiveTab={setActiveTab} onOpenEnquiry={setGlobalSelectedInquiry} />;
            }
    };

    // LOADING STATE UI
    if (loading) {
        return (
            <div className="loading-screen">
                <Loader className="animate-spin" size={40} color="#d0300f" />
                <p>Loading your dashboard...</p>
                <style jsx>{`
                    .loading-screen { height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 15px; color: #64748b; background: #f8fafc; }
                `}</style>
            </div>
        );
    }

    // Safely calculate initials and Lock state
    const initial = user?.name ? String(user.name).charAt(0).toUpperCase() : 'V';
    const isLocked = user && user.status !== 'approved' && user.status !== 'updating';

    return (
        <div className="dashboard-layout">
            <Head><title>Vendor Dashboard | Management Baba</title></Head>
            <Toaster position="bottom-right" />

            {/* MOBILE OVERLAY */}
            <div 
                className={`mobile-overlay ${sidebarOpen ? 'active' : ''}`} 
                onClick={() => setSidebarOpen(false)}
            />

            {/* SIDEBAR */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
                <div className="logo-area">
                    <span className="logo-text">Vendor<span className="brand-dot">.</span></span>
                </div>

                <nav className="nav-menu">
                    <p className="menu-label">MAIN MENU</p>
                    <button 
                        className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`} 
                        onClick={() => handleTabChange('overview')}
                    >
                        <LayoutDashboard size={20} /><span>Overview</span>
                    </button>

                    <button 
                        className={`nav-item ${activeTab === 'ads' ? 'active' : ''}`} 
                        onClick={() => handleTabChange('ads')}
                    >
                        <Megaphone size={20} /><span>Advertisment</span>
                    </button>

                    <button 
                        className={`nav-item ${activeTab === 'inquiries' ? 'active' : ''} ${isLocked ? 'locked-nav' : ''}`}
                        onClick={() => handleTabChange('inquiries')}
                        disabled={isLocked}
                    >
                        <Bell size={20} /><span>Inquiries</span>
                        {isLocked && <Lock size={14} className="lock-icon" />}
                    </button>
                    
                    <button 
                        className={`nav-item ${activeTab === 'booking-management' ? 'active' : ''} ${isLocked ? 'locked-nav' : ''}`} 
                        onClick={() => handleTabChange('booking-management')}
                        disabled={isLocked}
                    >
                        <Calendar size={20} /><span>Event Logistics</span>
                        {isLocked && <Lock size={14} className="lock-icon" />}
                    </button>

                    {/* --- NEW: CANCELLED TAB BUTTON --- */}
                    <button 
                        className={`nav-item ${activeTab === 'cancelled' ? 'active' : ''} ${isLocked ? 'locked-nav' : ''}`} 
                        onClick={() => handleTabChange('cancelled')}
                        disabled={isLocked}
                    >
                        <X size={20} /><span>Cancelled History</span>
                        {isLocked && <Lock size={14} className="lock-icon" />}
                    </button>

                    <button 
                        className={`nav-item ${activeTab === 'services' ? 'active' : ''} ${isLocked ? 'locked-nav' : ''}`} 
                        onClick={() => handleTabChange('services')}
                        disabled={isLocked}
                    >
                        <Briefcase size={20} /><span>My Services</span>
                        {isLocked && <Lock size={14} className="lock-icon" />}
                    </button>
                    
                    {/* PROFILE IS ALWAYS UNLOCKED */}
                    <button 
                        className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} 
                        onClick={() => handleTabChange('profile')}
                    >
                        <User size={20} /><span>Business Profile</span>
                    </button>



                    <button 
                        className={`nav-item ${activeTab === 'wallet' ? 'active' : ''} ${isLocked ? 'locked-nav' : ''}`} 
                        onClick={() => handleTabChange('wallet')}
                        disabled={isLocked}
                    >
                        <Wallet size={20} /><span>Wallet</span>
                        {isLocked && <Lock size={14} className="lock-icon" />}
                    </button>

                    <button 
                        className={`nav-item ${activeTab === 'calculator' ? 'active' : ''} ${isLocked ? 'locked-nav' : ''}`} 
                        onClick={() => handleTabChange('calculator')}
                        disabled={isLocked}
                    >
                        <Calculator size={20} /><span>Pricing Calculator</span>
                        {isLocked && <Lock size={14} className="lock-icon" />}
                    </button>

                    <button 
                        className={`nav-item ${activeTab === 'refer' ? 'active' : ''}`} 
                        onClick={() => handleTabChange('refer')}
                    >
                        <Share2 size={20} /><span>Refer & Earn</span>
                    </button>

                    <button className="nav-item"><Star size={20} /><span>Reviews</span></button>
                    
                    <p className="menu-label mt-4">SYSTEM</p>
                    <button className="nav-item"><Settings size={20} /><span>Settings</span></button>
                    <button className="nav-item logout" onClick={handleLogout}><LogOut size={20} /><span>Logout</span></button>
                </nav>

                <div className="user-mini-card">
                    <div className="avatar">{user.name ? user.name[0].toUpperCase() : 'V'}</div>
                    <div className="user-info">
                        <h5>{user.name}</h5>
                        <span>{user.category} Partner</span>
                    </div>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <main className="main-content">
                {/* HEADER */}
                <header className="top-bar">
                    <div className="left-actions">
                        <button className="toggle-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
                            {sidebarOpen ? <X size={20}/> : <Menu size={20}/>}
                        </button>
                        <h2 className="page-title">
                            {activeTab === 'overview' ? 'Dashboard' : 
                             activeTab === 'services' ? 'Manage Services' : 
                             activeTab === 'profile' ? 'Edit Profile' : 'Dashboard'}
                        </h2>
                    </div>
                    <div className="right-actions">
    <div className="icon-btn"><Bell size={20} /><div className="dot"></div></div>
</div>
                </header>

                {/* WORKSPACE */}
                <div className="workspace">
                    <div className="container">
                        <div className="content-wrapper">
                            {renderServiceContent()}
                        </div>
                    </div>
                </div>

                {/* --- GLOBAL ENQUIRY MODAL --- */}
                {globalSelectedInquiry && (
                    <EnquiryModal 
                        inquiry={globalSelectedInquiry} 
                        onClose={() => setGlobalSelectedInquiry(null)} 
                        onSuccess={() => setGlobalSelectedInquiry(null)} 
                        vendorCategory={user?.category} 
                    />
                )}
            </main>

            {/* --- STYLES --- */}

            {/* --- STYLES --- */}
            <style jsx>{`
                :global(body) { margin: 0; background: #f8fafc; font-family: 'Inter', sans-serif; }
                
                .dashboard-layout { display: flex; height: 100vh; overflow: hidden; position: relative; }

                /* SIDEBAR */
                .sidebar { background: #ffffff; border-right: 1px solid #e2e8f0; display: flex; flex-direction: column; transition: width 0.3s ease, transform 0.3s ease; overflow: hidden; white-space: nowrap; z-index: 50; }
                .sidebar.open { width: 260px; }
                .sidebar.closed { width: 70px; }
                
                .logo-area { height: 64px; display: flex; align-items: center; padding: 0 24px; border-bottom: 1px solid #f1f5f9; }
                .logo-text { font-size: 1.25rem; font-weight: 700; color: #0f172a; letter-spacing: -0.5px; }
                .brand-dot { color: #d0300f; }
                .sidebar.closed .logo-text { display: none; }

                .nav-menu { flex: 1; padding: 20px 12px; display: flex; flex-direction: column; gap: 4px; }
                .menu-label { font-size: 0.7rem; font-weight: 700; color: #94a3b8; padding: 0 12px; margin-bottom: 8px; letter-spacing: 0.5px; }
                .sidebar.closed .menu-label, .sidebar.closed .user-info { display: none; }

                .nav-item { display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 8px; border: none; background: transparent; color: #64748b; font-size: 0.9rem; font-weight: 500; cursor: pointer; transition: all 0.2s; width: 100%; }
                .nav-item:hover { background: #f1f5f9; color: #0f172a; }
                .nav-item.active { background: #fff1f2; color: #d0300f; font-weight: 600; }
                .nav-item.logout:hover { background: #fef2f2; color: #ef4444; }

                .user-mini-card { padding: 16px; border-top: 1px solid #f1f5f9; display: flex; align-items: center; gap: 12px; }
                .avatar { width: 36px; height: 36px; background: #0f172a; color: white; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; flex-shrink: 0; }
                .user-info h5 { margin: 0; font-size: 0.9rem; color: #0f172a; }
                .user-info span { font-size: 0.75rem; color: #64748b; }

                /* MAIN AREA */
                .main-content { flex: 1; display: flex; flex-direction: column; background: #f8fafc; min-width: 0; }
                
                .top-bar { height: 64px; background: rgba(255,255,255,0.8); backdrop-filter: blur(10px); border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; position: sticky; top: 0; z-index: 40; }
                .left-actions { display: flex; align-items: center; gap: 16px; }
                .toggle-btn { border: none; background: transparent; cursor: pointer; color: #64748b; padding: 4px; border-radius: 4px; }
                .toggle-btn:hover { background: #f1f5f9; color: #0f172a; }
                .page-title { font-size: 1rem; font-weight: 600; color: #0f172a; margin: 0; }

                .right-actions { display: flex; gap: 12px; align-items: center; }
                .icon-btn { position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border-radius: 50%; border: 1px solid #e2e8f0; background: white; color: #64748b; cursor: pointer; }
                .icon-btn:hover { border-color: #cbd5e1; color: #0f172a; }
                .dot { position: absolute; top: 8px; right: 8px; width: 6px; height: 6px; background: #ef4444; border-radius: 50%; }

                .save-btn { display: flex; align-items: center; gap: 8px; background: #0f172a; color: white; border: none; padding: 8px 16px; border-radius: 20px; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: background 0.2s; }
                .save-btn:hover { background: #334155; }
                .save-btn:disabled { opacity: 0.7; cursor: not-allowed; }

                /* --- COMPLETELY HIDE SCROLLBAR --- */
                .workspace { 
                    flex: 1; 
                    overflow-y: auto; 
                    padding: 32px; 
                    scrollbar-width: none !important; 
                    -ms-overflow-style: none !important; 
                }
                .workspace::-webkit-scrollbar { 
                    display: none !important; 
                    width: 0 !important; 
                    height: 0 !important; 
                }
                
                .container { max-width: 1000px; margin: 0 auto; }

                /* --- PREMIUM HEADER FIX (GLOBALLY SCOPED) --- */
                :global(.mb-6) { margin-bottom: 36px !important; }
                
                :global(.tab-header h2) { 
                    font-size: 1.8rem !important; 
                    font-weight: 900 !important; 
                    color: #0f172a !important; 
                    margin: 0 0 6px 0 !important; 
                    letter-spacing: -0.5px !important; 
                }
                
                :global(.tab-header p) { 
                    color: #64748b !important; 
                    margin: 0 !important; 
                    font-size: 1rem !important; 
                    font-weight: 500 !important; 
                }

                .fade-in { animation: fadeIn 0.3s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

                .nav-item.locked-nav { 
                    opacity: 0.5 !important; 
                    background: transparent !important; 
                    cursor: not-allowed !important; 
                    color: #94a3b8 !important; 
                }
                .lock-icon { 
                    margin-left: auto; 
                    color: #94a3b8; 
                }
                /* MOBILE RESPONSIVE STYLES */
                @media (max-width: 768px) {
                    .sidebar { position: fixed; height: 100%; box-shadow: 10px 0 20px rgba(0,0,0,0.05); }
                    .sidebar.closed { transform: translateX(-100%); width: 260px; }
                    .workspace { padding: 16px; }
                    
                    .mobile-overlay {
                        position: fixed;
                        top: 0; left: 0; right: 0; bottom: 0;
                        background: rgba(0,0,0,0.4);
                        z-index: 45;
                        display: none;
                        backdrop-filter: blur(2px);
                    }
                    .mobile-overlay.active { display: block; }
                }
            `}</style>
        </div>
    );
}
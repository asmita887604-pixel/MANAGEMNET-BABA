import Head from 'next/head';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Menu, X, Bell, Shield } from 'lucide-react';
import { Toaster } from 'react-hot-toast';

// IMPORT COMPONENTS
import AdminSidebar from '../../components/admin/AdminSidebar';
import AdminStats from '../../components/admin/AdminStats';
import VendorTable from '../../components/admin/VendorTable';
// NEW IMPORT
import AdminBookingTable from '../../components/admin/AdminBookingTable';
import AdminTreasury from '@/components/admin/AdminTreasury';
import AdsManager from '../../components/admin/AdsManager'; // --- NEW ---


export default function AdminDashboard() {
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');
    const [isLoading, setIsLoading] = useState(true);

    // --- NEW: URL TAB SYNC LOGIC ---
    useEffect(() => {
        if (router.isReady && router.query.tab) {
            setActiveTab(router.query.tab);
        }
    }, [router.isReady, router.query.tab]);

    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        // Shallow push updates the URL instantly
        router.push({ pathname: router.pathname, query: { tab: tabId } }, undefined, { shallow: true });
        // Auto-close sidebar on mobile
        if (window.innerWidth < 1024) setSidebarOpen(false);
    };

    // --- SECURITY CHECK ---
    useEffect(() => {
        const token = localStorage.getItem('admin_token');
        if (!token) {
            router.push('/admin/login');
        } else {
            setIsLoading(false);
        }
    }, [router]);

    const handleLogout = () => {
        localStorage.removeItem('admin_token'); 
        router.push('/admin/login');
    };

    const renderContent = () => {
        switch(activeTab) {
            case 'overview':
                return (
                    <div className="fade-in">
                        <AdminStats />
                        <div className="section-title">
                            <h3>Recent Registrations</h3>
                            <button className="link-btn" onClick={() => handleTabChange('vendors')}>Manage All</button>
                        </div>
                        <VendorTable /> 
                    </div>
                );
            case 'vendors':
                return (
                    <div className="fade-in">
                        <div className="mb-6">
                            <h2>Vendor Management</h2>
                            <p className="text-gray">Approve, suspend, or delete vendor accounts.</p>
                        </div>
                        <VendorTable />
                    </div>
                );
            // NEW HEAVY DASHBOARD TAB
            case 'bookings':
                return (
                    <div className="fade-in">
                        <div className="mb-6">
                            <h2>Transactions & Events</h2>
                            <p className="text-gray">God-Mode: View ledgers, venue PINs, and force-override system statuses.</p>
                        </div>
                        <AdminBookingTable />
                    </div>
                );

                case 'treasury':
                return (
                    <div className="fade-in">
                        <div className="mb-6">
                            <h2>Master Treasury</h2>
                            <p className="text-gray">Real-time macro overview of platform cash flow and liabilities.</p>
                        </div>
                        <AdminTreasury />
                    </div>
                );

                case 'ads':
                return (
                    <div className="fade-in">
                        <div className="mb-6">
                            <h2>Advt.</h2>
                            <p className="text-gray">Advertisment Management</p>
                        </div>
                        <AdsManager />
                    </div>
                );

                
            case 'reviews':
                return <div className="p-10 text-center text-gray-500">Review Moderation Module (Coming Soon)</div>;
            case 'settings':
                return <div className="p-10 text-center text-gray-500">Platform Settings Module (Coming Soon)</div>;
            default:
                return null;
        }
    };

    if (isLoading) return null; 

    return (
        <div className="dashboard-layout">
            <Head><title>Admin Panel | Management Baba</title></Head>
            <Toaster position="bottom-right" />

            <AdminSidebar 
                activeTab={activeTab} 
                setActiveTab={handleTabChange} 
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                handleLogout={handleLogout} 
            />

            <main className="main-content">
                <header className="top-bar">
                    <div className="left-actions">
                        <button className="toggle-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
                            {sidebarOpen ? <X size={20}/> : <Menu size={20}/>}
                        </button>
                        <h2 className="page-title">Super Admin</h2>
                    </div>
                    <div className="right-actions">
                        <div className="badge-wrap">
                            <Shield size={16} /> Secure Mode
                        </div>
                        <div className="icon-btn"><Bell size={20} /><div className="dot"></div></div>
                    </div>
                </header>

                <div className="workspace">
                    <div className="container">
                        {renderContent()}
                    </div>
                </div>
            </main>

            <style jsx>{`
                :global(body) { margin: 0; background: #f8fafc; font-family: 'Inter', sans-serif; }
                .dashboard-layout { display: flex; height: 100vh; overflow: hidden; }
                
                .main-content { flex: 1; display: flex; flex-direction: column; background: #f8fafc; min-width: 0; }
                
                .top-bar { height: 64px; background: white; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; position: sticky; top: 0; z-index: 40; }
                .left-actions { display: flex; align-items: center; gap: 16px; }
                .toggle-btn { background: transparent; border: none; cursor: pointer; color: #64748b; }
                .page-title { font-size: 1.1rem; font-weight: 700; color: #0f172a; margin: 0; }

                .right-actions { display: flex; align-items: center; gap: 16px; }
                .badge-wrap { display: flex; align-items: center; gap: 6px; background: #f0fdf4; color: #166534; padding: 6px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 600; border: 1px solid #bbf7d0; }
                .icon-btn { position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border-radius: 50%; border: 1px solid #e2e8f0; cursor: pointer; }
                .dot { position: absolute; top: 8px; right: 8px; width: 6px; height: 6px; background: #ef4444; border-radius: 50%; }

                .workspace { 
                    flex: 1; 
                    overflow-y: auto; 
                    padding: 32px; 
                    /* Hide scrollbar for Firefox & IE/Edge */
                    scrollbar-width: none; 
                    -ms-overflow-style: none; 
                }
                
                /* Hide scrollbar for Chrome, Safari & WebKit */
                .workspace::-webkit-scrollbar { 
                    display: none; 
                    width: 0; 
                    height: 0; 
                }
                .container { max-width: 1200px; margin: 0 auto; }

                /* --- PREMIUM PAGE HEADERS --- */
                :global(.mb-6) { margin-bottom: 36px !important; }
                :global(.mb-6 h2) { 
                    font-size: 1.8rem !important; 
                    font-weight: 900 !important; 
                    color: #0f172a !important; 
                    margin: 0 0 6px 0 !important; 
                    letter-spacing: -0.5px !important; 
                }
                :global(.text-gray) { 
                    color: #64748b !important; 
                    margin: 0 !important; 
                    font-size: 1rem !important; 
                    font-weight: 500 !important; 
                }

                /* --- PREMIUM SECTION TITLES & BUTTONS --- */
                :global(.section-title) { 
                    display: flex; justify-content: space-between; align-items: center; margin: 40px 0 20px !important; 
                }
                :global(.section-title h3) { 
                    margin: 0 !important; font-size: 1.4rem !important; font-weight: 700 !important; color: #0f172a !important; letter-spacing: -0.3px !important; 
                }
                
                :global(.link-btn) { 
                    background: #fff1f2 !important; 
                    color: #d0300f !important; 
                    padding: 8px 18px !important; 
                    border-radius: 20px !important; 
                    font-size: 0.85rem !important; 
                    font-weight: 700 !important; 
                    border: 1px solid #fda4af !important; 
                    cursor: pointer !important; 
                    transition: all 0.2s ease !important; 
                    box-shadow: 0 2px 4px rgba(208, 48, 15, 0.05) !important;
                }
                :global(.link-btn:hover) { 
                    background: #ffe4e6 !important; 
                    transform: translateY(-2px) !important; 
                    box-shadow: 0 4px 10px rgba(208, 48, 15, 0.15) !important;
                }
                .fade-in { animation: fadeIn 0.3s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
}
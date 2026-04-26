import { LayoutDashboard, Users, Star, Settings, LogOut, ShieldAlert, CreditCard, X, Megaphone } from 'lucide-react'; // --- ADDED Megaphone ---

export default function AdminSidebar({ activeTab, setActiveTab, sidebarOpen, setSidebarOpen, handleLogout }) {
    const menuItems = [
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={20} /> },
        { id: 'vendors', label: 'Vendor Management', icon: <Users size={20} /> },
        { id: 'bookings', label: 'Transactions & Events', icon: <CreditCard size={20} /> },
        { id: 'treasury', label: 'Treasury', icon: <CreditCard size={20} /> },  
        { id: 'ads', label: 'Ads Management', icon: <Megaphone size={20} /> }, // --- NEW ---
        { id: 'reviews', label: 'Review Moderation', icon: <Star size={20} /> },
        { id: 'settings', label: 'Platform Settings', icon: <Settings size={20} /> },
    ];

    return (
        <>
            {/* MOBILE BACKDROP */}
            <div 
                className={`mobile-backdrop ${sidebarOpen ? 'visible' : ''}`} 
                onClick={() => setSidebarOpen && setSidebarOpen(false)} 
            />

            <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
                <div className="sidebar-head">
                    <span className="logo-text">Admin<span className="brand-dot">.</span></span>
                    <button className="close-btn" onClick={() => setSidebarOpen && setSidebarOpen(false)}>
                        <X size={24} />
                    </button>
                </div>

                <nav className="nav-menu">
                    <p className="menu-label">CONTROLS</p>
                    {menuItems.map(item => (
                        <button 
                            key={item.id}
                            className={`nav-item ${activeTab === item.id ? 'active' : ''}`} 
                            onClick={() => setActiveTab(item.id)}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </button>
                    ))}
                    
                    <p className="menu-label mt-4">SYSTEM</p>
                    <button className="nav-item logout" onClick={() => {
                        handleLogout();
                        if (window.innerWidth < 1024 && setSidebarOpen) setSidebarOpen(false);
                    }}>
                        <LogOut size={20} />
                        <span>Logout</span>
                    </button>
                </nav>

                <div className="admin-profile">
                    <div className="avatar"><ShieldAlert size={18} /></div>
                    <div className="user-info">
                        <h5>Super Admin</h5>
                        <span>System Control</span>
                    </div>
                </div>
            </aside>

            <style jsx>{`
                .sidebar { 
                    width: 260px; 
                    background: white; 
                    border-right: 1px solid #e2e8f0; 
                    display: flex; 
                    flex-direction: column;
                    transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s ease;
                    z-index: 50;
                    white-space: nowrap;
                    overflow: hidden;
                    height: 100vh;
                    flex-shrink: 0;
                }
                .sidebar.closed { width: 78px; }

                .sidebar-head { height: 70px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; border-bottom: 1px solid #f1f5f9; flex-shrink: 0; }
                .logo-text { font-size: 1.5rem; font-weight: 700; color: #0f172a; letter-spacing: -0.5px; }
                .brand-dot { color: #d0300f; }
                
                .sidebar.closed .logo-text { display: none; }
                .sidebar.closed .sidebar-head { justify-content: center; padding: 0; }
                
                .close-btn { display: none; background: none; border: none; color: #64748b; cursor: pointer; }

                /* Hides scrollbar but allows scrolling */
                .nav-menu { flex: 1; padding: 24px 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; scrollbar-width: none; -ms-overflow-style: none; }
                .nav-menu::-webkit-scrollbar { display: none; width: 0; height: 0; background: transparent; }

                .menu-label { font-size: 0.75rem; font-weight: 700; color: #94a3b8; padding: 0 12px; margin-bottom: 8px; letter-spacing: 0.05em; text-transform: uppercase; }
                .sidebar.closed .menu-label, .sidebar.closed .user-info { display: none; }

                .nav-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 16px; border-radius: 8px; border: none; background: transparent; color: #64748b; font-size: 0.95rem; font-weight: 500; cursor: pointer; transition: all 0.2s; box-sizing: border-box; }
                .nav-item:hover { background: #f1f5f9; color: #0f172a; }
                .nav-item.active { background: #fff1f2; color: #d0300f; font-weight: 600; }
                .nav-item.logout { color: #ef4444; }
                .nav-item.logout:hover { background: #fef2f2; }

                .sidebar.closed .nav-item { justify-content: center; padding: 12px; }
                .sidebar.closed .nav-item span { display: none; }

                .admin-profile { padding: 20px; border-top: 1px solid #f1f5f9; display: flex; align-items: center; gap: 12px; background: white; flex-shrink: 0; }
                .avatar { width: 40px; height: 40px; background: #0f172a; color: white; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
                .user-info { display: flex; flex-direction: column; overflow: hidden; }
                .user-info h5 { margin: 0; font-size: 0.9rem; font-weight: 600; color: #0f172a; white-space: nowrap; }
                .user-info span { font-size: 0.75rem; color: #64748b; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }

                @media (max-width: 1024px) {
                    .sidebar { position: fixed; height: 100vh; transform: translateX(-100%); width: 260px !important; box-shadow: 10px 0 20px rgba(0,0,0,0.05); }
                    .sidebar.open { transform: translateX(0); }
                    .close-btn { display: block; }
                    .mobile-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 45; opacity: 0; pointer-events: none; transition: opacity 0.3s; backdrop-filter: blur(2px); }
                    .mobile-backdrop.visible { opacity: 1; pointer-events: auto; }
                }
            `}</style>
        </>
    );
}
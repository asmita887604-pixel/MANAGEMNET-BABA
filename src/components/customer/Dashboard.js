import Link from 'next/link';
import { Calendar, ShoppingBag, Clock, ShieldCheck, ArrowRight, Activity } from 'lucide-react';

export default function Dashboard({ customer, bookings = [], cartCount = 0 }) {
    // Safety check for bookings
    const safeBookings = Array.isArray(bookings) ? bookings : [];
    const pending = safeBookings.filter(b => b.status === 'pending').length;
    const approved = safeBookings.filter(b => b.status === 'approved').length;

    return (
        <div className="dashboard-wrapper">
            
            {/* 1. HERO BANNER */}
            <div className="hero-banner">
                <div className="hero-content">
                    <h2>Hello, {customer?.name?.split(' ')[0] || 'Customer'}! 👋</h2>
                    <p>Welcome to your event planning hub. You have <strong>{pending} pending</strong> requests.</p>
                </div>
                <div className="hero-stat">
                    <ShoppingBag size={20} className="icon"/>
                    <span>{cartCount} Shortlisted</span>
                </div>
            </div>

            {/* 2. STATS OVERVIEW */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="icon-wrapper orange"><Clock size={24} /></div>
                    <div className="stat-info">
                        <span className="value">{pending}</span>
                        <span className="label">Pending Requests</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="icon-wrapper green"><ShieldCheck size={24} /></div>
                    <div className="stat-info">
                        <span className="value">{approved}</span>
                        <span className="label">Confirmed Events</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="icon-wrapper blue"><Activity size={24} /></div>
                    <div className="stat-info">
                        <span className="value">{safeBookings.length}</span>
                        <span className="label">Total Activities</span>
                    </div>
                </div>
            </div>

            {/* 3. RECENT ACTIVITY */}
            <div className="recent-section">
                <div className="section-head">
                    <h3>Recent Bookings</h3>
                    <Link href="/customer/booking-management" className="view-link">
                        View All <ArrowRight size={16} />
                    </Link>
                </div>

                <div className="bookings-list">
                    {safeBookings.length > 0 ? (
                        safeBookings.slice(0, 4).map(b => (
                            <div key={b.id} className="booking-row">
                                <div className="b-info">
                                    <h4>{b.vendors?.name || 'Unknown Vendor'}</h4>
                                    <span>{b.service_details?.name}</span>
                                </div>
                                <div className="b-meta">
                                    <span className="price">{b.service_details?.price}</span>
                                    <span className={`status ${b.status}`}>{b.status}</span>
                                    
                                    {/* --- FIXED: MINI DESCRIPTIVE TAG --- */}
                                    {(() => {
                                        let sDetails = b.service_details || {};
                                        if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
                                        let pkgDetails = sDetails.details || null;
                                        if (typeof pkgDetails === 'string') try { pkgDetails = JSON.parse(pkgDetails); } catch(e){}

                                        const displayName = pkgDetails?.name || sDetails.name || '';
                                        const extraQty = parseInt(pkgDetails?.extraUnits) || 0;

                                        if (displayName && extraQty > 0) {
                                            return (
                                                <span style={{ fontSize: '0.65rem', color: '#d97706', background: '#fef3c7', padding: '4px 6px', borderRadius: '4px', marginTop: '6px', textAlign: 'right', fontWeight: '600', maxWidth: '120px', lineHeight: '1.2' }}>
                                                    Includes {pkgDetails?.unit_count || 1} base + {extraQty} extra {pkgDetails?.unit_type || 'units'}
                                                </span>
                                            );
                                        } else if (displayName && !displayName.toLowerCase().includes('custom') && !displayName.toLowerCase().includes('general')) {
                                            return (
                                                <span style={{ fontSize: '0.65rem', color: '#16a34a', background: '#dcfce7', padding: '4px 6px', borderRadius: '4px', marginTop: '6px', textAlign: 'right', fontWeight: '600', maxWidth: '120px', lineHeight: '1.2' }}>
                                                    Base Package Only
                                                </span>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="empty-state">
                            <div className="illustration">📅</div>
                            <p>No activity yet.</p>
                            <Link href="/" className="action-btn">Browse Vendors</Link>
                        </div>
                    )}
                </div>
            </div>

            <style jsx>{`
                .dashboard-wrapper { display: flex; flex-direction: column; gap: 32px; width: 100%; }

                /* HERO BANNER */
                .hero-banner { 
                    background: linear-gradient(135deg, #0f172a 0%, #334155 100%);
                    padding: 32px; border-radius: 20px; color: white;
                    display: flex; justify-content: space-between; align-items: center;
                    box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.3);
                }
                .hero-content h2 { margin: 0 0 8px 0; font-size: 1.8rem; letter-spacing: -0.5px; }
                .hero-content p { margin: 0; color: #cbd5e1; font-size: 1rem; opacity: 0.9; }
                
                .hero-stat { 
                    background: rgba(255,255,255,0.15); backdrop-filter: blur(10px);
                    padding: 8px 16px; border-radius: 30px; display: flex; align-items: center; gap: 8px;
                    border: 1px solid rgba(255,255,255,0.2); font-weight: 500; font-size: 0.9rem;
                }

                /* STATS GRID */
                .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; }
                .stat-card { 
                    background: white; padding: 24px; border-radius: 16px; 
                    border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 20px;
                    transition: transform 0.2s, box-shadow 0.2s;
                }
                .stat-card:hover { transform: translateY(-4px); box-shadow: 0 10px 20px rgba(0,0,0,0.05); border-color: #cbd5e1; }
                
                .icon-wrapper { width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center; }
                .icon-wrapper.orange { background: #fff7ed; color: #ea580c; }
                .icon-wrapper.green { background: #f0fdf4; color: #16a34a; }
                .icon-wrapper.blue { background: #eff6ff; color: #2563eb; }

                .stat-info { display: flex; flex-direction: column; }
                .stat-info .value { font-size: 1.8rem; font-weight: 700; color: #0f172a; line-height: 1; margin-bottom: 4px; }
                .stat-info .label { font-size: 0.85rem; color: #64748b; font-weight: 500; }

                /* RECENT ACTIVITY */
                .recent-section { background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; }
                .section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
                .section-head h3 { margin: 0; font-size: 1.25rem; color: #0f172a; font-weight: 700; }
                .view-link { display: flex; align-items: center; gap: 6px; color: #d0300f; font-size: 0.9rem; font-weight: 600; text-decoration: none; }

                .bookings-list { display: flex; flex-direction: column; gap: 16px; }
                .booking-row { 
                    display: flex; justify-content: space-between; align-items: center;
                    padding: 16px; background: #f8fafc; border-radius: 12px; border: 1px solid #f1f5f9;
                    transition: border-color 0.2s;
                }
                .booking-row:hover { border-color: #cbd5e1; }

                .b-info h4 { margin: 0 0 4px 0; font-size: 1rem; color: #0f172a; }
                .b-info span { font-size: 0.85rem; color: #64748b; }

                .b-meta { text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
                .price { font-weight: 700; color: #0f172a; font-size: 1rem; }
                .status { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; padding: 4px 10px; border-radius: 20px; }
                .status.pending { background: #fff7ed; color: #c2410c; }
                .status.approved { background: #f0fdf4; color: #15803d; }

                /* EMPTY STATE */
                .empty-state { text-align: center; padding: 60px 0; }
                .illustration { font-size: 3rem; margin-bottom: 16px; }
                .empty-state p { color: #64748b; margin: 0 0 16px 0; }
                .action-btn { display: inline-block; padding: 10px 20px; background: white; border: 2px solid #e2e8f0; border-radius: 8px; color: #0f172a; font-weight: 600; text-decoration: none; transition: all 0.2s; }
                .action-btn:hover { border-color: #d0300f; color: #d0300f; }

                @media (max-width: 640px) {
                    .hero-banner { flex-direction: column; align-items: flex-start; gap: 16px; }
                    .stats-grid { grid-template-columns: 1fr; }
                }
            `}</style>
        </div>
    );
}
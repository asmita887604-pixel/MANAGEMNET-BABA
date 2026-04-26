import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { TrendingUp, Users, Calendar, DollarSign, Star, ArrowRight, Copy, ExternalLink, Award, Check, Share2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import VendorCertificate from './VendorCertificate';

export default function VendorOverview({ user, bookings = [], onStatusUpdate, setActiveTab, onOpenEnquiry }) {
    const router = useRouter(); // <-- For Analytics Redirect
    const [showCertificate, setShowCertificate] = useState(false);
    
    // --- NEW: FETCH LIVE PROFILE VIEWS ---
    const [viewCount, setViewCount] = useState(0);
    useEffect(() => {
        if (user?.id) {
            fetch(`/api/analytics?vendorId=${user.id}`)
                .then(r => r.json())
                .then(d => { 
                    // FIXED: Now correctly sums up views from the new daily 'rawData' array
                    if (d.success && d.rawData) {
                        const totalViews = d.rawData.reduce((sum, row) => sum + (row.page_view || 0), 0);
                        setViewCount(totalViews); 
                    }
                })
                .catch(err => console.error("Error fetching overview analytics:", err));
        }
    }, [user?.id]);

    if (!user) return null;
    
    const pending = bookings.filter(b => b.status === 'pending').length;
    const total = bookings.length;
    
    const stats = [
        { label: 'Total Inquiries', value: total, icon: <Users size={18} />, change: 'All time' },
        { label: 'Pending Requests', value: pending, icon: <Calendar size={18} />, change: 'Action needed' },
        
        // --- FIXED: REDIRECTS TO THE NEW SLUG-BASED ANALYTICS URL ---
        { 
            label: 'Profile Views', 
            value: viewCount, 
            icon: <TrendingUp size={18} />, 
            change: 'View Analytics', 
            action: () => {
                if (user?.slug) {
                    router.push(`/${user.slug}/analytics`);
                } else {
                    toast.error("Please set up your profile slug first.");
                }
            } 
        },
        
        { label: 'Avg Rating', value: '4.9', icon: <Star size={18} />, change: 'Based on 8 reviews' },
    ];

    // --- UPDATED: NATIVE DEVICE SHARE WITH TRACKING ---
    const [copied, setCopied] = useState(false);
    
    const handleShare = async () => {
        if (!user?.slug) return;
        const shareUrl = `${window.location.origin}/vendor/${user.slug}`;
        
        const shareData = {
            title: user.name ? `${user.name} on Management Baba` : 'Vendor Profile',
            text: `Check out my professional profile and packages on Management Baba!`,
            url: shareUrl
        };

        // Track the share event in Analytics
        fetch('/api/analytics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ vendorId: user.id, eventType: 'share' })
        }).catch(err => console.error("Failed to track share", err));

        if (navigator.share) {
            try {
                await navigator.share(shareData);
            } catch (err) {
                console.log('Share cancelled or failed:', err);
            }
        } else {
            // Fallback: Copy to clipboard if native share is unavailable
            navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            toast.success('Link copied to clipboard!');
            setTimeout(() => setCopied(false), 2000);
        }
    };

    // Format Vendor Status for the UI dynamically
    const getStatusDisplay = (status) => {
        switch(status) {
            case 'approved': return { label: 'Active & Verified', color: '#22c55e' }; // Green
            case 'updating': return { label: 'Updates Under Review', color: '#3b82f6' }; // Blue
            case 'pending': return { label: 'Profile Under Review', color: '#f59e0b' }; // Orange
            case 'rejected': return { label: 'Action Required (Rejected)', color: '#ef4444' }; // Red
            case 'suspended': return { label: 'Account Suspended', color: '#991b1b' }; // Dark Red
            default: return { label: 'Pending Setup', color: '#64748b' }; // Gray
        }
    };
    const vendorStatusInfo = getStatusDisplay(user.status);

    return (
        <div className="overview-container">
            {/* 1. WELCOME BANNER */}
            <div className="welcome-card">
                <div className="wc-text">
                    <h2>Hello, {user.owner_name || user.name.split(' ')[0]}! 👋</h2>
                    <p>You have {pending} new requests waiting for your approval.</p>
                </div>
                <div className="wc-status">
                    <span 
                        className="status-dot" 
                        style={{ backgroundColor: vendorStatusInfo.color, boxShadow: `0 0 8px ${vendorStatusInfo.color}` }}
                    ></span>
                    <span style={{ color: vendorStatusInfo.color === '#ef4444' || vendorStatusInfo.color === '#991b1b' ? '#fca5a5' : 'inherit' }}>
                        Status: <strong>{vendorStatusInfo.label}</strong>
                    </span>
                </div>
            </div>

            {/* --- VERIFIED PARTNER CERTIFICATE BANNER (Compact & Responsive) --- */}
            {user?.status === 'approved' && (
                <div className="certificate-banner">
                    <div className="cb-content">
                        <div className="cb-icon-wrapper">
                            <Award size={24} color="#d0300f" />
                        </div>
                        <div className="cb-text-group">
                            <h3>Verified Partner Certificate</h3>
                            <p>You are a certified vendor on Management Baba.</p>
                        </div>
                    </div>
                    <button onClick={() => setShowCertificate(true)} className="cb-btn">
                        <Award size={16} /> View Certificate
                    </button>
                </div>
            )}
            
            {/* 2. ANALYTICS GRID (Now 2x2 on Mobile) */}
            <div className="stats-grid">
                {stats.map((stat, i) => (
                    <div 
                        key={i} 
                        className="stat-card" 
                        onClick={stat.action} 
                        style={{ cursor: stat.action ? 'pointer' : 'default' }}
                    >
                        <div className="stat-header">
                            <span className="stat-icon">{stat.icon}</span>
                            <span 
                                className="stat-change" 
                                style={{ 
                                    color: stat.action ? '#d0300f' : '#16a34a', 
                                    background: stat.action ? '#fff1f2' : '#f0fdf4' 
                                }}
                            >
                                {stat.change}
                            </span>
                        </div>
                        <h3>{stat.value}</h3>
                        <p>{stat.label}</p>
                    </div>
                ))}
            </div>

            {/* 3. RECENT INQUIRIES LIST (Connected to Data) */}
            <div className="layout-grid">
                <div className="content-col">
                    <div className="section-card">
                        <div className="sc-header">
                            <h3>Recent Inquiries</h3>
                            <button className="link-btn" onClick={() => setActiveTab('inquiries')}>View All</button>
                        </div>
                        
                        {bookings.length > 0 ? (
                            <div className="inquiry-list">
                                {bookings.slice(0, 5).map(b => (
                                    <div key={b.id} className="inquiry-item">
                                        <div className="ii-info">
                                            <h4>{b.customers?.name || 'New Customer'}</h4>
                                            <p className="pkg-name">{b.service_details?.name || 'General Enquiry'}</p>
                                            <span className="date">{new Date(b.created_at).toLocaleDateString()}</span>
                                        </div>
                                        
                                        <div className="ii-actions">
                                            {b.status === 'pending' ? (
                                                <button 
                                                    className="action-btn preview-btn" 
                                                    onClick={() => onOpenEnquiry(b)}
                                                >
                                                    Preview Details
                                                </button>
                                            ) : (
                                                <span className={`status-badge ${b.status}`}>{b.status}</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-state">
                                <div className="illustration">📩</div>
                                <p>No new inquiries yet.</p>
                                <span>Share your profile to get more bookings!</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT: Ads / Promo & Public Profile */}
                <div className="side-col">
                    
                    {/* --- UPDATED: SHAREABLE LINK CARD --- */}
                    {user?.slug && (
                        <div className="share-card">
                            <div className="share-header">
                                <h4>Your Public Profile</h4>
                            </div>
                            <p>Share your published page with customers to get direct inquiries!</p>
                            
                            <div className="share-actions">
                                <button className="share-btn-full" onClick={handleShare}>
                                    {copied ? <Check size={18} /> : <Share2 size={18} />}
                                    {copied ? 'Link Copied!' : 'Share Profile'}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="ad-card">
                        <div className="ad-badge">PROMO</div>
                        <h4>Boost your Visibility</h4>
                        <p>Get listed on the homepage and reach 3x more customers.</p>
                        <button className="ad-btn">Upgrade Plan <ArrowRight size={16}/></button>
                    </div>
                </div>
            </div>

            {/* --- SEPARATED CERTIFICATE MODAL COMPONENT --- */}
            <VendorCertificate 
                user={user} 
                show={showCertificate} 
                onClose={() => setShowCertificate(false)} 
            />

            <style jsx>{`
                .overview-container { display: flex; flex-direction: column; gap: 24px; }

                /* WELCOME CARD */
                .welcome-card { 
                    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); 
                    color: white; padding: 24px; border-radius: 10px; 
                    display: flex; justify-content: space-between; align-items: center;
                    box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
                }
                .wc-text h2 { margin: 0 0 4px 0; font-size: 1.5rem; }
                .wc-text p { margin: 0; color: #94a3b8; font-size: 0.95rem; }
                
                .wc-status { 
                    background: rgba(255,255,255,0.1); padding: 8px 16px; border-radius: 20px; 
                    display: flex; align-items: center; gap: 8px; font-size: 0.85rem; border: 1px solid rgba(255,255,255,0.1);
                }
                .status-dot { width: 8px; height: 8px; border-radius: 50%; transition: all 0.3s; }

                /* --- CERTIFICATE BANNER STYLES (COMPACTED) --- */
                .certificate-banner { 
                    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); 
                    border-radius: 10px; 
                    color: white; 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    padding: 16px 24px; /* Reduced from 24px 32px for sleeker look */
                    margin-bottom: 8px; /* Tighter layout */
                    gap: 16px;
                }
                .cb-content { display: flex; align-items: center; gap: 12px; }
                .cb-icon-wrapper { background: #fbbf24; padding: 10px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
                .cb-text-group h3 { margin: 0 0 2px 0; font-size: 1.1rem; color: #f8fafc; font-weight: 700; }
                .cb-text-group p { margin: 0; color: #94a3b8; font-size: 0.85rem; }
                
                .cb-btn { 
                    background: #fbbf24; color: #0f172a; border: none; padding: 8px 16px; 
                    border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; 
                    align-items: center; gap: 6px; transition: 0.2s; font-size: 0.85rem;
                    white-space: nowrap;
                }
                .cb-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(251, 191, 36, 0.3); }

                /* STATS GRID */
                .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
                .stat-card { background: white; padding: 20px; border-radius: 10px; border: 1px solid #e2e8f0; transition: transform 0.2s; }
                .stat-card:hover { border-color: #cbd5e1; }
                
                .stat-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
                .stat-icon { background: #f8fafc; color: #0f172a; padding: 8px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
                .stat-change { font-size: 0.7rem; color: #16a34a; background: #f0fdf4; padding: 2px 6px; border-radius: 4px; font-weight: 600; }
                
                .stat-card h3 { font-size: 1.6rem; font-weight: 700; color: #0f172a; margin: 0; line-height: 1; }
                .stat-card p { color: #64748b; font-size: 0.85rem; margin: 6px 0 0 0; }

                /* LAYOUT GRID */
                .layout-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; }
                
                .section-card { background: white; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px; height: 100%; }
                .sc-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
                .sc-header h3 { margin: 0; font-size: 1.1rem; color: #0f172a; font-weight: 700; }
                .link-btn { background: none; border: none; color: #d0300f; font-weight: 600; cursor: pointer; font-size: 0.9rem; }

                /* INQUIRY LIST STYLES */
                .inquiry-list { display: flex; flex-direction: column; gap: 12px; }
                .inquiry-item { 
                    display: flex; justify-content: space-between; align-items: center; 
                    padding: 16px; background: #f8fafc; border-radius: 12px; border: 1px solid #f1f5f9; 
                }
                .ii-info h4 { margin: 0 0 2px; font-size: 0.95rem; color: #0f172a; font-weight: 700; }
                .pkg-name { margin: 0; font-size: 0.85rem; color: #475569; font-weight: 500; }
                .date { font-size: 0.75rem; color: #94a3b8; display: block; margin-top: 4px; }

                .ii-actions { display: flex; gap: 8px; align-items: center; }
                .action-btn { 
                    border: none; padding: 8px 12px; border-radius: 8px; cursor: pointer; 
                    font-weight: 600; font-size: 0.85rem; display: flex; align-items: center; gap: 6px; transition: all 0.2s; 
                }
                .action-btn.approve { background: #0f172a; color: white; }
                .action-btn.approve:hover { background: #22c55e; }
                
                .action-btn.reject { background: white; border: 1px solid #e2e8f0; color: #64748b; }
                .action-btn.reject:hover { border-color: #ef4444; color: #ef4444; }

                .status-badge { font-size: 0.75rem; padding: 4px 10px; border-radius: 20px; font-weight: 700; text-transform: uppercase; }
                .status-badge.approved { background: #f0fdf4; color: #15803d; }
                .status-badge.rejected { background: #fef2f2; color: #991b1b; }

                /* EMPTY STATE */
                .empty-state { text-align: center; padding: 40px 20px; color: #94a3b8; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; }
                .illustration { font-size: 2rem; margin-bottom: 10px; }
                .empty-state p { margin: 0 0 4px 0; font-weight: 600; color: #475569; }
                .empty-state span { font-size: 0.85rem; }

                /* RIGHT COLUMN */
                .side-col { display: flex; flex-direction: column; gap: 24px; }
                
                /* SHARE CARD STYLES */
                .share-card { background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
                .share-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
                .share-header h4 { margin: 0; font-size: 1.1rem; color: #0f172a; font-weight: 700; }
                .share-card p { margin: 0 0 20px 0; font-size: 0.9rem; color: #64748b; line-height: 1.4; }
                .share-actions { display: flex; gap: 12px; }

                .share-btn-full { 
                    width: 100%; 
                    display: flex; 
                    justify-content: center; 
                    align-items: center; 
                    gap: 10px; 
                    background: #0f172a; 
                    color: white; 
                    border: none; 
                    padding: 12px; 
                    border-radius: 8px; 
                    font-weight: 700; 
                    font-size: 0.95rem; 
                    cursor: pointer; 
                    transition: 0.2s; 
                }
                .share-btn-full:hover { background: #d0300f; transform: translateY(-1px); }
                
                .view-btn { flex: 1; display: flex; justify-content: center; align-items: center; gap: 6px; background: #f8fafc; color: #0f172a; text-decoration: none; padding: 10px; border-radius: 8px; font-weight: 600; font-size: 0.9rem; border: 1px solid #e2e8f0; transition: 0.2s; }
                .view-btn:hover { background: #f1f5f9; border-color: #cbd5e1; }
                .copy-btn { flex: 1; display: flex; justify-content: center; align-items: center; gap: 6px; background: #0f172a; color: white; border: none; padding: 10px; border-radius: 8px; font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: 0.2s; }
                .copy-btn:hover { background: #1e293b; }
                
                .ad-card { background: linear-gradient(135deg, #d0300f 0%, #ea580c 100%); color: white; padding: 24px; border-radius: 16px; }
                .ad-badge { background: white; color: #d0300f; font-size: 0.7rem; font-weight: 700; padding: 4px 8px; border-radius: 4px; display: inline-block; margin-bottom: 10px; }
                .ad-card h4 { margin: 0 0 8px 0; font-size: 1.2rem; font-weight: 700; }
                .ad-card p { margin: 0 0 20px 0; font-size: 0.9rem; opacity: 0.9; line-height: 1.4; }
                .ad-btn { background: white; color: #d0300f; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 6px; font-size: 0.9rem; }

                .preview-btn { background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; }
                .preview-btn:hover { background: #e2e8f0; }

                /* --- MOBILE RESPONSIVE UPDATES --- */
                @media (max-width: 900px) {
                    .layout-grid { grid-template-columns: 1fr; }
                    .welcome-card { flex-direction: column; align-items: flex-start; gap: 16px; }
                    
                    /* Fix Certificate Banner */
                    .certificate-banner { flex-direction: column; align-items: flex-start; padding: 16px; gap: 12px; }
                    .cb-btn { width: 100%; justify-content: center; margin-top: 4px; }
                    
                    /* Force 2x2 Grid for Analytics */
                    .stats-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
                    .stat-card { padding: 16px 12px; }
                    .stat-card h3 { font-size: 1.4rem; }
                    .stat-icon { padding: 6px; }
                    
                    .section-card { padding: 16px; }
                    .inquiry-item { flex-direction: column; align-items: flex-start; gap: 12px; }
                    .ii-actions { width: 100%; }
                    .ii-actions button { width: 100%; justify-content: center; }
                }
            `}</style>
        </div>
    );
}
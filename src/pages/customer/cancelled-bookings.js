import DashboardLayout from '../../components/customer/DashboardLayout';
import { useState, useEffect } from 'react';
import { AlertTriangle, ArrowLeft, Package, Calendar, Receipt, XCircle } from 'lucide-react';
import Link from 'next/link';

export default function CancelledBookingsPage() {
    const [cancelledBookings, setCancelledBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- 100% PRESERVED FETCH LOGIC ---
    useEffect(() => {
        const fetchBookings = async () => {
            const stored = localStorage.getItem('customer_data');
            if (!stored) return;
            const customer = JSON.parse(stored);

            try {
                const res = await fetch('/api/customer-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getCustomerBookings', payload: { customerId: customer.id } })
                });
                const data = await res.json();
                
                if(data.success) {
                    setCancelledBookings(data.bookings.filter(b => b.status === 'cancelled'));
                }
            } catch (error) { 
                console.error(error); 
            } finally { 
                setLoading(false); 
            }
        };
        fetchBookings();
    }, []);

    const formatTime = (d) => {
        if (isNaN(d.getTime())) return 'N/A';
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        let hrs = d.getHours();
        const mins = String(d.getMinutes()).padStart(2, '0');
        const ampm = hrs >= 12 ? 'PM' : 'AM';
        return `${day}/${month}/${year} ${hrs % 12 || 12}:${mins} ${ampm}`;
    };

    return (
        <DashboardLayout title="Cancelled History">
            <div className="bookings-container">
                
                {/* --- PREMIUM HEADER AREA --- */}
                <div className="page-header">
                    <div className="header-top-row">
                        <div>
                            <h2>Cancelled Bookings</h2>
                            <p>Review your past cancelled events and refunds.</p>
                        </div>
                        <Link href="/customer/dashboard" className="back-btn">
                            <ArrowLeft size={16}/> Back to Active Bookings
                        </Link>
                    </div>
                </div>

                {loading ? (
                    <div className="loader">
                        <span className="loading-dots">Loading history</span>
                    </div>
                ) : cancelledBookings.length === 0 ? (
                    <div className="empty-state">
                        <AlertTriangle size={48} className="empty-icon" color="#cbd5e1" />
                        <h3>No Cancelled Bookings</h3>
                        <p>You do not have any cancelled bookings in your history.</p>
                    </div>
                ) : (
                    <div className="cards-grid">
                        {cancelledBookings.map(b => {
                            const cancelDateObj = new Date(b.updated_at || b.created_at);
                            
                            // Category parser identical to your confirmed bookings
                            let primaryCat = 'SERVICE';
                            if (b.vendors?.category) {
                                let rawCats = [];
                                if (Array.isArray(b.vendors.category)) rawCats = b.vendors.category;
                                else if (typeof b.vendors.category === 'string') {
                                    try { const parsed = JSON.parse(b.vendors.category); rawCats = Array.isArray(parsed) ? parsed : [parsed]; }
                                    catch(e) { rawCats = b.vendors.category.split(','); }
                                }
                                primaryCat = String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
                            }

                            // Price parser
                            const sDetails = b.service_details || {};
                            const priceStr = sDetails.price || '0';
                            const amountVal = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;

                            return (
                                <div key={b.id} className="prem-card">
                                    
                                    {/* --- CARD HEADER (PREMIUM CANCELLED STYLE) --- */}
                                    <div className="prem-header">
                                        <div className="header-top">
                                            <div className="badge-row">
                                                <span className="booking-id">#{String(b.id).split('-')[0].toUpperCase()}</span>
                                                <span className="cat-badge">{primaryCat}</span>
                                            </div>
                                            <span className="timestamp red-stamp">
                                                <XCircle size={12}/> Cancelled: {formatTime(cancelDateObj)}
                                            </span>
                                        </div>
                                        <div className="header-main">
                                            <h3 className="vendor-name">{b.vendors?.name || 'Unknown Vendor'}</h3>
                                            <span className="status-pill cancelled">Cancelled</span>
                                        </div>
                                    </div>

                                    {/* --- CARD BODY --- */}
                                    <div className="card-body">
                                        <div className="info-grid">
                                            <div className="info-block">
                                                <span className="info-lbl"><Package size={14}/> Package / Service</span>
                                                <span className="info-val">{sDetails.name || 'Custom Booking'}</span>
                                            </div>
                                            <div className="info-block">
                                                <span className="info-lbl"><Calendar size={14}/> Scheduled Date</span>
                                                <span className="info-val strike-text">
                                                    {sDetails.dates || sDetails.event_dates || new Date(b.created_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <div className="info-block full-width">
                                                <span className="info-lbl"><Receipt size={14}/> Cancelled Value</span>
                                                <span className="info-val red-text">₹{amountVal.toLocaleString()}</span>
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <style jsx>{`
                /* TYPOGRAPHY STRICT LIMIT: Max font-weight 700 */
                * { font-family: 'Inter', system-ui, sans-serif; }
                
                .bookings-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
                
                /* --- HEADER --- */
                .page-header { margin-bottom: 24px; }
                .header-top-row { display: flex; justify-content: space-between; align-items: flex-end; }
                .page-header h2 { margin: 0 0 6px; font-size: 1.5rem; font-weight: 700; color: #0f172a; }
                .page-header p { margin: 0; color: #64748b; font-size: 0.95rem; font-weight: 500; }
                
                .back-btn { 
                    display: flex; align-items: center; gap: 8px; 
                    background: white; border: 1px solid #cbd5e1; 
                    color: #0f172a; padding: 10px 16px; 
                    border-radius: 8px; font-weight: 700; font-size: 0.85rem; 
                    text-decoration: none; transition: 0.2s; 
                }
                .back-btn:hover { background: #f8fafc; border-color: #94a3b8; }

                /* --- EMPTY STATE & LOADER --- */
                .empty-state { padding: 80px 20px; text-align: center; background: white; border: 1px dashed #cbd5e1; border-radius: 12px; grid-column: 1 / -1; }
                .empty-icon { margin-bottom: 16px; opacity: 0.6; }
                .empty-state h3 { margin: 0 0 8px; color: #0f172a; font-size: 1.25rem; font-weight: 700; }
                .empty-state p { margin: 0; color: #64748b; font-weight: 500; font-size: 0.95rem; }

                .loader { padding: 80px; text-align: center; color: #0f172a; font-weight: 700; font-size: 1.1rem; }
                .loading-dots::after { content: ' .'; animation: dots 1.5s steps(4, end) infinite; }
                @keyframes dots { 0%, 20% { color: transparent; } 40% { color: inherit; } 100% { color: inherit; text-shadow: .25em 0 0 inherit, .5em 0 0 inherit; } }

                /* --- GRID --- */
                .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(400px, 1fr)); gap: 24px; margin-bottom: 24px; }

                /* --- PREMIUM CARD UI --- */
                .prem-card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px -10px rgba(15,23,42,0.05); overflow: hidden; display: flex; flex-direction: column; transition: 0.2s; }
                .prem-card:hover { border-color: #cbd5e1; box-shadow: 0 15px 35px -10px rgba(15,23,42,0.08); }
                
                /* CARD HEADER */
                .prem-header { padding: 20px; border-bottom: 1px dashed #e2e8f0; background: #fffcfc; }
                .header-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
                .badge-row { display: flex; gap: 8px; align-items: center; }
                .booking-id { font-size: 0.75rem; font-weight: 700; color: #64748b; background: #f8fafc; padding: 4px 8px; border-radius: 6px; border: 1px solid #e2e8f0; }
                .cat-badge { font-size: 0.7rem; font-weight: 700; color: #d0300f; background: rgba(208,48,15,0.1); padding: 4px 8px; border-radius: 6px; border: 1px solid rgba(208,48,15,0.2); }
                .timestamp { font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; gap: 4px; }
                .red-stamp { color: #dc2626; }
                
                .header-main { display: flex; justify-content: space-between; align-items: center; }
                .vendor-name { margin: 0; font-size: 1.15rem; font-weight: 700; color: #0f172a; }
                .status-pill { padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
                .status-pill.cancelled { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }

                /* CARD BODY */
                .card-body { padding: 20px; background: #ffffff; }
                .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
                .info-block { display: flex; flex-direction: column; gap: 4px; }
                .info-block.full-width { grid-column: 1 / -1; background: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; }
                .info-lbl { font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; display: flex; align-items: center; gap: 6px; }
                .info-lbl svg { color: #94a3b8; }
                .info-val { font-size: 0.95rem; font-weight: 600; color: #0f172a; }
                .strike-text { text-decoration: line-through; color: #94a3b8; }
                .red-text { color: #dc2626; font-size: 1.1rem; }

                /* --- MOBILE RESPONSIVE --- */
                @media (max-width: 768px) {
                    .bookings-container { padding: 16px 10px; }
                    
                    .header-top-row { flex-direction: column; align-items: flex-start; gap: 16px; }
                    .back-btn { width: 100%; justify-content: center; }

                    .cards-grid { grid-template-columns: 1fr; gap: 16px; }
                    
                    /* FIXED MOBILE HEADER STACKING */
                    .header-top { 
                        display: grid; 
                        grid-template-columns: 1fr auto; 
                        gap: 8px 12px; 
                        align-items: flex-start;
                    }
                    .badge-row { display: contents; }
                    .booking-id { grid-column: 1; grid-row: 1; width: fit-content; }
                    .timestamp { grid-column: 1; grid-row: 2; }
                    .cat-badge { grid-column: 2; grid-row: 1; text-align: right; margin-top: -2px; }

                    .info-grid { grid-template-columns: 1fr; gap: 12px; }
                }
            `}</style>
        </DashboardLayout>
    );
}
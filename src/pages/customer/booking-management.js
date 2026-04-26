import DashboardLayout from '../../components/customer/DashboardLayout';
import BookingManagement from '../../components/customer/BookingManagement'; 
import { useState, useEffect } from 'react';

export default function BookingManagementPage() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchBookings = async () => {
            const stored = localStorage.getItem('customer_data');
            if (!stored) return;
            const customer = JSON.parse(stored);

            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'getCustomerBookings', payload: { customerId: customer.id } })
            });
            const data = await res.json();
            if(data.success) setBookings(data.bookings);
            setLoading(false);
        };
        fetchBookings();
    }, []);

    return (
        <DashboardLayout title="Booking Management">
            
            {loading ? (
                <div className="bl-wrapper">
                    {/* Skeleton Tabs */}
                    <div className="tab-container" style={{ marginBottom: '8px' }}>
                        <div className="skel-box" style={{ height: '34px', width: '80px', borderRadius: '24px' }}></div>
                        <div className="skel-box" style={{ height: '34px', width: '100px', borderRadius: '24px' }}></div>
                        <div className="skel-box" style={{ height: '34px', width: '100px', borderRadius: '24px' }}></div>
                    </div>
                    
                    {/* Skeleton Cards Grid */}
                    <div className="bl-grid">
                        {[...Array(3)].map((_, i) => (
                            <div key={`skel-${i}`} className="bl-card">
                                <div className="card-header" style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', marginBottom: '16px' }}>
                                    <div className="skel-box" style={{ height: '20px', width: '60%' }}></div>
                                    <div className="skel-box" style={{ height: '18px', width: '35%', borderRadius: '12px' }}></div>
                                </div>
                                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, marginBottom: '20px' }}>
                                    <div className="skel-box" style={{ height: '40px', width: '100%', borderRadius: '8px' }}></div>
                                    <div className="skel-box" style={{ height: '40px', width: '100%', borderRadius: '8px' }}></div>
                                    <div className="skel-box" style={{ height: '60px', width: '100%', borderRadius: '8px', marginTop: 'auto' }}></div>
                                </div>
                                <div className="card-footer" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
                                    <div className="skel-box" style={{ height: '38px', width: '100%', borderRadius: '8px' }}></div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <style jsx>{`
                        .bl-wrapper { width: 100%; display: flex; flex-direction: column; gap: 20px; }
                        .tab-container { display: flex; gap: 8px; flex-wrap: wrap; }
                        .bl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
                        .bl-card { 
                            background: #ffffff; 
                            border: 1px solid #e2e8f0; 
                            border-radius: 12px; 
                            padding: 20px; 
                            display: flex; 
                            flex-direction: column; 
                            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.02); 
                        }
                        .skel-box { 
                            background: #e2e8f0; 
                            border-radius: 4px; 
                            animation: pulse 1.5s infinite ease-in-out; 
                        }
                        
                        @keyframes pulse { 
                            0% { opacity: 1; } 
                            50% { opacity: 0.4; } 
                            100% { opacity: 1; } 
                        }

                        @media (max-width: 768px) {
                            .bl-grid { grid-template-columns: 1fr; gap: 16px; }
                            .bl-card { padding: 16px; }
                        }
                    `}</style>
                </div>
            ) : (
                <BookingManagement bookings={bookings} />
            )}
        </DashboardLayout>
    );
}
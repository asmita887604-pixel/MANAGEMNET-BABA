import DashboardLayout from '../../components/customer/DashboardLayout';
import MyConfirmedBookings from '../../components/customer/MyConfirmedBookings'; 
import { useState, useEffect } from 'react';

export default function MyBookingsPage() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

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
                    // FILTER: Only show bookings that have passed the Payment Phase
                    const confirmedBookings = data.bookings.filter(b => b.status === 'confirmed' || b.status === 'completed');
                    setBookings(confirmedBookings);
                }
            } catch (error) {
                console.error("Failed to fetch confirmed bookings:", error);
            } finally {
                setLoading(false);
            }
        };
        
        fetchBookings();
    }, []);

    return (
        <DashboardLayout title="My Events">
            
            
            {loading ? (
                <div className="loader">Loading your event passports...</div>
            ) : (
                <MyConfirmedBookings bookings={bookings} />
            )}

            <style jsx>{`
                .header-area { margin-bottom: 32px; background: white; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; }
                .header-area h2 { margin: 0 0 8px 0; color: #0f172a; font-size: 1.75rem; font-weight: 700; }
                .header-area p { margin: 0; color: #64748b; font-size: 1rem; line-height: 1.5; }
                .loader { padding: 40px; text-align: center; color: #94a3b8; font-weight: 500; border: 2px dashed #cbd5e1; border-radius: 12px; }
            `}</style>
        </DashboardLayout>
    );
}
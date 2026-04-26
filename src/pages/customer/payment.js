import DashboardLayout from '../../components/customer/DashboardLayout';
import Payment from '../../components/customer/Payment'; 
import { useState, useEffect } from 'react';

export default function PaymentPage() {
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
                    // FILTER: Only show bookings that the vendor has approved (Needs Payment)
                    const confirmedBookings = data.bookings.filter(b => b.status === 'approved');
                    setBookings(confirmedBookings);
                }
            } catch (error) {
                console.error("Failed to fetch pending payments:", error);
            } finally {
                setLoading(false);
            }
        };
        
        fetchBookings();
    }, []);

    return (
        <DashboardLayout title="Payments">
            
            
            {loading ? (
                <div className="loader">Loading your payments...</div>
            ) : (
                <Payment bookings={bookings} />
            )}

            <style jsx>{`
                .header-area { margin-bottom: 24px; }
                .header-area h2 { margin: 0 0 8px 0; color: #0f172a; font-size: 1.75rem; font-weight: 700; }
                .header-area p { margin: 0; color: #64748b; font-size: 1rem; }
                .loader { padding: 40px; text-align: center; color: #94a3b8; font-weight: 500; }
            `}</style>
        </DashboardLayout>
    );
}
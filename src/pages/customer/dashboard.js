import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/customer/DashboardLayout'; // The Layout (Fixes Width & Sidebar)
import Dashboard from '../../components/customer/Dashboard'; // The Overview Component
import { toast } from 'react-hot-toast';

export default function CustomerDashboardPage() {
    const [bookings, setBookings] = useState([]);
    const [cartCount, setCartCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [customer, setCustomer] = useState(null);

    useEffect(() => {
        const loadData = async () => {
            const stored = localStorage.getItem('customer_data');
            if (!stored) return; // Layout handles redirect
            
            const custData = JSON.parse(stored);
            setCustomer(custData);

            try {
                // Fetch Data in Parallel for Speed
                const [resBook, resCart] = await Promise.all([
                    fetch('/api/customer-gateway', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'getCustomerBookings', payload: { customerId: custData.id } })
                    }),
                    fetch('/api/customer-gateway', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'getCart', payload: { customerId: custData.id } })
                    })
                ]);

                const bookData = await resBook.json();
                const cartData = await resCart.json();

                if (bookData.success) setBookings(bookData.bookings);
                if (cartData.success) setCartCount(cartData.items.length);

            } catch (e) {
                console.error("Dashboard Load Error", e);
                toast.error("Could not load dashboard data");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    return (
        <DashboardLayout title="Overview">
            {loading ? (
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading your dashboard...</p>
                </div>
            ) : (
                <Dashboard 
                    customer={customer} 
                    bookings={bookings} 
                    cartCount={cartCount} 
                />
            )}

            <style jsx>{`
                .loading-state { 
                    display: flex; flex-direction: column; align-items: center; justify-content: center; 
                    height: 60vh; color: #64748b; 
                }
                .spinner {
                    width: 40px; height: 40px; border: 4px solid #e2e8f0; 
                    border-top-color: #d0300f; border-radius: 50%; animation: spin 1s linear infinite;
                    margin-bottom: 16px;
                }
                @keyframes spin { to { transform: rotate(360deg); } }
            `}</style>
        </DashboardLayout>
    );
}
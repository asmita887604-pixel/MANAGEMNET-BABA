import DashboardLayout from '../../components/customer/DashboardLayout';
import VendorShortlistCard from '../../components/customer/Shortlist';
import EnquiryModal from '../../components/vendor-profile/EnquiryModal';
import Head from 'next/head';
import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Star } from 'lucide-react';
import { useRouter } from 'next/router';
import { createClient } from '@supabase/supabase-js';

// We initialize directly to ensure we get ALL vendor data (images, location) that the gateway drops
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// Premium Skeleton Card Component
function SkeletonCard() {
    return (
        <div className="sk-card">
            <div className="sk-header">
                <div className="sk-img"></div>
                <div className="sk-col">
                    <div className="sk-title"></div>
                    <div className="sk-loc"></div>
                </div>
            </div>
            <div className="sk-body">
                <div className="sk-price-block"></div>
            </div>
            <div className="sk-footer">
                <div className="sk-btn"></div>
            </div>
            <style jsx>{`
                .sk-card { background: white; border-radius: 12px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 16px; padding: 16px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.03); }
                .sk-header { display: flex; gap: 16px; align-items: flex-start; flex-direction: column; }
                .sk-img { width: 100%; height: 160px; background: #e2e8f0; border-radius: 8px; animation: pulse 1.5s infinite; }
                .sk-col { flex: 1; display: flex; flex-direction: column; gap: 8px; width: 100%; }
                .sk-title { height: 18px; background: #e2e8f0; width: 70%; border-radius: 4px; }
                .sk-loc { height: 14px; background: #f1f5f9; width: 40%; border-radius: 4px; }
                .sk-body { padding: 12px 16px; flex: 1; }
                .sk-price-block { height: 40px; background: #f8fafc; border-radius: 8px; }
                .sk-footer { padding: 16px; border-top: 1px solid #f1f5f9; }
                .sk-btn { height: 38px; background: #e2e8f0; border-radius: 8px; width: 100%; }
                
                @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }
                
                @media (min-width: 640px) {
                    .sk-header { flex-direction: row; align-items: flex-start; gap: 16px; }
                    .sk-img { width: 120px; height: 120px; }
                    .sk-title { width: 60%; }
                    .sk-loc { width: 30%; }
                }
            `}</style>
        </div>
    );
}

export default function Shortlist() {
    const router = useRouter();
    const [shortlistedVendors, setShortlistedVendors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [skeletonLoading, setSkeletonLoading] = useState(true); 
    
    // Form and Modal States
    const [activeItem, setActiveItem] = useState(null); 
    const [customerDetails, setCustomerDetails] = useState(null);
    const [enquiryForm, setEnquiryForm] = useState({ location: '', pincode: '', dates: '', description: '' });

    // Fetch user and data using local storage session
    useEffect(() => {
        fetchShortlistData();
    }, []);

    const fetchShortlistData = async () => {
        const stored = localStorage.getItem('customer_data');
        if (!stored) {
            router.push('/customer/login');
            return;
        }
        const customer = JSON.parse(stored);
        setCustomerDetails(customer);

        setSkeletonLoading(true);
        try {
            // FIXED: Using secure API Gateway to bypass RLS blocking
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'getCart', payload: { customerId: customer.id } })
            });
            const data = await res.json();
            
            if (data.success) {
                // --- FIXED: SORT LATEST FIRST (Descending by created_at) ---
                const sortedItems = (data.items || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                setShortlistedVendors(sortedItems);
            } else {
                throw new Error(data.message || "Gateway Error");
            }
        } catch (error) {
            toast.error("Failed to load shortlist");
        } finally {
            setLoading(false);
            setSkeletonLoading(false);
        }
    };

    const handleRemoveVendor = async (shortlistId) => {
        const toastId = toast.loading("Removing vendor...");
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'removeFromCart', payload: { itemId: shortlistId } })
            });
            const data = await res.json();
            
            if (data.success) {
                setShortlistedVendors(prev => prev.filter(v => v.id !== shortlistId));
                toast.success("Package removed from shortlist.", { id: toastId });
            } else {
                throw new Error(data.message || "Removal failed");
            }
        } catch (error) {
            toast.error("Failed to remove item", { id: toastId });
        }
    };

    // Prepare data for the external EnquiryModal
    const handleInitiateEnquiry = (item) => {
        setActiveItem(item);
    };

    const onCloseEnquiryModal = () => {
        setActiveItem(null);
    };

    // Submits the actual booking using the data from the modal
    const submitEnquiry = async (e) => {
        e.preventDefault();
        const toastId = toast.loading("Sending Enquiry...");
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    action: 'placeSingleBooking', 
                    payload: { 
                        itemId: activeItem.id,
                        location: enquiryForm.location,
                        pincode: enquiryForm.pincode,
                        dates: enquiryForm.dates,
                        description: enquiryForm.description, // Added for safety
                        
                        // --- FIXED: Pass the freshly updated coupon & price data! ---
                        updatedServiceData: activeItem.service_data 
                    } 
                })
            });
            const result = await res.json();
            toast.dismiss(toastId);
            
            if (result.success) {
                toast.success("Enquiry Sent!");
                setShortlistedVendors(prev => prev.filter(i => i.id !== activeItem.id));
                setActiveItem(null);
                setEnquiryForm({ location: '', pincode: '', dates: '', description: '' });
                router.push('/customer/booking-management');
            } else {
                toast.error(result.message || "Failed to send");
            }
        } catch (e) {
            toast.dismiss(toastId);
            toast.error("Error sending enquiry");
        }
    };

    return (
        <DashboardLayout title="My Shortlisted Vendors">
            <Head>
                <title>My Shortlist | Management Baba</title>
            </Head>

            <div className="shortlist-page-wrapper">
                
                {/* --- NEW: HEADER WITH DYNAMIC COUNT --- */}
                {!skeletonLoading && (
                    <div className="page-header">
                        <div className="title-block">
                            <h1 className="main-title">My Shortlist</h1>
                            <span className="count-badge">{shortlistedVendors.length}</span>
                        </div>
                        <p className="subtitle">Review and send enquiries to your favorite vendors.</p>
                    </div>
                )}

                {skeletonLoading ? (
                    <div className="shortlist-grid">
                        {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                ) : shortlistedVendors.length === 0 ? (
                    <div className="empty-state-card">
                        <Star size={40} className="empty-icon" />
                        <h3 className="empty-title">Your Shortlist is Currently Empty</h3>
                        <p className="empty-text">Explore amazing vendors and service providers and add them to your shortlist to create the perfect team for your next big event.</p>
                        <button className="btn-premium-solid" onClick={() => router.push('/services')}>Explore Vendors</button>
                    </div>
                ) : (
                    <div className="shortlist-grid">
                        {shortlistedVendors.map(item => (
                            <VendorShortlistCard 
                                key={item.id} 
                                item={item} 
                                onRemove={handleRemoveVendor} 
                                onInitiateEnquiry={handleInitiateEnquiry}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* INTEGRATED EXTERNAL MODAL */}
            {activeItem && (() => {
                let parsedData = activeItem.service_data;
                if (typeof parsedData === 'string') try { parsedData = JSON.parse(parsedData); } catch(e){}
                
                return (
                    <EnquiryModal 
                        activePkg={parsedData?.details || null}
                        vendor={activeItem.vendors}
                        customerDetails={customerDetails}
                        enquiryForm={enquiryForm}
                        setEnquiryForm={setEnquiryForm}
                        submitEnquiry={submitEnquiry}
                        onClose={onCloseEnquiryModal} 
                        onAuthSuccess={(data) => setCustomerDetails(data)}
                    />
                );
            })()}

            <style jsx>{`
                .shortlist-page-wrapper { width: 100%; font-family: 'Inter', system-ui, sans-serif; }
                .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
                .page-header { display: flex; flex-direction: column; gap: 4px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
                .title-block { display: flex; align-items: center; gap: 12px; }
                .main-title { margin: 0; font-size: 1.5rem; font-weight: 800; color: #0f172a; letter-spacing: -0.5px; }
                .subtitle { margin: 0; color: #64748b; font-size: 0.95rem; }
                
                /* --- NEW: COUNT BADGE CSS --- */
                .count-badge { background: #d0300f; color: white; font-size: 0.85rem; font-weight: 700; padding: 2px 10px; border-radius: 20px; display: flex; align-items: center; justify-content: center; }
                
                .inline-icon { flex-shrink: 0; }

                .shortlist-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }

                .empty-state-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 40px 24px; text-align: center; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.03); display: flex; flex-direction: column; align-items: center; justify-content: center; }
                .empty-state-card :global(.empty-icon) { color: #94a3b8; margin-bottom: 16px; }
                .empty-title { font-size: 1.3rem; font-weight: 700; color: #0f172a; margin: 0 0 10px 0; }
                .empty-text { font-size: 0.95rem; color: #64748b; margin: 0 0 24px 0; max-width: 500px; line-height: 1.6; }

                .btn-premium-solid { background: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 8px; font-weight: 700; font-size: 0.95rem; border: none; cursor: pointer; transition: 0.2s; }
                .btn-premium-solid:hover { background: #d0300f; }

                @media (max-width: 768px) {
                    .shortlist-grid { grid-template-columns: 1fr; gap: 16px; }
                    .main-title { font-size: 1.3rem; }
                    .empty-state-card { padding: 30px 16px; }
                    .empty-title { font-size: 1.15rem; }
                    .empty-text { font-size: 0.85rem; }
                    .btn-premium-solid { padding: 10px 20px; font-size: 0.9rem; }
                }
            `}</style>
        </DashboardLayout>
    );
}
import DashboardLayout from '../../../components/customer/DashboardLayout';
import { useState, useEffect } from 'react';
import { Star, ArrowLeft, Loader2, Package, Calendar } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/router';

export default function CreateReview() {
    const router = useRouter();
    const { bookingId } = router.query;
    
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [reviewText, setReviewText] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    
    const [bookingData, setBookingData] = useState(null);
    const [customerId, setCustomerId] = useState(null);

    // --- 100% PRESERVED LOGIC ---
    useEffect(() => {
        if (!router.isReady) return;
        const stored = localStorage.getItem('customer_data');
        if (!stored) { router.push('/login'); return; }
        const customer = JSON.parse(stored);
        setCustomerId(customer.id);

        const fetchDetails = async () => {
            try {
                // Fetch the specific booking
                const res = await fetch('/api/customer-gateway', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getCustomerBookings', payload: { customerId: customer.id } })
                });
                const data = await res.json();
                if (data.success) {
                    const foundBooking = data.bookings.find(b => String(b.id) === String(bookingId));
                    if (!foundBooking) {
                        toast.error("Booking not found");
                        router.push('/customer/review');
                        return;
                    }
                    setBookingData(foundBooking);

                    // Check if review exists
                    const revRes = await fetch('/api/customer-gateway', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'getCustomerReviews', payload: { customerId: customer.id } })
                    });
                    const revData = await revRes.json();
                    if (revData.success) {
                        const existing = revData.reviews.find(r => String(r.booking_id) === String(bookingId));
                        if (existing) {
                            setRating(existing.rating);
                            setReviewText(existing.review_text);
                        }
                    }
                }
            } catch (error) {
                toast.error("Failed to load details");
            } finally {
                setLoading(false);
            }
        };

        if (bookingId) fetchDetails();
    }, [router.isReady, bookingId]);

    const submitReview = async () => {
        if (rating === 0) { toast.error("Please select a star rating."); return; }
        if (!reviewText.trim()) { toast.error("Please write a short review."); return; }
        
        setSubmitting(true);
        const loadToast = toast.loading("Saving review...");
        
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'submitReview',
                    payload: {
                        customerId: customerId,
                        vendorId: bookingData.vendor_id,
                        bookingId: bookingData.id,
                        rating: rating,
                        reviewText: reviewText
                    }
                })
            });
            const data = await res.json();
            if (data.success) {
                toast.success("Review submitted successfully!", { id: loadToast });
                router.push('/customer/review');
            } else {
                toast.error(data.message || "Failed to submit review", { id: loadToast });
            }
        } catch (error) {
            toast.error("Network error", { id: loadToast });
        } finally {
            setSubmitting(false);
        }
    };

    // --- CATEGORY PARSER ---
    const getCategoryBadge = (b) => {
        if (!b) return 'SERVICE';
        let sDetails = b.service_details || {};
        if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e){}
        if (sDetails.id === 'custom' || String(sDetails.name).toLowerCase().includes('custom') || sDetails.is_custom) return 'CUSTOM REQUEST';
        let innerDetails = sDetails.details || {};
        if (typeof innerDetails === 'string') try { innerDetails = JSON.parse(innerDetails); } catch(e){}
        const pkgCategoriesArray = sDetails.categories || innerDetails.categories;
        if (Array.isArray(pkgCategoriesArray) && pkgCategoriesArray.length > 1) return 'MASTER PACKAGE';
        const pkgCat = sDetails.category || (Array.isArray(pkgCategoriesArray) ? pkgCategoriesArray[0] : null) || innerDetails.category;
        if (pkgCat) return String(pkgCat).replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
        
        if (b.vendors?.category) {
            let rawCats = [];
            if (Array.isArray(b.vendors.category)) rawCats = b.vendors.category;
            else if (typeof b.vendors.category === 'string') {
                try { const parsed = JSON.parse(b.vendors.category); rawCats = Array.isArray(parsed) ? parsed : [parsed]; }
                catch(e) { rawCats = b.vendors.category.split(','); }
            }
            return String(rawCats[0] || 'SERVICE').replace(/[\[\]"'}{]/g, '').trim().toUpperCase();
        }
        return 'SERVICE';
    };

    if (loading) {
        return (
            <DashboardLayout title="Loading Review...">
                <div className="loader">
                    <Loader2 className="spinner" size={32} color="#0f172a" />
                    <span>Preparing details...</span>
                </div>
                <style jsx>{`
                    .loader { padding: 60px; display: flex; flex-direction: column; align-items: center; gap: 16px; color: #64748b; font-weight: 600; font-family: 'Inter', sans-serif; }
                    .spinner { animation: spin 1s linear infinite; }
                    @keyframes spin { 100% { transform: rotate(360deg); } }
                `}</style>
            </DashboardLayout>
        );
    }

    if (!bookingData) return null;

    return (
        <DashboardLayout title="Rate Vendor">
            <div className="create-container">
                <div className="page-header">
                    <button className="back-btn" onClick={() => router.back()}><ArrowLeft size={16}/> Back</button>
                    <h2>Rate Your Experience</h2>
                    <p>Your review helps others make better event planning decisions.</p>
                </div>

                <div className="content-wrapper">
                    {/* --- CONTEXT INFO CARD --- */}
                    <div className="context-card">
                        <div className="context-hdr">
                            <span className="cat-badge">{getCategoryBadge(bookingData)}</span>
                        </div>
                        <h3>{bookingData.vendors?.name || 'Vendor'}</h3>
                        <div className="context-details">
                            <div className="c-item"><Package size={14}/> <span>{bookingData.service_details?.name || 'Custom Booking'}</span></div>
                            <div className="c-item"><Calendar size={14}/> <span>{bookingData.service_details?.event_dates || new Date(bookingData.created_at).toLocaleDateString()}</span></div>
                        </div>
                    </div>

                    {/* --- INTERACTIVE FORM --- */}
                    <div className="form-card">
                        <div className="rating-section">
                            <h4>Overall Rating</h4>
                            <div className="stars">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <div 
                                        key={star}
                                        className="star-btn"
                                        onMouseEnter={() => setHoverRating(star)}
                                        onMouseLeave={() => setHoverRating(0)}
                                        onClick={() => setRating(star)}
                                    >
                                        <Star 
                                            size={42} 
                                            fill={(hoverRating || rating) >= star ? "#ea580c" : "none"} 
                                            color={(hoverRating || rating) >= star ? "#ea580c" : "#cbd5e1"} 
                                            strokeWidth={1.5}
                                        />
                                    </div>
                                ))}
                            </div>
                            <span className="rating-desc">
                                {rating === 1 && "Poor"}
                                {rating === 2 && "Fair"}
                                {rating === 3 && "Good"}
                                {rating === 4 && "Very Good"}
                                {rating === 5 && "Excellent"}
                                {rating === 0 && "Select a rating"}
                            </span>
                        </div>

                        <div className="text-section">
                            <h4>Write your review</h4>
                            <textarea 
                                rows="5" 
                                placeholder="Describe your experience with this vendor. What did you like? What could be improved?"
                                value={reviewText}
                                onChange={(e) => setReviewText(e.target.value)}
                            ></textarea>
                        </div>

                        <div className="form-actions">
                            <button className="action-btn solid green" onClick={submitReview} disabled={submitting}>
                                {submitting ? <Loader2 size={18} className="spinner" /> : <Star size={18} fill="white" />} 
                                {submitting ? 'Submitting...' : 'Submit Review'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                /* TYPOGRAPHY STRICT LIMIT: Max font-weight 700 */
                * { font-family: 'Inter', system-ui, sans-serif; }
                
                .create-container { max-width: 800px; margin: 0 auto; padding: 24px; }
                
                /* HEADER */
                .page-header { margin-bottom: 24px; }
                .back-btn { background: white; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 8px; font-size: 0.85rem; font-weight: 700; color: #0f172a; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; margin-bottom: 16px; transition: 0.2s; }
                .back-btn:hover { background: #f8fafc; border-color: #94a3b8; }
                .page-header h2 { margin: 0 0 6px; font-size: 1.8rem; font-weight: 700; color: #0f172a; }
                .page-header p { margin: 0; color: #64748b; font-size: 1rem; font-weight: 500; }

                .content-wrapper { display: flex; flex-direction: column; gap: 24px; }

                /* CONTEXT CARD */
                .context-card { background: #0f172a; border-radius: 16px; padding: 24px; color: white; box-shadow: 0 10px 25px -5px rgba(15,23,42,0.15); }
                .context-hdr { margin-bottom: 12px; }
                .cat-badge { font-size: 0.7rem; font-weight: 700; color: white; background: rgba(255,255,255,0.15); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.2); letter-spacing: 0.5px; }
                .context-card h3 { margin: 0 0 16px; font-size: 1.5rem; font-weight: 700; color: white; }
                .context-details { display: flex; gap: 20px; flex-wrap: wrap; }
                .c-item { display: flex; align-items: center; gap: 6px; font-size: 0.9rem; color: #cbd5e1; font-weight: 500; }

                /* FORM CARD */
                .form-card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; padding: 32px; box-shadow: 0 10px 30px -10px rgba(15,23,42,0.05); }
                
                .rating-section { text-align: center; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 1px dashed #cbd5e1; }
                .rating-section h4 { margin: 0 0 16px; font-size: 1.1rem; color: #0f172a; font-weight: 700; }
                .stars { display: flex; justify-content: center; gap: 8px; margin-bottom: 12px; }
                .star-btn { cursor: pointer; transition: transform 0.1s; }
                .star-btn:hover { transform: scale(1.15); }
                .rating-desc { display: block; font-size: 0.95rem; font-weight: 700; color: #ea580c; height: 20px; }

                .text-section { margin-bottom: 24px; }
                .text-section h4 { margin: 0 0 12px; font-size: 1.1rem; color: #0f172a; font-weight: 700; }
                textarea { width: 100%; box-sizing: border-box; padding: 16px; border: 1px solid #cbd5e1; border-radius: 12px; font-size: 1rem; color: #0f172a; font-weight: 500; font-family: inherit; resize: vertical; outline: none; transition: 0.2s; background: #f8fafc; line-height: 1.5; }
                textarea:focus { border-color: #0f172a; background: white; box-shadow: 0 0 0 3px rgba(15,23,42,0.05); }

                /* SUBMIT BTN */
                .form-actions { display: flex; justify-content: flex-end; }
                .action-btn { padding: 14px 28px; border-radius: 30px; font-size: 1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                .action-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none !important; }
                .solid { border: none; color: white; }
                .solid.green { background: #16a34a; box-shadow: 0 4px 10px rgba(22,163,74,0.2); } 
                .solid.green:hover:not(:disabled) { background: #15803d; transform: translateY(-2px); }

                /* UTILS */
                .spinner { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }

                /* MOBILE RESPONSIVE */
                @media (max-width: 768px) {
                    .create-container { padding: 16px 10px; }
                    .form-card { padding: 20px; }
                    .context-details { flex-direction: column; gap: 10px; }
                    .action-btn { width: 100%; justify-content: center; padding: 16px; }
                }
            `}</style>
        </DashboardLayout>
    );
}
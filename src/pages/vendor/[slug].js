// pages/vendor/[slug].js
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Toaster, toast } from 'react-hot-toast';
import { AlertCircle } from 'lucide-react';

// Import our updated modular components
import VendorHero from '../../components/vendor-profile/VendorHero';
import VendorAbout from '../../components/vendor-profile/VendorAbout'; // <-- IMPORT FIXED HERE
import VendorPackages from '../../components/vendor-profile/VendorPackages';
import VendorSidebar from '../../components/vendor-profile/VendorSidebar';
import VendorRatingSidebar from '../../components/vendor-profile/VendorRatingSidebar';
import EnquiryModal from '../../components/vendor-profile/EnquiryModal';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default function VendorDetail({ vendor, stats, reviewsInfo, similarVendors }) {
    const router = useRouter();

    // --- TRIGGER SKELETON IF PAGE IS STILL GENERATING/LOADING ---
    if (router.isFallback || !vendor) {
        return (
            <div>
                <Head>
                    <title>Loading Vendor... | Management Baba</title>
                </Head>
                <VendorHeroSkeleton />
            </div>
        );
    }
    
    // Global & Modal States
    const [showModal, setShowModal] = useState(false);
    const [showReviewsModal, setShowReviewsModal] = useState(false);
    const [activePkg, setActivePkg] = useState(null);
    const [customerDetails, setCustomerDetails] = useState(null);
    const [enquiryForm, setEnquiryForm] = useState({ location: '', pincode: '', dates: '', description: '' });
    
    // Lifted Filtering State
    const [activeCategoryTab, setActiveCategoryTab] = useState('All');
    
    // Live Data State
    const [liveStats, setLiveStats] = useState(stats || { completedCount: 0, ongoingCount: 0, responseTimeString: '~ 1 Hour' });

    // 1. Initial Load & Auth Sync
    useEffect(() => {
        const stored = localStorage.getItem('customer_data');
        if (stored) setCustomerDetails(JSON.parse(stored));
    }, []);

    // 2. Real-time Background Stats Refresh
    useEffect(() => {
        const fetchStats = async () => {
            if (!vendor?.id) return;
            try {
                const res = await fetch('/api/customer-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getVendorStats', payload: { vendorId: vendor.id } })
                });
                const result = await res.json();
                if (result.success) setLiveStats(result.stats);
            } catch (e) {}
        };
        fetchStats();
    }, [vendor?.id]);

    // --- NEW: PROFILE VIEW TRACKING ---
    useEffect(() => {
        if (vendor?.id) {
            // Optional: get customer ID if they are logged in via localStorage
            const storedCust = localStorage.getItem('customer_data');
            const custId = storedCust ? JSON.parse(storedCust).id : null;

            fetch('/api/analytics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ vendorId: vendor.id, eventType: 'page_view', customerId: custId })
            });
        }
    }, [vendor?.id]);

    // 3. URL Sync Logic
    useEffect(() => {
        if (!router.isReady || !vendor) return;
        const urlCat = router.query.category;
        const urlLoc = router.query.location;

        if (urlLoc && !enquiryForm.location) {
            setEnquiryForm(prev => ({ ...prev, location: urlLoc.charAt(0).toUpperCase() + urlLoc.slice(1) }));
        }
        if (urlCat) {
            setActiveCategoryTab(urlCat.charAt(0).toUpperCase() + urlCat.slice(1));
        }
    }, [router.isReady, router.query.category, router.query.location, vendor]);

    if (!vendor) return <div className="p-10">Vendor not found</div>;
    const isSuspended = vendor.status === 'suspended';

    // --- DATA CLEANING & PARSING (Pre-calculate filters here for efficiency) ---
    let rawCategories = [];
    if (Array.isArray(vendor.category)) rawCategories = vendor.category;
    else if (typeof vendor.category === 'string') {
        try { const asArray = JSON.parse(vendor.category); rawCategories = Array.isArray(asArray) ? asArray : [asArray]; } 
        catch (e) { rawCategories = vendor.category.split(','); }
    }
    const parsedCategories = rawCategories.map(cat => String(cat).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
    const inactiveCats = vendor.details?.inactive_categories || [];
    const activeParsedCategories = parsedCategories.filter(c => !inactiveCats.includes(c));
    const availableCategories = activeParsedCategories.length > 0 ? activeParsedCategories : (parsedCategories.length > 0 ? [parsedCategories[0]] : ['SERVICE']);

    // Combine base images and gallery
    const baseImages = vendor.details?.images || [];
    const galleryImages = vendor.details?.gallery || [];
    const allImagesCombined = [ ...baseImages, ...galleryImages ];

    // Filtering Logic for Image Slider
    const filterSliderImages = (combinedList, activeCat) => {
        const defaultCovers = combinedList.filter(img => typeof img === 'string' || (typeof img === 'object' && !img.category));
        
        if (activeCat === 'All') {
            return combinedList.map(img => typeof img === 'object' ? img.url : img).filter(Boolean);
        }

        const filteredFromGallery = galleryImages.filter(img => {
            if (typeof img === 'object' && img.category) {
                return img.category.toUpperCase() === activeCat.toUpperCase();
            }
            return false;
        }).map(img => img.url);

        const combinedResult = [...filteredFromGallery];
        if (combinedResult.length < 3) {
            defaultCovers.forEach(img => {
                const url = typeof img === 'object' ? img.url : img;
                if (!combinedResult.includes(url)) combinedResult.push(url);
            });
        }
        return combinedResult.filter(Boolean);
    };

    const imagesForSlider = filterSliderImages(allImagesCombined, activeCategoryTab);

    // Filter packages list based on category
    const packagesList = vendor.details?.packages || [];
    const filteredPackages = packagesList.filter(p => activeCategoryTab === 'All' || !p.category || String(p.category).trim().toUpperCase() === activeCategoryTab.toUpperCase());

    // --- Pricing ---
    let displayPrice = 'On Request';
    if (vendor.min_price && vendor.max_price) displayPrice = `₹${parseInt(vendor.min_price).toLocaleString()} - ₹${parseInt(vendor.max_price).toLocaleString()}`;
    else if (vendor.min_price) displayPrice = `Starts ₹${parseInt(vendor.min_price).toLocaleString()}`;
    else if (vendor.starting_price) displayPrice = `Starts ₹${parseInt(vendor.starting_price).toLocaleString()}`;

    // --- INTERACTION LOGIC (Preserved URL sync) ---
    const handleCategoryChange = (cat) => {
        setActiveCategoryTab(cat);
        if (cat === 'All') {
            const { category, ...restQuery } = router.query;
            router.replace({ pathname: `/vendor/${vendor.slug}`, query: restQuery }, undefined, { shallow: true });
        } else {
            router.replace({ pathname: `/vendor/${vendor.slug}`, query: { ...router.query, category: cat.toLowerCase() } }, undefined, { shallow: true });
        }
    };

    const handleAddToShortlist = async (selectedPackage = null, calculatedFinalPrice = null, extraQty = 0, unitLabel = '') => {
        if (isSuspended) return toast.error("This vendor is currently unavailable.");
        if (!customerDetails) {
            toast.error("Please login to shortlist");
            return router.push(`/customer/login?redirect=${encodeURIComponent(router.asPath)}`);
        }
        const toastId = toast.loading("Adding to Shortlist...");
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'addToCart',
                    payload: {
                        customerId: customerDetails.id,
                        vendorId: vendor.id,
                        serviceItem: {
                            name: selectedPackage ? `${selectedPackage.name}${extraQty > 0 ? ` (+${extraQty} Extra ${unitLabel}s)` : ''}` : "General Enquiry",
                            price: selectedPackage ? `₹${calculatedFinalPrice || selectedPackage.price}` : displayPrice,
                            details: selectedPackage ? { ...selectedPackage, finalPrice: calculatedFinalPrice, extraUnits: extraQty } : null
                        }
                    }
                })
            });
            const result = await res.json();
            toast.dismiss(toastId);
            if (result.success) toast.success("Added to Shortlist!");
            else toast.error(result.message || "Failed to add.");
        } catch (e) {
            toast.dismiss(toastId); toast.error("Connection Error");
        }
    };

    const handleOpenEnquiry = (pkg, calculatedFinalPrice = null, extraQty = 0, unitLabel = '') => {
        if (isSuspended) return toast.error("This vendor is currently unavailable.");
        
        // --- REMOVED THE LOGIN REDIRECT CHECK HERE ---
        // Let the modal handle the authentication!
        
        setActivePkg(pkg ? { ...pkg, finalPrice: calculatedFinalPrice, extraQty, unitLabel } : null);
        setShowModal(true);
    };

    const submitEnquiry = async (e) => {
        e.preventDefault();
        const toastId = toast.loading("Sending Enquiry...");
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'placeDirectEnquiry',
                    payload: {
                        customerId: customerDetails.id,
                        vendorId: vendor.id,
                        customerName: customerDetails.name,
                        customerMobile: customerDetails.phone,
                        // --- ADDED MISSING FIELDS TO SEND TO GATEWAY ---
                        category: enquiryForm.category,
                        price_range: enquiryForm.price_range,
                        description: enquiryForm.description,

                        location: enquiryForm.location,
                        pincode: enquiryForm.pincode,
                        dates: enquiryForm.dates,
                        serviceItem: {
                            name: activePkg ? `${activePkg.name}${activePkg.extraQty > 0 ? ` (+${activePkg.extraQty} Extra ${activePkg.unitLabel}s)` : ''}` : "Custom Request",
                            price: activePkg ? `₹${activePkg.finalPrice || activePkg.price}` : displayPrice,
                            description: !activePkg ? enquiryForm.description : undefined,
                            details: activePkg ? activePkg : undefined 
                        }
                    }
                })
            });
            const result = await res.json();
            toast.dismiss(toastId);
            if (result.success) {
                toast.success("Enquiry Sent!");
                setShowModal(false);
                router.push('/customer/booking-management');
            } else toast.error(result.message || "Failed to send.");
        } catch (error) {
            toast.dismiss(toastId); toast.error("Connection Error");
        }
    };

    return (
        <div className="page-wrapper">
            <Head><title>{vendor.name} | Management Baba</title></Head>
            <Toaster position="bottom-right" />

            {isSuspended && (
                <div className="suspended-overlay-global">
                    <div className="sticky-banner-wrapper">
                        <div className="suspended-banner">
                            <AlertCircle size={32} />
                            <h2>ACCOUNT SUSPENDED</h2>
                            <p>This vendor is currently unavailable and cannot accept new bookings.</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="container" style={{ paddingTop: '30px' }}>
            <VendorHero 
                    vendor={vendor} 
                    imagesForSlider={imagesForSlider}
                    availableCategories={availableCategories} 
                    activeCategoryTab={activeCategoryTab}
                    handleCategoryChange={handleCategoryChange}
                    displayPrice={displayPrice} 
                    reviewsInfo={reviewsInfo} 
                    setShowReviewsModal={setShowReviewsModal}
                    onOpenEnquiry={handleOpenEnquiry}
                    onAddToShortlist={handleAddToShortlist}
                    // --- NEW PROPS ADDED HERE ---
                    details={vendor.details}
                    liveStats={liveStats}
                    contextLocation={router.query.location}
                />

                <div className="main-layout">
                    <div className="content-col">
                        {/* REMOVED <VendorAbout /> FROM HERE */}
                        
                        <VendorPackages 
                        packages={(packagesList || []).filter(pkg => {
                            // 1. Identify if it's a Master Package safely
                            const isMaster = Array.isArray(pkg?.categories) && pkg.categories.length > 0;
                            
                            // Safe active tab to prevent undefined errors
                            const safeTab = String(activeCategoryTab || '').toUpperCase();

                            // 2. 'All' tab shows everything
                            if (safeTab === 'ALL') return true;
                            
                            // 3. 'Master' tab shows ONLY Master Packages
                            if (safeTab === 'MASTER') return isMaster;
                            
                            // 4. Standard category tabs
                            const matchesSingle = pkg?.category && String(pkg.category).toUpperCase() === safeTab;
                            
                            // --- FIXED: TARGETS 'packagesList' TO ACTUALLY FETCH DATA ---
                            const matchesMulti = isMaster && pkg.categories.some(c => c && String(c).toUpperCase() === safeTab);
                            
                            // 5. Show if it matches single, multi, or has no category assigned
                            return matchesSingle || matchesMulti || (!pkg?.category && !isMaster);
                        })}
                        activeCategoryTab={activeCategoryTab}
                        onAddToShortlist={handleAddToShortlist}
                        onOpenEnquiry={handleOpenEnquiry}
                    />
                    </div>


                    <div className="sidebar-col">
                        <VendorSidebar 
                            similarVendors={similarVendors} 
                            contextLocation={router.query.location} 
                        />
                        <VendorRatingSidebar reviewsInfo={reviewsInfo} vendorSlug={vendor.slug} />
                    </div>
                </div>
            </div>

            {showReviewsModal && (
                <ReviewsModal reviewsInfo={reviewsInfo} onClose={() => setShowReviewsModal(false)} />
            )}

           {showModal && (
                <EnquiryModal 
                    activePkg={activePkg}
                    vendor={vendor}
                    customerDetails={customerDetails}
                    enquiryForm={enquiryForm}
                    setEnquiryForm={setEnquiryForm}
                    submitEnquiry={submitEnquiry}
                    onClose={() => setShowModal(false)}
                    // --- NEW PROP ---
                    onAuthSuccess={(data) => setCustomerDetails(data)} 
                />
            )}

            <style jsx global>{`
                .page-wrapper { position: relative; background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; padding-bottom: 80px; }
                .container { max-width: 1150px; margin: 0 auto; padding: 0 24px; position: relative; }
                .main-layout { display: grid; grid-template-columns: 2fr 1fr; gap: 40px; margin-top: 24px; }
                .section-card { background: white; border-radius: 16px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); margin-bottom: 24px; border: 1px solid #f1f5f9; }
                .card-header h3 { margin: 0 0 20px 0; font-size: 1.25rem; color: #0f172a; font-weight: 700; padding-bottom: 20px; }
                
                .suspended-overlay-global { position: absolute; inset: 0; background: rgba(255, 255, 255, 0.6); backdrop-filter: grayscale(100%) blur(2px); z-index: 50; pointer-events: none; }
                .sticky-banner-wrapper { position: sticky; top: 40vh; display: flex; justify-content: center; width: 100%; z-index: 51; }
                .suspended-banner { background: #ef4444; color: white; padding: 30px 50px; border-radius: 16px; text-align: center; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); border: 4px solid #b91c1c; transform: rotate(-5deg); max-width: 600px; margin: 0 20px; }
                .suspended-banner h2 { margin: 10px 0 5px; font-size: 2rem; font-weight: 900; letter-spacing: 2px; }
                .suspended-banner p { margin: 0; font-size: 1.1rem; opacity: 0.9; }

                @media (max-width: 900px) {
                    .main-layout { grid-template-columns: 1fr; margin-top: 20px; }
                }
            `}</style>
        </div>
    );
}

// --- SKELETON LOADER COMPONENT ---
const VendorHeroSkeleton = () => (
    <section className="vendor-hero-skeleton">
        <div className="skel-container">
            
            <div className="skel-top-split">
                {/* LEFT: Image Slider Skeleton */}
                <div className="skel-slider">
                    <div className="skel-rect skel-main-img"></div>
                    <div className="skel-thumb-row">
                        <div className="skel-rect skel-thumb"></div>
                        <div className="skel-rect skel-thumb"></div>
                        <div className="skel-rect skel-thumb"></div>
                        <div className="skel-rect skel-thumb"></div>
                    </div>
                </div>

                {/* RIGHT: Content Skeleton */}
                <div className="skel-content">
                    <div className="skel-header-row">
                        <div className="skel-rect skel-badge"></div>
                        <div className="skel-rect skel-badge-small"></div>
                    </div>
                    
                    <div className="skel-rect skel-title"></div>
                    <div className="skel-rect skel-location"></div>
                    
                    <div className="skel-stats-row">
                        <div className="skel-rect skel-stat-box"></div>
                        <div className="skel-rect skel-stat-box"></div>
                    </div>

                    <div className="skel-rect skel-desc-line full"></div>
                    <div className="skel-rect skel-desc-line"></div>
                    <div className="skel-rect skel-desc-line short"></div>

                    <div className="skel-actions">
                        <div className="skel-rect skel-btn"></div>
                        <div className="skel-rect skel-btn outline"></div>
                    </div>
                </div>
            </div>

            {/* BOTTOM: Tabs Skeleton */}
            <div className="skel-tabs">
                <div className="skel-rect skel-tab"></div>
                <div className="skel-rect skel-tab"></div>
                <div className="skel-rect skel-tab"></div>
                <div className="skel-rect skel-tab"></div>
            </div>
        </div>

        <style jsx>{`
            .vendor-hero-skeleton {
                background: #ffffff;
                padding: 24px 0 0 0;
                border-bottom: 1px solid #e2e8f0;
                width: 100%;
            }
            .skel-container {
                max-width: 1200px;
                margin: 0 auto;
                padding: 0 24px;
            }
            
            /* --- PREMIUM SHIMMER ANIMATION --- */
            .skel-rect {
                background: #f1f5f9;
                border-radius: 6px;
                position: relative;
                overflow: hidden;
            }
            .skel-rect::after {
                content: '';
                position: absolute;
                top: 0; right: 0; bottom: 0; left: 0;
                transform: translateX(-100%);
                background-image: linear-gradient(90deg, rgba(255,255,255,0) 0, rgba(255,255,255,0.6) 20%, rgba(255,255,255,0.9) 60%, rgba(255,255,255,0));
                animation: shimmer 1.5s infinite;
            }
            @keyframes shimmer { 100% { transform: translateX(100%); } }

            .skel-top-split {
                display: flex;
                gap: 32px;
                margin-bottom: 24px;
            }

            /* Left Side */
            .skel-slider { width: 55%; display: flex; flex-direction: column; gap: 12px; }
            .skel-main-img { width: 100%; height: 400px; border-radius: 16px; }
            .skel-thumb-row { display: flex; gap: 12px; }
            .skel-thumb { width: 80px; height: 60px; border-radius: 8px; }

            /* Right Side */
            .skel-content { width: 45%; display: flex; flex-direction: column; padding: 10px 0; }
            .skel-header-row { display: flex; justify-content: space-between; margin-bottom: 16px; }
            .skel-badge { width: 120px; height: 26px; border-radius: 20px; }
            .skel-badge-small { width: 40px; height: 26px; border-radius: 20px; }
            
            .skel-title { width: 85%; height: 38px; margin-bottom: 12px; border-radius: 8px; }
            .skel-location { width: 50%; height: 20px; margin-bottom: 28px; }
            
            .skel-stats-row { display: flex; gap: 16px; margin-bottom: 28px; }
            .skel-stat-box { flex: 1; height: 85px; border-radius: 12px; }
            
            .skel-desc-line { width: 90%; height: 14px; margin-bottom: 10px; }
            .skel-desc-line.full { width: 100%; }
            .skel-desc-line.short { width: 60%; margin-bottom: 32px; }
            
            .skel-actions { display: flex; gap: 16px; margin-top: auto; }
            .skel-btn { flex: 1; height: 50px; border-radius: 12px; }
            .skel-btn.outline { background: #f8fafc; border: 2px solid #e2e8f0; }

            /* Tabs */
            .skel-tabs { display: flex; gap: 12px; padding-bottom: 16px; border-bottom: 2px solid transparent; }
            .skel-tab { width: 110px; height: 36px; border-radius: 20px; }

            /* Mobile Responsive */
            @media (max-width: 900px) {
                .skel-top-split { flex-direction: column; gap: 20px; }
                .skel-slider { width: 100%; }
                .skel-main-img { height: 280px; }
                .skel-content { width: 100%; }
                .skel-stats-row { flex-direction: row; }
                .skel-actions { flex-direction: column; }
            }
        `}</style>
    </section>
);

// 100% Preserved ServerSide logic
export async function getServerSideProps({ params }) {
    const { data: vendor, error } = await supabase.from('vendors').select('*').eq('slug', params.slug).single();
    if (!vendor || error) return { notFound: true };
    if (!['approved', 'updating', 'suspended'].includes(vendor.status)) return { notFound: true };

    const { data: bookings } = await supabase.from('bookings').select('created_at, updated_at, status').eq('vendor_id', vendor.id);
    let completedCount = 0, ongoingCount = 0, responseTimeString = '~ 1 Hour';

    if (bookings && bookings.length > 0) {
        completedCount = bookings.filter(b => b.status === 'completed').length;
        ongoingCount = bookings.filter(b => b.status === 'confirmed').length;
        const actedBookings = bookings.filter(b => b.status !== 'pending' && b.updated_at && b.created_at);
        if (actedBookings.length > 0) {
            const totalDiffMs = actedBookings.reduce((acc, b) => acc + (new Date(b.updated_at).getTime() - new Date(b.created_at).getTime()), 0);
            const avgHrs = (totalDiffMs / actedBookings.length) / (1000 * 60 * 60);
            if (avgHrs < 1) responseTimeString = '< 1 Hour';
            else if (avgHrs < 24) responseTimeString = `~ ${Math.round(avgHrs)} Hours`;
            else if (avgHrs < 168) responseTimeString = `~ ${Math.round(avgHrs / 24)} Days`;
            else if (avgHrs < 730) responseTimeString = `~ ${Math.round(avgHrs / 168)} Weeks`;
            else if (avgHrs < 8760) responseTimeString = `~ ${Math.round(avgHrs / 730)} Months`;
            else responseTimeString = `~ ${Math.round(avgHrs / 8760)} Years`;
        }
    }
    const stats = { completedCount, ongoingCount, responseTimeString };

    const { data: reviewsData } = await supabase.from('reviews').select('rating, review_text, created_at, customers(name)').eq('vendor_id', vendor.id).order('created_at', { ascending: false });
    let reviewsInfo = { totalReviews: 0, averageRating: 0, reviews: [] };
    if (reviewsData && reviewsData.length > 0) {
        reviewsInfo.reviews = reviewsData;
        reviewsInfo.totalReviews = reviewsData.length;
        reviewsInfo.averageRating = (reviewsData.reduce((acc, r) => acc + r.rating, 0) / reviewsInfo.totalReviews).toFixed(1);
    }

    // --- NEW: FETCH SIMILAR VENDORS (Same City & Category) ---
    let rawCategories = [];
    if (Array.isArray(vendor.category)) rawCategories = vendor.category;
    else if (typeof vendor.category === 'string') {
        try { const asArray = JSON.parse(vendor.category); rawCategories = Array.isArray(asArray) ? asArray : [asArray]; } 
        catch (e) { rawCategories = vendor.category.split(','); }
    }
    const parsedCats = rawCategories.map(cat => String(cat).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
    const primaryCat = parsedCats.length > 0 ? parsedCats[0] : '';

    let similarQuery = supabase
        .from('vendors')
        // --- FIXED: Added state and service_pincodes to support the smart location logic ---
        .select('id, name, slug, city, state, service_pincodes, min_price, max_price, starting_price, details') 
        .eq('status', 'approved')
        .neq('id', vendor.id)
        .limit(4);

    if (vendor.city) {
        similarQuery = similarQuery.ilike('city', `%${vendor.city}%`);
    }
    if (primaryCat) {
        similarQuery = similarQuery.ilike('category', `%${primaryCat}%`);
    }

    const { data: similarVendors } = await similarQuery;

    // Pass similarVendors to props
    return { props: { vendor, stats, reviewsInfo, similarVendors: similarVendors || [] } };
}
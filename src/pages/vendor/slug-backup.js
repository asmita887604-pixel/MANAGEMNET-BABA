import Head from 'next/head';
import { useRouter } from 'next/router'; 
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { MapPin, IndianRupee, ShieldCheck, Phone, Package, Check, AlertCircle, Star, MessageSquare, X } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import DatePicker from "react-multi-date-picker";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);


export default function VendorDetail({ vendor, stats, reviewsInfo }) {
    const router = useRouter();
    
    // NEW STATES FOR MODAL AND FORM
    const [showModal, setShowModal] = useState(false);
    const [showReviewsModal, setShowReviewsModal] = useState(false);
    const [activePkg, setActivePkg] = useState(null);
    const [customerDetails, setCustomerDetails] = useState(null);
    const [enquiryForm, setEnquiryForm] = useState({ location: '', pincode: '', dates: '', description: '' });
    const [extraUnits, setExtraUnits] = useState({});
    const [activeCategoryTab, setActiveCategoryTab] = useState('All'); // MOVED HERE TO BE CONTROLLED BY URL
    
    // --- NEW: COUPON STATES ---
    const [couponInputs, setCouponInputs] = useState({});
    const [appliedCoupons, setAppliedCoupons] = useState({});

    // --- FIXED: INDUSTRY STANDARD URL SYNC (STABLE ON REFRESH) ---
    useEffect(() => {
        if (!router.isReady || !vendor) return;

        const urlCat = router.query.category;
        const urlLoc = router.query.location;

        // Auto-fill enquiry form location if passed from Hero/Card search
        if (urlLoc && !enquiryForm.location) {
            setEnquiryForm(prev => ({ ...prev, location: urlLoc.charAt(0).toUpperCase() + urlLoc.slice(1) }));
        }
        
        // Set Active Category Tab based on URL
        if (urlCat) {
            // Capitalize first letter to match tab names
            setActiveCategoryTab(urlCat.charAt(0).toUpperCase() + urlCat.slice(1));
        }
    }, [router.isReady, router.query.category, router.query.location, vendor]);

    // --- NEW: SMART TAB SWITCHER (UPDATES URL SILENTLY) ---
    const handleCategoryChange = (cat) => {
        setActiveCategoryTab(cat);
        
        // Update URL without reloading the page
        if (cat === 'All') {
            const { category, ...restQuery } = router.query;
            router.replace({ pathname: `/vendor/${vendor.slug}`, query: restQuery }, undefined, { shallow: true });
        } else {
            router.replace({
                pathname: `/vendor/${vendor.slug}`,
                query: { ...router.query, category: cat.toLowerCase() }
            }, undefined, { shallow: true });
        }
    };

    useEffect(() => {
        const stored = localStorage.getItem('customer_data');
        if (stored) setCustomerDetails(JSON.parse(stored));
    }, []);

    // --- FIXED: Instantly loads the server stats on load, then real-time refreshes in background! ---
    const [liveStats, setLiveStats] = useState(stats || { completedCount: 0, ongoingCount: 0, responseTimeString: '~ 1 Hour' });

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

    // 1. MUST BE BELOW THIS LINE
    if (!vendor) return <div className="p-10">Vendor not found</div>;

    // 2. PASTE IT HERE! Inside the function, after the check above.
    const isSuspended = vendor.status === 'suspended';

    const details = vendor.details || {};
    const packages = details.packages || []; // NEW: Fetch packages instead of 'services'
    const coverImage = details.images?.[0] || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&q=80';

    // --- FIXED: DEEP CLEANING FOR PUBLIC TABS ---
    let rawCategories = [];
    if (Array.isArray(vendor.category)) {
        rawCategories = vendor.category;
    } else if (typeof vendor.category === 'string') {
        try {
            const asArray = JSON.parse(vendor.category);
            rawCategories = Array.isArray(asArray) ? asArray : [asArray];
        } catch (e) {
            rawCategories = vendor.category.split(',');
        }
    }
    // Clean all brackets from stringified arrays
    const parsedCategories = rawCategories.map(cat => String(cat).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);
    const inactiveCats = vendor.details?.inactive_categories || [];
    // --- FIXED: HIDE INACTIVE CATEGORIES ON PUBLIC PROFILE ---
    const activeParsedCategories = parsedCategories.filter(c => !inactiveCats.includes(c));
    const availableCategories = activeParsedCategories.length > 0 ? activeParsedCategories : (parsedCategories.length > 0 ? [parsedCategories[0]] : ['SERVICE']);

    // --- PRICE LOGIC (Range Support) ---
    let displayPrice = 'On Request';
    if (vendor.min_price && vendor.max_price) {
        displayPrice = `₹${parseInt(vendor.min_price).toLocaleString()} - ₹${parseInt(vendor.max_price).toLocaleString()}`;
    } else if (vendor.min_price) {
        displayPrice = `Starts ₹${parseInt(vendor.min_price).toLocaleString()}`;
    } else if (vendor.starting_price) {
        displayPrice = `Starts ₹${parseInt(vendor.starting_price).toLocaleString()}`;
    }

    // 1. ADD TO SHORTLIST (Formerly handleBooking)
    const handleAddToShortlist = async (selectedPackage = null, calculatedFinalPrice = null, extraQty = 0, unitLabel = '') => {
        if (isSuspended) return toast.error("This vendor is currently unavailable.");
        if (!customerDetails) {
            toast.error("Please login to shortlist");
            router.push(`/customer/login?redirect=${encodeURIComponent(router.asPath)}`);
            return;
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
                            // Dynamically append the extra units to the name so the vendor knows!
                            name: selectedPackage 
                                ? `${selectedPackage.name}${extraQty > 0 ? ` (+${extraQty} Extra ${unitLabel}s)` : ''}` 
                                : "General Enquiry",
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
            toast.dismiss(toastId);
            toast.error("Connection Error");
        }
    };

    // 2. OPEN ENQUIRY MODAL
    const handleOpenEnquiry = (pkg, calculatedFinalPrice = null, extraQty = 0, unitLabel = '') => {
        if (isSuspended) return toast.error("This vendor is currently unavailable.");
        if (!customerDetails) {
            toast.error("Please login to send an enquiry");
            router.push(`/customer/login?redirect=${encodeURIComponent(router.asPath)}`);
            return;
        }
        // --- FIXED: Properly handle 'null' so the Custom Description Box appears! ---
        setActivePkg(pkg ? { ...pkg, finalPrice: calculatedFinalPrice, extraQty, unitLabel } : null);
        setShowModal(true);
    };

    // 3. SUBMIT DIRECT ENQUIRY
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
                        location: enquiryForm.location,
                        pincode: enquiryForm.pincode,
                        dates: enquiryForm.dates,
                        serviceItem: {
                            name: activePkg 
                                ? `${activePkg.name}${activePkg.extraQty > 0 ? ` (+${activePkg.extraQty} Extra ${activePkg.unitLabel}s)` : ''}` 
                                : "Custom Request",
                            price: activePkg ? `₹${activePkg.finalPrice || activePkg.price}` : displayPrice,
                            description: !activePkg ? enquiryForm.description : undefined,
                            
                            // --- FIXED: Passes the FULL package details (including items) so Enquiry.js can render the breakdown! ---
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
                router.push('/customer/booking-management'); // Direct redirect
            } else {
                toast.error(result.message || "Failed to send.");
            }
        } catch (error) {
            toast.dismiss(toastId);
            toast.error("Connection Error");
        }
    };

    return (
        <div className="page-wrapper">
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
            
            <Head><title>{vendor.name} | Management Baba</title></Head>
            <Toaster position="bottom-right" />

            {/* IMMERSIVE HEADER */}
            <div className="cover-section" style={{ backgroundImage: `url(${coverImage})` }}>
                <div className="overlay"></div>
                <div className="container header-content">
                <div className="badges">
                        {activeParsedCategories.length > 0 ? activeParsedCategories.map((c, idx) => (
                            <span key={idx} className="cat-badge">{c}</span>
                        )) : (
                            <span className="cat-badge">{String(vendor.category || '').replace(/[\[\]"'}{]/g, '').trim()}</span>
                        )}
                        <span className="verified-badge"><ShieldCheck size={14} /> Verified Partner</span>
                    </div>
                    <h1>{vendor.name}</h1>
                    <div className="meta-row">
                        <span className="meta-item"><MapPin size={18}/> {vendor.city || 'India'}</span>
                        <span className="dot">•</span>
                        <span className="meta-item text-orange"><IndianRupee size={18}/> {displayPrice}</span>
                        {/* --- NEW: HERO STAR RATING SUMMARY --- */}
                        {reviewsInfo?.totalReviews > 0 && (
                            <>
                                <span className="dot">•</span>
                                <span className="meta-item" style={{ color: '#facc15', cursor: 'pointer', transition: '0.2s' }} onClick={() => setShowReviewsModal(true)}>
                                    <Star size={18} fill="#facc15" /> 
                                    <strong style={{ color: 'white', marginLeft: '2px' }}>{reviewsInfo.averageRating}</strong> 
                                    <span style={{ fontSize: '0.9rem', color: '#cbd5e1', marginLeft: '4px', textDecoration: 'underline' }}>({reviewsInfo.totalReviews} Reviews)</span>
                                </span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className="container main-layout">
                {/* LEFT CONTENT */}
                <div className="content-col">
                    
                    {/* ABOUT SECTION */}
                    <div className="section-card">
                        <div className="card-header">
                            <h3>About Business</h3>
                        </div>
                        <p className="desc-text">{details.about || "No description provided by the vendor."}</p>
                        
                        <div className="highlights">
                            <div className="hl-item">
                                <span className="lbl">Experience</span>
                                <span className="val">{details.experience || 'N/A'} Years</span>
                            </div>
                            <div className="hl-item">
                                <span className="lbl">Response Time</span>
                                <span className="val">{liveStats.responseTimeString}</span>
                            </div>
                            <div className="hl-item">
                                <span className="lbl">Ongoing</span>
                                <span className="val">{liveStats.ongoingCount} Events</span>
                            </div>
                            <div className="hl-item">
                                <span className="lbl">Completed</span>
                                <span className="val">{liveStats.completedCount} Events</span>
                            </div>
                        </div>
                    </div>

                    {/* --- FIXED: DYNAMIC CATEGORY FILTERED GALLERY --- */}
                    {vendor.details?.gallery && vendor.details.gallery.length > 0 && (
                        (() => {
                            // Filter images based on the active tab
                            const filteredGallery = vendor.details.gallery.filter(img => {
                                if (activeCategoryTab === 'All') return true;
                                if (typeof img === 'string') return true; // Keep legacy string images visible everywhere
                                if (typeof img === 'object' && img.category) {
                                    return img.category.toUpperCase() === 'ALL' || img.category.toUpperCase() === activeCategoryTab.toUpperCase();
                                }
                                return true;
                            });

                            // If a specific category has no images, hide the gallery section entirely for that tab
                            if (filteredGallery.length === 0) return null;

                            return (
                                <div className="content-card gallery-card" style={{ background: 'white', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', marginBottom: '24px' }}>
                                    <h3 style={{ margin: '0 0 16px 0', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        Portfolio Gallery 
                                        {activeCategoryTab !== 'All' && <span style={{ color: '#d0300f', fontSize: '1.1rem' }}>({activeCategoryTab})</span>}
                                    </h3>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
                                        {filteredGallery.map((img, idx) => {
                                            const imgUrl = typeof img === 'object' ? img.url : img;
                                            return (
                                                <div key={idx} style={{ aspectRatio: '1', borderRadius: '8px', overflow: 'hidden', border: '1px solid #f1f5f9', cursor: 'pointer', transition: 'transform 0.2s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.02)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}>
                                                    <img src={imgUrl} alt={`Gallery ${idx+1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })()
                    )}

                    {/* --- NEW: STANDALONE CATEGORY FILTER BAR --- */}
                    {availableCategories.length > 1 && (
                        <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '20px' }}>
                            {['All', ...availableCategories].map(cat => (
                                <button 
                                    key={cat}
                                    onClick={() => handleCategoryChange(cat)}
                                    style={{
                                        padding: '8px 20px', border: '1px solid #cbd5e1', borderRadius: '24px', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer', transition: '0.2s', textTransform: 'uppercase', whiteSpace: 'nowrap',
                                        background: activeCategoryTab.toUpperCase() === cat.toUpperCase() ? '#d0300f' : 'white',
                                        color: activeCategoryTab.toUpperCase() === cat.toUpperCase() ? 'white' : '#475569',
                                        boxShadow: activeCategoryTab.toUpperCase() === cat.toUpperCase() ? '0 4px 6px rgba(0,0,0,0.1)' : 'none'
                                    }}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* NEW: PACKAGES SECTION */}
                    <div className="section-card">
                        <div className="card-header">
                            <h3 style={{ margin: 0 }}>Service Packages</h3>
                        </div>
                        <div className="packages-grid">
                        {packages.filter(p => activeCategoryTab === 'All' || !p.category || String(p.category).trim().toUpperCase() === activeCategoryTab.toUpperCase()).length > 0 ? packages.filter(p => activeCategoryTab === 'All' || !p.category || String(p.category).trim().toUpperCase() === activeCategoryTab.toUpperCase()).map((pkg, i) => {
                            
                                // NEW: Dynamic Add-on & Coupon Calculation Logic
                                const extraQty = extraUnits[i] || 0;
                                const originalBasePrice = Number(pkg.price) || 0;
                                
                                // FIXED: Strictly verify the coupon exists to prevent the "undefined === undefined" zero-price bug!
                                const hasValidCoupon = Boolean(pkg.coupon_code && pkg.coupon_code.trim() !== '' && pkg.discount_price);
                                const isCouponApplied = hasValidCoupon && appliedCoupons[i] === pkg.coupon_code;
                                
                                const discountAmt = Number(pkg.discount_price) || 0;
                                
                                // FIXED: We SUBTRACT the discount amount from the gross price!
                                const basePrice = isCouponApplied ? Math.max(0, originalBasePrice - discountAmt) : originalBasePrice;
                                
                                const addonPrice = Number(pkg.addon_price) || 0;
                                const finalPkgPrice = basePrice + (extraQty * addonPrice);
                                const unitLabel = pkg.unit_type ? pkg.unit_type.replace(/s$/, '') : 'Unit'; // e.g., 'Day'
                                
                                // Bundle it to safely send to the vendor later
                                const pkgToPass = { ...pkg, coupon_applied: isCouponApplied, original_price: originalBasePrice };

                                return (
                                    <div key={i} className="pkg-card">
                                        <div className="pkg-head">
                                            <div className="pkg-title" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '6px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <Package size={20} className="icon"/>
                                                    <h4 style={{ margin: 0 }}>{pkg.name}</h4>
                                                </div>
                                                {pkg.category && <span style={{ fontSize: '0.65rem', background: '#f1f5f9', color: '#64748b', padding: '2px 8px', borderRadius: '12px', fontWeight: '700', width: 'fit-content', textTransform: 'uppercase', border: '1px solid #e2e8f0' }}>{pkg.category}</span>}
                                            </div>
                                            <div className="pkg-price">
                                                {isCouponApplied ? (
                                                    <>
                                                        <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.85rem', marginRight: '8px' }}>₹{originalBasePrice.toLocaleString()}</span>
                                                        <span style={{ color: '#16a34a' }}>₹{finalPkgPrice.toLocaleString()}</span>
                                                    </>
                                                ) : (
                                                    <>₹{finalPkgPrice.toLocaleString()}</>
                                                )}
                                                <span className="unit">
                                                    Base: {pkg.unit_count || '1'} {pkg.unit_type || 'Pkg'}
                                                </span>
                                                <span style={{ display: 'block', fontSize: '0.65rem', color: '#16a34a', fontWeight: '700', textTransform: 'uppercase', marginTop: '4px' }}>Inc. 18% GST</span>
                                            </div>
                                        </div>
                                        
                                        {pkg.description && <p className="pkg-desc">{pkg.description}</p>}
                                        
                                        <div className="pkg-items">
                                            {pkg.items?.map((item, idx) => (
                                                <div key={idx} className="pkg-item-row">
                                                    <Check size={14} className="check-icon"/>
                                                    <span className="qty">{item.qty}</span>
                                                    <span className="name">{item.name}</span>
                                                </div>
                                            ))}
                                        </div>

                                        {/* NEW: ADDON COUNTER UI */}
                                        {addonPrice > 0 && (
                                            <div className="addon-section">
                                                <div className="addon-info">
                                                    <span className="addon-title">Need extra {pkg.unit_type}?</span>
                                                    <span className="addon-cost">+₹{addonPrice.toLocaleString()} / {unitLabel}</span>
                                                </div>
                                                <div className="qty-ctrl">
                                                    <button onClick={() => setExtraUnits(prev => ({...prev, [i]: Math.max(0, (prev[i] || 0) - 1)}))}>-</button>
                                                    <span className="qty-num">{extraQty}</span>
                                                    <button onClick={() => setExtraUnits(prev => ({...prev, [i]: (prev[i] || 0) + 1}))}>+</button>
                                                </div>
                                                </div>
                                        )}

                                        {/* --- NEW: COUPON APPLIER UI --- */}
                                        {hasValidCoupon && !isCouponApplied && (
                                            <div style={{ background: '#f0f9ff', padding: '12px', borderRadius: '8px', border: '1px dashed #7dd3fc', marginTop: '10px', display: 'flex', gap: '8px' }}>
                                                <input 
                                                    type="text" 
                                                    placeholder="Have a coupon code?" 
                                                    value={couponInputs[i] || ''}
                                                    onChange={(e) => setCouponInputs(prev => ({...prev, [i]: e.target.value.toUpperCase().replace(/\s/g, '')}))}
                                                    style={{ flex: 1, padding: '8px 12px', border: '1px solid #bae6fd', borderRadius: '6px', fontSize: '0.85rem', outline: 'none' }}
                                                />
                                                <button 
                                                    onClick={() => {
                                                        if(couponInputs[i] === pkg.coupon_code) {
                                                            setAppliedCoupons(prev => ({...prev, [i]: pkg.coupon_code}));
                                                            toast.success("Coupon Applied Successfully!");
                                                        } else {
                                                            toast.error("Invalid Coupon Code");
                                                        }
                                                    }}
                                                    style={{ background: '#0284c7', color: 'white', border: 'none', padding: '0 16px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: '600', cursor: 'pointer' }}
                                                >
                                                    Apply
                                                </button>
                                            </div>
                                        )}
                                        {isCouponApplied && (
                                            <div style={{ background: '#dcfce7', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bbf7d0', marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: '#166534', fontWeight: '600' }}>
                                                <span><ShieldCheck size={14} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: '4px' }}/> '{pkg.coupon_code}' Applied!</span>
                                                <button onClick={() => setAppliedCoupons(prev => ({...prev, [i]: null}))} style={{ background: 'none', border: 'none', color: '#166534', cursor: 'pointer', textDecoration: 'underline' }}>Remove</button>
                                            </div>
                                        )}

                                        <div className="pkg-actions">
                                            <button className="pkg-book-btn secondary" onClick={() => handleAddToShortlist(pkgToPass, finalPkgPrice, extraQty, unitLabel)}>
                                                Add to Shortlist
                                            </button>
                                            <button className="pkg-book-btn primary" onClick={() => handleOpenEnquiry(pkgToPass, finalPkgPrice, extraQty, unitLabel)}>
                                                Send Enquiry
                                            </button>
                                        </div>
                                    </div>
                                );
                            }) : (
                                <p className="text-gray-400 italic" style={{ padding: '10px' }}>No specific packages listed for {activeCategoryTab}. Request a custom quote.</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* RIGHT SIDEBAR (STICKY) */}
                <div className="sidebar-col">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', position: 'sticky', top: '20px' }}>
                        <div className="booking-card" style={{ position: 'relative', top: '0' }}>
                            <div className="price-header">
                                <span className="lbl">Pricing</span>
                                <span className="val">{displayPrice}</span>
                            </div>
                            
                            <div className="action-area">
                                <button className="book-btn" onClick={() => handleOpenEnquiry(null)}>Request Custom Quote</button>
                                <button className="contact-btn">
                                    <Phone size={18}/> View Contact
                                </button>
                            </div>

                            <div className="trust-badges">
                                <div className="tb-item"><ShieldCheck size={16}/> Best Price Guaranteed</div>
                                <div className="tb-item"><ShieldCheck size={16}/> Verified Listing</div>
                            </div>
                            
                            <div className="divider"></div>
                            
                            <div className="vendor-mini-contact">
                                <p className="note">Directly managed by</p>
                                <strong>{vendor.owner_name || vendor.name}</strong>
                                <a href={`mailto:${vendor.email}`} className="email-link">{vendor.email}</a>
                            </div>
                        </div>

                        {/* --- NEW: SIDEBAR REVIEW SUMMARY COMPONENT --- */}
                        {reviewsInfo?.totalReviews > 0 && (
                            <div className="booking-card" style={{ position: 'relative', top: '0', padding: '24px' }}>
                                <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', marginBottom: '20px' }}>
                                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>Reviews</h3>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <Star size={24} fill="#facc15" color="#facc15" />
                                        <span style={{ fontSize: '1.5rem', fontWeight: '900', color: '#0f172a' }}>{reviewsInfo.averageRating}</span>
                                        <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: '600' }}>({reviewsInfo.totalReviews})</span>
                                    </div>
                                </div>
                                
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {reviewsInfo.reviews.slice(0, 3).map((r, idx) => (
                                        <div key={idx} style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                                <strong style={{ color: '#0f172a', fontSize: '0.9rem' }}>{r.customers?.name || 'Verified Customer'}</strong>
                                                <div style={{ display: 'flex', gap: '2px' }}>
                                                    {[...Array(5)].map((_, i) => <Star key={i} size={12} fill={i < r.rating ? "#facc15" : "none"} color={i < r.rating ? "#facc15" : "#cbd5e1"} />)}
                                                </div>
                                            </div>
                                            <div style={{ margin: 0, color: '#475569', fontSize: '0.85rem', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>"{r.review_text || 'No written feedback.'}"</div>
                                        </div>
                                    ))}
                                </div>

                                {reviewsInfo.totalReviews > 3 && (
                                    <button 
                                        onClick={() => setShowReviewsModal(true)}
                                        style={{ width: '100%', background: 'white', color: '#0f172a', border: '2px solid #e2e8f0', padding: '12px', borderRadius: '10px', fontWeight: '700', fontSize: '0.9rem', marginTop: '20px', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                        onMouseOver={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                                        onMouseOut={e => { e.currentTarget.style.background = 'white'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                    >
                                        <MessageSquare size={16} /> Read All {reviewsInfo.totalReviews}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* --- FIXED: INDUSTRY STANDARD REVIEWS MODAL --- */}
            {showReviewsModal && (
                <div className="modal-overlay" onClick={() => setShowReviewsModal(false)} style={{ zIndex: 99999 }}>
                    <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px', width: '90%', maxHeight: '90vh', overflowY: 'auto', padding: '0', background: '#f8fafc', borderRadius: '16px' }}>
                        <div style={{ position: 'sticky', top: 0, background: 'white', padding: '24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10, borderRadius: '16px 16px 0 0' }}>
                            <div>
                                <h3 style={{ margin: 0, fontSize: '1.4rem', color: '#0f172a' }}>All Customer Reviews</h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                                    <Star size={16} fill="#facc15" color="#facc15" />
                                    <strong style={{ color: '#0f172a' }}>{reviewsInfo.averageRating}</strong>
                                    <span style={{ color: '#64748b', fontSize: '0.9rem' }}>({reviewsInfo.totalReviews} Verified Bookings)</span>
                                </div>
                            </div>
                            <button onClick={() => setShowReviewsModal(false)} style={{ background: '#f1f5f9', border: 'none', padding: '10px', borderRadius: '50%', cursor: 'pointer', display: 'flex', color: '#475569', transition: '0.2s' }}>
                                <X size={20}/>
                            </button>
                        </div>
                        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {reviewsInfo.reviews.map((r, idx) => (
                                <div key={idx} style={{ background: 'white', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
                                        <div>
                                            <strong style={{ color: '#0f172a', display: 'block', fontSize: '1.05rem', marginBottom: '2px' }}>{r.customers?.name || 'Verified Customer'}</strong>
                                            <span style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
                                                {new Date(r.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', gap: '2px' }}>
                                            {[...Array(5)].map((_, i) => <Star key={i} size={16} fill={i < r.rating ? "#facc15" : "none"} color={i < r.rating ? "#facc15" : "#cbd5e1"} />)}
                                        </div>
                                    </div>
                                    <div style={{ margin: 0, color: '#334155', fontSize: '1rem', lineHeight: '1.6', fontStyle: 'italic' }}>"{r.review_text || 'No written feedback provided.'}"</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* ENQUIRY MODAL */}
{/* ENQUIRY MODAL */}
{showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>{activePkg ? `Send Enquiry for ${activePkg.name}` : 'Request Custom Quote'}</h3>
                        <form onSubmit={submitEnquiry}>
                            <div className="form-group read-only">
                                <label>Name</label>
                                <input type="text" value={customerDetails?.name || ''} readOnly />
                            </div>
                            <div className="form-row">
                                <div className="form-group read-only">
                                    <label>Mobile</label>
                                    <input type="text" value={customerDetails?.phone || ''} readOnly />
                                </div>
                                <div className="form-group read-only">
                                    <label>Email</label>
                                    <input type="text" value={customerDetails?.email || ''} readOnly />
                                </div>
                            </div>
                            
                            <div className="form-group">
                                <label>Event Date(s)</label>
                                <DatePicker 
                                    multiple
                                    value={enquiryForm.dates ? enquiryForm.dates.split(', ') : []}
                                    onChange={(dateObjects) => {
                                        const formatted = dateObjects.map(d => d.format("DD MMM YYYY")).join(', ');
                                        setEnquiryForm({...enquiryForm, dates: formatted});
                                    }}
                                    format="DD MMM YYYY"
                                    placeholder="Select one or more dates"
                                    containerStyle={{ width: "100%" }}
                                    style={{ width: "100%", height: "44px", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontFamily: "inherit", fontSize: "0.95rem", color: "#0f172a" }}
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Location / Venue</label>
                                    <textarea rows="2" required placeholder="City or specific venue" value={enquiryForm.location} onChange={(e) => setEnquiryForm({...enquiryForm, location: e.target.value})}></textarea>
                                </div>
                                <div className="form-group">
                                    <label>Pin Code</label>
                                    <input type="text" required maxLength="6" placeholder="e.g. 110001" value={enquiryForm.pincode} onChange={(e) => setEnquiryForm({...enquiryForm, pincode: e.target.value})} />
                                </div>
                            </div>

                            {/* --- CUSTOM DESCRIPTION BOX --- */}
                            {!activePkg && (
                                <div className="form-group" style={{ marginTop: '10px' }}>
                                    <label style={{ color: '#d0300f' }}>Brief Description (Your Requirements)</label>
                                    <textarea rows="3" required placeholder="Describe your specific requirements, headcount, and budget..." value={enquiryForm.description || ''} onChange={(e) => setEnquiryForm({...enquiryForm, description: e.target.value})}></textarea>
                                </div>
                            )}
                            
                            <div className="modal-actions">
                                <button type="button" className="cancel-btn" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="submit-btn">Confirm & Send</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style jsx>{`
                .page-wrapper {position: relative; background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; padding-bottom: 80px; }
                .container { max-width: 1100px; margin: 0 auto; padding: 0 24px; position: relative; }

                /* COVER HEADER */
                .cover-section { height: 380px; background-size: cover; background-position: center; position: relative; display: flex; align-items: flex-end; padding-bottom: 60px; color: white; }
                .overlay { position: absolute; inset: 0; background: linear-gradient(to top, #0f172a 10%, rgba(15,23,42,0.4)); }
                
                .header-content { width: 100%; position: relative; z-index: 2; }
                .badges { display: flex; gap: 10px; margin-bottom: 16px; }
                .cat-badge { background: #d0300f; padding: 6px 14px; border-radius: 20px; font-weight: 700; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; }
                .verified-badge { display: flex; align-items: center; gap: 6px; background: rgba(255,255,255,0.15); backdrop-filter: blur(4px); padding: 6px 14px; border-radius: 20px; font-weight: 600; font-size: 0.8rem; border: 1px solid rgba(255,255,255,0.2); }

                h1 { font-size: 3rem; font-weight: 700; margin: 0 0 12px 0; letter-spacing: -1px; text-shadow: 0 2px 10px rgba(0,0,0,0.3); }
                
                .meta-row { display: flex; align-items: center; gap: 12px; font-size: 1.1rem; font-weight: 500; }
                .meta-item { display: flex; align-items: center; gap: 8px; }
                .text-orange { color: #fdba74; }
                .dot { color: #64748b; }

                /* MAIN LAYOUT */
                .main-layout { display: grid; grid-template-columns: 2fr 1fr; gap: 40px; margin-top: -40px; }
                
                .section-card { background: white; border-radius: 16px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); margin-bottom: 24px; border: 1px solid #f1f5f9; }
                .card-header h3 { margin: 0 0 20px 0; font-size: 1.25rem; color: #0f172a; font-weight: 700; padding-bottom: 20px; }
                .desc-text { color: #475569; line-height: 1.7; font-size: 1rem; margin-top: 0; }

                /* HIGHLIGHTS */
                .highlights { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-top: 30px; padding-top: 24px; border-top: 1px solid #f1f5f9; }                .hl-item { display: flex; flex-direction: column; gap: 4px; }
                .hl-item .lbl { font-size: 0.8rem; text-transform: uppercase; color: #94a3b8; font-weight: 600; }
                .hl-item .val { font-size: 1.1rem; color: #0f172a; font-weight: 700; }

                /* --- NEW PACKAGE CARDS STYLES --- */
                .packages-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
                .pkg-card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; background: #f8fafc; transition: all 0.2s; }
                .pkg-card:hover { border-color: #d0300f; background: white; box-shadow: 0 4px 10px rgba(0,0,0,0.05); }
                
                .pkg-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; }
                .pkg-title { display: flex; align-items: center; gap: 10px; }
                .pkg-title .icon { color: #d0300f; }
                .pkg-title h4 { margin: 0; font-size: 1.1rem; color: #0f172a; font-weight: 700; }
                
                .pkg-price { text-align: right; font-size: 1.2rem; font-weight: 700; color: #0f172a; }
                .pkg-price .unit { display: block; font-size: 0.75rem; color: #64748b; font-weight: 500; }

                .pkg-desc { font-size: 0.9rem; color: #64748b; margin: 0 0 16px; line-height: 1.5; }
                
                .pkg-items { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; margin-bottom: 20px; }
                .pkg-item-row { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; color: #334155; }
                .pkg-item-row .check-icon { color: #16a34a; flex-shrink: 0; }
                .pkg-item-row .qty { background: #fff7ed; color: #ea580c; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; border: 1px solid #fed7aa; }

                .pkg-book-btn { width: 100%; background: white; border: 1px solid #d0300f; color: #d0300f; padding: 10px; border-radius: 8px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
                .pkg-book-btn:hover { background: #d0300f; color: white; }

                /* NEW: ADD-ON SELECTOR STYLES */
                .addon-section { display: flex; justify-content: space-between; align-items: center; background: #fffbeb; padding: 12px 16px; border-radius: 8px; border: 1px dashed #fcd34d; margin-top: 10px; }
                .addon-info { display: flex; flex-direction: column; gap: 2px; }
                .addon-title { font-size: 0.85rem; font-weight: 700; color: #b45309; }
                .addon-cost { font-size: 0.75rem; color: #d97706; font-weight: 600; }
                
                .qty-ctrl { display: flex; align-items: center; background: white; border: 1px solid #fde68a; border-radius: 6px; overflow: hidden; }
                .qty-ctrl button { background: #fef3c7; border: none; width: 32px; height: 32px; font-size: 1.2rem; font-weight: bold; color: #b45309; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
                .qty-ctrl button:hover { background: #fde68a; color: #92400e; }
                .qty-num { width: 36px; text-align: center; font-size: 0.95rem; font-weight: 700; color: #0f172a; }

                /* BOOKING CARD */
                .booking-card { background: white; padding: 24px; border-radius: 16px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; position: sticky; top: 20px; }
                
                .price-header { display: flex; flex-direction: column; margin-bottom: 20px; }
                .price-header .lbl { font-size: 0.85rem; color: #64748b; margin-bottom: 4px; }
                .price-header .val { font-size: 1.5rem; font-weight: 700; color: #0f172a; }

                .action-area { display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px; }
                .book-btn { width: 100%; background: #d0300f; color: white; border: none; padding: 14px; border-radius: 8px; font-weight: 600; font-size: 1rem; cursor: pointer; transition: background 0.2s; }
                .book-btn:hover { background: #b91c1c; }
                
                .contact-btn { width: 100%; background: white; color: #0f172a; border: 2px solid #e2e8f0; padding: 12px; border-radius: 8px; font-weight: 600; font-size: 1rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s; }
                .contact-btn:hover { border-color: #cbd5e1; background: #f8fafc; }

                .trust-badges { display: flex; flex-direction: column; gap: 8px; }
                .tb-item { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; color: #64748b; }
                .tb-item svg { color: #16a34a; }

                .divider { height: 1px; background: #f1f5f9; margin: 20px 0; }

                .vendor-mini-contact .note { font-size: 0.75rem; color: #94a3b8; margin: 0 0 4px; text-transform: uppercase; letter-spacing: 0.5px; }
                .vendor-mini-contact strong { display: block; font-size: 1rem; color: #0f172a; margin-bottom: 2px; }
                .email-link { font-size: 0.85rem; color: #d0300f; text-decoration: none; }

                .pkg-actions { display: flex; gap: 10px; margin-top: 15px; }
.pkg-book-btn { flex: 1; padding: 10px; border-radius: 8px; font-weight: 600; cursor: pointer; transition: all 0.2s; text-align: center; border: none; }
.pkg-book-btn.secondary { background: white; border: 1px solid #d0300f; color: #d0300f; }
.pkg-book-btn.secondary:hover { background: #fff5f5; }
.pkg-book-btn.primary { background: #d0300f; color: white; }
.pkg-book-btn.primary:hover { background: #b91c1c; }

/* MODAL STYLES */
.modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.7); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
.modal-content { background: white; padding: 30px; border-radius: 16px; width: 100%; max-width: 500px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); }
.modal-content h3 { margin: 0 0 20px; color: #0f172a; }
.form-row { display: flex; gap: 15px; }
.form-group { flex: 1; margin-bottom: 15px; display: flex; flex-direction: column; gap: 6px; }
.form-group label { font-size: 0.85rem; font-weight: 600; color: #475569; }
.form-group input, .form-group textarea { padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-family: inherit; font-size: 0.95rem; }
.form-group input:focus, .form-group textarea:focus { outline: none; border-color: #d0300f; }
.form-group.read-only input { background: #f1f5f9; color: #64748b; border-color: #e2e8f0; cursor: not-allowed; }
.modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 20px; }
.cancel-btn { padding: 10px 20px; background: white; border: 1px solid #cbd5e1; border-radius: 8px; color: #475569; cursor: pointer; font-weight: 600; }
.submit-btn { padding: 10px 20px; background: #0f172a; border: none; border-radius: 8px; color: white; cursor: pointer; font-weight: 600; }
.suspended-overlay-global {
    position: absolute; inset: 0; background: rgba(255, 255, 255, 0.6); backdrop-filter: grayscale(100%) blur(2px);
    z-index: 50; pointer-events: none;
}
.sticky-banner-wrapper {
    position: sticky; top: 40vh; display: flex; justify-content: center; width: 100%; z-index: 51;
}
.suspended-banner {
    background: #ef4444; color: white; padding: 30px 50px; border-radius: 16px; text-align: center;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); border: 4px solid #b91c1c; transform: rotate(-5deg);
    max-width: 600px; margin: 0 20px;
}
.suspended-banner h2 { margin: 10px 0 5px; font-size: 2rem; font-weight: 900; letter-spacing: 2px; }
.suspended-banner p { margin: 0; font-size: 1.1rem; opacity: 0.9; }

                @media (max-width: 900px) {
                    .main-layout { grid-template-columns: 1fr; margin-top: 20px; }
                    .cover-section { height: 300px; padding-bottom: 40px; }
                    h1 { font-size: 2rem; }
                    .meta-row { font-size: 0.9rem; }
                    .highlights { grid-template-columns: 1fr; gap: 16px; }
                }
            `}</style>
        </div>
    );
}

export async function getServerSideProps({ params }) {
    const { data: vendor, error } = await supabase
        .from('vendors')
        .select('*')
        .eq('slug', params.slug)
        .single();

    // 1. If vendor doesn't exist, show 404
    if (!vendor || error) return { notFound: true };

    // 2. GATEKEEPER: Status restriction
    const publicStatuses = ['approved', 'updating', 'suspended'];
    if (!publicStatuses.includes(vendor.status)) {
        return { notFound: true };
    }

    // --- NEW: FETCH BOOKINGS FOR REAL-TIME STATS ---
    const { data: bookings } = await supabase
        .from('bookings')
        .select('created_at, updated_at, status')
        .eq('vendor_id', vendor.id);

    let completedCount = 0;
    let ongoingCount = 0;
    let responseTimeString = '~ 1 Hour';

    if (bookings && bookings.length > 0) {
        // Count statuses
        completedCount = bookings.filter(b => b.status === 'completed').length;
        ongoingCount = bookings.filter(b => b.status === 'confirmed').length;

        // Calculate Response Time (Only for acted-upon enquiries)
        const actedBookings = bookings.filter(b => b.status !== 'pending' && b.updated_at && b.created_at);
        
        if (actedBookings.length > 0) {
            const totalDiffMs = actedBookings.reduce((acc, b) => {
                return acc + (new Date(b.updated_at).getTime() - new Date(b.created_at).getTime());
            }, 0);
            
            const avgHrs = (totalDiffMs / actedBookings.length) / (1000 * 60 * 60);

            if (avgHrs < 1) {
                responseTimeString = '< 1 Hour';
            } else if (avgHrs < 24) {
                responseTimeString = `~ ${Math.round(avgHrs)} Hours`;
            } else if (avgHrs < 168) { // 7 days
                responseTimeString = `~ ${Math.round(avgHrs / 24)} Days`;
            } else if (avgHrs < 730) { // ~30 days
                responseTimeString = `~ ${Math.round(avgHrs / 168)} Weeks`;
            } else if (avgHrs < 8760) { // 365 days
                responseTimeString = `~ ${Math.round(avgHrs / 730)} Months`;
            } else {
                responseTimeString = `~ ${Math.round(avgHrs / 8760)} Years`;
            }
        }
    }

    const stats = { completedCount, ongoingCount, responseTimeString };

    // --- NEW: FETCH INDUSTRY STANDARD REVIEWS ---
    const { data: reviewsData } = await supabase
        .from('reviews')
        .select('rating, review_text, created_at, customers(name)')
        .eq('vendor_id', vendor.id)
        .order('created_at', { ascending: false });

    let reviewsInfo = { totalReviews: 0, averageRating: 0, reviews: [] };
    
    if (reviewsData && reviewsData.length > 0) {
        reviewsInfo.reviews = reviewsData;
        reviewsInfo.totalReviews = reviewsData.length;
        const sum = reviewsData.reduce((acc, r) => acc + r.rating, 0);
        reviewsInfo.averageRating = (sum / reviewsInfo.totalReviews).toFixed(1);
    }

    return { props: { vendor, stats, reviewsInfo } };
}
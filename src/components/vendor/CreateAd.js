import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { UploadCloud, MoveVertical, AlertCircle, Wallet, CreditCard, Eye, MousePointerClick, PlusCircle, List, Edit2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-hot-toast'; 

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function CreateAd({ vendorId }) {
    // --- MAIN VIEW STATE ---
    const [viewMode, setViewMode] = useState('LIST'); // 'LIST' or 'CREATE'
    const [myAds, setMyAds] = useState([]);
    const [loadingAds, setLoadingAds] = useState(true);

    // --- AD CREATOR STATE ---
    const [step, setStep] = useState(1);
    const [adType, setAdType] = useState('HOMEPAGE_BANNER');
    const [pricePerDay, setPricePerDay] = useState(100);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [verticalPosition, setVerticalPosition] = useState(50); 
    const [durationDays, setDurationDays] = useState(7);
    const [paymentMethod, setPaymentMethod] = useState('WALLET');
    const [loading, setLoading] = useState(false);
    
    // --- CORRECTION STATE ---
    const [editingAd, setEditingAd] = useState(null);

    // 1. Fetch Ads & Pricing
    const fetchMyAds = async () => {
        if (!vendorId) return;
        setLoadingAds(true);
        const { data: adsData } = await supabase
            .from('vendor_ads')
            .select('*')
            .eq('vendor_id', vendorId)
            .order('created_at', { ascending: false });
        if (adsData) setMyAds(adsData);
        setLoadingAds(false);
    };

    useEffect(() => {
        const fetchPricing = async () => {
            const { data: priceData } = await supabase.from('ad_pricing').select('price_per_day').eq('ad_type', 'HOMEPAGE_BANNER').single();
            if (priceData) setPricePerDay(priceData.price_per_day);
        };
        
        fetchPricing();
        fetchMyAds();
    }, [vendorId]);

    // 2. WebP Image Upload Logic (Preserved)
    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                canvas.toBlob((blob) => {
                    const webpFile = new File([blob], `${file.name.split('.')[0] || 'ad-banner'}.webp`, {
                        type: 'image/webp',
                        lastModified: Date.now(),
                    });
                    
                    setImageFile(webpFile);
                    setImagePreview(URL.createObjectURL(webpFile));
                }, 'image/webp', 0.8);
            };
        };
    };

    // --- DYNAMIC RAZORPAY SCRIPT LOADER ---
    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (window.Razorpay) { resolve(true); return; }
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    // --- HANDLE SUBMIT (WALLET OR RAZORPAY) ---
    const handleSubmitAd = async () => {
        setLoading(true);
        const loadToast = toast.loading('Processing your ad...');
        try {
            let imageUrl = editingAd ? editingAd.image_url : '';

            // Upload new image if selected
            if (imageFile) {
                const fileExt = imageFile.name.split('.').pop();
                const fileName = `${vendorId}-${Date.now()}.${fileExt}`;
                const { error: uploadError } = await supabase.storage.from('ads').upload(fileName, imageFile);
                if (uploadError) throw new Error(uploadError.message.includes('Bucket not found') ? "The 'ads' storage bucket is missing in Supabase!" : uploadError.message);
                imageUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/ads/${fileName}`;
            }

            if (editingAd) {
                // CORRECTION SUBMISSION (No Payment)
                const { error: updateError } = await supabase.from('vendor_ads').update({ image_url: imageUrl, image_position: `50% ${verticalPosition}%`, status: 'PENDING' }).eq('id', editingAd.id);
                if (updateError) throw updateError;
                toast.success("Correction submitted!", { id: loadToast });
                resetForm(); fetchMyAds(); setViewMode('LIST');
            } else {
                // NEW AD SUBMISSION
                const totalPrice = durationDays * pricePerDay;
                const adDetails = { vendorId, adType, imageUrl, imagePosition: `50% ${verticalPosition}%`, durationDays, pricePaid: totalPrice, paymentMethod };

                if (paymentMethod === 'WALLET') {
                    const res = await fetch('/api/vendor-gateway', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'submitVendorAd', payload: adDetails }) });
                    const result = await res.json();
                    if (!result.success) throw new Error(result.message);
                    
                    toast.success("Ad submitted successfully via Wallet!", { id: loadToast });
                    resetForm(); fetchMyAds(); setViewMode('LIST');
                } else {
                    // RAZORPAY FLOW
                    const isLoaded = await loadRazorpayScript();
                    if (!isLoaded) throw new Error('Razorpay SDK failed to load.');

                    const orderRes = await fetch('/api/vendor-gateway', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'createAdPaymentOrder', payload: { amount: totalPrice } }) });
                    const orderData = await orderRes.json();
                    if (!orderData.success) throw new Error(orderData.message);
                    toast.dismiss(loadToast);

                    const options = {
                        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                        amount: orderData.order.amount,
                        currency: "INR",
                        name: "Management Baba Ads",
                        description: `${durationDays} Days Homepage Banner`,
                        order_id: orderData.order.id,
                        handler: async function (response) {
                            const verifyToast = toast.loading('Verifying payment...');
                            const verifyRes = await fetch('/api/vendor-gateway', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'verifyAdPayment', payload: { ...response, adDetails } }) });
                            const verifyData = await verifyRes.json();
                            toast.dismiss(verifyToast);

                            if (verifyData.success) {
                                toast.success('Payment Successful! Ad submitted.');
                                resetForm(); fetchMyAds(); setViewMode('LIST');
                            } else {
                                toast.error('Payment verification failed.');
                            }
                        },
                        theme: { color: "#d0300f" },
                        modal: { ondismiss: function() { toast.error('Payment cancelled.'); setLoading(false); } }
                    };
                    const rzp = new window.Razorpay(options);
                    rzp.open();
                }
            }
        } catch (error) {
            toast.error(error.message || "Failed to process ad", { id: loadToast });
        } finally {
            if (paymentMethod !== 'RAZORPAY' || editingAd) setLoading(false);
        }
    };

    // Helper to start correction
    const startCorrection = (ad) => {
        setEditingAd(ad);
        setAdType(ad.ad_type);
        setImagePreview(ad.image_url);
        const posMatch = ad.image_position?.match(/\d+%/g);
        if (posMatch && posMatch[1]) setVerticalPosition(parseInt(posMatch[1]));
        setDurationDays(ad.duration_days);
        setStep(2); 
        setViewMode('CREATE');
    };

    const resetForm = () => {
        setEditingAd(null); setStep(1); setImageFile(null); setImagePreview(null); setVerticalPosition(50);
    };

    const totalPrice = durationDays * pricePerDay;

    return (
        <div className="premium-wrapper">
            
            {/* --- PREMIUM HEADER TABS --- */}
            <div className="segment-control">
                <button className={`segment-btn ${viewMode === 'LIST' ? 'active' : ''}`} onClick={() => { resetForm(); setViewMode('LIST'); }}>
                    <List size={18} /> My Campaigns
                </button>
                <button className={`segment-btn ${viewMode === 'CREATE' ? 'active' : ''}`} onClick={() => { resetForm(); setViewMode('CREATE'); }}>
                    <PlusCircle size={18} /> New Campaign
                </button>
            </div>

            {/* ========================================================= */}
            {/* VIEW 1: MY ADS DASHBOARD & ANALYTICS */}
            {/* ========================================================= */}
            {viewMode === 'LIST' && (
                <div className="content-fade">
                    <div className="header-flex">
                        <h2 className="title">Campaign Overview</h2>
                        <span className="subtitle">Track performance and manage your active advertisements.</span>
                    </div>
                    
                    {loadingAds ? <div className="shimmer-loader">Loading campaigns...</div> : myAds.length === 0 ? (
                        <div className="empty-state" onClick={() => setViewMode('CREATE')}>
                            <div className="icon-circle"><PlusCircle size={32} color="#94a3b8" /></div>
                            <h3>No Active Campaigns</h3>
                            <p>You haven't created any ads yet. Tap here to launch your first sponsored banner!</p>
                        </div>
                    ) : (
                        <div className="premium-grid">
                            {myAds.map(ad => (
                                <div key={ad.id} className="ad-card">
                                    <div className="ad-card-header">
                                        <div className="ad-type-badge">{ad.ad_type.replace('_', ' ')}</div>
                                        <span className={`status-pill ${ad.status.toLowerCase()}`}>
                                            {ad.status === 'APPROVED' && <CheckCircle2 size={12} />}
                                            {ad.status}
                                        </span>
                                    </div>

                                    <div className="preview-container">
                                        <img src={ad.image_url} style={{ objectPosition: ad.image_position }} alt="Ad Preview" />
                                    </div>
                                    
                                    <div className="ad-card-body">
                                        <div className="duration-row">
                                            <span>Duration: <strong>{ad.duration_days} Days</strong></span>
                                            <span className="price-tag">₹{ad.price_paid}</span>
                                        </div>
                                        
                                        <div className="analytics-box">
                                            <div className="stat-item">
                                                <Eye size={16} color="#64748b" /> 
                                                <div><strong>{ad.views || 0}</strong><span>Impressions</span></div>
                                            </div>
                                            <div className="stat-divider"></div>
                                            <div className="stat-item">
                                                <MousePointerClick size={16} color="#64748b" /> 
                                                <div><strong>{ad.clicks || 0}</strong><span>Clicks</span></div>
                                            </div>
                                        </div>

                                        {ad.status === 'CORRECTION' && (
                                            <div className="correction-alert">
                                                <div className="alert-head"><AlertCircle size={14} /> Action Required</div>
                                                <p>{ad.admin_feedback || 'Please update your banner image to meet our quality guidelines.'}</p>
                                                <button className="fix-btn" onClick={() => startCorrection(ad)}>
                                                    <Edit2 size={14} /> Fix & Resubmit
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ========================================================= */}
            {/* VIEW 2: AD CREATOR / EDITOR FORM */}
            {/* ========================================================= */}
            {viewMode === 'CREATE' && (
                <div className="content-fade creator-flow">
                    <div className="header-flex">
                        <h2 className="title">{editingAd ? 'Resolve Ad Issue' : 'Launch New Campaign'}</h2>
                        {!editingAd && (
                            <div className="step-indicator">
                                <span className={step >= 1 ? 'active' : ''}>1</span>
                                <div className={`line ${step >= 2 ? 'active' : ''}`}></div>
                                <span className={step >= 2 ? 'active' : ''}>2</span>
                                <div className={`line ${step >= 3 ? 'active' : ''}`}></div>
                                <span className={step >= 3 ? 'active' : ''}>3</span>
                            </div>
                        )}
                    </div>

                    {step === 1 && !editingAd && (
                        <div className="form-step slide-in">
                            <h3>Select Ad Placement</h3>
                            <p className="subtitle">Choose where your brand should be featured.</p>
                            
                            <div className="radio-card active">
                                <div className="radio-content">
                                    <div className="radio-ring"><div className="inner-dot"></div></div>
                                    <div>
                                        <h4>Homepage Banner Ad</h4>
                                        <p>Massive 8:1 premium banner displayed at the top of the main homepage. Links directly to your profile.</p>
                                    </div>
                                </div>
                            </div>
                            
                            <button className="btn-primary" onClick={() => setStep(2)}>
                                Continue to Upload <ArrowRight size={18} />
                            </button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="form-step slide-in">
                            <h3>{editingAd ? 'Update Banner Image' : 'Design & Position'}</h3>
                            <p className="subtitle">Upload a high-resolution image. Use the slider to frame it perfectly within the 8:1 ratio.</p>
                            
                            {!imagePreview ? (
                                <label className="upload-zone">
                                    <div className="upload-icon-wrapper"><UploadCloud size={32} color="#d0300f" /></div>
                                    <h4>Click to browse files</h4>
                                    <p>High quality JPG, PNG, or WebP</p>
                                    <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                                </label>
                            ) : (
                                <div className="editor-panel">
                                    <div className="preview-label">Live Preview (8:1)</div>
                                    <div className="aspect-ratio-box">
                                        <img 
                                            src={imagePreview} 
                                            alt="Preview" 
                                            style={{ objectPosition: `50% ${verticalPosition}%` }} 
                                            className="preview-img"
                                        />
                                    </div>
                                    
                                    <div className="slider-group">
                                        <div className="slider-label">
                                            <MoveVertical size={16} /> Adjust Vertical Frame
                                        </div>
                                        <input 
                                            type="range" min="0" max="100" 
                                            value={verticalPosition} 
                                            onChange={(e) => setVerticalPosition(e.target.value)} 
                                            className="premium-slider"
                                        />
                                    </div>
                                    
                                    <label className="change-img-btn">
                                        Replace Image
                                        <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                                    </label>
                                </div>
                            )}
                            
                            <div className="action-row">
                                {!editingAd && <button className="btn-secondary" onClick={() => setStep(1)}>Back</button>}
                                <button className="btn-primary" disabled={!imagePreview} onClick={() => editingAd ? handleSubmitAd() : setStep(3)}>
                                    {editingAd ? (loading ? 'Submitting...' : 'Submit Update') : 'Proceed to Checkout'}
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 3 && !editingAd && (
                        <div className="form-step slide-in">
                            <h3>Campaign Details & Checkout</h3>
                            <p className="subtitle">Finalize your run time and complete payment securely.</p>
                            
                            <div className="duration-input-group">
                                <label>Run Ad For (Days)</label>
                                <div className="input-wrapper">
                                    <input type="number" min="1" max="30" value={durationDays} onChange={(e) => setDurationDays(e.target.value)} />
                                    <span className="suffix">Days</span>
                                </div>
                            </div>

                            <div className="invoice-box">
                                <div className="invoice-row"><span>Base Rate</span> <span>₹{pricePerDay} / day</span></div>
                                <div className="invoice-row"><span>Duration</span> <span>{durationDays} Days</span></div>
                                <div className="invoice-divider"></div>
                                <div className="invoice-total"><span>Total Investment</span> <span>₹{totalPrice}</span></div>
                            </div>

                            <div className="payment-selection">
                                <h4>Select Payment Method</h4>
                                <div className="pay-grid">
                                    <div className={`pay-card ${paymentMethod === 'WALLET' ? 'active' : ''}`} onClick={() => setPaymentMethod('WALLET')}>
                                        <Wallet size={20} /> <span>Pay via Wallet</span>
                                    </div>
                                    <div className={`pay-card ${paymentMethod === 'RAZORPAY' ? 'active' : ''}`} onClick={() => setPaymentMethod('RAZORPAY')}>
                                        <CreditCard size={20} /> <span>Pay Online</span>
                                    </div>
                                </div>
                            </div>

                            <div className="trust-alert">
                                <AlertCircle size={16} /> 
                                <div>Your ad begins only <b>after admin approval</b>. If rejected, 100% of the amount is refunded to your wallet automatically.</div>
                            </div>

                            <div className="action-row mt-4">
                                <button className="btn-secondary" onClick={() => setStep(2)}>Back</button>
                                <button className="btn-primary" disabled={loading} onClick={handleSubmitAd}>
                                    {loading ? 'Processing Securely...' : `Pay ₹${totalPrice} & Launch`}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <style jsx>{`
                /* --- PREMIUM BASE --- */
                .premium-wrapper {
                    background: #ffffff;
                    padding: 32px;
                    border-radius: 16px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 10px 30px -10px rgba(0,0,0,0.05);
                    font-family: 'Inter', system-ui, sans-serif;
                    color: #0f172a;
                    max-width: 900px;
                    margin: 0 auto;
                }

                .content-fade { animation: fade 0.4s ease; }
                .slide-in { animation: slide 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
                @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slide { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

                .header-flex { display: flex; flex-direction: column; gap: 4px; margin-bottom: 28px; }
                .title { font-size: 1.75rem; font-weight: 700; margin: 0; color: #0f172a; letter-spacing: -0.5px; }
                .subtitle { font-size: 0.95rem; color: #64748b; margin: 0; font-weight: 500; }
                h3 { font-size: 1.25rem; font-weight: 700; margin: 0 0 4px 0; color: #0f172a; }

                /* --- SEGMENTED CONTROL --- */
                .segment-control {
                    display: inline-flex; background: #f1f5f9; padding: 4px; border-radius: 12px; margin-bottom: 32px; width: auto;
                }
                .segment-btn {
                    display: flex; align-items: center; justify-content: center; gap: 8px;
                    padding: 10px 24px; border: none; background: transparent; color: #64748b;
                    font-weight: 600; font-size: 0.9rem; cursor: pointer; border-radius: 8px; transition: all 0.2s ease;
                }
                .segment-btn.active { background: #ffffff; color: #0f172a; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }

                /* --- LIST VIEW --- */
                .empty-state {
                    text-align: center; padding: 60px 20px; background: #f8fafc; border: 2px dashed #e2e8f0;
                    border-radius: 12px; cursor: pointer; transition: 0.2s;
                }
                .empty-state:hover { border-color: #cbd5e1; background: #f1f5f9; }
                .icon-circle { width: 64px; height: 64px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                .empty-state h3 { font-size: 1.1rem; color: #0f172a; margin-bottom: 8px; }
                .empty-state p { font-size: 0.9rem; color: #64748b; margin: 0; }

                .premium-grid { display: flex; flex-direction: column; gap: 20px; }
                .ad-card { border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #ffffff; box-shadow: 0 2px 10px rgba(0,0,0,0.02); }
                .ad-card-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
                .ad-type-badge { font-size: 0.8rem; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; }
                .status-pill { display: flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
                .status-pill.pending { background: #fef9c3; color: #854d0e; border: 1px solid #fde047; }
                .status-pill.approved { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
                .status-pill.correction { background: #fee2e2; color: #9f1239; border: 1px solid #fecaca; }
                .status-pill.suspended { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }

                .preview-container { height: 70px; background: #e2e8f0; position: relative; }
                .preview-container img { width: 100%; height: 100%; object-fit: cover; }

                .ad-card-body { padding: 16px; }
                .duration-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; font-size: 0.95rem; color: #334155; }
                .price-tag { font-weight: 700; color: #0f172a; font-size: 1.1rem; }
                
                .analytics-box { display: flex; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
                .stat-item { flex: 1; display: flex; align-items: center; gap: 12px; padding: 0 12px; }
                .stat-item div { display: flex; flex-direction: column; }
                .stat-item strong { font-size: 1.1rem; color: #0f172a; line-height: 1.2; }
                .stat-item span { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
                .stat-divider { width: 1px; background: #e2e8f0; margin: 0 8px; }

                .correction-alert { margin-top: 16px; padding: 12px; background: #fff1f2; border-left: 3px solid #e11d48; border-radius: 4px 8px 8px 4px; }
                .alert-head { display: flex; align-items: center; gap: 6px; color: #be123c; font-weight: 700; font-size: 0.85rem; margin-bottom: 4px; }
                .correction-alert p { margin: 0 0 12px 0; color: #9f1239; font-size: 0.9rem; line-height: 1.4; }
                .fix-btn { display: inline-flex; align-items: center; gap: 6px; background: #e11d48; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: 0.2s; }
                .fix-btn:hover { background: #be123c; }

                /* --- CREATOR VIEW --- */
                .step-indicator { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
                .step-indicator span { width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #f1f5f9; color: #94a3b8; font-size: 0.8rem; font-weight: 700; transition: 0.3s; }
                .step-indicator span.active { background: #d0300f; color: white; }
                .step-indicator .line { height: 2px; width: 30px; background: #f1f5f9; transition: 0.3s; }
                .step-indicator .line.active { background: #d0300f; }

                .form-step { display: flex; flex-direction: column; gap: 24px; margin-top: 12px; }

                /* Step 1 */
                .radio-card { border: 2px solid #e2e8f0; border-radius: 12px; padding: 20px; cursor: pointer; transition: 0.2s; }
                .radio-card.active { border-color: #d0300f; background: #fffaf9; box-shadow: 0 4px 12px rgba(208, 48, 15, 0.05); }
                .radio-content { display: flex; gap: 16px; }
                .radio-ring { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #cbd5e1; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; transition: 0.2s; }
                .radio-card.active .radio-ring { border-color: #d0300f; }
                .inner-dot { width: 10px; height: 10px; border-radius: 50%; background: #d0300f; opacity: 0; transform: scale(0); transition: 0.2s; }
                .radio-card.active .inner-dot { opacity: 1; transform: scale(1); }
                .radio-content h4 { margin: 0 0 6px 0; font-size: 1.1rem; color: #0f172a; }
                .radio-content p { margin: 0; font-size: 0.9rem; color: #64748b; line-height: 1.4; }

                /* Step 2 */
                .upload-zone { border: 2px dashed #cbd5e1; background: #f8fafc; border-radius: 12px; padding: 48px 20px; text-align: center; cursor: pointer; transition: 0.2s; display: flex; flex-direction: column; align-items: center; }
                .upload-zone:hover { border-color: #94a3b8; background: #f1f5f9; }
                .upload-icon-wrapper { width: 64px; height: 64px; border-radius: 50%; background: #fffaf9; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; box-shadow: 0 4px 12px rgba(208, 48, 15, 0.08); }
                .upload-zone h4 { margin: 0 0 8px 0; color: #0f172a; font-size: 1.1rem; }
                .upload-zone p { margin: 0; color: #64748b; font-size: 0.9rem; }

                .editor-panel { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
                .preview-label { font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 12px; letter-spacing: 0.5px; }
                .aspect-ratio-box { width: 100%; padding-bottom: 12.5%; position: relative; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); background: #e2e8f0; border: 1px solid rgba(0,0,0,0.05); }
                .preview-img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; }
                
                .slider-group { margin-top: 24px; }
                .slider-label { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; font-weight: 600; color: #475569; margin-bottom: 12px; }
                .premium-slider { -webkit-appearance: none; width: 100%; height: 6px; background: #e2e8f0; border-radius: 4px; outline: none; }
                .premium-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 20px; height: 20px; border-radius: 50%; background: #d0300f; cursor: pointer; box-shadow: 0 2px 6px rgba(208, 48, 15, 0.3); border: 2px solid #fff; }
                
                .change-img-btn { display: inline-block; margin-top: 20px; font-size: 0.9rem; font-weight: 600; color: #2563eb; cursor: pointer; }
                .change-img-btn:hover { text-decoration: underline; }

                /* Step 3 */
                .duration-input-group label { display: block; font-size: 0.9rem; font-weight: 600; color: #475569; margin-bottom: 8px; }
                .input-wrapper { display: inline-flex; align-items: center; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background: #fff; focus-within: border-color: #d0300f; }
                .input-wrapper input { border: none; padding: 12px 16px; font-size: 1rem; font-weight: 700; color: #0f172a; width: 80px; outline: none; text-align: center; }
                .input-wrapper .suffix { padding: 12px 16px; background: #f8fafc; border-left: 1px solid #cbd5e1; font-weight: 600; color: #64748b; font-size: 0.9rem; }

                .invoice-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
                .invoice-row { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 0.95rem; color: #475569; font-weight: 500; }
                .invoice-divider { height: 1px; background: #e2e8f0; margin: 16px 0; }
                .invoice-total { display: flex; justify-content: space-between; font-size: 1.15rem; font-weight: 700; color: #0f172a; }

                .payment-selection h4 { font-size: 1rem; margin: 0 0 12px 0; color: #0f172a; }
                .pay-grid { display: flex; gap: 12px; }
                .pay-card { flex: 1; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 16px; border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; cursor: pointer; font-weight: 600; color: #475569; transition: 0.2s; }
                .pay-card:hover { border-color: #94a3b8; }
                .pay-card.active { border-color: #d0300f; background: #fffaf9; color: #d0300f; box-shadow: 0 2px 8px rgba(208, 48, 15, 0.05); }

                .trust-alert { display: flex; gap: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 16px; border-radius: 8px; color: #166534; font-size: 0.9rem; line-height: 1.5; align-items: flex-start; }

                /* Buttons */
                .action-row { display: flex; gap: 12px; margin-top: 12px; }
                .mt-4 { margin-top: 24px; }
                .btn-primary { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; background: #0f172a; color: white; border: none; padding: 16px; border-radius: 8px; font-weight: 700; font-size: 1rem; cursor: pointer; transition: 0.2s; }
                .btn-primary:hover:not(:disabled) { background: #d0300f; }
                .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
                .btn-secondary { padding: 16px 24px; background: white; border: 1px solid #cbd5e1; color: #475569; font-weight: 600; border-radius: 8px; cursor: pointer; transition: 0.2s; font-size: 1rem; }
                .btn-secondary:hover { background: #f8fafc; color: #0f172a; }

                /* ========================================================= */
                /* MOBILE RESPONSIVE (FULL SCREEN UI, MAX FONT-WEIGHT 700)   */
                /* ========================================================= */
                @media (max-width: 768px) {
                    .premium-wrapper {
                        padding: 20px 0; /* Remove horizontal padding for full width feel */
                        border: none;
                        border-radius: 0;
                        box-shadow: none;
                    }

                    /* Override Typography Rules */
                    .title { font-size: 1.4rem; font-weight: 700; } /* Max 700 */
                    h3 { font-size: 1.15rem; font-weight: 700; }
                    h4 { font-size: 1rem; font-weight: 700; }
                    .subtitle { font-size: 0.85rem; font-weight: 500; }
                    p, span, div, input, button { font-weight: 500; }
                    strong, b, .font-bold { font-weight: 700 !important; } /* Max 700 */

                    .segment-control { display: flex; width: calc(100% - 32px); margin: 0 16px 24px 16px; }
                    .segment-btn { flex: 1; padding: 12px; font-size: 0.85rem; }

                    .header-flex { padding: 0 16px; margin-bottom: 20px; }
                    
                    .premium-grid { gap: 16px; padding: 0 16px; }
                    .ad-card { border-radius: 8px; }
                    
                    .form-step { padding: 0 16px; gap: 20px; }
                    .radio-card { padding: 16px; }
                    .upload-zone { padding: 32px 16px; }
                    .editor-panel { padding: 16px; }
                    
                    .invoice-box { padding: 16px; }
                    .pay-grid { flex-direction: column; }
                    
                    .action-row { flex-direction: column-reverse; }
                    .btn-primary, .btn-secondary { width: 100%; padding: 14px; font-size: 0.95rem; }
                    
                    .analytics-box { flex-direction: column; gap: 12px; }
                    .stat-divider { width: 100%; height: 1px; margin: 0; }
                }
            `}</style>
        </div>
    );
}
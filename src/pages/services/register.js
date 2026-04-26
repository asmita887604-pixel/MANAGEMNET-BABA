import Head from 'next/head';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { User, Mail, Lock, Building, ArrowRight, Loader2, ShieldCheck, Phone, Key, RefreshCw } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import { VENDOR_CATEGORIES } from '../../data/vendorConfig';

export default function VendorRegister() {
    const router = useRouter();
    const [step, setStep] = useState(1); // 1: Info, 2: OTP, 3: Category
    const [loading, setLoading] = useState(false);
    
    // FORM STATE
    const [formData, setFormData] = useState({
        name: '',        
        ownerName: '',   
        mobile: '',
        email: '',
        password: '',
        confirmPassword: '',
        category: '',
        referralId: '', // NEW: Tracks the Referrer
        referrerType: 'VENDOR' // Tracks the type of referrer
    });

    // Automatically catches the affiliate ID and type from the URL
    useEffect(() => {
        if (router.query.ref) {
            setFormData(prev => ({ 
                ...prev, 
                referralId: router.query.ref,
                referrerType: router.query.refType || 'VENDOR'
            }));
        }
    }, [router.query.ref, router.query.refType]);

    const [otp, setOtp] = useState('');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleCategorySelect = (catId) => {
        setFormData({ ...formData, category: catId });
    };

    // --- STEP 1: SEND OTP ---
    const handleSendOtp = async () => {
        const { name, ownerName, mobile, email, password, confirmPassword } = formData;
        
        if (!name || !ownerName || !mobile || !email || !password) return toast.error("Please fill all details");
        if (password !== confirmPassword) return toast.error("Passwords do not match");

        setLoading(true);
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'sendOtp', payload: { email, name: ownerName } })
            });
            const result = await res.json();
            
            if (result.success) {
                toast.success(`OTP Sent to ${email}`);
                setStep(2);
            } else {
                toast.error(result.message || "Failed to send OTP");
            }
        } catch(e) { toast.error("Network Error"); } 
        finally { setLoading(false); }
    };

    // --- STEP 2: VERIFY OTP ---
    const handleVerifyOtp = async () => {
        if(!otp || otp.length !== 6) return toast.error("Enter valid 6-digit OTP");

        setLoading(true);
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'verifyOtp', payload: { email: formData.email, otp } })
            });
            const result = await res.json();

            if (result.success) {
                toast.success("Email Verified!");
                setStep(3);
            } else {
                toast.error(result.message || "Invalid OTP");
            }
        } catch(e) { toast.error("Verification Error"); }
        finally { setLoading(false); }
    };

    // --- STEP 3: FINAL REGISTRATION ---
    const handleCompleteRegistration = async () => {
        if (!formData.category) return toast.error("Please select a category");
        
        setLoading(true);
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'createVendor', payload: formData })
            });
            const result = await res.json();
            
            if (result.success) {
                toast.success("Account Created Successfully!");
                setTimeout(() => router.push('/dashboard/vendor'), 1500);
            } else {
                toast.error(result.message || "Registration Failed");
            }
        } catch (e) { toast.error("Registration Error"); } 
        finally { setLoading(false); }
    };

    return (
        <div className="register-root">
            <Head><title>Vendor Onboarding | Management Baba</title></Head>
            <Toaster position="bottom-center" />

            <div className="split-layout">
                {/* LEFT SIDE: BRANDING */}
                <div className="brand-side">
                    <div className="brand-content">
                        <h1>Grow your <br/>Business with us.</h1>
                        <p>Join India's largest network of verified wedding & event vendors.</p>
                        <div className="stat-row">
                            <div><strong>50k+</strong> <br/>Vendors</div>
                            <div><strong>1.2M</strong> <br/>Inquiries</div>
                            <div><strong>Zero</strong> <br/>Commission</div>
                        </div>
                    </div>
                </div>

                {/* RIGHT SIDE: FORM */}
                <div className="form-side">
                    <div className="form-container">
                        
                        {/* PROGRESS BAR (3 STEPS) */}
                        <div className="progress-track">
                            <div className={`step ${step >= 1 ? 'active' : ''}`}>1</div>
                            <div className={`line ${step >= 2 ? 'active' : ''}`}></div>
                            <div className={`step ${step >= 2 ? 'active' : ''}`}>2</div>
                            <div className={`line ${step >= 3 ? 'active' : ''}`}></div>
                            <div className={`step ${step >= 3 ? 'active' : ''}`}>3</div>
                        </div>

                        {/* STEP 1: BUSINESS & OWNER DETAILS */}
                        {step === 1 && (
                            <div className="step-content fade-in">
                                <h2>Create Partner Account</h2>
                                <p className="sub-head">Enter your details to generate OTP.</p>

                                <div className="input-group">
                                    <Building size={18} className="icon"/>
                                    <input name="name" placeholder="Business Name" value={formData.name} onChange={handleChange} />
                                </div>
                                <div className="input-group">
                                    <User size={18} className="icon"/>
                                    <input name="ownerName" placeholder="Owner Name" value={formData.ownerName} onChange={handleChange} />
                                </div>
                                <div className="input-group">
                                    <Phone size={18} className="icon"/>
                                    <input name="mobile" placeholder="Mobile Number" value={formData.mobile} onChange={handleChange} />
                                </div>
                                <div className="input-group">
                                    <Mail size={18} className="icon"/>
                                    <input name="email" placeholder="Email Address" value={formData.email} onChange={handleChange} />
                                </div>
                                <div className="input-group">
                                    <Key size={18} className="icon"/>
                                    <input type="password" name="password" placeholder="Create Password" value={formData.password} onChange={handleChange} />
                                </div>
                                <div className="input-group">
                                    <ShieldCheck size={18} className="icon"/>
                                    <input type="password" name="confirmPassword" placeholder="Confirm Password" value={formData.confirmPassword} onChange={handleChange} />
                                </div>

                                <button className="btn-primary" onClick={handleSendOtp} disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : <>Proceed for OTP <ArrowRight size={18}/></>}
                                </button>
                            </div>
                        )}

                        {/* STEP 2: OTP VERIFICATION */}
                        {step === 2 && (
                            <div className="step-content fade-in">
                                <h2>Verify Email</h2>
                                <p className="sub-head">Enter the 6-digit code sent to {formData.email}</p>

                                <div className="input-group">
                                    <Lock size={18} className="icon"/>
                                    <input 
                                        name="otp" 
                                        placeholder="Enter 6-digit OTP" 
                                        maxLength={6}
                                        value={otp} 
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} 
                                        style={{ letterSpacing: '4px', fontWeight: 'bold' }}
                                    />
                                </div>

                                <button className="btn-primary" onClick={handleVerifyOtp} disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : 'Verify & Proceed'}
                                </button>

                                <div className="btn-row" style={{ marginTop: '0.8rem', justifyContent: 'center' }}>
                                    <button className="btn-text" onClick={() => setStep(1)}>Change Details</button>
                                    <button className="btn-text" onClick={handleSendOtp} disabled={loading}>
                                        <RefreshCw size={14} style={{ marginRight: 5 }}/> Resend OTP
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* STEP 3: CATEGORY SELECTION */}
                        {step === 3 && (
                            <div className="step-content fade-in">
                                <h2>Select Service Category</h2>
                                <p className="sub-head">Choose your primary business category.</p>

                                {/* Scrollable Container */}
                                <div className="category-scroll-container">
                                <div className="category-grid">
                                        {VENDOR_CATEGORIES.map((cat) => (
                                            <div 
                                                key={cat.id} 
                                                className={`cat-card ${formData.category === cat.label.toUpperCase() ? 'selected' : ''}`}
                                                onClick={() => handleCategorySelect(cat.label.toUpperCase())}
                                            >
                                                <div className="cat-icon">{cat.icon}</div>
                                                <div className="cat-info">
                                                    <h4>{cat.label}</h4>
                                                    <span>{cat.desc}</span>
                                                </div>
                                                {formData.category === cat.label.toUpperCase() && <ShieldCheck size={20} className="check-icon"/>}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="btn-row" style={{ marginTop: '0.8rem' }}>
                                    <button className="btn-primary" onClick={handleCompleteRegistration} disabled={loading || !formData.category}>
                                        {loading ? <Loader2 className="animate-spin" size={20}/> : 'Complete Registration'}
                                    </button>
                                </div>
                            </div>
                        )}

                        <p className="login-link">
                            Already a partner? <span onClick={() => router.push('/vendor/login')}>Login here</span>
                        </p>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .register-root { display: flex; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; overflow: hidden; }
                
                .split-layout { display: flex; width: 100%; height: 100vh; }
                
                /* LEFT SIDE */
                .brand-side { 
                    flex: 1; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; 
                    padding: 2rem; position: relative; overflow: hidden;
                }
                .brand-side::before {
                    content: ''; position: absolute; inset: 0; 
                    background: radial-gradient(circle at 30% 30%, #d0300f20 0%, transparent 60%);
                }
                .brand-content { position: relative; z-index: 10; max-width: 450px; }
                h1 { font-size: 3rem; line-height: 1.1; margin-bottom: 1rem; font-weight: 700; }
                .brand-content p { font-size: 1.1rem; color: #94a3b8; margin-bottom: 2rem; }
                .stat-row { display: flex; gap: 2rem; border-top: 1px solid #334155; padding-top: 1.5rem; }
                .stat-row div { font-size: 0.85rem; color: #cbd5e1; }
                .stat-row strong { font-size: 1.3rem; color: white; display: block; margin-bottom: 4px; }

                /* RIGHT SIDE */
                .form-side { flex: 1; background: white; display: flex; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto;}
                .form-container { width: 100%; max-width: 400px; }

                h2 { font-size: 1.5rem; color: #0f172a; margin: 0 0 0.25rem; font-weight: 700; }
                .sub-head { color: #64748b; margin-bottom: 1.5rem; font-size: 0.9rem; }

                /* PROGRESS BAR */
                .progress-track { display: flex; align-items: center; gap: 8px; margin-bottom: 1.5rem; }
                .step { width: 28px; height: 28px; border-radius: 50%; background: #e2e8f0; color: #64748b; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 0.8rem; z-index: 2; flex-shrink: 0;}
                .step.active { background: #d0300f; color: white; }
                .line { flex: 1; height: 2px; background: #e2e8f0; }
                .line.active { background: #d0300f; }

                /* --- FIXED INPUT GROUP (FLEXBOX STYLE) --- */
                .input-group { 
                    display: flex; 
                    align-items: center; 
                    border: 1px solid #cbd5e1; 
                    border-radius: 8px; 
                    padding: 0 12px;
                    margin-bottom: 0.8rem;
                    background: white;
                    transition: border-color 0.2s;
                }
                
                /* Highlight the whole box when input is focused */
                .input-group:focus-within { 
                    border-color: #d0300f; 
                }
                
                .icon { 
                    color: #94a3b8;
                    flex-shrink: 0;
                }
                
                .input-group input { 
                    width: 100%; 
                    padding: 12px 0 12px 10px; /* Padding inside the input itself */
                    border: none; 
                    background: transparent;
                    font-size: 0.95rem; 
                    outline: none; 
                    color: #0f172a;
                }

                /* CATEGORY GRID & SCROLL */
                .category-scroll-container {
                    max-height: 320px; 
                    overflow-y: auto;
                    margin-bottom: 1rem;
                    padding-right: 5px;
                    scrollbar-width: none; 
                    -ms-overflow-style: none;
                }
                .category-scroll-container::-webkit-scrollbar { display: none; }

                .category-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; padding-bottom: 5px; }
                .cat-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.8rem; cursor: pointer; transition: all 0.2s; position: relative; }
                .cat-card:hover { border-color: #cbd5e1; background: #f8fafc; }
                .cat-card.selected { border-color: #d0300f; background: #fff1f2; }
                
                .cat-icon { font-size: 1.25rem; margin-bottom: 0.4rem; }
                .cat-info h4 { margin: 0 0 2px; font-size: 0.9rem; color: #1e293b; }
                .cat-info span { font-size: 0.7rem; color: #64748b; display: block; line-height: 1.2; }
                .check-icon { position: absolute; top: 8px; right: 8px; color: #d0300f; }

                /* BUTTONS */
                .btn-primary { width: 100%; background: #d0300f; color: white; padding: 12px; border: none; border-radius: 8px; font-weight: 600; font-size: 0.95rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: background 0.2s; }
                .btn-primary:hover { background: #b91c1c; }
                .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }
                
                .btn-row { display: flex; gap: 1rem; align-items: center; width: 100%; }
                .btn-text { background: none; border: none; color: #64748b; font-weight: 600; cursor: pointer; padding: 8px; display: flex; align-items: center; font-size: 0.9rem; }

                .login-link { text-align: center; margin-top: 1.5rem; color: #64748b; font-size: 0.85rem; }
                
                .login-link span { 
                    color: #d0300f; 
                    font-weight: 600; 
                    text-decoration: none; 
                    cursor: pointer; 
                }

                /* ANIMATION */
                .fade-in { animation: fadeIn 0.4s ease-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

                /* RESPONSIVE */
                @media (max-width: 900px) {
                    .split-layout { flex-direction: column; height: auto; min-height: 100vh; }
                    .brand-side { display: none; } /* Hide Brand on Mobile to save space */
                    .form-side { padding: 1.5rem; height: auto; }
                    .category-grid { grid-template-columns: 1fr; }
                    .category-scroll-container { max-height: 50vh; }
                }
            `}</style>
        </div>
    );
}
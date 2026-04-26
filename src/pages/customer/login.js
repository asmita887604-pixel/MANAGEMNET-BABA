import { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Toaster, toast } from 'react-hot-toast';
import { 
    ShieldCheck, Mail, Lock, User, Phone, ArrowRight, Loader2, KeyRound, ChevronLeft, Calendar 
} from 'lucide-react';

export default function CustomerAuth() {
    const router = useRouter();
    
    // MODES: 'login' | 'signup' | 'verify-signup' | 'forgot' | 'reset'
    const [mode, setMode] = useState('login'); 
    const [loading, setLoading] = useState(false);
    
    // Unified Form State (LOGIC PRESERVED)
    const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '', otp: '', newPassword: '' });

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    // --- API HELPER (PRESERVED) ---
    const apiCall = async (action, payload) => {
        try {
            // --- NEW: Automatically injects referral ID and Type ---
            if (router.query.ref) {
                payload.referralId = router.query.ref;
                // If it's a customer referring, it will say CUSTOMER. If missing, assumes VENDOR to preserve old links!
                payload.referrerType = router.query.refType || 'VENDOR'; 
            }

            const req = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, payload })
            });
            return await req.json();
        } catch(e) { return { success: false, message: 'Connection Error' }; }
    };

    // --- HANDLERS (PRESERVED) ---
    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        const res = await apiCall('login', { email: form.email, password: form.password });
        if (res.success) {
            localStorage.setItem('customer_data', JSON.stringify(res.customer));
            toast.success("Welcome back!");
            const redirect = router.query.redirect || '/customer/dashboard';
            setTimeout(() => router.push(decodeURIComponent(redirect)), 700);
        } else {
            toast.error(res.message);
            setLoading(false);
        }
    };

    const initSignup = async (e) => {
        e.preventDefault();
        setLoading(true);
        const res = await apiCall('sendOtp', { email: form.email, type: 'signup' });
        if (res.success) {
            toast.success("OTP sent to your email!");
            setMode('verify-signup'); 
        } else {
            toast.error(res.message);
        }
        setLoading(false);
    };

    const completeSignup = async (e) => {
        e.preventDefault();
        setLoading(true);
        const res = await apiCall('verifySignup', { 
            name: form.name, email: form.email, mobile: form.mobile, password: form.password, otp: form.otp
        });
        if (res.success) {
            toast.success("Account verified! Please login.");
            setMode('login');
        } else {
            toast.error(res.message);
        }
        setLoading(false);
    };

    const initForgot = async (e) => {
        e.preventDefault();
        setLoading(true);
        const res = await apiCall('sendOtp', { email: form.email, type: 'forgot' });
        if (res.success) {
            toast.success("OTP sent!");
            setMode('reset');
        } else {
            toast.error(res.message);
        }
        setLoading(false);
    };

    const completeReset = async (e) => {
        e.preventDefault();
        setLoading(true);
        const res = await apiCall('resetPassword', { 
            email: form.email, otp: form.otp, newPassword: form.newPassword 
        });
        if (res.success) {
            toast.success("Password updated! Login now.");
            setMode('login');
        } else {
            toast.error(res.message);
        }
        setLoading(false);
    };

    // --- RENDER UI (TRANSFORMED TO SPLIT LAYOUT) ---
    return (
        <div className="login-root">
            <Head><title>Customer Access | Management Baba</title></Head>
            <Toaster position="bottom-center" />

            <div className="split-layout">
                {/* LEFT SIDE: BRANDING */}
                <div className="brand-side">
                    <div className="brand-content">
                        <div className="brand-badge">
                            <Calendar size={24} />
                            <span>Plan Your Event</span>
                        </div>
                        <h1>Dream Events <br/>Made Simple.</h1>
                        <p>Join thousands of happy customers planning their perfect weddings, parties, and corporate events with ease.</p>
                        
                        <div className="stat-row">
                            <div><strong>10k+</strong> <br/>Happy Users</div>
                            <div><strong>500+</strong> <br/>Top Vendors</div>
                            <div><strong>Free</strong> <br/>Planning Tools</div>
                        </div>
                    </div>
                </div>

                {/* RIGHT SIDE: FORMS */}
                <div className="form-side">
                    <div className="form-container">
                        
                        {/* Header Text Dynamic */}
                        <div className="header-box">
                            <h2>
                                {mode === 'login' && 'Welcome Back'}
                                {mode === 'signup' && 'Create Account'}
                                {mode === 'verify-signup' && 'Verify Email'}
                                {mode === 'forgot' && 'Reset Password'}
                                {mode === 'reset' && 'New Password'}
                            </h2>
                            <p className="sub-head">
                                {mode === 'login' && 'Login to access your event dashboard.'}
                                {mode === 'signup' && 'Start planning your dream event today.'}
                                {mode === 'verify-signup' && `Enter the OTP sent to ${form.email}`}
                                {mode === 'forgot' && 'We will send an OTP to your email.'}
                                {mode === 'reset' && 'Secure your account with a new password.'}
                            </p>
                        </div>

                        {/* --- LOGIN FORM --- */}
                        {mode === 'login' && (
                            <form onSubmit={handleLogin} className="fade-in">
                                <div className="input-group">
                                    <Mail size={18} className="icon" />
                                    <input name="email" type="email" placeholder="Email Address" onChange={handleChange} required />
                                </div>
                                <div className="input-group">
                                    <Lock size={18} className="icon" />
                                    <input name="password" type="password" placeholder="Password" onChange={handleChange} required />
                                </div>
                                
                                <div className="forgot-row">
                                    <span onClick={() => setMode('forgot')}>Forgot Password?</span>
                                </div>

                                <button type="submit" className="btn-primary" disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : <>Sign In <ArrowRight size={18}/></>}
                                </button>

                                <p className="switch-link">
                                    New here? <span onClick={() => setMode('signup')}>Create an account</span>
                                </p>
                            </form>
                        )}

                        {/* --- SIGNUP FORM --- */}
                        {mode === 'signup' && (
                            <form onSubmit={initSignup} className="fade-in">
                                <div className="input-group">
                                    <User size={18} className="icon" />
                                    <input name="name" placeholder="Full Name" onChange={handleChange} required />
                                </div>
                                <div className="input-group">
                                    <Mail size={18} className="icon" />
                                    <input name="email" type="email" placeholder="Email Address" onChange={handleChange} required />
                                </div>
                                <div className="input-group">
                                    <Phone size={18} className="icon" />
                                    <input name="mobile" placeholder="Mobile Number" onChange={handleChange} required />
                                </div>
                                <div className="input-group">
                                    <Lock size={18} className="icon" />
                                    <input name="password" type="password" placeholder="Create Password" onChange={handleChange} required />
                                </div>

                                <button type="submit" className="btn-primary" disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : <>Get OTP <ArrowRight size={18}/></>}
                                </button>

                                <p className="switch-link">
                                    Already have an account? <span onClick={() => setMode('login')}>Login here</span>
                                </p>
                            </form>
                        )}

                        {/* --- VERIFY SIGNUP --- */}
                        {mode === 'verify-signup' && (
                            <form onSubmit={completeSignup} className="fade-in">
                                <div className="input-group">
                                    <KeyRound size={18} className="icon" />
                                    <input name="otp" placeholder="Enter 6-digit OTP" onChange={handleChange} maxLength={6} required />
                                </div>
                                <button type="submit" className="btn-primary" disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : 'Verify & Create Account'}
                                </button>
                                <p className="switch-link">
                                    <span onClick={() => setMode('signup')} className="back-btn"><ChevronLeft size={16}/> Edit Details</span>
                                </p>
                            </form>
                        )}

                        {/* --- FORGOT PASSWORD --- */}
                        {mode === 'forgot' && (
                            <form onSubmit={initForgot} className="fade-in">
                                <div className="input-group">
                                    <Mail size={18} className="icon" />
                                    <input name="email" type="email" placeholder="Enter Registered Email" onChange={handleChange} required />
                                </div>
                                <button type="submit" className="btn-primary" disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : 'Send OTP'}
                                </button>
                                <p className="switch-link">
                                    <span onClick={() => setMode('login')} className="back-btn"><ChevronLeft size={16}/> Back to Login</span>
                                </p>
                            </form>
                        )}

                        {/* --- RESET PASSWORD --- */}
                        {mode === 'reset' && (
                            <form onSubmit={completeReset} className="fade-in">
                                <div className="input-group">
                                    <KeyRound size={18} className="icon" />
                                    <input name="otp" placeholder="Enter 6-digit OTP" onChange={handleChange} maxLength={6} required />
                                </div>
                                <div className="input-group">
                                    <Lock size={18} className="icon" />
                                    <input name="newPassword" type="password" placeholder="New Password" onChange={handleChange} required />
                                </div>
                                <button type="submit" className="btn-primary" disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : 'Update Password'}
                                </button>
                            </form>
                        )}
                        
                    </div>
                </div>
            </div>

            <style jsx>{`
                .login-root { display: flex; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; overflow: hidden; }
                .split-layout { display: flex; width: 100%; height: 100vh; }
                
                /* BRAND SIDE (Left) */
                .brand-side { 
                    flex: 1; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; 
                    padding: 2rem; position: relative; overflow: hidden;
                }
                .brand-side::before {
                    content: ''; position: absolute; inset: 0; 
                    background: radial-gradient(circle at 30% 30%, #475569 0%, #0f172a 70%);
                }
                .brand-content { position: relative; z-index: 10; max-width: 450px; }
                
                .brand-badge {
                    display: inline-flex; align-items: center; gap: 8px;
                    background: rgba(255,255,255,0.1); padding: 8px 16px; border-radius: 20px;
                    margin-bottom: 24px; font-weight: 600; font-size: 0.85rem; color: #cbd5e1;
                    border: 1px solid rgba(255,255,255,0.1);
                }

                h1 { font-size: 3rem; line-height: 1.1; margin-bottom: 1rem; font-weight: 700; letter-spacing: -1px; }
                .brand-content p { font-size: 1.1rem; color: #94a3b8; margin-bottom: 2rem; line-height: 1.6; }
                
                .stat-row { display: flex; gap: 2rem; border-top: 1px solid #334155; padding-top: 1.5rem; }
                .stat-row div { font-size: 0.85rem; color: #cbd5e1; }
                .stat-row strong { font-size: 1.1rem; color: white; display: block; margin-bottom: 4px; }

                /* FORM SIDE (Right) */
                .form-side { flex: 1; background: white; display: flex; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto;}
                .form-container { width: 100%; max-width: 380px; }

                .header-box { margin-bottom: 2rem; }
                h2 { font-size: 1.75rem; color: #0f172a; margin: 0 0 0.5rem; font-weight: 700; }
                .sub-head { color: #64748b; font-size: 0.95rem; }

                /* INPUTS */
                .input-group { 
                    display: flex; align-items: center; 
                    border: 1px solid #e2e8f0; border-radius: 8px; 
                    padding: 0 12px; margin-bottom: 1rem;
                    background: white; transition: all 0.2s;
                }
                .input-group:focus-within { border-color: #0f172a; box-shadow: 0 0 0 2px rgba(15, 23, 42, 0.1); }
                
                .icon { color: #94a3b8; flex-shrink: 0; }
                
                .input-group input { 
                    width: 100%; padding: 14px 0 14px 12px; 
                    border: none; background: transparent;
                    font-size: 0.95rem; outline: none; color: #0f172a;
                }

                .forgot-row { text-align: right; margin-bottom: 1.2rem; margin-top: -0.5rem; }
                .forgot-row span { color: #64748b; font-size: 0.85rem; cursor: pointer; transition: color 0.2s; }
                .forgot-row span:hover { color: #d0300f; }

                /* BUTTON */
                .btn-primary { 
                    width: 100%; background: #0f172a; color: white; 
                    padding: 14px; border: none; border-radius: 8px; 
                    font-weight: 600; font-size: 0.95rem; cursor: pointer; 
                    display: flex; align-items: center; justify-content: center; gap: 8px; 
                    transition: background 0.2s;
                }
                .btn-primary:hover { background: #1e293b; }
                .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }

                .switch-link { text-align: center; margin-top: 1.5rem; color: #64748b; font-size: 0.85rem; }
                .switch-link span { color: #d0300f; font-weight: 600; cursor: pointer; }
                
                .back-btn { display: inline-flex; align-items: center; gap: 4px; }

                .fade-in { animation: fadeIn 0.3s ease-in-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

                @media (max-width: 900px) {
                    .brand-side { display: none; }
                    
                    /* FIXED: Align form to top and reduce vertical whitespace */
                    .form-side { 
                        padding: 1.5rem; 
                        align-items: flex-start; /* Pushes content to the top */
                        padding-top: 7rem; /* Adds nice spacing from the header */
                    }
                    
                    /* Allow containers to shrink naturally between Header and Footer */
                    .split-layout { 
                        height: auto; 
                        min-height: 100vh; /* Ensures it doesn't look too collapsed */
                    }
                    
                    .login-root { 
                        min-height: auto; 
                        height: auto; 
                        overflow: visible; /* Enables scrolling if content is long */
                    }
                }
            `}</style>
        </div>
    );
}
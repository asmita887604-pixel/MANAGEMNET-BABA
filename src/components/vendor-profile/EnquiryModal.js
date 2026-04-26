import { useState, useEffect } from 'react';
import DatePicker from "react-multi-date-picker";
import { toast } from 'react-hot-toast';
import { Loader2, ArrowRight, ShieldCheck, X } from 'lucide-react';

export default function EnquiryModal({ activePkg, vendor, customerDetails, enquiryForm, setEnquiryForm, submitEnquiry, onClose, onAuthSuccess }) {
    
    // --- FIXED: DEFAULT TO 'login' INSTEAD OF 'signup' ---
    const [authMode, setAuthMode] = useState(customerDetails ? 'enquiry' : 'login'); 
    const [loading, setLoading] = useState(false);
    
    // --- AUTH FORM STATE (Added newPassword for reset flow) ---
    const [authForm, setAuthForm] = useState({ name: '', email: '', mobile: '', password: '', otp: '', newPassword: '' });
    const handleAuthChange = (e) => setAuthForm({ ...authForm, [e.target.name]: e.target.value });

    // --- AUTHENTICATION LOGIC ---
    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'login', payload: { email: authForm.email, password: authForm.password } })
            }).then(r => r.json());

            if (res.success) {
                toast.success("Login Successful!");
                localStorage.setItem('customer_data', JSON.stringify(res.customer));
                onAuthSuccess(res.customer);
                setAuthMode('enquiry'); 
            } else {
                toast.error(res.message);
            }
        } catch (error) {
            toast.error("Connection Error");
        }
        setLoading(false);
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (authForm.mobile.length < 10) return toast.error("Enter valid 10-digit mobile number");
        
        setLoading(true);
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'sendOtp', payload: { email: authForm.email, type: 'signup' } })
            }).then(r => r.json());

            if (res.success) {
                toast.success("OTP Sent to Email!");
                setAuthMode('otp');
            } else {
                toast.error(res.message);
            }
        } catch (error) {
            toast.error("Connection Error");
        }
        setLoading(false);
    };

    const handleVerifySignup = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'verifySignup', payload: authForm })
            }).then(r => r.json());

            if (res.success) {
                toast.success("Account Created!");
                const loginRes = await fetch('/api/customer-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'login', payload: { email: authForm.email, password: authForm.password } })
                }).then(r => r.json());

                if (loginRes.success) {
                    localStorage.setItem('customer_data', JSON.stringify(loginRes.customer));
                    onAuthSuccess(loginRes.customer);
                    setAuthMode('enquiry');
                } else {
                    setAuthMode('login');
                }
            } else {
                toast.error(res.message);
            }
        } catch (error) {
            toast.error("Connection Error");
        }
        setLoading(false);
    };

    // --- NEW: FORGOT PASSWORD & RESET LOGIC ---
    const handleForgotPassword = async (e) => {
        e.preventDefault();
        if (!authForm.email) return toast.error("Please enter your email address");
        setLoading(true);
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'sendOtp', payload: { email: authForm.email, type: 'reset' } })
            }).then(r => r.json());

            if (res.success) {
                toast.success("Reset OTP sent to your email!");
                setAuthMode('reset');
            } else {
                toast.error(res.message);
            }
        } catch (error) {
            toast.error("Connection Error");
        }
        setLoading(false);
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (authForm.newPassword.length < 6) return toast.error("Password must be at least 6 characters");
        setLoading(true);
        try {
            const res = await fetch('/api/customer-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'resetPassword', payload: { email: authForm.email, otp: authForm.otp, newPassword: authForm.newPassword } })
            }).then(r => r.json());

            if (res.success) {
                toast.success("Password Reset Successfully!");
                setAuthMode('login'); // Send them back to login to confirm
            } else {
                toast.error(res.message);
            }
        } catch (error) {
            toast.error("Connection Error");
        }
        setLoading(false);
    };

    // --- NEW: EXTRACT VENDOR CATEGORIES FOR DROPDOWN ---
    let vendorCats = [];
    if (vendor?.category) {
        let raw = vendor.category;
        if (Array.isArray(raw)) vendorCats = raw;
        else if (typeof raw === 'string') {
            try { vendorCats = JSON.parse(raw); if (!Array.isArray(vendorCats)) vendorCats = [vendorCats]; }
            catch(e) { vendorCats = raw.split(','); }
        }
    }
    vendorCats = vendorCats.map(c => String(c).replace(/[\[\]"'}{]/g, '').trim()).filter(Boolean);

    // --- FIXED: FILTER OUT INACTIVE CATEGORIES ---
    const inactiveCats = vendor?.details?.inactive_categories || [];
    vendorCats = vendorCats.filter(c => !inactiveCats.includes(c));

    return (
        <div className="modal-overlay">
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                {/* --- NEW: 'X' BUTTON ONLY FOR AUTH VIEWS --- */}
                {authMode !== 'enquiry' && (
                    <button className="close-x-btn" onClick={onClose} type="button">
                        <X size={20} />
                    </button>
                )}
                
                {/* ========================================== */}
                {/* 1. LOGIN VIEW (DEFAULT) */}
                {/* ========================================== */}
                {authMode === 'login' && (
                    <div className="auth-view fade-in">
                        <h3>Welcome Back</h3>
                        <p className="sub-text">Login to continue your enquiry.</p>
                        
                        <form onSubmit={handleLogin}>
                            <div className="form-group">
                                <label>Email Address</label>
                                <input type="email" name="email" required value={authForm.email} onChange={handleAuthChange} placeholder="kumar@gmail.com" />
                            </div>
                            <div className="form-group" style={{ marginBottom: '6px' }}>
                                <label>Password</label>
                                <input type="password" name="password" required value={authForm.password} onChange={handleAuthChange} placeholder="••••••••" />
                            </div>
                            
                            {/* NEW: FORGOT PASSWORD LINK */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
                                <span onClick={() => setAuthMode('forgot')} style={{ fontSize: '0.85rem', color: '#0284c7', fontWeight: '600', cursor: 'pointer' }}>
                                    Forgot Password?
                                </span>
                            </div>
                            
                            <button type="submit" className="submit-btn full-width" disabled={loading}>
                                {loading ? <Loader2 className="spin" size={18} /> : 'Login & Continue'}
                            </button>
                        </form>
                        
                        <div className="switch-text">
                            New user? <span onClick={() => setAuthMode('signup')}>Create an account</span>
                        </div>
                    </div>
                )}

                {/* ========================================== */}
                {/* 2. SIGNUP VIEW */}
                {/* ========================================== */}
                {authMode === 'signup' && (
                    <div className="auth-view fade-in">
                        <h3>Create Account to Continue</h3>
                        <p className="sub-text">Enter your details to securely contact this vendor.</p>
                        
                        <form onSubmit={handleSendOtp}>
                            <div className="form-group">
                                <label>Full Name</label>
                                <input type="text" name="name" required value={authForm.name} onChange={handleAuthChange} placeholder="Abhishek Kumar" />
                            </div>
                            <div className="form-group">
                                <label>Mobile Number</label>
                                <input type="tel" name="mobile" required maxLength="10" value={authForm.mobile} onChange={handleAuthChange} placeholder="9876543210" />
                            </div>
                            <div className="form-group">
                                <label>Email Address</label>
                                <input type="email" name="email" required value={authForm.email} onChange={handleAuthChange} placeholder="kumar@gmail.com" />
                            </div>
                            <div className="form-group">
                                <label>Create Password</label>
                                <input type="password" name="password" required minLength="6" value={authForm.password} onChange={handleAuthChange} placeholder="Min. 6 characters" />
                            </div>
                            
                            <button type="submit" className="submit-btn full-width" disabled={loading}>
                                {loading ? <Loader2 className="spin" size={18} /> : 'Send OTP'}
                            </button>
                        </form>
                        
                        <div className="switch-text">
                            Already have an account? <span onClick={() => setAuthMode('login')}>Login here</span>
                        </div>
                    </div>
                )}

                {/* ========================================== */}
                {/* 3. OTP VERIFICATION VIEW */}
                {/* ========================================== */}
                {authMode === 'otp' && (
                    <div className="auth-view fade-in">
                        <h3>Verify Email</h3>
                        <p className="sub-text">We sent a 6-digit code to <strong>{authForm.email}</strong></p>
                        
                        <form onSubmit={handleVerifySignup}>
                            <div className="form-group">
                                <label>Enter OTP</label>
                                <input type="text" name="otp" required maxLength="6" value={authForm.otp} onChange={handleAuthChange} placeholder="000000" style={{ letterSpacing: '4px', fontSize: '1.2rem', textAlign: 'center' }} />
                            </div>
                            
                            <button type="submit" className="submit-btn full-width" disabled={loading}>
                                {loading ? <Loader2 className="spin" size={18} /> : <>Verify & Unlock Form <ArrowRight size={16}/></>}
                            </button>
                        </form>
                        
                        <div className="switch-text">
                            <span onClick={() => setAuthMode('signup')}>Change Email</span>
                        </div>
                    </div>
                )}

                {/* ========================================== */}
                {/* 4. FORGOT PASSWORD VIEW (NEW) */}
                {/* ========================================== */}
                {authMode === 'forgot' && (
                    <div className="auth-view fade-in">
                        <h3>Reset Password</h3>
                        <p className="sub-text">Enter your email address to receive an OTP.</p>
                        
                        <form onSubmit={handleForgotPassword}>
                            <div className="form-group">
                                <label>Email Address</label>
                                <input type="email" name="email" required value={authForm.email} onChange={handleAuthChange} placeholder="kumar@gmail.com" />
                            </div>
                            
                            <button type="submit" className="submit-btn full-width" disabled={loading}>
                                {loading ? <Loader2 className="spin" size={18} /> : 'Send Reset OTP'}
                            </button>
                        </form>
                        
                        <div className="switch-text">
                            Remembered your password? <span onClick={() => setAuthMode('login')}>Login here</span>
                        </div>
                    </div>
                )}

                {/* ========================================== */}
                {/* 5. RESET PASSWORD VERIFY VIEW (NEW) */}
                {/* ========================================== */}
                {authMode === 'reset' && (
                    <div className="auth-view fade-in">
                        <h3>Create New Password</h3>
                        <p className="sub-text">Enter the OTP sent to <strong>{authForm.email}</strong></p>
                        
                        <form onSubmit={handleResetPassword}>
                            <div className="form-group">
                                <label>Enter OTP</label>
                                <input type="text" name="otp" required maxLength="6" value={authForm.otp} onChange={handleAuthChange} placeholder="000000" style={{ letterSpacing: '4px', fontSize: '1.2rem', textAlign: 'center' }} />
                            </div>
                            <div className="form-group">
                                <label>New Password</label>
                                <input type="password" name="newPassword" required minLength="6" value={authForm.newPassword} onChange={handleAuthChange} placeholder="Min. 6 characters" />
                            </div>
                            
                            <button type="submit" className="submit-btn full-width" disabled={loading}>
                                {loading ? <Loader2 className="spin" size={18} /> : 'Reset Password'}
                            </button>
                        </form>
                        
                        <div className="switch-text">
                            <span onClick={() => setAuthMode('forgot')}>Resend OTP</span> | <span onClick={() => setAuthMode('login')}>Back to Login</span>
                        </div>
                    </div>
                )}

                {/* ========================================== */}
                {/* 6. ENQUIRY VIEW (100% PRESERVED LOGIC) */}
                {/* ========================================== */}
                {authMode === 'enquiry' && (
                    <div className="fade-in">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ margin: 0 }}>{activePkg ? `Enquiry for ${activePkg.name}` : 'Request Custom Quote'}</h3>
                            <div className="auth-badge"><ShieldCheck size={14} /> Logged In</div>
                        </div>

                        <form onSubmit={submitEnquiry}>
                            <div className="form-group read-only">
                                <label>Name</label>
                                <input type="text" value={customerDetails?.name || authForm.name || ''} readOnly />
                            </div>
                            <div className="form-row">
                                <div className="form-group read-only">
                                    <label>Mobile</label>
                                    <input type="text" value={customerDetails?.phone || authForm.mobile || ''} readOnly />
                                </div>
                                <div className="form-group read-only">
                                    <label>Email</label>
                                    <input type="text" value={customerDetails?.email || authForm.email || ''} readOnly />
                                </div>
                            </div>
                            
                            <div className="form-group">
                                <label>Event Date</label>
                                <DatePicker 
                                    /* REMOVED 'multiple' property for single selection */
                                    value={enquiryForm.dates || ''}
                                    onChange={(dateObj) => {
                                        /* Handled as a single date object now */
                                        const formatted = dateObj ? dateObj.format("DD MMM YYYY") : '';
                                        setEnquiryForm({...enquiryForm, dates: formatted});
                                    }}
                                    format="DD MMM YYYY"
                                    placeholder="Select event date"
                                    containerStyle={{ width: "100%" }}
                                    style={{ width: "100%", height: "44px", padding: "10px 12px", border: "1px solid #cbd5e1", borderRadius: "8px", fontFamily: "inherit", fontSize: "0.95rem", color: "#0f172a" }}
                                    
                                    /* FIXED "STUCK CALENDAR" UI ISSUES */
                                    zIndex={99999}
                                    fixMainPosition={true}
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

                            {!activePkg && (
                                <>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>Service Category</label>
                                            <select 
                                                required 
                                                value={enquiryForm.category || ''} 
                                                onChange={(e) => setEnquiryForm({...enquiryForm, category: e.target.value})}
                                            >
                                                <option value="" disabled>-- Select Category --</option>
                                                {vendorCats.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label>Expected Budget</label>
                                            <select 
                                                required 
                                                value={enquiryForm.price_range || ''} 
                                                onChange={(e) => setEnquiryForm({...enquiryForm, price_range: e.target.value})}
                                            >
                                                <option value="" disabled>-- Select Budget --</option>
                                                <option value="0 - 50,000">₹0 - ₹50,000</option>
                                                <option value="50,000 - 1 Lakh">₹50,000 - ₹1 Lakh</option>
                                                <option value="1 Lakh - 2 Lakhs">₹1 Lakh - ₹2 Lakhs</option>
                                                <option value="2 Lakhs - 5 Lakhs">₹2 Lakhs - ₹5 Lakhs</option>
                                                <option value="5 Lakhs - 10 Lakhs">₹5 Lakhs - ₹10 Lakhs</option>
                                                <option value="10 Lakhs+">₹10 Lakhs+</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="form-group" style={{ marginTop: '10px' }}>
                                        <label style={{ color: '#d0300f' }}>Brief Description (Your Requirements)</label>
                                        <textarea rows="3" required placeholder="Describe your specific requirements, headcount, and budget details..." value={enquiryForm.description || ''} onChange={(e) => setEnquiryForm({...enquiryForm, description: e.target.value})}></textarea>
                                    </div>
                                </>
                            )}
                            
                            <div className="modal-actions">
                                <button type="button" className="cancel-btn" onClick={onClose}>Cancel</button>
                                <button type="submit" className="submit-btn" disabled={loading}>
                                    {loading ? <Loader2 className="spin" size={18} /> : 'Confirm & Send'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>

            <style jsx>{`
                /* OVERLAY & CONTAINER */
                .modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.7); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; backdrop-filter: blur(4px); }
                .modal-content { background: white; padding: 32px; border-radius: 16px; width: 100%; max-width: 550px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); max-height: 90vh; overflow-y: auto; position: relative; }
                
                /* TYPOGRAPHY */
                h3 { margin: 0 0 8px 0; color: #0f172a; font-size: 1.4rem; font-weight: 700; letter-spacing: -0.5px; }
                .sub-text { color: #64748b; font-size: 0.95rem; margin: 0 0 24px 0; }
                .auth-badge { display: flex; align-items: center; gap: 4px; background: #dcfce7; color: #166534; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; border: 1px solid #bbf7d0; text-transform: uppercase; }
                
                /* FORM ELEMENTS */
                .form-row { display: flex; gap: 16px; }
                .form-group { flex: 1; margin-bottom: 16px; display: flex; flex-direction: column; gap: 6px; }
                .form-group label { font-size: 0.85rem; font-weight: 600; color: #475569; }
                .form-group input, .form-group textarea, .form-group select { padding: 12px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-family: inherit; font-size: 0.95rem; transition: 0.2s; background: white; }
                .form-group input:focus, .form-group textarea:focus, .form-group select:focus { outline: none; border-color: #d0300f; box-shadow: 0 0 0 3px rgba(208, 48, 15, 0.1); }
                .form-group.read-only input { background: #f8fafc; color: #64748b; border-color: #e2e8f0; cursor: not-allowed; }
                
                /* BUTTONS */
                .modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; }
                .cancel-btn { padding: 12px 24px; background: white; border: 1px solid #cbd5e1; border-radius: 8px; color: #475569; cursor: pointer; font-weight: 600; transition: 0.2s; }
                .cancel-btn:hover { background: #f8fafc; }
                
                .submit-btn { padding: 12px 24px; background: #0f172a; border: none; border-radius: 8px; color: white; cursor: pointer; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; }
                .submit-btn:hover { background: #1e293b; }
                .submit-btn:disabled { opacity: 0.7; cursor: not-allowed; }
                .submit-btn.full-width { width: 100%; margin-top: 8px; padding: 14px; font-size: 1rem; }
                
                /* AUTH UTILS */
                .switch-text { text-align: center; margin-top: 20px; font-size: 0.9rem; color: #64748b; }
                .switch-text span { color: #d0300f; font-weight: 600; cursor: pointer; }
                .switch-text span:hover { text-decoration: underline; }
                
                /* ANIMATIONS */
                .fade-in { animation: fadeIn 0.3s ease-in-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }

                /* --- NEW: X BUTTON CSS --- */
                .close-x-btn { position: absolute; top: 16px; right: 16px; background: #f1f5f9; border: none; padding: 6px; border-radius: 50%; color: #64748b; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; z-index: 10; }
                .close-x-btn:hover { background: #e2e8f0; color: #0f172a; }

                /* HIGHLY MOBILE RESPONSIVE (Updated) */
                @media (max-width: 900px) {
                    .modal-overlay { padding: 16px; align-items: flex-end; } 
                    .modal-content { 
                        padding: 24px 20px; 
                        border-radius: 20px 20px 8px 8px; 
                        max-height: 85vh; 
                        
                        /* --- NEW: HIDE SCROLLBARS ON MOBILE --- */
                        scrollbar-width: none; /* Firefox */
                        -ms-overflow-style: none; /* IE and Edge */
                    }
                    /* Hides scrollbar on Chrome, Safari, Opera */
                    .modal-content::-webkit-scrollbar { display: none; }
                    
                    h3 { font-size: 1.25rem; }
                    .form-row { flex-direction: column; gap: 0; } 
                    .form-group { margin-bottom: 14px; }
                    .form-group input, .form-group textarea { padding: 12px; font-size: 1rem; } 
                    .modal-actions { flex-direction: column-reverse; gap: 10px; margin-top: 16px; }
                    .cancel-btn, .submit-btn { width: 100%; padding: 14px; text-align: center; justify-content: center; }
                }
            `}</style>
        </div>
    );
}
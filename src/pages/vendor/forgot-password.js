import Head from 'next/head';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { Mail, Lock, Key, ArrowRight, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';

export default function VendorForgot() {
    const router = useRouter();
    const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Pass
    const [loading, setLoading] = useState(false);
    
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [passwords, setPasswords] = useState({ new: '', confirm: '' });

    // STEP 1: SEND OTP
    const handleSendOtp = async () => {
        if (!email) return toast.error("Enter email address");
        setLoading(true);
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'sendOtp', payload: { email, name: 'Partner' } }) // Reusing sendOtp
            });
            const result = await res.json();
            if (result.success) {
                toast.success("OTP Sent!");
                setStep(2);
            } else {
                toast.error(result.message);
            }
        } catch(e) { toast.error("Network Error"); } 
        finally { setLoading(false); }
    };

    // STEP 2: VERIFY OTP
    const handleVerifyOtp = async () => {
        if (otp.length !== 6) return toast.error("Invalid OTP");
        setLoading(true);
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'verifyOtp', payload: { email, otp } }) // Reusing verifyOtp
            });
            const result = await res.json();
            if (result.success) {
                toast.success("Verified!");
                setStep(3);
            } else {
                toast.error("Invalid OTP");
            }
        } catch(e) { toast.error("Error"); }
        finally { setLoading(false); }
    };

    // STEP 3: RESET PASSWORD
    const handleReset = async () => {
        if (!passwords.new || passwords.new !== passwords.confirm) return toast.error("Passwords do not match");
        setLoading(true);
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'resetPassword', payload: { email, password: passwords.new } })
            });
            const result = await res.json();
            if (result.success) {
                toast.success("Password Reset Successfully!");
                setTimeout(() => router.push('/vendor/login'), 1500);
            } else {
                toast.error("Failed to reset");
            }
        } catch(e) { toast.error("Error"); }
        finally { setLoading(false); }
    };

    return (
        <div className="forgot-root">
            <Head><title>Reset Password | Management Baba</title></Head>
            <Toaster position="bottom-center" />

            <div className="split-layout">
                {/* BRAND SIDE */}
                <div className="brand-side">
                    <div className="brand-content">
                        <h1>Account <br/>Recovery.</h1>
                        <p>Securely reset your password and get back to business.</p>
                    </div>
                </div>

                {/* FORM SIDE */}
                <div className="form-side">
                    <div className="form-container">
                        
                        {/* STEP 1: EMAIL */}
                        {step === 1 && (
                            <div className="fade-in">
                                <h2>Forgot Password?</h2>
                                <p className="sub-head">Enter your registered email to receive OTP.</p>
                                
                                {/* FIXED INPUT GROUP */}
                                <div className="input-group">
                                    <Mail size={18} className="icon"/>
                                    <input placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} />
                                </div>

                                <button className="btn-primary" onClick={handleSendOtp} disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : 'Send OTP'}
                                </button>
                            </div>
                        )}

                        {/* STEP 2: OTP */}
                        {step === 2 && (
                            <div className="fade-in">
                                <h2>Verify Identity</h2>
                                <p className="sub-head">Enter 6-digit code sent to {email}</p>
                                
                                <div className="input-group">
                                    <Lock size={18} className="icon"/>
                                    <input 
                                        placeholder="Enter OTP" 
                                        maxLength={6} 
                                        value={otp} 
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g,''))} 
                                        style={{letterSpacing:'4px', fontWeight:'bold'}}
                                    />
                                </div>

                                <button className="btn-primary" onClick={handleVerifyOtp} disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : 'Verify OTP'}
                                </button>
                                <button className="btn-text" onClick={() => setStep(1)} style={{marginTop:'10px', width:'100%'}}>Change Email</button>
                            </div>
                        )}

                        {/* STEP 3: NEW PASSWORD */}
                        {step === 3 && (
                            <div className="fade-in">
                                <h2>Set New Password</h2>
                                <p className="sub-head">Create a strong password for your account.</p>
                                
                                <div className="input-group">
                                    <Key size={18} className="icon"/>
                                    <input type="password" placeholder="New Password" value={passwords.new} onChange={(e) => setPasswords({...passwords, new: e.target.value})} />
                                </div>
                                <div className="input-group">
                                    <Key size={18} className="icon"/>
                                    <input type="password" placeholder="Confirm Password" value={passwords.confirm} onChange={(e) => setPasswords({...passwords, confirm: e.target.value})} />
                                </div>

                                <button className="btn-primary" onClick={handleReset} disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" size={20}/> : 'Reset Password'}
                                </button>
                            </div>
                        )}

                        <p className="login-link">
                            Back to <span onClick={() => router.push('/vendor/login')}>Login</span>
                        </p>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .forgot-root { display: flex; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; overflow: hidden; }
                .split-layout { display: flex; width: 100%; height: 100vh; }
                
                .brand-side { 
                    flex: 1; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; 
                    padding: 2rem; position: relative; overflow: hidden;
                }
                .brand-side::before {
                    content: ''; position: absolute; inset: 0; 
                    background: radial-gradient(circle at 70% 70%, #d0300f20 0%, transparent 60%);
                }
                .brand-content { position: relative; z-index: 10; max-width: 450px; }
                h1 { font-size: 3rem; line-height: 1.1; margin-bottom: 1rem; font-weight: 700; }
                .brand-content p { font-size: 1.1rem; color: #94a3b8; }

                .form-side { flex: 1; background: white; display: flex; align-items: center; justify-content: center; padding: 1rem; }
                .form-container { width: 100%; max-width: 380px; }

                h2 { font-size: 1.5rem; color: #0f172a; margin: 0 0 0.25rem; font-weight: 700; }
                .sub-head { color: #64748b; margin-bottom: 1.5rem; font-size: 0.9rem; }

                /* --- FIXED INPUT GROUPS (Flexbox) --- */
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
                
                .input-group:focus-within { 
                    border-color: #d0300f; 
                }

                .icon { 
                    color: #94a3b8;
                    flex-shrink: 0;
                }
                
                .input-group input { 
                    width: 100%; 
                    padding: 12px 0 12px 10px; 
                    border: none; 
                    background: transparent;
                    font-size: 0.95rem; 
                    outline: none; 
                    color: #0f172a;
                }

                .btn-primary { width: 100%; background: #d0300f; color: white; padding: 12px; border: none; border-radius: 8px; font-weight: 600; font-size: 0.95rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: background 0.2s; }
                .btn-primary:hover { background: #b91c1c; }
                .btn-text { background: none; border: none; color: #64748b; font-weight: 600; cursor: pointer; }

                .login-link { text-align: center; margin-top: 1.5rem; color: #64748b; font-size: 0.85rem; }
                .login-link span { color: #d0300f; font-weight: 600; text-decoration: none; cursor: pointer; }

                .fade-in { animation: fadeIn 0.4s ease-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

                @media (max-width: 900px) { .brand-side { display: none; } }
            `}</style>
        </div>
    );
}
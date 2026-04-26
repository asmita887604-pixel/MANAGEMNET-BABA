import Head from 'next/head';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';

export default function VendorLogin() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({ email: '', password: '' });

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleLogin = async () => {
        if (!formData.email || !formData.password) return toast.error("Please fill all fields");
        
        setLoading(true);
        try {
            const res = await fetch('/api/vendor-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'loginVendor', payload: formData })
            });
            const result = await res.json();
            
            if (result.success) {
                toast.success("Welcome Back!");
                // In a real app, save token/session here
                localStorage.setItem('vendor_id', result.vendor.id); 
                setTimeout(() => router.push('/dashboard/vendor'), 1000);
            } else {
                toast.error(result.message || "Login Failed");
            }
        } catch (e) { toast.error("Network Error"); } 
        finally { setLoading(false); }
    };

    return (
        <div className="login-root">
            <Head><title>Vendor Login | Management Baba</title></Head>
            <Toaster position="bottom-center" />

            <div className="split-layout">
                {/* LEFT SIDE: BRANDING */}
                <div className="brand-side">
                    <div className="brand-content">
                        <h1>Welcome <br/>Back, Partner.</h1>
                        <p>Log in to manage your bookings, update your portfolio, and grow your business.</p>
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
                        <div className="header-box">
                            <h2>Vendor Login</h2>
                            <p className="sub-head">Enter your credentials to access dashboard.</p>
                        </div>

                        {/* FLEXBOX INPUT GROUP FIX */}
                        <div className="input-group">
                            <Mail size={18} className="icon"/>
                            <input name="email" placeholder="Email Address" value={formData.email} onChange={handleChange} />
                        </div>
                        <div className="input-group">
                            <Lock size={18} className="icon"/>
                            <input type="password" name="password" placeholder="Password" value={formData.password} onChange={handleChange} />
                        </div>

                        <div className="forgot-row">
                            <span onClick={() => router.push('/vendor/forgot-password')}>Forgot Password?</span>
                        </div>

                        <button className="btn-primary" onClick={handleLogin} disabled={loading}>
                            {loading ? <Loader2 className="animate-spin" size={20}/> : <>Login to Dashboard <ArrowRight size={18}/></>}
                        </button>

                        <p className="register-link">
                            New Vendor? <span onClick={() => router.push('/services/register')}>Create Account</span>
                        </p>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .login-root { display: flex; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; overflow: hidden; }
                .split-layout { display: flex; width: 100%; height: 100vh; }
                
                /* BRAND SIDE */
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

                /* FORM SIDE */
                .form-side { flex: 1; background: white; display: flex; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto;}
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
                
                /* Highlight box on focus */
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

                .forgot-row { text-align: right; margin-bottom: 1.2rem; }
                .forgot-row span { color: #64748b; font-size: 0.85rem; text-decoration: none; cursor: pointer; transition: color 0.2s; }
                .forgot-row span:hover { color: #d0300f; }

                /* BUTTONS */
                .btn-primary { width: 100%; background: #d0300f; color: white; padding: 12px; border: none; border-radius: 8px; font-weight: 600; font-size: 0.95rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: background 0.2s; }
                .btn-primary:hover { background: #b91c1c; }
                .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }

                .register-link { text-align: center; margin-top: 1.5rem; color: #64748b; font-size: 0.85rem; }
                .register-link span { color: #d0300f; font-weight: 600; text-decoration: none; cursor: pointer; }

                @media (max-width: 900px) {
                    .brand-side { display: none; }
                    .form-side { padding: 1.5rem; }
                }
            `}</style>
        </div>
    );
}
import Head from 'next/head';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { Shield, Mail, Lock, ArrowRight, Loader2, AlertTriangle, Server, Database } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';

export default function AdminLogin() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({ email: '', password: '' });

    // --- LOGIC: KEEPING EXACTLY AS PROVIDED ---
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleLogin = async (e) => {
        e.preventDefault(); 
        if (!formData.email || !formData.password) return toast.error("Credentials required");

        setLoading(true);
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'loginAdmin', payload: formData })
            });
            const result = await res.json();

            if (result.success) {
                // SAVE SESSION
                localStorage.setItem('admin_token', JSON.stringify(result.admin));
                toast.success("Access Granted");
                setTimeout(() => router.push('/admin'), 1000);
            } else {
                toast.error(result.message || "Access Denied");
            }
        } catch (error) {
            toast.error("Connection Error");
        } finally {
            setLoading(false);
        }
    };

    // --- UI: TRANSFORMED TO MATCH VENDOR STYLE ---
    return (
        <div className="login-root">
            <Head><title>Admin Login | Management Baba</title></Head>
            <Toaster position="bottom-center" />

            <div className="split-layout">
                {/* LEFT SIDE: ADMIN BRANDING */}
                <div className="brand-side">
                    <div className="brand-content">
                        <div className="brand-badge">
                            <Shield size={28} />
                            <span>Super Admin</span>
                        </div>
                        <h1>System <br/>Administration.</h1>
                        <p>Secure gateway for platform management, user oversight, and system configuration.</p>
                        
                        <div className="stat-row">
                            <div><strong>Secure</strong> <br/>Environment</div>
                            <div><strong>256-bit</strong> <br/>Encryption</div>
                            <div><strong>IP</strong> <br/>Logged</div>
                        </div>
                    </div>
                </div>

                {/* RIGHT SIDE: FORM */}
                <div className="form-side">
                    <div className="form-container">
                        <div className="header-box">
                            <h2>Admin Portal</h2>
                            <p className="sub-head">Enter your super admin credentials.</p>
                        </div>

                        <form onSubmit={handleLogin}>
                            {/* EMAIL INPUT */}
                            <div className="input-group">
                                <Mail size={18} className="icon"/>
                                <input 
                                    name="email" 
                                    type="email" 
                                    placeholder="Admin Email" 
                                    value={formData.email} 
                                    onChange={handleChange} 
                                />
                            </div>

                            {/* PASSWORD INPUT */}
                            <div className="input-group">
                                <Lock size={18} className="icon"/>
                                <input 
                                    name="password" 
                                    type="password" 
                                    placeholder="Password" 
                                    value={formData.password} 
                                    onChange={handleChange} 
                                />
                            </div>

                            {/* LOGIN BUTTON */}
                            <button className="btn-primary" type="submit" disabled={loading}>
                                {loading ? (
                                    <Loader2 className="animate-spin" size={20}/>
                                ) : (
                                    <>Access Dashboard <ArrowRight size={18}/></>
                                )}
                            </button>
                        </form>

                        {/* SECURITY FOOTER */}
                        <div className="security-footer">
                            <AlertTriangle size={14} />
                            <span>Restricted Area. All actions are logged.</span>
                        </div>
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
                    background: radial-gradient(circle at 70% 70%, #1e293b 0%, #0f172a 70%);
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

                /* BUTTON */
                .btn-primary { 
                    width: 100%; background: #0f172a; color: white; 
                    padding: 14px; border: none; border-radius: 8px; 
                    font-weight: 600; font-size: 0.95rem; cursor: pointer; 
                    display: flex; align-items: center; justify-content: center; gap: 8px; 
                    transition: background 0.2s; margin-top: 10px;
                }
                .btn-primary:hover { background: #1e293b; }
                .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }

                /* SECURITY FOOTER */
                .security-footer { 
                    margin-top: 2rem; padding-top: 1.5rem; 
                    border-top: 1px solid #f1f5f9;
                    display: flex; align-items: center; justify-content: center; gap: 8px;
                    color: #ef4444; font-size: 0.8rem; font-weight: 600;
                    text-transform: uppercase; letter-spacing: 0.5px;
                }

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
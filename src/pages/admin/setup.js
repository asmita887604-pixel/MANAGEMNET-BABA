import { useState } from 'react';
import { ShieldCheck, Lock, User, Mail, Key, Loader2, Users, Power, RefreshCw } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import Head from 'next/head';
import { useRouter } from 'next/router';

export default function AdminSetup() {
    const router = useRouter();
    const [mode, setMode] = useState('create'); // 'create' or 'manage'
    const [form, setForm] = useState({ name: '', email: '', password: '', masterKey: '' });
    const [loading, setLoading] = useState(false);
    
    // Management State
    const [adminList, setAdminList] = useState([]);
    const [listLoaded, setListLoaded] = useState(false);

    // --- ACTION 1: CREATE ADMIN ---
    const handleCreate = async () => {
        if(!form.masterKey) return toast.error("Master Key is required");
        
        setLoading(true);
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'createAdmin', payload: form })
            });
            const data = await res.json();
            
            if (data.success) {
                toast.success("Admin Created! Redirecting...");
                setTimeout(() => router.push('/admin'), 2000);
            } else {
                toast.error(data.message || "Failed");
            }
        } catch (e) {
            toast.error("Connection Error");
        } finally {
            setLoading(false);
        }
    };

    // --- ACTION 2: FETCH LIST ---
    const handleFetchAdmins = async () => {
        if(!form.masterKey) return toast.error("Enter Master Key to access list");

        setLoading(true);
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'fetchAdmins', payload: { masterKey: form.masterKey } })
            });
            const result = await res.json();
            
            if (result.success) {
                setAdminList(result.data);
                setListLoaded(true);
                toast.success("Admins Loaded");
            } else {
                toast.error(result.message || "Access Denied");
            }
        } catch (e) { toast.error("Error fetching list"); }
        finally { setLoading(false); }
    };

    // --- ACTION 3: TOGGLE STATUS ---
    const toggleStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
        const toastId = toast.loading("Updating...");

        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    action: 'updateAdminStatus', 
                    payload: { id, status: newStatus, masterKey: form.masterKey } 
                })
            });
            const result = await res.json();

            if (result.success) {
                toast.success(`Admin ${newStatus}`, { id: toastId });
                // Update local list
                setAdminList(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
            } else {
                toast.error(result.message, { id: toastId });
            }
        } catch(e) { toast.error("Update failed", { id: toastId }); }
    };

    return (
        <div className="setup-root">
            <Head><title>Admin Setup & Control</title></Head>
            <Toaster position="bottom-center" />
            
            <div className={`card ${listLoaded ? 'expanded' : ''}`}>
                <div className="header">
                    <ShieldCheck size={48} className="icon" />
                    <h1>Super Admin Control</h1>
                    <p>Secure environment initialization</p>
                </div>

                {/* TABS */}
                <div className="tabs">
                    <button 
                        className={`tab ${mode === 'create' ? 'active' : ''}`}
                        onClick={() => { setMode('create'); setListLoaded(false); }}
                    >
                        Create New
                    </button>
                    <button 
                        className={`tab ${mode === 'manage' ? 'active' : ''}`}
                        onClick={() => setMode('manage')}
                    >
                        Manage Existing
                    </button>
                </div>
                
                {/* --- MODE: CREATE --- */}
                {mode === 'create' && (
                    <div className="form-content fade-in">
                        <div className="inputs">
                            <div className="field">
                                <User size={18} />
                                <input placeholder="Admin Name" onChange={e => setForm({...form, name: e.target.value})} />
                            </div>
                            <div className="field">
                                <Mail size={18} />
                                <input placeholder="Email Address" onChange={e => setForm({...form, email: e.target.value})} />
                            </div>
                            <div className="field">
                                <Lock size={18} />
                                <input type="password" placeholder="Password" onChange={e => setForm({...form, password: e.target.value})} />
                            </div>
                            <div className="field master">
                                <Key size={18} />
                                <input type="password" placeholder="Master Key (Required)" onChange={e => setForm({...form, masterKey: e.target.value})} />
                            </div>
                        </div>
                        <button className="primary-btn" onClick={handleCreate} disabled={loading}>
                            {loading ? <Loader2 className="animate-spin" /> : 'Create Root Admin'}
                        </button>
                    </div>
                )}

                {/* --- MODE: MANAGE --- */}
                {mode === 'manage' && (
                    <div className="form-content fade-in">
                        {!listLoaded ? (
                            // STEP 1: AUTHENTICATE
                            <div className="auth-step">
                                <p className="hint">Enter Master Key to view and manage all admins.</p>
                                <div className="field master">
                                    <Key size={18} />
                                    <input 
                                        type="password" 
                                        placeholder="Master Key" 
                                        value={form.masterKey}
                                        onChange={e => setForm({...form, masterKey: e.target.value})} 
                                    />
                                </div>
                                <button className="primary-btn" onClick={handleFetchAdmins} disabled={loading}>
                                    {loading ? <Loader2 className="animate-spin" /> : 'Access Dashboard'}
                                </button>
                            </div>
                        ) : (
                            // STEP 2: LIST
                            <div className="list-step">
                                <div className="list-header">
                                    <h3>{adminList.length} Admins Found</h3>
                                    <button className="refresh-btn" onClick={handleFetchAdmins}><RefreshCw size={14}/></button>
                                </div>
                                <div className="admin-list">
                                    {adminList.map(admin => (
                                        <div key={admin.id} className="admin-row">
                                            <div className="a-info">
                                                <div className="a-avatar">{admin.name[0]}</div>
                                                <div>
                                                    <strong>{admin.name}</strong>
                                                    <span>{admin.email}</span>
                                                </div>
                                            </div>
                                            <button 
                                                className={`status-btn ${admin.status}`}
                                                onClick={() => toggleStatus(admin.id, admin.status)}
                                                title={admin.status === 'active' ? 'Click to Suspend' : 'Click to Activate'}
                                            >
                                                <Power size={14} />
                                                {admin.status}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <style jsx>{`
                .setup-root { min-height: 100vh; background: #0f172a; display: flex; align-items: center; justify-content: center; font-family: sans-serif; padding: 20px; }
                
                .card { background: white; padding: 40px; border-radius: 16px; width: 100%; max-width: 420px; text-align: center; transition: max-width 0.3s; }
                .card.expanded { max-width: 500px; }
                
                .header .icon { color: #d0300f; margin-bottom: 16px; }
                h1 { margin: 0 0 8px 0; color: #0f172a; font-size: 1.6rem; font-weight: 700; }
                p { color: #64748b; margin: 0 0 20px; font-size: 0.95rem; }

                /* TABS */
                .tabs { display: flex; background: #f1f5f9; padding: 4px; border-radius: 8px; margin-bottom: 24px; }
                .tab { flex: 1; border: none; background: transparent; padding: 8px; font-size: 0.9rem; font-weight: 600; color: #64748b; cursor: pointer; border-radius: 6px; transition: all 0.2s; }
                .tab.active { background: white; color: #0f172a; shadow: 0 2px 4px rgba(0,0,0,0.05); }

                /* FORMS */
                .inputs { display: flex; flex-direction: column; gap: 14px; margin-bottom: 30px; }
                .field { display: flex; align-items: center; gap: 12px; background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0; color: #64748b; transition: border 0.2s; }
                .field:focus-within { border-color: #d0300f; background: white; }
                
                .field.master { border-color: #fdba74; background: #fff7ed; color: #c2410c; }
                .field.master input::placeholder { color: #fdba74; }

                input { border: none; background: transparent; outline: none; width: 100%; font-size: 1rem; color: #0f172a; }

                .primary-btn { width: 100%; padding: 14px; background: #0f172a; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; justify-content: center; }
                .primary-btn:hover { background: #1e293b; }
                .primary-btn:disabled { opacity: 0.7; }

                /* LIST VIEW */
                .auth-step { display: flex; flex-direction: column; gap: 20px; }
                .hint { font-size: 0.9rem; color: #64748b; margin: 0; }
                
                .list-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; }
                .list-header h3 { margin: 0; font-size: 1rem; color: #0f172a; }
                .refresh-btn { background: none; border: none; cursor: pointer; color: #64748b; }

                .admin-list { display: flex; flex-direction: column; gap: 10px; max-height: 300px; overflow-y: auto; }
                .admin-row { display: flex; justify-content: space-between; align-items: center; padding: 10px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }
                
                .a-info { display: flex; align-items: center; gap: 10px; text-align: left; }
                .a-avatar { width: 32px; height: 32px; background: #cbd5e1; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.8rem; }
                .a-info strong { display: block; font-size: 0.9rem; color: #0f172a; }
                .a-info span { font-size: 0.75rem; color: #64748b; }

                .status-btn { display: flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; cursor: pointer; border: 1px solid transparent; }
                .status-btn.active { background: #dcfce7; color: #166534; border-color: #bbf7d0; }
                .status-btn.active:hover { background: #fee2e2; color: #991b1b; content: 'Suspend'; }
                
                .status-btn.suspended { background: #fee2e2; color: #991b1b; border-color: #fecaca; }
                
                .fade-in { animation: fadeIn 0.3s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
}
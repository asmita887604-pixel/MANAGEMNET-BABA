import { useState, useEffect } from 'react';
import { Copy, ShieldCheck, Users, IndianRupee, Gift } from 'lucide-react';

export default function CustomerReferAndEarn() {
    const [copiedVendor, setCopiedVendor] = useState(false);
    const [copiedCustomer, setCopiedCustomer] = useState(false);
    const [origin, setOrigin] = useState('');
    const [customer, setCustomer] = useState(null);

    useEffect(() => {
        setOrigin(window.location.origin);
        const stored = localStorage.getItem('customer_data');
        if (stored) setCustomer(JSON.parse(stored));
    }, []);

    // --- NEW: Dynamically appends refType=CUSTOMER so the database credits the Customer Wallet! ---
    const vendorLink = customer ? `${origin}/vendor/register?ref=${customer.id}&refType=CUSTOMER` : '';
    const customerLink = customer ? `${origin}/customer/login?ref=${customer.id}&refType=CUSTOMER` : '';

    const copyToClipboard = (text, type) => {
        navigator.clipboard.writeText(text);
        if (type === 'vendor') {
            setCopiedVendor(true);
            setTimeout(() => setCopiedVendor(false), 2000);
        } else {
            setCopiedCustomer(true);
            setTimeout(() => setCopiedCustomer(false), 2000);
        }
    };

    if (!customer) return null;

    return (
        <div className="profile-container">
            <div className="card">
                <div className="card-header">
                    <Gift className="icon" size={20} />
                    <h3>Refer & Earn Program</h3>
                </div>
                <p className="helper">Share your unique links to invite businesses and friends. Your cash bonus will be instantly credited to your Customer Wallet for future bookings!</p>

                <div className="referral-grid">
                    {/* Vendor Referral */}
                    <div className="referral-box">
                        <div className="rb-header">
                            <div className="rb-title"><Users size={18} /> Refer a Vendor</div>
                            <div className="rb-reward"><IndianRupee size={14} /> 300 / Sign up</div>
                        </div>
                        <p className="rb-desc">Know a great decorator or caterer? Invite them!</p>
                        <div className="link-area">
                            <input type="text" readOnly value={vendorLink} />
                            <button className="copy-btn" onClick={() => copyToClipboard(vendorLink, 'vendor')}>
                                {copiedVendor ? <ShieldCheck size={16} color="#16a34a" /> : <Copy size={16} />}
                                {copiedVendor ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    </div>

                    {/* Customer Referral */}
                    <div className="referral-box">
                        <div className="rb-header">
                            <div className="rb-title"><Users size={18} /> Refer a Friend</div>
                            <div className="rb-reward"><IndianRupee size={14} /> 200 / Sign up</div>
                        </div>
                        <p className="rb-desc">Invite friends so they can book seamlessly.</p>
                        <div className="link-area">
                            <input type="text" readOnly value={customerLink} />
                            <button className="copy-btn" onClick={() => copyToClipboard(customerLink, 'customer')}>
                                {copiedCustomer ? <ShieldCheck size={16} color="#16a34a" /> : <Copy size={16} />}
                                {copiedCustomer ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .profile-container { max-width: 700px; margin: 0 auto; animation: fadeIn 0.3s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
                
                .card { background: white; padding: 32px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px rgba(0,0,0,0.02); }
                .card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
                .card-header .icon { color: #d0300f; }
                .card-header h3 { margin: 0; font-size: 1.25rem; font-weight: 700; color: #0f172a; }
                .helper { font-size: 0.95rem; color: #64748b; margin-bottom: 24px; line-height: 1.5; }

                .referral-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
                .referral-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 20px; transition: border-color 0.2s; }
                .referral-box:hover { border-color: #d0300f; }
                
                .rb-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
                .rb-title { display: flex; align-items: center; gap: 8px; font-weight: 700; color: #0f172a; font-size: 1.05rem; }
                .rb-reward { display: flex; align-items: center; background: #fffbeb; color: #b45309; border: 1px solid #fde68a; padding: 4px 10px; border-radius: 20px; font-size: 0.85rem; font-weight: 700; }
                
                .rb-desc { font-size: 0.9rem; color: #475569; margin: 0 0 16px 0; }
                
                .link-area { display: flex; gap: 8px; }
                .link-area input { flex: 1; padding: 10px 12px; border: 1px dashed #cbd5e1; border-radius: 8px; font-size: 0.85rem; color: #475569; background: white; outline: none; }
                .link-area input:focus { border-color: #d0300f; }
                
                .copy-btn { display: flex; align-items: center; gap: 6px; background: #0f172a; color: white; border: none; padding: 0 16px; border-radius: 8px; font-weight: 600; cursor: pointer; transition: background 0.2s; font-size: 0.9rem; }
                .copy-btn:hover { background: #1e293b; }
                
                @media (min-width: 768px) {
                    .referral-grid { grid-template-columns: 1fr 1fr; }
                }
            `}</style>
        </div>
    );
}
import { useState, useEffect } from 'react';
import { Wallet, ShieldCheck, AlertTriangle, Landmark } from 'lucide-react';

export default function VendorWallet({ user }) {
    const [walletData, setWalletData] = useState({ wallet: { balance: 0 }, transactions: [], stats: {} });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user?.id) return;
        const fetchWallet = async () => {
            try {
                const res = await fetch('/api/vendor-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getVendorWallet', payload: { vendorId: user.id } })
                });
                const data = await res.json();
                if (data.success) setWalletData(data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchWallet();
    }, [user]);

    if (loading) return <div className="p-10 text-center text-gray-500">Loading Financials...</div>;

    // --- INDUSTRY STANDARD ESCROW & DEBT SPLIT ---
    // The API mathematically calculates the offset perfectly so the UI is dumb and accurate.
    const { 
        availableBalance = 0, 
        activeEscrow = 0, 
        platformDues = 0,
        totalSettled = 0 // <-- NEW
    } = walletData.stats || {};

    const isNegative = platformDues > 0;
    const displayTransactions = [...(walletData.transactions || [])];

    return (
        <div className="tab-container fade-in">
            
            {/* --- INDUSTRY STANDARD 3-CARD STATS GRID --- */}
            <div className="stats-grid mb-6">
                
                {/* 1. AVAILABLE BALANCE CARD */}
                <div className="stat-card" style={{ background: isNegative ? '#fef2f2' : '#f0fdf4', borderColor: isNegative ? '#fca5a5' : '#bbf7d0' }}>
                    <div className="flex-between">
                        <h4 style={{ color: isNegative ? '#dc2626' : '#15803d' }}>Available to Withdraw</h4>
                        <Wallet size={20} color={isNegative ? '#dc2626' : '#16a34a'} />
                    </div>
                    <h2 style={{ color: isNegative ? '#dc2626' : '#16a34a' }}>₹{availableBalance.toLocaleString()}</h2>
                    {isNegative ? (
                        <p className="text-sm mt-1" style={{ color: '#ef4444' }}>Clear platform dues to withdraw</p>
                    ) : (
                        <p className="text-sm mt-1" style={{ color: '#15803d', fontWeight: '600' }}>Ready for payout</p>
                    )}
                </div>
                
                {/* 2. ACTIVE ESCROW CARD */}
                <div className="stat-card" style={{ background: '#f8fafc' }}>
                    <div className="flex-between">
                        <h4>Active Escrow</h4>
                        <ShieldCheck size={20} color="#94a3b8" />
                    </div>
                    <h2>₹{activeEscrow.toLocaleString()}</h2>
                    <p className="text-sm mt-1" style={{ color: '#64748b' }}>Confirmed booking funds</p>
                </div>
                
                {/* 3. PLATFORM DUES CARD */}
                <div className="stat-card debt-card" style={{ background: isNegative ? '#fef2f2' : '#ffffff', border: isNegative ? '1px solid #fecaca' : '1px solid #e2e8f0' }}>
                    <div className="flex-between">
                        <h4 style={{ color: isNegative ? '#dc2626' : '#64748b' }}>Platform Dues</h4>
                        <AlertTriangle size={20} color={isNegative ? "#dc2626" : "#94a3b8"} />
                    </div>
                    <h2 style={{ color: isNegative ? '#b91c1c' : '#0f172a' }}>₹{platformDues.toLocaleString()}</h2>
                    <p className="text-sm mt-1" style={{ color: isNegative ? '#f87171' : '#64748b' }}>
                        {isNegative ? "Deducted from next payout" : "All clear. No active dues."}
                    </p>
                </div>

                {/* 4. TOTAL SETTLED CARD (NEW) */}
                <div className="stat-card" style={{ background: '#f0f9ff', border: '1px solid #bae6fd' }}>
                    <div className="flex-between">
                        <h4 style={{ color: '#0369a1' }}>Total Settled</h4>
                        <Landmark size={20} color="#0ea5e9" />
                    </div>
                    <h2 style={{ color: '#0369a1' }}>₹{totalSettled.toLocaleString()}</h2>
                    <p className="text-sm mt-1" style={{ color: '#0284c7', fontWeight: '500' }}>Successfully paid to bank</p>
                </div>

            </div>

            <div className="ledger-card">
                <h3>Transaction Ledger</h3>
                <div className="tx-list">
                    {displayTransactions.length === 0 ? (
                        <div style={{ padding: '30px', textAlign: 'center', color: '#94a3b8', fontStyle: 'italic' }}>No transactions recorded yet.</div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', borderRadius: '8px 8px 0 0', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.5px' }}>
                                <div style={{ flex: '1.2', minWidth: '90px' }}>Date</div>
                                <div style={{ flex: '2.5' }}>Transaction Details</div>
                                <div style={{ flex: '1', textAlign: 'right' }}>Amount</div>
                            </div>

                            {/* --- TRANSACTIONS --- */}
                            {displayTransactions.map(tx => {
                                let txColor = '#64748b', badgeBg = '#f1f5f9', badgeText = tx.type, sign = '';
                                const desc = tx.description ? tx.description.toLowerCase() : '';

                                if (tx.isEscrow) {
                                    txColor = '#15803d'; badgeBg = '#dcfce7'; badgeText = 'ESCROW HOLD'; sign = '+';
                                } else if (desc.includes('compensation')) {
                                    txColor = '#9333ea'; badgeBg = '#f3e8ff'; badgeText = 'COMPENSATION'; sign = '+';
                                } else if (desc.includes('penalty')) {
                                    txColor = '#dc2626'; badgeBg = '#fef2f2'; badgeText = 'PENALTY'; sign = '-';
                                } else if (tx.type === 'PAYOUT' || desc.includes('settled') || desc.includes('payout')) {
                                    txColor = '#2563eb'; badgeBg = '#dbeafe'; badgeText = 'BANK PAYOUT'; sign = '-';
                                } else if (desc.includes('recovery')) {
                                    txColor = '#ea580c'; badgeBg = '#ffedd5'; badgeText = 'AUTO-RECOVERY'; sign = '-';
                                } else if (tx.type === 'CREDIT') {
                                    txColor = '#16a34a'; badgeBg = '#dcfce7'; badgeText = 'CREDIT'; sign = '+';
                                } else if (tx.type === 'DEBIT') {
                                    txColor = '#dc2626'; badgeBg = '#fef2f2'; badgeText = 'DEBIT'; sign = '-';
                                }
                                
                                return (
                                    <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', background: tx.isEscrow ? '#f0fdf4' : 'white', border: tx.isEscrow ? '1px dashed #bbf7d0' : '1px solid #e2e8f0', borderRadius: '8px', transition: '0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.01)' }}>
                                        <div style={{ flex: '1.2', minWidth: '90px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                            {tx.isEscrow ? (
                                                <strong style={{ color: '#166534', fontSize: '0.85rem' }}>Active</strong>
                                            ) : (
                                                <>
                                                    <strong style={{ color: '#334155', fontSize: '0.85rem' }}>{new Date(tx.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</strong>
                                                    <span style={{ color: '#64748b', fontSize: '0.75rem' }}>{new Date(tx.created_at).toLocaleTimeString('en-IN', { timeStyle: 'short' })}</span>
                                                </>
                                            )}
                                        </div>
                                        <div style={{ flex: '2.5', display: 'flex', flexDirection: 'column', gap: '6px', paddingRight: '10px' }}>
                                            <strong style={{ color: tx.isEscrow ? '#166534' : '#0f172a', fontSize: '0.9rem', lineHeight: '1.3' }}>{tx.description}</strong>
                                            <span style={{ fontSize: '0.65rem', fontWeight: '700', padding: '4px 8px', borderRadius: '4px', background: badgeBg, color: txColor, width: 'fit-content', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                {badgeText}
                                            </span>
                                        </div>
                                        <div style={{ flex: '1', textAlign: 'right', display: 'flex', flexDirection: 'column' }}>
                                            <strong style={{ color: txColor, fontSize: '1.05rem', fontWeight: '900' }}>
                                                {sign} ₹{parseFloat(tx.amount).toLocaleString()}
                                            </strong>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            <style jsx>{`
                .tab-container { width: 100%; max-width: 900px; margin: 0 auto; }
                .fade-in { animation: fadeIn 0.3s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
                .mb-6 { margin-bottom: 24px; }
                
                .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
                .stat-card { background: white; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0,0,0,0.02); display: flex; flex-direction: column; justify-content: center; }
                .flex-between { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
                .stat-card h4 { margin: 0; font-size: 0.85rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
                .stat-card h2 { margin: 0; font-size: 2rem; font-weight: 700; color: #0f172a; letter-spacing: -0.5px; }
                .text-sm { font-size: 0.8rem; font-weight: 500; margin: 4px 0 0 0; }
                
                .ledger-card { background: white; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px rgba(0,0,0,0.02); }
                .ledger-card h3 { margin: 0 0 20px 0; color: #0f172a; font-size: 1.1rem; font-weight: 700; }
                .tx-list { display: flex; flex-direction: column; }
            `}</style>
        </div>
    );
}
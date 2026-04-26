import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/customer/DashboardLayout';
import { Wallet, ArrowDownLeft, ArrowUpRight, Clock } from 'lucide-react';

export default function CustomerWalletPage() {
    const [walletData, setWalletData] = useState({ wallet: { balance: 0 }, transactions: [] });
    const [loading, setLoading] = useState(true);

    // --- NEW: PAGINATION STATES ---
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    useEffect(() => {
        const fetchWallet = async () => {
            const stored = localStorage.getItem('customer_data');
            if (!stored) return;
            const customer = JSON.parse(stored);

            try {
                const res = await fetch('/api/customer-gateway', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'getCustomerWallet', payload: { customerId: customer.id } })
                });
                const data = await res.json();
                if (data.success) setWalletData(data);
            } catch (error) {
                console.error("Wallet error:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchWallet();
    }, []);

    const { totalSpent = 0, totalRefunded = 0 } = walletData.stats || {};

    // --- NEW: PAGINATION MATH ---
    const totalPages = Math.ceil((walletData.transactions?.length || 0) / ITEMS_PER_PAGE);
    const paginatedTransactions = walletData.transactions?.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    ) || [];

    return (
        <DashboardLayout title="My Wallet">
            {loading ? <div className="p-10 text-center">Loading Wallet...</div> : (
                <div className="wallet-container">
                    {/* Wallet Card */}
                    <div className="balance-card">
                        <div className="bc-top">
                            <Wallet size={32} color="white" opacity={0.8} />
                            <span>Available Balance</span>
                        </div>
                        <h2>₹{parseFloat(walletData.wallet.balance).toLocaleString()}</h2>
                        <p>Use your wallet balance for future bookings.</p>

                        {/* --- NEW: EXPENDITURE & REFUND BREAKDOWN --- */}
                        <div className="breakdown-grid">
                            <div className="bd-item">
                                <span>Total Spent</span>
                                <strong className="text-white">₹{totalSpent.toLocaleString()}</strong>
                            </div>
                            <div className="bd-divider"></div>
                            <div className="bd-item">
                                <span>Refunds Received</span>
                                <strong className="text-green">₹{totalRefunded.toLocaleString()}</strong>
                            </div>
                        </div>
                    </div>

                    {/* Transaction Ledger */}
                    <div className="ledger-card">
                    <h3>Transaction History</h3>
                        {walletData.transactions.length === 0 ? (
                            <div className="empty-ledger"><Clock size={24} /> No recent transactions.</div>
                        ) : (
                            <>
                                <div className="tx-list">
                                    {/* Statement Headers */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr 1fr', gap: '16px', padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.5px', borderRadius: '8px 8px 0 0' }}>
                                        <span>Date & Time</span>
                                        <span>Transaction Details</span>
                                        <span style={{ textAlign: 'right' }}>Amount</span>
                                    </div>

                                    {/* Statement Rows */}
                                    {paginatedTransactions.map((tx, idx) => (
                                        <div key={tx.id || idx} className="tx-item">
                                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                                {new Date(tx.created_at).toLocaleString('en-IN', { dateStyle: 'medium' })}<br/>
                                                <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>{new Date(tx.created_at).toLocaleString('en-IN', { timeStyle: 'short' })}</span>
                                            </div>
                                            
                                            <div className="tx-details">
                                                <strong>{tx.description}</strong>
                                                <span style={{ textTransform: 'uppercase', fontSize: '0.7rem', color: '#94a3b8' }}>
                                                    {tx.type === 'PAYMENT' ? 'Bank / UPI Transfer' : tx.type}
                                                </span>
                                            </div>

                                            <div className="tx-financials">
                                                <span className={`tx-amount ${tx.type.toLowerCase()}`}>
                                                    {tx.type === 'CREDIT' ? '+' : '-'}₹{parseFloat(tx.amount).toLocaleString()}
                                                </span>
                                                {tx.running_balance !== undefined && (
                                                    <span className="tx-balance">
                                                        Wallet Bal: ₹{Math.abs(tx.running_balance).toLocaleString()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* --- NEW: PAGINATION CONTROLS --- */}
                                {totalPages > 1 && (
                                    <div className="pagination-wrapper">
                                        <span className="page-info">Page {currentPage} of {totalPages}</span>
                                        <div className="page-buttons">
                                            <button disabled={currentPage === 1} onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}>Prev</button>
                                            <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}>Next</button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            <style jsx>{`
                .wallet-container { max-width: 700px; display: flex; flex-direction: column; gap: 24px; }
                .balance-card { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: white; padding: 32px; border-radius: 16px; box-shadow: 0 10px 25px rgba(15,23,42,0.2); }
                .bc-top { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; font-weight: 500; opacity: 0.9; text-transform: uppercase; letter-spacing: 1px; font-size: 0.85rem; }
                .balance-card h2 { margin: 0 0 8px 0; font-size: 3rem; font-weight: 700; }
                .balance-card p { margin: 0; opacity: 0.7; font-size: 0.9rem; }
                
                .breakdown-grid { display: flex; justify-content: space-around; align-items: center; background: rgba(255, 255, 255, 0.08); padding: 16px; border-radius: 12px; margin-top: 24px; border: 1px solid rgba(255, 255, 255, 0.1); }
                .bd-item { display: flex; flex-direction: column; gap: 4px; text-align: center; width: 45%; }
                .bd-item span { font-size: 0.75rem; color: rgba(255, 255, 255, 0.6); text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px; }
                .bd-item strong { font-size: 1.25rem; font-weight: 700; }
                .bd-divider { width: 1px; height: 30px; background: rgba(255, 255, 255, 0.2); }
                .text-white { color: white !important; }
                .text-green { color: #4ade80 !important; }

                .ledger-card { background: white; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; }
                .ledger-card h3 { margin: 0 0 20px 0; color: #0f172a; }
                
                /* BANK STATEMENT GRID UPGRADE */
                .tx-list { display: flex; flex-direction: column; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
                .tx-item { display: grid; grid-template-columns: 1.2fr 2fr 1fr; gap: 16px; padding: 16px; border-bottom: 1px solid #f1f5f9; align-items: center; }
                .tx-item:last-child { border-bottom: none; }
                
                .tx-details { display: flex; flex-direction: column; gap: 4px; }
                .tx-details strong { color: #334155; font-size: 0.9rem; font-weight: 600; }
                
                .tx-financials { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
                .tx-amount { font-weight: 700; font-size: 1rem; }
                .tx-amount.credit { color: #16a34a; }
                .tx-amount.debit { color: #dc2626; }
                .tx-amount.payment { color: #0f172a; }
                .tx-balance { font-size: 0.75rem; color: #94a3b8; font-weight: 500; }
                
                .empty-ledger { padding: 40px; text-align: center; color: #94a3b8; display: flex; flex-direction: column; align-items: center; gap: 12px; }

                /* PAGINATION UPGRADE */
                .pagination-wrapper { display: flex; justify-content: space-between; align-items: center; margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; }
                .page-info { font-size: 0.85rem; color: #64748b; font-weight: 600; }
                .page-buttons { display: flex; gap: 8px; }
                .page-buttons button { background: white; border: 1px solid #cbd5e1; color: #0f172a; padding: 6px 14px; border-radius: 6px; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: 0.2s; }
                .page-buttons button:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
                .page-buttons button:disabled { opacity: 0.5; cursor: not-allowed; }
            `}</style>
        </DashboardLayout>
    );
}
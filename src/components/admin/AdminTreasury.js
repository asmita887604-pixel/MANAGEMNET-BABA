import { useState, useEffect, useMemo } from 'react';
import { Landmark, Users, Briefcase, Building, AlertTriangle, Search, Calendar, Filter, CreditCard, Banknote, RefreshCw, X, ArrowUpRight } from 'lucide-react';

export default function AdminTreasury() {
    const [rawBookings, setRawBookings] = useState([]);
    const [rawWallets, setRawWallets] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- FILTER STATES ---
    const [searchTerm, setSearchTerm] = useState('');
    const [dateFilter, setDateFilter] = useState('ALL');
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');

    // --- NEW: POPUP MODAL STATES ---
    const [activeModal, setActiveModal] = useState(null); // 'ESCROW', 'REVENUE', 'VENDOR_LIAB', 'CASH', 'CUST_LIAB', 'PENALTIES'
    const [modalSearch, setModalSearch] = useState('');

    const fetchTreasury = async (isSilent = false) => {
        if (!isSilent) setLoading(true);
        try {
            const res = await fetch('/api/admin-gateway', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'fetchMasterTreasury' })
            });
            const data = await res.json();
            if (data.success) {
                setRawBookings(data.data.bookings);
                setRawWallets(data.data.wallets);
            }
        } catch (error) { console.error(error); } 
        finally { setLoading(false); }
    };

    useEffect(() => {
        fetchTreasury();
        const intervalId = setInterval(() => { fetchTreasury(true); }, 15000); 
        return () => clearInterval(intervalId); 
    }, []);

    const openModal = (type) => {
        setActiveModal(type);
        setModalSearch('');
    };

    // --- MEGA COMPUTATION ENGINE ---
    const { metrics, transactions } = useMemo(() => {
        let m = {
            grossOnlineEscrow: 0, trackedCash: 0, platformNet: 0, vendorLiabilities: 0, 
            customerLiabilities: 0, totalRefunds: 0, totalPenalties: 0, totalCompensations: 0, gstEst: 0
        };
        let tList = [];

        // 1. APPLY SEARCH & DATE FILTERS
        const filteredBookings = rawBookings.filter(b => {
            const s = searchTerm.toLowerCase();
            const matchSearch = !s || 
                b.id.toLowerCase().includes(s) || 
                b.customers?.name?.toLowerCase().includes(s) || b.customers?.email?.toLowerCase().includes(s) ||
                b.vendors?.name?.toLowerCase().includes(s) || b.vendors?.email?.toLowerCase().includes(s);

            let matchDate = true;
            const bDate = new Date(b.created_at);
            const now = new Date();
            if (dateFilter === '24H') matchDate = (now - bDate) <= 24 * 60 * 60 * 1000;
            else if (dateFilter === '7D') matchDate = (now - bDate) <= 7 * 24 * 60 * 60 * 1000;
            else if (dateFilter === '30D') matchDate = (now - bDate) <= 30 * 24 * 60 * 60 * 1000;
            else if (dateFilter === 'YEAR') matchDate = bDate.getFullYear() === now.getFullYear();
            else if (dateFilter === 'CUSTOM') {
                if (customStart && bDate < new Date(customStart)) matchDate = false;
                if (customEnd && bDate > new Date(new Date(customEnd).setHours(23,59,59,999))) matchDate = false;
            }

            return matchSearch && matchDate;
        });

        // 2. EXTRACT DATA (WITH ISOLATION TAGS FOR MODALS)
        filteredBookings.forEach(b => {
            let details = typeof b.service_details === 'string' ? JSON.parse(b.service_details) : (b.service_details || {});
            const priceStr = details.price || '0';
            const totalAmount = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10) || 0;
            const basePrice = Math.round(totalAmount / 1.18);
            const advancePaid = Math.round(totalAmount * 0.30);
            const platformFee = Math.round(basePrice * 0.10);

            const entityLabel = `${b.customers?.name || 'Customer'} ⇄ ${b.vendors?.name || 'Vendor'}`;
            const refLabel = `#${String(b.id).substring(0, 6).toUpperCase()}`;

            // ADVANCES (ONLINE)
            if (b.advance_payment_id) {
                let vendorShare = advancePaid - (totalAmount - basePrice) - platformFee;
                const isSettled = !!(details.advance_txn_id || details.advance_claim_txn_id || details.advance_payout_txn_id || details.advance_paid || details.advance_claim_paid);
                
                if (b.status !== 'cancelled') {
                    m.grossOnlineEscrow += advancePaid;
                    m.platformNet += platformFee;
                    m.gstEst += advancePaid - Math.round(advancePaid / 1.18);
                    if (!isSettled && vendorShare > 0) m.vendorLiabilities += vendorShare;
                }
                
                tList.push({ 
                    id: `adv_${b.id}`, date: b.created_at, ref: refLabel, entities: entityLabel, 
                    type: 'ADVANCE (GATEWAY)', amount: advancePaid, color: '#2563eb',
                    // Isolation Tags
                    isEscrow: b.status !== 'cancelled', 
                    platformFeeAmount: b.status !== 'cancelled' ? platformFee : 0,
                    vendorLiabAmount: (b.status !== 'cancelled' && !isSettled && vendorShare > 0) ? vendorShare : 0
                });
            }

            // BALANCES
            if (details.cash_transactions) {
                details.cash_transactions.forEach((tx, idx) => {
                    const amt = parseInt(tx.amount) || 0;
                    const isOnline = tx.type === 'ONLINE';
                    const isBalSettled = !!(details.balance_txn_id || details.balance_claim_txn_id || details.balance_payout_txn_id || details.balance_paid || details.balance_claim_paid);
                    
                    if (isOnline) {
                        if (b.status !== 'cancelled') {
                            m.grossOnlineEscrow += amt;
                            if (!isBalSettled) m.vendorLiabilities += amt;
                        }
                        tList.push({ 
                            id: `bal_${b.id}_${idx}`, date: tx.date || b.created_at, ref: refLabel, entities: entityLabel, 
                            type: 'BALANCE (GATEWAY)', amount: amt, color: '#16a34a',
                            isEscrow: b.status !== 'cancelled', platformFeeAmount: 0,
                            vendorLiabAmount: (b.status !== 'cancelled' && !isBalSettled) ? amt : 0
                        });
                    } else {
                        m.trackedCash += amt;
                        tList.push({ 
                            id: `csh_${b.id}_${idx}`, date: tx.date || b.created_at, ref: refLabel, entities: entityLabel, 
                            type: 'OFF-PLATFORM CASH', amount: amt, color: '#64748b', isCash: true 
                        });
                    }
                });
            }

            // CANCELLATION MATH
            if (b.status === 'cancelled' && details.cancellation_log) {
                const clog = details.cancellation_log;

                // --- NEW: VENDOR CANCELLATION ---
                if (clog.cancelled_by === 'VENDOR') {
                    m.grossOnlineEscrow += clog.advance_paid || 0;
                    m.totalRefunds += clog.refund_issued || 0;
                    m.totalPenalties += clog.vendor_penalty_charged || 0;

                    tList.push({ 
                        id: `canc_v_${b.id}`, date: clog.cancelled_at || b.created_at, ref: refLabel, entities: entityLabel, 
                        type: 'VENDOR BREACH / CANCEL', amount: clog.advance_paid || 0, color: '#dc2626',
                        isEscrow: true, isPenalty: true, penaltyAmount: clog.vendor_penalty_charged || 0,
                        splits: [
                            { label: 'Total Refunded to Customer (Adv + Comp)', amount: clog.refund_issued || 0, color: '#16a34a' },
                            { label: 'Penalty Deducted from Vendor Wallet', amount: clog.vendor_penalty_charged || 0, color: '#dc2626' }
                        ]
                    });
                } 
                // --- EXISTING: CUSTOMER CANCELLATION ---
                else {
                    const platformRetains = (clog.platform_fee || 0) + ((clog.penalty_charged || 0) - (clog.vendor_compensation || 0));
                    
                    m.grossOnlineEscrow += clog.advance_paid || 0;
                    m.platformNet += platformRetains;
                    m.totalRefunds += clog.refund_issued || 0;
                    m.totalPenalties += clog.penalty_charged || 0;
                    m.totalCompensations += clog.vendor_compensation || 0;

                    if (!details.advance_claim_paid && clog.vendor_compensation > 0) m.vendorLiabilities += clog.vendor_compensation;

                    tList.push({ 
                        id: `canc_${b.id}`, date: clog.cancelled_at || b.created_at, ref: refLabel, entities: entityLabel, 
                        type: 'CUSTOMER CANCELLED', amount: clog.advance_paid || 0, color: '#dc2626',
                        isEscrow: true, isPenalty: true, penaltyAmount: clog.penalty_charged || 0,
                        platformFeeAmount: platformRetains,
                        vendorLiabAmount: (!details.advance_claim_paid && clog.vendor_compensation > 0) ? clog.vendor_compensation : 0,
                        splits: [
                            { label: 'Refunded to Customer Wallet', amount: clog.refund_issued || 0, color: '#16a34a' },
                            { label: 'Vendor Compensation', amount: clog.vendor_compensation || 0, color: '#ea580c' },
                            { label: 'Platform Retains (Fee + Penalty)', amount: platformRetains, color: '#2563eb' }
                        ].filter(s => s.amount > 0)
                    });
                }
            }
        });

        // WALLET LIABILITIES
        rawWallets.forEach(w => { if (w.user_type === 'CUSTOMER' && parseFloat(w.balance) > 0) m.customerLiabilities += parseFloat(w.balance); });

        tList.sort((a, b) => new Date(b.date) - new Date(a.date));
        return { metrics: m, transactions: tList };

    }, [rawBookings, rawWallets, searchTerm, dateFilter, customStart, customEnd]);

    // --- DYNAMIC MODAL CONTENT GENERATOR ---
    const getModalData = () => {
        if (!activeModal) return { title: '', data: [] };
        
        let filtered = [];
        let title = '';

        if (activeModal === 'ESCROW') {
            title = 'Gross Online Escrow Transactions';
            filtered = transactions.filter(t => t.isEscrow).map(t => ({ ...t, displayAmount: t.amount, displayLabel: 'Total Escrowed' }));
        } else if (activeModal === 'REVENUE') {
            title = 'Platform Net Revenue (10% Cut + Penalties)';
            filtered = transactions.filter(t => t.platformFeeAmount > 0).map(t => ({ ...t, displayAmount: t.platformFeeAmount, displayLabel: 'Platform Cut Retained' }));
        } else if (activeModal === 'VENDOR_LIAB') {
            title = 'Unsettled Vendor Liabilities';
            filtered = transactions.filter(t => t.vendorLiabAmount > 0).map(t => ({ ...t, displayAmount: t.vendorLiabAmount, displayLabel: 'Pending Dues/Comp' }));
        } else if (activeModal === 'CASH') {
            title = 'Tracked Offline Cash (Off-Platform)';
            filtered = transactions.filter(t => t.isCash).map(t => ({ ...t, displayAmount: t.amount, displayLabel: 'Cash Verified at Venue' }));
        } else if (activeModal === 'PENALTIES') {
            title = 'Collected Cancellation Penalties';
            filtered = transactions.filter(t => t.isPenalty && t.penaltyAmount > 0).map(t => ({ ...t, displayAmount: t.penaltyAmount, displayLabel: 'Penalty Captured' }));
        } else if (activeModal === 'CUST_LIAB') {
            title = 'Active Customer Wallet Refunds';
            filtered = rawWallets.filter(w => w.user_type === 'CUSTOMER' && parseFloat(w.balance) > 0).map(w => ({
                id: w.user_id, date: new Date().toISOString(), ref: 'WALLET', entities: `Customer Account (${w.user_id.substring(0,8)})`,
                type: 'ACTIVE REFUND BALANCE', displayAmount: parseFloat(w.balance), displayLabel: 'Owed to Customer', color: '#475569'
            }));
        }

        // Apply secondary search inside the modal
        if (modalSearch) {
            const s = modalSearch.toLowerCase();
            filtered = filtered.filter(t => (t.ref && t.ref.toLowerCase().includes(s)) || (t.entities && t.entities.toLowerCase().includes(s)));
        }

        return { title, data: filtered };
    };

    const modalView = getModalData();

    if (loading) return <div className="p-10 text-center text-gray-500 flex flex-col items-center gap-2"><RefreshCw className="spin"/> Analyzing Treasury Engines...</div>;

    return (
        <div className="treasury-container fade-in">
            {/* --- ADVANCED FILTER BAR --- */}
            <div className="filter-bar">
                <div className="search-group">
                    <Search size={18} color="#64748b" />
                    <input type="text" placeholder="Search Enquiry ID, Vendor, or Customer Email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                
                <div className="date-group">
                    <Filter size={16} color="#475569" />
                    <select value={dateFilter} onChange={e => setDateFilter(e.target.value)}>
                        <option value="ALL">All Time</option>
                        <option value="24H">Last 24 Hours</option>
                        <option value="7D">Last 7 Days</option>
                        <option value="30D">Last 30 Days</option>
                        <option value="YEAR">This Year</option>
                        <option value="CUSTOM">Custom Range</option>
                    </select>

                    {dateFilter === 'CUSTOM' && (
                        <div className="custom-dates">
                            <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} />
                            <span>to</span>
                            <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} />
                        </div>
                    )}
                    
                    <button onClick={() => fetchTreasury(false)} className="refresh-btn">
                        <RefreshCw size={14} className={loading ? 'spin' : ''} /> Sync Now
                    </button>
                </div>
            </div>

            {/* --- CLICKABLE METRIC CARDS --- */}
            <div className="metrics-grid">
                <div className="ui-box primary" onClick={() => openModal('ESCROW')}>
                    <span className="ui-lbl text-blue"><CreditCard size={14}/> Gross Online Escrow <ArrowUpRight size={14} className="hover-arrow"/></span>
                    <h3>₹{metrics.grossOnlineEscrow.toLocaleString()}</h3>
                    <p>Total platform gateway processing volume.</p>
                </div>
                
                <div className="ui-box success" onClick={() => openModal('REVENUE')}>
                    <span className="ui-lbl text-green"><Building size={14}/> Platform Net Revenue <ArrowUpRight size={14} className="hover-arrow"/></span>
                    <h3 className="text-green">₹{metrics.platformNet.toLocaleString()}</h3>
                    <p>10% Commissions + Retained Cancellation Diff.</p>
                </div>

                <div className="ui-box warning" onClick={() => openModal('VENDOR_LIAB')}>
                    <span className="ui-lbl text-orange"><Briefcase size={14}/> Vendor Liabilities <ArrowUpRight size={14} className="hover-arrow"/></span>
                    <h3 className="text-orange">- ₹{metrics.vendorLiabilities.toLocaleString()}</h3>
                    <p>Unclaimed pending vendor payouts & compensation.</p>
                </div>

                <div className="ui-box slate" onClick={() => openModal('CASH')}>
                    <span className="ui-lbl text-slate"><Banknote size={14}/> Tracked Offline Cash <ArrowUpRight size={14} className="hover-arrow"/></span>
                    <h3>₹{metrics.trackedCash.toLocaleString()}</h3>
                    <p>Off-platform venue cash. (0% platform liability).</p>
                </div>

                <div className="ui-box slate" onClick={() => openModal('CUST_LIAB')}>
                    <span className="ui-lbl text-slate"><Users size={14}/> Cust. Wallet Liability <ArrowUpRight size={14} className="hover-arrow"/></span>
                    <h3>- ₹{metrics.customerLiabilities.toLocaleString()}</h3>
                    <p>Total active refunds sitting inside wallets.</p>
                </div>

                <div className="ui-box danger" onClick={() => openModal('PENALTIES')}>
                    <span className="ui-lbl text-red"><AlertTriangle size={14}/> Cancel Penalties <ArrowUpRight size={14} className="hover-arrow"/></span>
                    <h3 className="text-red">₹{metrics.totalPenalties.toLocaleString()}</h3>
                    <p>Total penalties secured from customer cancellations.</p>
                </div>
            </div>

            {/* --- DETAILED UNIFIED LEDGER --- */}
            <div className="ledger-wrapper">
                <div className="ledger-header">
                    <h4>Detailed Transaction Ledger</h4>
                    <span>{transactions.length} Records Found</span>
                </div>
                
                <div className="ledger-list hide-scroll">
                    {transactions.length === 0 ? (
                        <div className="empty-ledger">No transactions match your specific filters.</div>
                    ) : transactions.map(tx => (
                        <div key={tx.id} className="ledger-row" style={{ background: tx.splits ? '#fef2f2' : 'white', borderColor: tx.splits ? '#fca5a5' : '#e2e8f0', alignItems: tx.splits ? 'flex-start' : 'center' }}>
                            <div className="l-col">
                                <strong>{new Date(tx.date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</strong>
                                <span>{new Date(tx.date).toLocaleTimeString('en-IN', { timeStyle: 'short' })}</span>
                            </div>
                            <div className="l-col">
                                <strong>{tx.entities}</strong>
                                <span>Enquiry {tx.ref}</span>
                            </div>
                            <div className="l-col">
                                <span className="type-badge" style={{ color: tx.color, borderColor: tx.color, background: tx.splits ? 'white' : '#fafafa' }}>{tx.type}</span>
                            </div>
                            <div className="l-col text-right">
                                <strong style={{ color: tx.color, fontSize: '1.05rem' }}>₹{tx.amount.toLocaleString()}</strong>
                                {tx.splits && <span style={{ fontSize: '0.75rem', color: '#991b1b', marginTop: '4px', display: 'block' }}>Orig. Advance Block</span>}
                            </div>
                            
                            {tx.splits && (
                                <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', paddingTop: '16px', marginTop: '8px', borderTop: '1px dashed #fca5a5' }}>
                                    {tx.splits.map((s, idx) => (
                                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', background: 'white', padding: '10px 14px', borderRadius: '8px', border: '1px solid #fecaca' }}>
                                            <span style={{ color: '#64748b', fontWeight: '600' }}>↳ {s.label}</span>
                                            <strong style={{ color: s.color, fontSize: '0.95rem' }}>₹{s.amount.toLocaleString()}</strong>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* --- FULL SCREEN MODAL VIEWER --- */}
            {activeModal && (
                <div className="ui-modal-overlay" onClick={() => setActiveModal(null)}>
                    <div className="ui-modal large-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-top">
                            <h3>{modalView.title}</h3>
                            <button className="close-btn" onClick={() => setActiveModal(null)}><X size={24}/></button>
                        </div>
                        <div className="modal-search">
                            <Search size={18} color="#64748b" />
                            <input type="text" placeholder="Search isolated records..." value={modalSearch} onChange={e => setModalSearch(e.target.value)} />
                            <div className="modal-count">{modalView.data.length} Records</div>
                        </div>
                        <div className="modal-body hide-scroll">
                            {modalView.data.length === 0 ? (
                                <div className="empty-ledger">No isolated data found for this metric.</div>
                            ) : modalView.data.map((tx, i) => (
                                <div key={i} className="ledger-row" style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px 20px', display: 'grid', gridTemplateColumns: '1fr 2fr 1.5fr 1fr', gap: '16px', alignItems: 'center' }}>
                                    <div className="l-col">
                                        <strong>{new Date(tx.date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</strong>
                                        <span>{new Date(tx.date).toLocaleTimeString('en-IN', { timeStyle: 'short' })}</span>
                                    </div>
                                    <div className="l-col">
                                        <strong>{tx.entities}</strong>
                                        <span>Enquiry {tx.ref}</span>
                                    </div>
                                    <div className="l-col">
                                        <span className="type-badge" style={{ color: tx.color, borderColor: tx.color, background: '#fafafa' }}>{tx.type}</span>
                                    </div>
                                    <div className="l-col text-right">
                                        <strong style={{ color: tx.color, fontSize: '1.2rem', fontWeight: '900' }}>₹{tx.displayAmount.toLocaleString()}</strong>
                                        <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px', display: 'block', fontWeight: '700', textTransform: 'uppercase' }}>{tx.displayLabel}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <style jsx>{`
                .treasury-container { padding: 10px; max-width: 1300px; margin: 0 auto; }
                
                /* FILTER BAR */
                .filter-bar { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 16px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
                .search-group { display: flex; align-items: center; gap: 10px; background: #f8fafc; padding: 10px 16px; border-radius: 8px; border: 1px solid #e2e8f0; flex: 1; min-width: 300px; }
                .search-group input { border: none; background: transparent; outline: none; width: 100%; font-size: 0.95rem; color: #0f172a; }
                .date-group { display: flex; align-items: center; gap: 12px; }
                .date-group select { padding: 10px 16px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; font-weight: 600; color: #334155; outline: none; cursor: pointer; }
                .custom-dates { display: flex; align-items: center; gap: 8px; }
                .custom-dates input { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.85rem; outline: none; }
                .custom-dates span { font-size: 0.8rem; color: #64748b; font-weight: 600; }
                .refresh-btn { display: flex; align-items: center; gap: 6px; background: #0f172a; color: white; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.85rem; transition: 0.2s; }
                .refresh-btn:hover { background: #1e293b; }

                /* METRIC BOXES */
                .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; margin-bottom: 32px; }
                .ui-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; cursor: pointer; transition: all 0.2s ease; position: relative; }
                .ui-box:hover { transform: translateY(-4px); box-shadow: 0 10px 20px rgba(0,0,0,0.06); }
                .ui-box.primary { background: #eff6ff; border-color: #bfdbfe; }
                .ui-box.success { background: #f0fdf4; border-color: #bbf7d0; }
                .ui-box.warning { background: #fff7ed; border-color: #fed7aa; }
                .ui-box.danger { background: #fef2f2; border-color: #fca5a5; }
                
                .ui-lbl { display: flex; align-items: center; gap: 8px; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
                .hover-arrow { margin-left: auto; opacity: 0; transition: 0.2s; transform: translate(-5px, 5px); }
                .ui-box:hover .hover-arrow { opacity: 1; transform: translate(0, 0); }
                .ui-box h3 { margin: 0 0 8px 0; font-size: 2rem; font-weight: 900; color: #0f172a; letter-spacing: -0.5px; }
                .ui-box p { margin: 0; font-size: 0.8rem; color: #64748b; line-height: 1.4; }
                
                .text-blue { color: #2563eb; } .text-green { color: #16a34a; } .text-orange { color: #ea580c; } .text-red { color: #dc2626; } .text-slate { color: #475569; }

                /* LEDGER TABLE */
                .ledger-wrapper { background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
                .ledger-header { background: #f8fafc; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; }
                .ledger-header h4 { margin: 0; font-size: 1.1rem; color: #0f172a; font-weight: 700; }
                .ledger-header span { font-size: 0.85rem; font-weight: 700; color: #64748b; background: #e2e8f0; padding: 4px 12px; border-radius: 20px; }
                
                .ledger-list { padding: 20px; display: flex; flex-direction: column; gap: 12px; background: #fcfcfc; max-height: 700px; overflow-y: auto; }
                .ledger-row { display: grid; grid-template-columns: 1fr 2fr 1.5fr 1fr; gap: 16px; transition: 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.01); background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px 20px; }
                .ledger-row:hover { border-color: #cbd5e1; transform: translateY(-1px); box-shadow: 0 4px 6px rgba(0,0,0,0.03); }
                
                .l-col { display: flex; flex-direction: column; gap: 4px; }
                .l-col strong { font-size: 0.95rem; color: #0f172a; font-weight: 700; }
                .l-col span { font-size: 0.8rem; color: #64748b; }
                .text-right { text-align: right; }
                
                .type-badge { display: inline-block; width: fit-content; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; border-width: 1px; border-style: dashed; }
                .empty-ledger { padding: 40px; text-align: center; color: #94a3b8; font-size: 0.95rem; font-style: italic; width: 100%; }

                /* MODAL STYLES */
                .ui-modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s ease; }
                .large-modal { width: 100%; max-width: 1000px; height: 90vh; background: #f8fafc; border-radius: 16px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); }
                .modal-top { padding: 20px 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: white; }
                .modal-top h3 { margin: 0; font-size: 1.25rem; font-weight: 700; color: #0f172a; }
                .close-btn { background: #f1f5f9; border: none; color: #475569; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
                .close-btn:hover { background: #fee2e2; color: #ef4444; transform: rotate(90deg); }
                
                .modal-search { padding: 16px 24px; background: white; border-bottom: 1px solid #e2e8f0; display: flex; gap: 12px; align-items: center; }
                .modal-search input { border: none; outline: none; width: 100%; font-size: 0.95rem; color: #0f172a; }
                .modal-count { font-size: 0.75rem; font-weight: 700; color: #64748b; background: #f1f5f9; padding: 4px 10px; border-radius: 20px; white-space: nowrap; }
                
                .modal-body { flex: 1; padding: 24px; display: flex; flex-direction: column; gap: 12px; }

                /* UTILS */
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                
                .hide-scroll::-webkit-scrollbar { display: none; }
                .hide-scroll { -ms-overflow-style: none; scrollbar-width: none; }

                @media (max-width: 1024px) {
                    .ledger-row { grid-template-columns: 1fr 1fr; gap: 12px; }
                    .l-col.text-right { text-align: left; }
                }
                @media (max-width: 768px) {
                    .filter-bar { flex-direction: column; align-items: stretch; }
                    .search-group { min-width: 100%; }
                    .date-group { flex-wrap: wrap; }
                    .ledger-row { grid-template-columns: 1fr; }
                    .large-modal { height: 100vh; border-radius: 0; }
                }
            `}</style>
        </div>
    );
}
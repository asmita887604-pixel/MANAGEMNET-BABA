import { useState } from 'react';
import { Calculator, IndianRupee, PieChart, TrendingUp, Info, Wallet, Receipt, ArrowRight, AlertTriangle, UserX, Building, ChevronDown } from 'lucide-react';

export default function EarningsCalculator() {
    const [activeTab, setActiveTab] = useState('earnings');
    
    // --- EARNINGS STATE ---
    const [basePriceInput, setBasePriceInput] = useState('');
    
    // --- NEW: STRICT POLICY CANCELLATION STATES ---
    const [cancelGrossPrice, setCancelGrossPrice] = useState('');
    const [cancelTimeBracket, setCancelTimeBracket] = useState('');

    // ==========================================
    // 1. ORIGINAL EARNINGS MATH (100% PRESERVED)
    // ==========================================
    const calculateFinances = () => {
        const base = parseFloat(basePriceInput) || 0;
        const gst = Math.round(base * 0.18);
        const total = base + gst;
        const platformFee = Math.round(base * 0.10);
        const netEarnings = base - platformFee;
        const advance = Math.round(total * 0.30);
        const balance = total - advance;
        let vendorAdvanceShare = advance - gst - platformFee;
        if (vendorAdvanceShare < 0) vendorAdvanceShare = 0;

        return { base, gst, total, platformFee, netEarnings, advance, balance, vendorAdvanceShare };
    };
    const fin = calculateFinances();

    // ==========================================
    // 2. STRICT POLICY CANCELLATION MATH 
    // ==========================================
    const calcCancel = () => {
        const totalAmount = parseFloat(cancelGrossPrice) || 0; // Gross 118% Input
        const bracket = cancelTimeBracket;
        
        // Gateway Core Extraction
        const basePrice = Math.round(totalAmount / 1.18);
        const gst = totalAmount - basePrice;
        const advance = Math.round(totalAmount * 0.30);
        const platformFee = Math.round(basePrice * 0.10);
        
        let vendorAdvanceShare = advance - gst - platformFee;
        if (vendorAdvanceShare < 0) vendorAdvanceShare = 0;

        let custRefund = 0, custPenalty = 0, vendorPenalty = 0, vendorComp = 0;
        let policyText = "";

        if (totalAmount > 0 && bracket) {
            
            // --- CUSTOMER CANCEL LOGIC (Matches customer-gateway.js) ---
            if (activeTab === 'cancel_customer') {
                if (bracket === 'C_7_PLUS') {
                    custRefund = Math.round(basePrice * 0.15);
                    policyText = "7+ Days: Customer gets 15% of Base Price as refund.";
                } else if (bracket === 'C_3_TO_7') {
                    custRefund = Math.round(basePrice * 0.10);
                    policyText = "3 to 7 Days: Customer gets 10% of Base Price as refund.";
                } else if (bracket === 'C_LT_48') {
                    custRefund = 0;
                    policyText = "Less than 48 Hours: No refund. 100% advance forfeited.";
                }

                // Safety Gateway Math: Refund cannot eat into platform fee
                if (custRefund > (advance - platformFee)) {
                    custRefund = advance - platformFee;
                }

                custPenalty = advance - custRefund;
                vendorComp = advance - platformFee - custRefund;
                if (vendorComp < 0) vendorComp = 0;
            }

            // --- VENDOR CANCEL LOGIC (Matches vendor-gateway.js) ---
            if (activeTab === 'cancel_vendor') {
                let penaltyMultiplier = 0;
                
                if (bracket === 'V_GT_7') {
                    penaltyMultiplier = 0.50;
                    policyText = "> 7 Days: 50% penalty on your advance share.";
                } else if (bracket === 'V_3_TO_7') {
                    penaltyMultiplier = 1.00;
                    policyText = "3 to 7 Days: 100% penalty on your advance share.";
                } else if (bracket === 'V_LT_48') {
                    penaltyMultiplier = 2.00;
                    policyText = "Less than 48 Hours: 200% penalty on your advance share.";
                } else if (bracket === 'V_NO_SHOW') {
                    penaltyMultiplier = 3.00;
                    policyText = "Event Day / No Show: 300% penalty on your advance share.";
                }

                vendorPenalty = Math.round(vendorAdvanceShare * penaltyMultiplier);
                
                // Strict 5000 Cap from PDF Policy
                if (vendorPenalty > 5000) {
                    vendorPenalty = 5000;
                    policyText += " (Penalty capped at maximum ₹5,000).";
                }
            }
        }
        return { totalAmount, advance, vendorAdvanceShare, custRefund, custPenalty, vendorComp, vendorPenalty, policyText };
    };
    const cFin = calcCancel();

    // Reset dropdown when switching tabs
    const switchTab = (tab) => {
        setActiveTab(tab);
        setCancelTimeBracket('');
    };

    return (
        <div className="profile-container">
            
            {/* --- TAB NAVIGATION --- */}
            <div className="calc-tabs">
                <button className={activeTab === 'earnings' ? 'active' : ''} onClick={() => switchTab('earnings')}>
                    <TrendingUp size={16} /> Net Earnings
                </button>
                <button className={activeTab === 'cancel_customer' ? 'active' : ''} onClick={() => switchTab('cancel_customer')}>
                    <UserX size={16} /> Customer Cancel
                </button>
                <button className={activeTab === 'cancel_vendor' ? 'active' : ''} onClick={() => switchTab('cancel_vendor')}>
                    <Building size={16} /> Vendor Cancel
                </button>
            </div>

            {/* ========================================================================= */}
            {/* TAB 1: ORIGINAL EARNINGS CALCULATOR (PRESERVED)                           */}
            {/* ========================================================================= */}
            {activeTab === 'earnings' && (
                <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    
                    <div className="card">
                        <div className="card-header">
                            <Calculator className="icon" size={20} />
                            <h3>Pricing Simulator</h3>
                        </div>
                        <p className="helper">Enter your desired base price (excluding GST) to see exactly how payments are split.</p>
                        
                        <div className="grid-2" style={{ marginTop: '20px' }}>
                            <div className="field">
                                <label>Base Service Price (₹)</label>
                                <div className="input-icon-wrap">
                                    <IndianRupee size={16} className="input-icon" />
                                    <input 
                                        type="number" 
                                        placeholder="e.g. 50000"
                                        value={basePriceInput}
                                        onChange={(e) => setBasePriceInput(e.target.value)}
                                        min="0"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <div className="card-header text-blue-600">
                            <Receipt className="icon" size={20} style={{ color: '#2563eb' }} />
                            <h3 style={{ color: '#1e40af' }}>What the Customer Sees</h3>
                        </div>

                        <div className="breakdown-wrapper">
                            <div className="breakdown-box">
                                <div className="b-row">
                                    <span className="b-lbl">Base Price</span>
                                    <span className="b-val font-semibold">₹{fin.base.toLocaleString()}</span>
                                </div>
                                <div className="b-row text-orange-600">
                                    <span className="b-lbl flex-align"><Info size={14}/> 18% Govt. GST (Added automatically)</span>
                                    <span className="b-val">+ ₹{fin.gst.toLocaleString()}</span>
                                </div>
                                <div className="b-divider"></div>
                                <div className="b-row total-customer">
                                    <span className="b-lbl">Total Booking Value</span>
                                    <span className="b-val">₹{fin.total.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid-2">
                        <div className="card">
                            <div className="card-header text-orange-600">
                                <Wallet className="icon" size={20} style={{ color: '#ea580c' }}/>
                                <h3 style={{ color: '#9a3412' }}>30% Advance Distribution</h3>
                            </div>
                            <p className="text-xs text-gray-500 mb-4 mt-[-10px]">The customer pays 30% online to confirm. GST and Platform fees are settled from this.</p>
                            
                            <div className="breakdown-box bg-orange-50">
                                <div className="b-row">
                                    <span className="b-lbl font-semibold">30% Online Advance</span>
                                    <span className="b-val font-bold">₹{fin.advance.toLocaleString()}</span>
                                </div>
                                <div className="b-divider border-orange-200"></div>
                                <div className="b-row text-gray-600">
                                    <span className="b-lbl">- 18% GST (Sent to Govt.)</span>
                                    <span className="b-val text-red-500">- ₹{fin.gst.toLocaleString()}</span>
                                </div>
                                <div className="b-row text-gray-600">
                                    <span className="b-lbl">- 10% Platform Fee</span>
                                    <span className="b-val text-red-500">- ₹{fin.platformFee.toLocaleString()}</span>
                                </div>
                                <div className="b-divider border-orange-200"></div>
                                <div className="b-row final-advance">
                                    <span className="b-lbl flex-align">Your Advance Payout <ArrowRight size={16}/></span>
                                    <span className="b-val text-green-700">₹{fin.vendorAdvanceShare.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        <div className="card">
                            <div className="card-header text-green-700">
                                <TrendingUp className="icon" size={20} style={{ color: '#16a34a' }}/>
                                <h3 style={{ color: '#166534' }}>70% Balance Collection</h3>
                            </div>
                            <p className="text-xs text-gray-500 mb-4 mt-[-10px]">Because all fees are settled from the advance, you keep 100% of the balance.</p>
                            
                            <div className="breakdown-box bg-green-50" style={{ height: 'calc(100% - 64px)' }}>
                                <div className="b-row pt-4">
                                    <span className="b-lbl font-semibold">70% Remaining Balance</span>
                                    <span className="b-val font-bold text-lg">₹{fin.balance.toLocaleString()}</span>
                                </div>
                                <div className="b-divider border-green-200 mt-4 mb-4"></div>
                                <div className="b-row text-gray-600 text-sm">
                                    No further deductions. You collect this amount fully at the venue (or if the customer pays online, you claim the full amount).
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="card final-net-card">
                        <div className="flex-between">
                            <div>
                                <h3 className="net-title">Total Net Earnings</h3>
                                <p className="net-sub">Advance Payout (₹{fin.vendorAdvanceShare.toLocaleString()}) + Final Balance (₹{fin.balance.toLocaleString()})</p>
                            </div>
                            <div className="net-amount">
                                ₹{fin.netEarnings.toLocaleString()}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================================= */}
            {/* TAB 2: CUSTOMER CANCEL UI                                                 */}
            {/* ========================================================================= */}
            {activeTab === 'cancel_customer' && (
                <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="card">
                        <div className="card-header">
                            <UserX className="icon" size={20} />
                            <h3>Customer Cancellation Simulator</h3>
                        </div>
                        <p className="helper">See how much a customer is refunded and how much compensation you receive if they cancel.</p>
                        
                        <div className="grid-2" style={{ marginTop: '20px' }}>
                            <div className="field">
                                <label>Final Package Amount (Gross Inc. 18% GST)</label>
                                <div className="input-icon-wrap">
                                    <IndianRupee size={16} className="input-icon" />
                                    <input type="number" placeholder="e.g. 59000" value={cancelGrossPrice} onChange={(e) => setCancelGrossPrice(e.target.value)} />
                                </div>
                            </div>
                            <div className="field">
                                <label>When did they cancel?</label>
                                <div className="input-icon-wrap select-wrap">
                                    <select value={cancelTimeBracket} onChange={(e) => setCancelTimeBracket(e.target.value)}>
                                        <option value="" disabled>-- Select Time Bracket --</option>
                                        <option value="C_7_PLUS">7+ Days before Event</option>
                                        <option value="C_3_TO_7">3 to 7 Days before Event</option>
                                        <option value="C_LT_48">Less than 48 Hours before Event</option>
                                    </select>
                                    <ChevronDown size={16} className="dropdown-icon" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {cancelGrossPrice && cancelTimeBracket && (
                        <div className="card breakdown-box" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                            <h4 className="flex-align mb-4" style={{ margin: '0 0 16px 0', fontSize: '1.05rem', color: '#0f172a' }}><Info size={18}/> Cancellation Settlement</h4>
                            
                            <div className="split-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                                <div style={{ background: 'white', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b' }}>Gross Booking Value</span>
                                    <strong style={{ fontSize: '1.1rem', color: '#0f172a' }}>₹{cFin.totalAmount.toLocaleString()}</strong>
                                </div>
                                <div style={{ background: 'white', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b' }}>Advance Paid (30%)</span>
                                    <strong style={{ fontSize: '1.1rem', color: '#0f172a' }}>₹{cFin.advance.toLocaleString()}</strong>
                                </div>
                            </div>

                            <div className="split-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                                <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#16a34a', fontWeight: '600' }}>Customer Gets Refunded</span>
                                    <strong style={{ fontSize: '1.3rem', color: '#16a34a' }}>₹{cFin.custRefund.toLocaleString()}</strong>
                                </div>
                                <div style={{ background: '#fff7ed', padding: '12px', borderRadius: '8px', border: '1px solid #fed7aa' }}>
                                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#ea580c', fontWeight: '600' }}>Platform + Taxes Kept</span>
                                    <strong style={{ fontSize: '1.3rem', color: '#ea580c' }}>₹{(cFin.custPenalty - cFin.vendorComp).toLocaleString()}</strong>
                                </div>
                            </div>

                            <div className="final-net-card mt-4" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#16a34a !important', borderColor: '#15803d !important', padding: '20px', borderRadius: '12px' }}>
                                <span style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: 'white' }}>Your Payout (Compensation)</span>
                                <strong style={{ margin: 0, fontSize: '1.5rem', color: 'white', fontWeight: '900' }}>₹{cFin.vendorComp.toLocaleString()}</strong>
                            </div>

                            <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '16px', textAlign: 'center', fontWeight: '500', background: 'white', padding: '10px', borderRadius: '6px' }}>
                                {cFin.policyText}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* ========================================================================= */}
            {/* TAB 3: VENDOR CANCEL UI                                                   */}
            {/* ========================================================================= */}
            {activeTab === 'cancel_vendor' && (
                <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="card">
                        <div className="card-header">
                            <Building className="icon" size={20} />
                            <h3>Vendor Cancellation Simulator</h3>
                        </div>
                        <p className="helper">See your exact financial liability if YOU cancel a confirmed booking.</p>
                        
                        <div className="grid-2" style={{ marginTop: '20px' }}>
                            <div className="field">
                                <label>Final Package Amount (Gross Inc. 18% GST)</label>
                                <div className="input-icon-wrap">
                                    <IndianRupee size={16} className="input-icon" />
                                    <input type="number" placeholder="e.g. 59000" value={cancelGrossPrice} onChange={(e) => setCancelGrossPrice(e.target.value)} />
                                </div>
                            </div>
                            <div className="field">
                                <label>When did you cancel?</label>
                                <div className="input-icon-wrap select-wrap">
                                    <select value={cancelTimeBracket} onChange={(e) => setCancelTimeBracket(e.target.value)}>
                                        <option value="" disabled>-- Select Time Bracket --</option>
                                        <option value="V_GT_7">More than 7 Days before Event</option>
                                        <option value="V_3_TO_7">3 to 7 Days before Event</option>
                                        <option value="V_LT_48">Less than 48 Hours before Event</option>
                                        <option value="V_NO_SHOW">Event Day / No Show</option>
                                    </select>
                                    <ChevronDown size={16} className="dropdown-icon" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {cancelGrossPrice && cancelTimeBracket && (
                        <div className="card breakdown-box" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                            <h4 className="flex-align mb-4" style={{ margin: '0 0 16px 0', fontSize: '1.05rem', color: '#dc2626' }}><AlertTriangle size={18} color="#dc2626"/> Liability Breakdown</h4>
                            
                            <div className="split-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                                <div style={{ background: 'white', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b' }}>Gross Booking Value</span>
                                    <strong style={{ fontSize: '1.1rem', color: '#0f172a' }}>₹{cFin.totalAmount.toLocaleString()}</strong>
                                </div>
                                <div style={{ background: 'white', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b' }}>Your Original Advance</span>
                                    <strong style={{ fontSize: '1.1rem', color: '#0f172a' }}>₹{cFin.vendorAdvanceShare.toLocaleString()}</strong>
                                </div>
                            </div>

                            <div className="split-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                <div style={{ background: 'white', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', fontWeight: '600' }}>Return Claimed Advance</span>
                                    <strong style={{ fontSize: '1.3rem', color: '#0f172a' }}>₹{cFin.vendorAdvanceShare.toLocaleString()}</strong>
                                </div>
                                <div style={{ background: '#fef2f2', padding: '12px', borderRadius: '8px', border: '1px solid #fecaca' }}>
                                    <span style={{ display: 'block', fontSize: '0.85rem', color: '#dc2626', fontWeight: '600' }}>Added Penalty Limit</span>
                                    <strong style={{ fontSize: '1.3rem', color: '#dc2626' }}>+ ₹{cFin.vendorPenalty.toLocaleString()}</strong>
                                </div>
                            </div>

                            <div className="final-net-card mt-4" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#dc2626 !important', borderColor: '#b91c1c !important', padding: '20px', borderRadius: '12px', marginTop: '16px' }}>
                                <span style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: 'white', textTransform: 'uppercase' }}>Total Debit Liability</span>
                                <strong style={{ margin: 0, fontSize: '1.6rem', color: 'white', fontWeight: '900' }}>₹{(cFin.vendorAdvanceShare + cFin.vendorPenalty).toLocaleString()}</strong>
                            </div>

                            <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '16px', textAlign: 'center', fontWeight: '500', background: 'white', padding: '10px', borderRadius: '6px' }}>
                                {cFin.policyText}
                            </p>
                        </div>
                    )}
                </div>
            )}

            <style jsx>{`
                /* --- TAB CSS --- */
                .calc-tabs { display: flex; gap: 10px; margin-bottom: 24px; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; overflow-x: auto; }
                .calc-tabs button { display: flex; align-items: center; gap: 8px; background: none; border: none; font-size: 0.95rem; font-weight: 600; color: #64748b; cursor: pointer; padding: 10px 16px; border-radius: 8px; transition: all 0.2s; white-space: nowrap; }
                .calc-tabs button:hover { background: #f1f5f9; color: #0f172a; }
                .calc-tabs button.active { background: #0f172a; color: white; }
                .fade-in { animation: fadeIn 0.3s ease-in-out; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

                /* ISOLATION & FORM STYLES */
                .profile-container, .profile-container * { box-sizing: border-box !important; }
                .profile-container { display: flex; flex-direction: column; gap: 20px; }

                .card { background: #ffffff !important; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0 !important; box-shadow: none; display: flex; flex-direction: column; }
                .card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 1px solid #f1f5f9 !important; }
                .card-header :global(.icon) { color: #d0300f !important; }
                .card-header h3 { margin: 0; font-size: 1.1rem; color: #0f172a !important; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
                .helper { color: #64748b !important; font-size: 0.9rem; margin-top: -10px; margin-bottom: 15px; }

                .grid-2 { display: grid; grid-template-columns: 1fr; gap: 16px; }
                @media(min-width: 768px) { .grid-2 { grid-template-columns: 1fr 1fr; } }
                
                .field { display: flex; flex-direction: column; gap: 6px; width: 100%; }
                .field label { font-size: 0.85rem; color: #64748b !important; font-weight: 600; }
                
                input, select { width: 100%; height: 42px !important; padding: 0 12px !important; border: 1px solid #cbd5e1 !important; border-radius: 8px !important; font-size: 0.95rem !important; outline: none; background-color: #ffffff !important; color: #0f172a !important; transition: border-color 0.2s; box-shadow: none !important; appearance: none; }
                input:focus, select:focus { border-color: #d0300f !important; box-shadow: 0 0 0 2px rgba(208, 48, 15, 0.1) !important; }
                
                input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
                input[type=number] { -moz-appearance: textfield; }

                .input-icon-wrap { position: relative !important; display: flex; align-items: center; width: 100%; }
                .input-icon-wrap :global(.input-icon) { position: absolute !important; left: 12px !important; top: 50% !important; transform: translateY(-50%) !important; color: #94a3b8 !important; z-index: 10 !important; pointer-events: none; }
                .input-icon-wrap input { padding-left: 40px !important; font-weight: 700; font-size: 1.1rem !important; }
                
                .select-wrap :global(.dropdown-icon) { position: absolute !important; right: 12px !important; top: 50% !important; transform: translateY(-50%) !important; color: #64748b !important; z-index: 10 !important; pointer-events: none; }
                .select-wrap select { font-weight: 600; cursor: pointer; }

                /* BREAKDOWN BOXES */
                .breakdown-wrapper { width: 100%; }
                .breakdown-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px 20px; }
                .bg-orange-50 { background: #fff7ed; border-color: #ffedd5; }
                .bg-green-50 { background: #f0fdf4; border-color: #dcfce7; }
                
                .text-xs { font-size: 0.75rem; }
                .text-sm { font-size: 0.875rem; }
                .text-lg { font-size: 1.125rem; }
                .text-gray-500 { color: #64748b; }
                .text-gray-600 { color: #475569; }
                .text-red-500 { color: #ef4444; }
                .text-green-700 { color: #15803d; }
                .mb-4 { margin-bottom: 16px; }
                .mt-4 { margin-top: 16px; }
                .pt-4 { padding-top: 16px; }

                .b-row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 0.95rem; color: #475569; }
                .b-divider { height: 1px; border-top: 1px dashed #cbd5e1; margin: 10px 0; }
                .border-orange-200 { border-color: #fed7aa; }
                .border-green-200 { border-color: #bbf7d0; }
                
                .font-semibold { font-weight: 600; color: #0f172a; }
                .font-bold { font-weight: 700; color: #0f172a; }
                .flex-align { display: flex; align-items: center; gap: 6px; }
                
                .total-customer { font-size: 1.15rem; font-weight: 700; color: #0f172a; padding-top: 4px; }
                .final-advance { font-size: 1.05rem; font-weight: 700; color: #0f172a; padding-top: 4px; }
                
                .final-net-card { background: #0f172a !important; border-color: #0f172a !important; color: white !important; }
                .flex-between { display: flex; justify-content: space-between; align-items: center; }
                .net-title { margin: 0; font-size: 1.2rem; font-weight: 700; color: white; text-transform: uppercase; letter-spacing: 1px; }
                .net-sub { margin: 4px 0 0 0; font-size: 0.85rem; color: #94a3b8; }
                .net-amount { font-size: 2rem; font-weight: 900; color: #22c55e; }
                
                @media(max-width: 768px) {
                    .flex-between { flex-direction: column; align-items: flex-start; gap: 16px; }
                }
            `}</style>
        </div>
    );
}
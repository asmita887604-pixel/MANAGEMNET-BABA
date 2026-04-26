import Head from 'next/head';
import Link from 'next/link';
import { RefreshCcw, AlertTriangle, Wallet, Clock, ShieldAlert, CreditCard } from 'lucide-react';

export default function CancellationPolicyPage() {
    return (
        <div className="page-wrapper">
            <Head>
                <title>Cancellation & Refund Policy | Management Baba</title>
                <meta name="description" content="Understand the transparent cancellation rules and refund calculations for customers and vendors." />
            </Head>

            <main>
                {/* --- HERO SECTION --- */}
                <section className="about-hero">
                    <div className="container">
                        <span className="hero-subtitle">Fair & Transparent</span>
                        <h1 className="hero-title">Cancellation & Refund Policy</h1>
                        <p className="hero-text">
                            We enforce strict, time-based cancellation rules to protect both our customers' special days and our vendors' business commitments.
                        </p>
                    </div>
                </section>

                {/* --- POLICY SUMMARY (Core Values UI format) --- */}
                <section className="content-section" style={{ paddingBottom: '40px' }}>
                    <div className="container">
                        <div className="values-grid">
                            <div className="value-item">
                                <div className="value-icon"><Wallet size={28} /></div>
                                <h3 className="value-title">Instant Wallet Refunds</h3>
                                <p className="value-desc">All eligible customer refunds and vendor penalty compensations are credited instantly to your Management Baba Wallet.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><Clock size={28} /></div>
                                <h3 className="value-title">Time-Based Logic</h3>
                                <p className="value-desc">Refunds and penalties are strictly calculated based on the exact hours remaining until the scheduled event date.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><ShieldAlert size={28} /></div>
                                <h3 className="value-title">No-Show Protection</h3>
                                <p className="value-desc">Vendors who cancel last-minute or fail to show up are heavily penalized to financially compensate the customer.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="container"><div className="divider"></div></div>

                {/* --- DETAILED POLICY TEXT --- */}
                <section className="content-section">
                    <div className="container readable-container">
                        
                        <div className="policy-block">
                            <h2 className="section-title">1. Standard Booking Terms</h2>
                            <p className="about-text">
                                To confirm any booking on Management Baba, the customer must pay a <strong>30% Advance Payment</strong> of the total event value (inclusive of 18% GST). 
                            </p>
                            <ul className="policy-list">
                                <li>The 18% GST and 10% Platform Fee are strictly <strong>non-refundable</strong> under any customer-initiated cancellation.</li>
                                <li>Cancellations can only be processed through the official Management Baba dashboard. Verbal cancellations will not be recognized.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title" style={{ color: '#16a34a' }}>2. Customer Cancellation Policy</h2>
                            <p className="about-text">
                                If a customer chooses to cancel a confirmed booking, the refund of the 30% advance is calculated based on the time remaining until the first event date:
                            </p>
                            <ul className="policy-list">
                                <li><strong>7+ Days Before Event (168+ Hours):</strong> <br/>Customer receives a refund of <strong>15% of the Base Package Price</strong> (excluding GST). The remaining advance compensates the vendor for blocked dates.</li>
                                <li><strong>3 to 7 Days Before Event (48 - 168 Hours):</strong> <br/>Customer receives a refund of <strong>10% of the Base Package Price</strong>.</li>
                                <li><strong>Less than 48 Hours Before Event:</strong> <br/>Strictly <strong>0% Refund</strong>. The vendor retains their full share of the advance payment to cover immediate losses.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title" style={{ color: '#dc2626' }}>3. Vendor Cancellation (Breach of Agreement)</h2>
                            <p className="about-text">
                                Vendors are strictly prohibited from cancelling confirmed bookings. If a vendor initiates a cancellation, they are subjected to a severe <strong>Cancellation Penalty</strong> (capped at ₹5,000) which is deducted from their platform wallet.
                            </p>
                            <ul className="policy-list">
                                <li><strong>More than 7 Days Prior:</strong> Vendor pays a penalty equal to <strong>50%</strong> of their advance share.</li>
                                <li><strong>3 to 7 Days Prior:</strong> Vendor pays a penalty equal to <strong>100%</strong> of their advance share.</li>
                                <li><strong>Less than 48 Hours Prior:</strong> Vendor pays a penalty equal to <strong>200%</strong> of their advance share.</li>
                                <li><strong>Event Day / No-Show:</strong> Vendor pays a maximum penalty equal to <strong>300%</strong> of their advance share.</li>
                                <li><strong>Customer Compensation:</strong> In the event of a vendor cancellation, the customer receives a <strong>100% Refund</strong> of their advance payment, <em>plus</em> the penalty amount collected from the vendor is credited to the customer's wallet as compensation.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">4. Wallet & Withdrawals</h2>
                            <p className="about-text">
                                How refunds and penalties are processed financially:
                            </p>
                            <ul className="policy-list">
                                <li><strong>Customers:</strong> Refunds and compensations are instantly credited to the Customer Wallet. These funds can be used seamlessly to book another vendor on the platform.</li>
                                <li><strong>Vendors:</strong> Penalties are automatically deducted from the Vendor's Wallet. If the wallet balance is insufficient, the account will go into a negative balance (debt). All future claims and payouts will be automatically routed to clear this debt before funds can be withdrawn to a bank account.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">5. Force Majeure & Disputes</h2>
                            <p className="about-text">
                                In the event of natural disasters, government lockdowns, or extreme unforeseen circumstances, standard cancellation policies may be paused. Management Baba reserves the right to act as the final arbitrator in any dispute regarding venue verification, cancellations, and refunds.
                            </p>
                        </div>

                    </div>
                </section>
            </main>

            <style jsx>{`
                .page-wrapper { background: #ffffff; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; }
                .container { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
                .readable-container { max-width: 700px; margin: 0 auto; }
                .divider { height: 1px; background: #f1f5f9; margin: 0; }

                /* HERO SECTION */
                .about-hero { padding: 100px 0 60px 0; background: #f8fafc; border-bottom: 1px solid #f1f5f9; text-align: center; }
                .hero-subtitle { display: block; color: #d0300f; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; font-size: 0.95rem; margin-bottom: 12px; }
                .hero-title { font-size: 3rem; font-weight: 700; color: #0f172a; margin: 0 0 24px 0; letter-spacing: -1px; line-height: 1.1; }
                .hero-text { font-size: 1.25rem; color: #475569; max-width: 700px; margin: 0 auto; line-height: 1.6; }

                /* CONTENT SECTIONS */
                .content-section { padding: 80px 0; }
                .section-title { font-size: 1.8rem; font-weight: 700; color: #0f172a; margin: 0 0 16px 0; letter-spacing: -0.5px; line-height: 1.2; }
                .about-text { font-size: 1.05rem; color: #475569; line-height: 1.7; margin: 0 0 16px 0; }
                
                /* VALUES GRID (Summary) */
                .values-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px; }
                .value-item { display: flex; flex-direction: column; gap: 12px; }
                .value-icon { color: #d0300f; margin-bottom: 8px; background: #fff1f2; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; border-radius: 12px; }
                .value-title { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin: 0; }
                .value-desc { font-size: 1rem; color: #475569; line-height: 1.6; margin: 0; }

                /* POLICY TEXT FORMATTING */
                .policy-block { margin-bottom: 48px; }
                .policy-block:last-child { margin-bottom: 0; }
                .policy-list { margin: 0 0 24px 0; padding-left: 24px; color: #475569; font-size: 1.05rem; line-height: 1.7; }
                .policy-list li { margin-bottom: 10px; }
                .policy-list li strong { color: #0f172a; font-weight: 700; }

                /* RESPONSIVE SCALING */
                @media (max-width: 900px) {
                    .values-grid { grid-template-columns: 1fr; gap: 32px; }
                }

                @media (max-width: 600px) {
                    .about-hero { padding: 60px 0 40px 0; }
                    .hero-title { font-size: 2rem; }
                    .hero-text { font-size: 1rem; }
                    
                    .content-section { padding: 48px 0; }
                    .section-title { font-size: 1.4rem; margin-bottom: 12px; }
                    .about-text, .policy-list { font-size: 0.95rem; }
                    
                    .value-title { font-size: 1.1rem; }
                    .value-desc { font-size: 0.95rem; }
                }
            `}</style>
        </div>
    );
}
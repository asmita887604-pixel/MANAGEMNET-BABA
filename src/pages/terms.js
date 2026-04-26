import Head from 'next/head';
import Link from 'next/link';
import { Scale, ShieldCheck, AlertCircle, CreditCard, Briefcase, FileText } from 'lucide-react';

export default function TermsOfServicePage() {
    return (
        <div className="page-wrapper">
            <Head>
                <title>Terms and Condition | Management Baba</title>
                <meta name="description" content="Read the Terms and Condition and user agreements for Management Baba." />
            </Head>

            <main>
                {/* --- HERO SECTION --- */}
                <section className="about-hero">
                    <div className="container">
                        <span className="hero-subtitle">Legal & Compliance</span>
                        <h1 className="hero-title">Terms and Condition</h1>
                        <p className="hero-text">
                            These Terms govern your use of the Management Baba platform. By accessing or using our services, you agree to be bound by these rules.
                        </p>
                    </div>
                </section>

                {/* --- POLICY SUMMARY (Using the Core Values UI format) --- */}
                <section className="content-section" style={{ paddingBottom: '40px' }}>
                    <div className="container">
                        <div className="values-grid">
                            <div className="value-item">
                                <div className="value-icon"><Scale size={28} /></div>
                                <h3 className="value-title">Platform Role</h3>
                                <p className="value-desc">We act as a secure marketplace facilitating connections. We do not directly provide the event services.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><CreditCard size={28} /></div>
                                <h3 className="value-title">Fair Transactions</h3>
                                <p className="value-desc">All platform payments are protected. Advances lock in the dates, and Venue PINs secure the final delivery.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><ShieldCheck size={28} /></div>
                                <h3 className="value-title">Mutual Respect</h3>
                                <p className="value-desc">We enforce strict community guidelines to ensure a safe, professional environment for both customers and vendors.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="container"><div className="divider"></div></div>

                {/* --- DETAILED POLICY TEXT --- */}
                <section className="content-section">
                    <div className="container readable-container">
                        
                        <div className="policy-block">
                            <h2 className="section-title">1. Acceptance of Terms</h2>
                            <p className="about-text">
                                By registering an account as a Customer or a Vendor on Management Baba, you agree to comply with and be legally bound by these Terms and Condition. If you do not agree to these terms, you must not use our platform.
                            </p>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">2. Role of Management Baba</h2>
                            <p className="about-text">
                                Management Baba is a technology platform that connects event hosts (Customers) with event professionals (Vendors). 
                            </p>
                            <ul className="policy-list">
                                <li>We are a <strong>facilitator</strong>. We provide the marketplace, secure payment gateways, and communication tools.</li>
                                <li>We are <strong>not a party</strong> to the actual service contract formed between the Customer and the Vendor.</li>
                                <li>While we strictly verify our vendors, the ultimate responsibility for the quality and delivery of the event services lies solely with the hired Vendor.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">3. User Responsibilities</h2>
                            <p className="about-text">
                                Both Customers and Vendors must adhere to the following standards to maintain access to the platform:
                            </p>
                            <ul className="policy-list">
                                <li><strong>Customers:</strong> You agree to provide accurate event details, respect the agreed-upon payment schedules, and share the 4-Digit Venue PIN with the vendor only upon satisfactory arrival/delivery at the venue.</li>
                                <li><strong>Vendors:</strong> You agree to honor all confirmed bookings, maintain accurate availability and pricing, and never bypass the platform's payment systems to avoid platform fees. Breaches may result in immediate account suspension.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">4. Payments, Fees, and Taxes</h2>
                            <p className="about-text">
                                To ensure transparency and security, all initial transactions must be processed through the platform.
                            </p>
                            <ul className="policy-list">
                                <li><strong>Advance Payments:</strong> A 30% advance is required to lock in a booking. This includes an 18% GST and a 10% Platform Maintenance Fee.</li>
                                <li><strong>Balance Dues:</strong> Remaining balances can be paid securely online via the platform or in physical cash at the venue, depending on the mutual agreement between the customer and vendor.</li>
                                <li><strong>Bypassing:</strong> Vendors found actively trying to redirect advance payments outside the platform will be permanently banned.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">5. Cancellations & Disputes</h2>
                            <p className="about-text">
                                All cancellations are governed by our dedicated <Link href="/cancellation" style={{ color: '#d0300f', textDecoration: 'none', fontWeight: '700' }}>Cancellation & Refund Policy</Link>. In the event of a dispute regarding service quality, no-shows, or payment, Management Baba will act as a mediator. Both parties agree to abide by the final arbitration decision made by the Management Baba dispute resolution team.
                            </p>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">6. Limitation of Liability</h2>
                            <p className="about-text">
                                Management Baba shall not be held liable for any indirect, incidental, or consequential damages arising out of the use of our platform. Our maximum liability in any dispute is strictly limited to the platform fee collected for the specific booking in question.
                            </p>
                        </div>

                    </div>
                </section>
            </main>

            <style jsx>{`
                .page-wrapper { background: #ffffff; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; }
                .container { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
                .readable-container { max-width: 700px; margin: 0 auto; } /* Constrains text width for perfect readability */
                .divider { height: 1px; background: #f1f5f9; margin: 0; }

                /* HERO SECTION */
                .about-hero { padding: 100px 0 60px 0; background: #f8fafc; border-bottom: 1px solid #f1f5f9; text-align: center; }
                .hero-subtitle { display: block; color: #d0300f; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; font-size: 0.95rem; margin-bottom: 12px; }
                .hero-title { font-size: 3rem; font-weight: 700; color: #0f172a; margin: 0 0 24px 0; letter-spacing: -1px; line-height: 1.1; }
                .hero-text { font-size: 1.25rem; color: #475569; max-width: 700px; margin: 0 auto; line-height: 1.6; font-weight: 400; }

                /* CONTENT SECTIONS */
                .content-section { padding: 80px 0; }
                .section-title { font-size: 1.8rem; font-weight: 700; color: #0f172a; margin: 0 0 16px 0; letter-spacing: -0.5px; line-height: 1.2; }
                .about-text { font-size: 1.05rem; color: #475569; line-height: 1.7; margin: 0 0 16px 0; font-weight: 400; }
                
                /* VALUES GRID (Summary) */
                .values-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px; }
                .value-item { display: flex; flex-direction: column; gap: 12px; }
                .value-icon { color: #d0300f; margin-bottom: 8px; background: #fff1f2; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; border-radius: 12px; }
                .value-title { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin: 0; }
                .value-desc { font-size: 1rem; color: #475569; line-height: 1.6; margin: 0; font-weight: 400; }

                /* POLICY TEXT FORMATTING */
                .policy-block { margin-bottom: 48px; }
                .policy-block:last-child { margin-bottom: 0; }
                .policy-list { margin: 0 0 24px 0; padding-left: 24px; color: #475569; font-size: 1.05rem; line-height: 1.7; font-weight: 400; }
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
import Head from 'next/head';
import Link from 'next/link';
import { HelpCircle, User, Briefcase, CreditCard, Mail, Phone, MessageSquare } from 'lucide-react';

export default function HelpCentrePage() {
    return (
        <div className="page-wrapper">
            <Head>
                <title>Help Centre | Management Baba</title>
                <meta name="description" content="Find answers, guides, and support for using the Management Baba platform." />
            </Head>

            <main>
                {/* --- HERO SECTION --- */}
                <section className="about-hero">
                    <div className="container">
                        <span className="hero-subtitle">Support & Resources</span>
                        <h1 className="hero-title">How can we help you?</h1>
                        <p className="hero-text">
                            Find quick answers, platform guides, and dedicated support for both customers planning their events and vendors growing their business.
                        </p>
                    </div>
                </section>

                {/* --- HELP CATEGORIES (Using the Core Values UI format) --- */}
                <section className="content-section" style={{ paddingBottom: '40px' }}>
                    <div className="container">
                        <div className="values-grid">
                            <div className="value-item">
                                <div className="value-icon"><User size={28} /></div>
                                <h3 className="value-title">For Customers</h3>
                                <p className="value-desc">Learn how to search for vendors, request custom quotes, understand the Venue PIN, and manage your bookings.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><Briefcase size={28} /></div>
                                <h3 className="value-title">For Vendors</h3>
                                <p className="value-desc">Guides on setting up your portfolio, responding to enquiries, claiming advance payments, and maintaining your ledger.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><CreditCard size={28} /></div>
                                <h3 className="value-title">Payments & Billing</h3>
                                <p className="value-desc">Everything you need to know about the 30% advance, GST, platform fees, wallet refunds, and online balance settlements.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="container"><div className="divider"></div></div>

                {/* --- FAQ SECTION --- */}
                <section className="content-section">
                    <div className="container readable-container">
                        <div className="text-center" style={{ textAlign: 'center', marginBottom: '40px' }}>
                            <h2 className="section-title">Frequently Asked Questions</h2>
                        </div>

                        <div className="policy-block">
                            <h3 className="faq-question">How do I confirm a booking with a vendor?</h3>
                            <p className="about-text">
                                Once a vendor accepts your enquiry or sends you a custom quote, you can confirm the booking by paying a strict 30% advance through our secure platform gateway. This advance locks in your event dates.
                            </p>
                        </div>

                        <div className="policy-block">
                            <h3 className="faq-question">What is the 4-Digit Venue PIN?</h3>
                            <p className="about-text">
                                Upon paying the advance, you will receive a secure 4-Digit Venue PIN. You must physically verify that the vendor has arrived at your venue and delivered the requested services before sharing this PIN with them. The vendor needs this PIN to claim their payments.
                            </p>
                        </div>

                        <div className="policy-block">
                            <h3 className="faq-question">How do cancellations and refunds work?</h3>
                            <p className="about-text">
                                We operate on a strict time-based cancellation policy. Customer refunds are calculated based on the hours remaining until the event. Vendors who cancel are subjected to heavy financial penalties to compensate the customer. Read our full <Link href="/cancellation" style={{ color: '#d0300f', textDecoration: 'none', fontWeight: '700' }}>Cancellation Policy</Link> for exact details.
                            </p>
                        </div>

                        <div className="policy-block">
                            <h3 className="faq-question">How do vendors claim their payments?</h3>
                            <p className="about-text">
                                Vendors can claim their share of the advance payment directly to their bank account by submitting their UPI ID via their Booking Management dashboard. Balance payments paid online by the customer can be claimed in the exact same manner.
                            </p>
                        </div>

                        <div className="policy-block">
                            <h3 className="faq-question">What is the Platform Wallet?</h3>
                            <p className="about-text">
                                <strong>For Customers:</strong> Any refunds or vendor penalty compensations are instantly credited to your Wallet, which can be used to book other vendors. <br />
                                <strong>For Vendors:</strong> Cancellation penalties are deducted from your Wallet. If your balance goes negative, future payouts will automatically be routed to clear your platform dues.
                            </p>
                        </div>

                        <div className="container"><div className="divider" style={{ margin: '40px 0' }}></div></div>

                        {/* --- CONTACT SUPPORT --- */}
                        <div className="policy-block">
                            <h2 className="section-title">Still need help?</h2>
                            <p className="about-text">
                                Our dedicated support concierges are available to resolve disputes, answer technical questions, and help you plan your perfect event.
                            </p>
                            <div className="contact-box">
                                <div className="contact-item"><MessageSquare size={20} /> <span>Open a Support Ticket from your Dashboard</span></div>
                                <div className="contact-item"><Mail size={20} /> <span>support@managementbaba.com</span></div>
                                <div className="contact-item"><Phone size={20} /> <span>+91 9801942019 (Mon-Sat, 10AM - 7PM)</span></div>
                            </div>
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
                .hero-text { font-size: 1.25rem; color: #475569; max-width: 700px; margin: 0 auto; line-height: 1.6; font-weight: 400; }

                /* CONTENT SECTIONS */
                .content-section { padding: 80px 0; }
                .section-title { font-size: 1.8rem; font-weight: 700; color: #0f172a; margin: 0 0 16px 0; letter-spacing: -0.5px; line-height: 1.2; }
                .about-text { font-size: 1.05rem; color: #475569; line-height: 1.7; margin: 0 0 16px 0; font-weight: 400; }
                
                /* VALUES GRID (Categories) */
                .values-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px; }
                .value-item { display: flex; flex-direction: column; gap: 12px; }
                .value-icon { color: #d0300f; margin-bottom: 8px; background: #fff1f2; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; border-radius: 12px; }
                .value-title { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin: 0; }
                .value-desc { font-size: 1rem; color: #475569; line-height: 1.6; margin: 0; font-weight: 400; }

                /* FAQ & CONTACT FORMATTING */
                .policy-block { margin-bottom: 40px; }
                .policy-block:last-child { margin-bottom: 0; }
                .faq-question { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin: 0 0 8px 0; }
                
                .contact-box { display: flex; flex-direction: column; gap: 16px; margin-top: 24px; background: #f8fafc; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; }
                .contact-item { display: flex; align-items: center; gap: 12px; font-size: 1.05rem; color: #0f172a; font-weight: 600; }
                .contact-item svg { color: #d0300f; flex-shrink: 0; }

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
                    .about-text { font-size: 0.95rem; }
                    
                    .value-title { font-size: 1.1rem; }
                    .value-desc { font-size: 0.95rem; }
                    
                    .faq-question { font-size: 1.05rem; }
                    .contact-box { padding: 16px; }
                    .contact-item { font-size: 0.95rem; }
                }
            `}</style>
        </div>
    );
}
import Head from 'next/head';
import Link from 'next/link';
import { Shield, Lock, Eye, Database, Mail, UserCheck } from 'lucide-react';

export default function PrivacyPolicyPage() {
    return (
        <div className="page-wrapper">
            <Head>
                <title>Privacy Policy | Management Baba</title>
                <meta name="description" content="Learn how Management Baba collects, uses, and protects your personal data." />
            </Head>

            <main>
                {/* --- HERO SECTION --- */}
                <section className="about-hero">
                    <div className="container">
                        <span className="hero-subtitle">Legal & Compliance</span>
                        <h1 className="hero-title">Privacy Policy</h1>
                        <p className="hero-text">
                            Your trust is our top priority. This policy outlines how Management Baba collects, uses, and fiercely protects your personal information.
                        </p>
                    </div>
                </section>

                {/* --- POLICY SUMMARY (Using the Core Values UI format) --- */}
                <section className="content-section" style={{ paddingBottom: '40px' }}>
                    <div className="container">
                        <div className="values-grid">
                            <div className="value-item">
                                <div className="value-icon"><Lock size={28} /></div>
                                <h3 className="value-title">Data Security</h3>
                                <p className="value-desc">Your data is encrypted and securely stored using industry-standard protocols to prevent unauthorized access.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><Eye size={28} /></div>
                                <h3 className="value-title">Absolute Transparency</h3>
                                <p className="value-desc">We only collect what we need to provide our services. We do not secretly track or sell your personal data.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><UserCheck size={28} /></div>
                                <h3 className="value-title">Your Control</h3>
                                <p className="value-desc">You retain full rights to access, modify, or permanently delete your account data at any time.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="container"><div className="divider"></div></div>

                {/* --- DETAILED POLICY TEXT --- */}
                <section className="content-section">
                    <div className="container readable-container">
                        
                        <div className="policy-block">
                            <h2 className="section-title">1. Information We Collect</h2>
                            <p className="about-text">
                                We collect information to provide better services to all our users. The types of information we collect include:
                            </p>
                            <ul className="policy-list">
                                <li><strong>Account Details:</strong> Name, email address, phone number, and password when you register.</li>
                                <li><strong>Vendor Data:</strong> Business documents, portfolios, pricing, and operational details provided during vendor onboarding.</li>
                                <li><strong>Transaction Data:</strong> Booking histories, shortlisted vendors, and encrypted payment confirmations.</li>
                                <li><strong>Usage Data:</strong> How you interact with our platform, IP addresses, and standard browser analytics.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">2. How We Use Your Information</h2>
                            <p className="about-text">
                                The information we collect is strictly used to facilitate the connection between customers and event professionals:
                            </p>
                            <ul className="policy-list">
                                <li>To process bookings, quote requests, and facilitate direct communication.</li>
                                <li>To verify vendor authenticity and maintain the integrity of our platform.</li>
                                <li>To send important service updates, booking confirmations, and security alerts.</li>
                                <li>To improve our website UI/UX and personalize your search recommendations.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">3. Sharing Your Information</h2>
                            <p className="about-text">
                                We do not sell your personal data to third-party marketers. We only share information in the following circumstances:
                            </p>
                            <ul className="policy-list">
                                <li><strong>With Vendors:</strong> When you request a quote or book a service, we share your basic contact details with that specific vendor.</li>
                                <li><strong>Service Providers:</strong> With trusted third-party services (like payment gateways and SMS providers) required to operate our platform.</li>
                                <li><strong>Legal Requirements:</strong> If required by law, regulation, or legal process to protect the rights, property, and safety of Management Baba and our users.</li>
                            </ul>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">4. Cookies & Tracking</h2>
                            <p className="about-text">
                                Management Baba uses cookies to maintain your login session, remember your location preferences, and analyze site traffic. You can instruct your browser to refuse all cookies, however, some platform features may not function properly without them.
                            </p>
                        </div>

                        <div className="policy-block">
                            <h2 className="section-title">5. Contact Us</h2>
                            <p className="about-text">
                                If you have any questions, concerns, or requests regarding this Privacy Policy or your data, please contact our Data Protection team.
                            </p>
                            <div className="contact-box">
                                <span className="contact-item"><Mail size={18} /> privacy@managementbaba.com</span>
                                <span className="contact-item"><Shield size={18} /> Data Protection Officer, New Delhi, India</span>
                            </div>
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

                .contact-box { display: flex; flex-direction: column; gap: 12px; margin-top: 20px; background: #f8fafc; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; }
                .contact-item { display: flex; align-items: center; gap: 10px; font-size: 1rem; color: #0f172a; font-weight: 600; }
                .contact-item svg { color: #d0300f; }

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
                    
                    .contact-box { padding: 16px; }
                    .contact-item { font-size: 0.9rem; }
                }
            `}</style>
        </div>
    );
}
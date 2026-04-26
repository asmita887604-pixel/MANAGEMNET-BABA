import Head from 'next/head';
import Link from 'next/link';
import { Users, ShieldCheck, Heart, TrendingUp, Target, Award } from 'lucide-react';

export default function AboutPage() {
    return (
        <div className="page-wrapper">
            <Head>
                <title>About Us | Management Baba</title>
                <meta name="description" content="Learn more about India's premium wedding and event planning platform." />
            </Head>

            <main>
                {/* --- HERO SECTION --- */}
                <section className="about-hero">
                    <div className="container">
                        <span className="hero-subtitle">Our Story</span>
                        <h1 className="hero-title">Transforming how India celebrates.</h1>
                        <p className="hero-text">
                            Management Baba connects thousands of families with top-tier, trusted professionals to create unforgettable weddings and events without the stress.
                        </p>
                    </div>
                </section>

                {/* --- MISSION & VISION (Flat UI, No Cards) --- */}
                <section className="content-section">
                    <div className="container split-layout">
                        <div className="text-content">
                            <span className="section-label">The Mission</span>
                            <h2 className="section-title">Bringing transparency to event planning.</h2>
                            <p className="about-text">
                                Planning an event has historically been overwhelming—hidden costs, unreliable vendors, and endless coordination. We built Management Baba to bring absolute transparency, standardized pricing, and guaranteed quality to the industry. 
                            </p>
                            <p className="about-text">
                                We rigorously verify every professional on our platform, ensuring that when you book through us, your special day is in the safest, most capable hands.
                            </p>
                        </div>
                        
                        {/* --- STATS ROW (Adapted from VendorAbout) --- */}
                        <div className="stats-grid">
                            <div className="stat-item">
                                <span className="stat-icon"><Users size={24} /></span>
                                <span className="stat-val">50,000+</span>
                                <span className="stat-lbl">Happy Customers</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-icon"><ShieldCheck size={24} /></span>
                                <span className="stat-val">10,000+</span>
                                <span className="stat-lbl">Verified Vendors</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-icon"><TrendingUp size={24} /></span>
                                <span className="stat-val">100+</span>
                                <span className="stat-lbl">Cities Covered</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-icon"><Heart size={24} /></span>
                                <span className="stat-val">4.8/5</span>
                                <span className="stat-lbl">Average Rating</span>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="container"><div className="divider"></div></div>

                {/* --- CORE VALUES --- */}
                <section className="content-section">
                    <div className="container">
                        <div className="text-center">
                            <span className="section-label">Why Choose Us</span>
                            <h2 className="section-title">Our Core Values</h2>
                        </div>
                        
                        <div className="values-grid">
                            <div className="value-item">
                                <div className="value-icon"><ShieldCheck size={28} /></div>
                                <h3 className="value-title">Trust & Verification</h3>
                                <p className="value-desc">Every vendor goes through a strict 5-point quality and background check before listing.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><Target size={28} /></div>
                                <h3 className="value-title">Price Transparency</h3>
                                <p className="value-desc">No hidden charges. Clear, upfront pricing with customizable packages to fit your budget.</p>
                            </div>
                            <div className="value-item">
                                <div className="value-icon"><Award size={28} /></div>
                                <h3 className="value-title">Premium Support</h3>
                                <p className="value-desc">Our dedicated booking concierges are available to resolve any issues instantly.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* --- CTA SECTION --- */}
                <section className="cta-section">
                    <div className="container cta-container">
                        <h2 className="cta-title">Ready to plan your dream event?</h2>
                        <p className="cta-text">Join thousands of others who trust Management Baba.</p>
                        <div className="cta-buttons">
                            <Link href="/services" className="btn-primary">Explore Vendors</Link>
                            <Link href="/services/register" className="btn-secondary">Join as a Vendor</Link>
                        </div>
                    </div>
                </section>
            </main>

            <style jsx>{`
                .page-wrapper { background: #ffffff; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; }
                .container { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
                .divider { height: 1px; background: #f1f5f9; margin: 0; }

                /* HERO SECTION */
                .about-hero { padding: 100px 0 60px 0; background: #f8fafc; border-bottom: 1px solid #f1f5f9; text-align: center; }
                .hero-subtitle { display: block; color: #d0300f; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; font-size: 0.95rem; margin-bottom: 12px; }
                .hero-title { font-size: 3rem; font-weight: 700; color: #0f172a; margin: 0 0 24px 0; letter-spacing: -1px; line-height: 1.1; }
                .hero-text { font-size: 1.25rem; color: #475569; max-width: 700px; margin: 0 auto; line-height: 1.6; }

                /* CONTENT SECTIONS */
                .content-section { padding: 80px 0; }
                .split-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: center; }
                
                .section-label { font-size: 0.85rem; text-transform: uppercase; color: #d0300f; font-weight: 700; letter-spacing: 1px; margin-bottom: 8px; display: block; }
                .section-title { font-size: 2.2rem; font-weight: 700; color: #0f172a; margin: 0 0 24px 0; letter-spacing: -0.5px; line-height: 1.2; }
                .about-text { font-size: 1.05rem; color: #475569; line-height: 1.7; margin: 0 0 20px 0; }
                .text-center { text-align: center; margin-bottom: 48px; }

                /* STATS GRID */
                .stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 30px; }
                .stat-item { display: flex; flex-direction: column; gap: 8px; }
                .stat-icon { color: #d0300f; background: #fff1f2; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; border-radius: 12px; margin-bottom: 8px; }
                .stat-val { font-size: 1.8rem; font-weight: 700; color: #0f172a; line-height: 1; }
                .stat-lbl { font-size: 0.9rem; text-transform: uppercase; color: #64748b; font-weight: 600; letter-spacing: 0.5px; }

                /* VALUES GRID */
                .values-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px; }
                .value-item { display: flex; flex-direction: column; gap: 12px; }
                .value-icon { color: #0f172a; margin-bottom: 8px; }
                .value-title { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin: 0; }
                .value-desc { font-size: 1rem; color: #475569; line-height: 1.6; margin: 0; }

                /* CTA SECTION */
                .cta-section { background: #0f172a; padding: 80px 0; text-align: center; color: white; }
                .cta-title { font-size: 2.2rem; font-weight: 700; margin: 0 0 16px 0; letter-spacing: -0.5px; }
                .cta-text { font-size: 1.1rem; color: #94a3b8; margin: 0 0 32px 0; }
                .cta-buttons { display: flex; justify-content: center; gap: 16px; flex-wrap: wrap; }
                
                .btn-primary { background: #d0300f; color: white; padding: 14px 32px; border-radius: 8px; font-weight: 600; text-decoration: none; transition: 0.2s; }
                .btn-primary:hover { background: #b91c1c; }
                .btn-secondary { background: rgba(255,255,255,0.1); color: white; padding: 14px 32px; border-radius: 8px; font-weight: 600; text-decoration: none; border: 1px solid rgba(255,255,255,0.2); transition: 0.2s; }
                .btn-secondary:hover { background: rgba(255,255,255,0.2); }

                /* RESPONSIVE SCALING */
                @media (max-width: 900px) {
                    .split-layout { grid-template-columns: 1fr; gap: 40px; }
                    .values-grid { grid-template-columns: 1fr; gap: 32px; }
                }

                @media (max-width: 600px) {
                    .about-hero { padding: 60px 0 40px 0; }
                    .hero-title { font-size: 2rem; }
                    .hero-text { font-size: 1rem; }
                    
                    .content-section { padding: 48px 0; }
                    .section-title { font-size: 1.6rem; margin-bottom: 16px; }
                    .about-text { font-size: 0.95rem; }
                    
                    .stats-grid { grid-template-columns: 1fr 1fr; gap: 24px; }
                    .stat-val { font-size: 1.4rem; }
                    .stat-lbl { font-size: 0.8rem; }
                    
                    .value-title { font-size: 1.1rem; }
                    .value-desc { font-size: 0.95rem; }

                    .cta-section { padding: 60px 0; }
                    .cta-title { font-size: 1.6rem; }
                    .cta-text { font-size: 0.95rem; }
                    .cta-buttons { flex-direction: column; width: 100%; padding: 0 20px; }
                    .btn-primary, .btn-secondary { width: 100%; text-align: center; }
                }
            `}</style>
        </div>
    );
}
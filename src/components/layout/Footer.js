import { useRouter } from 'next/router';
import { Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin, ArrowRight, ExternalLink } from 'lucide-react';

export default function Footer() {
    const router = useRouter();
    const BRAND_COLOR = '#d0300f';
    const BG_COLOR = '#1e293b';

    // Helper for programmatic navigation
    const navigate = (path) => {
        router.push(path);
    };

    return (
        <footer className="footer">
            <div className="container">
                
                {/* --- TOP SECTION: Brand & Newsletter --- */}
                <div className="footer-top">
                    <div className="brand-column">
                        <div className="logo-wrapper" onClick={() => navigate('/')}>
                            <img src="/Management-Baba.png" alt="Management Baba" className="logo-img" />
                        </div>
                        <p className="brand-desc">
                            India's most trusted wedding planning platform. We connect you with verified vendors to make your special day unforgettable.
                        </p>
                        <div className="contact-list">
                            <div className="contact-item">
                                <div className="icon-box"><Phone size={16} /></div>
                                <span>+91 9801942019</span>
                            </div>
                            <div className="contact-item">
                                <div className="icon-box"><Mail size={16} /></div>
                                <span>support@managementbaba.com</span>
                            </div>
                            <div className="contact-item">
                                <div className="icon-box"><MapPin size={16} /></div>
                                <span>Madhuban (Bihar), India</span>
                            </div>
                        </div>
                    </div>

                    <div className="network-grid">
                        {/* Column 1: Company */}
                        <div className="link-column">
                            <h4 className="col-header">Company</h4>
                            <div className="link-group">
                                <span className="footer-link" onClick={() => navigate('/about')}>About Us</span>
                                <span className="footer-link" onClick={() => navigate('/careers')}>Careers <span className="tag">Hiring</span></span>
                                <span className="footer-link" onClick={() => navigate('/blog')}>Official Blog</span>
                                <span className="footer-link" onClick={() => navigate('/press')}>Press & Media</span>
                                <span className="footer-link" onClick={() => navigate('/contact')}>Contact Us</span>
                            </div>
                        </div>

                        {/* Column 2: Vendors */}
                        <div className="link-column">
                            <h4 className="col-header">For Vendors</h4>
                            <div className="link-group">
                                <span className="footer-link highlight" onClick={() => navigate('/services/register')}>
                                    List Your Business <ArrowRight size={14} />
                                </span>
                                <span className="footer-link" onClick={() => navigate('/dashboard/vendor')}>Vendor Login</span>
                                <span className="footer-link" onClick={() => navigate('/customer/dashboard')}>Customer login</span>
                                <span className="footer-link" onClick={() => navigate('/services')}>Vendor Guidelines</span>
                            </div>
                        </div>

                        {/* Column 3: Support */}
                        <div className="link-column">
                            <h4 className="col-header">Support</h4>
                            <div className="link-group">
                                <span className="footer-link" onClick={() => navigate('/help')}>Help Center</span>
                                <span className="footer-link" onClick={() => navigate('/terms')}>Terms & Conditions</span>
                                <span className="footer-link" onClick={() => navigate('/privacy')}>Privacy Policy</span>
                                <span className="footer-link" onClick={() => navigate('/cancellation')}>Cancellation Policy</span>
                                <span className="footer-link" onClick={() => navigate('/sitemap')}>Sitemap</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="divider"></div>

                {/* --- BOTTOM SECTION: Copyright & Socials --- */}
                <div className="footer-bottom">
                    <div className="copyright">
                        © {new Date().getFullYear()} Management Baba. All rights reserved.
                    </div>
                    <div className="copyright">
                    Developed by <a href="https://opticoda.vercel.app" target="_blank" rel="noopener noreferrer">Opticoda</a>
                    </div>
                    <div className="social-links">
                        <div className="social-btn"><Facebook size={18} /></div>
                        <div className="social-btn"><Instagram size={18} /></div>
                        <div className="social-btn"><Twitter size={18} /></div>
                        <div className="social-btn"><Linkedin size={18} /></div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .footer {
                    background-color: ${BG_COLOR};
                    color: #e2e8f0;
                    padding: 4rem 0 2rem;
                    font-family: 'Inter', sans-serif;
                    position: relative;
                    overflow: hidden;
                }

                .container {
                    max-width: 1280px;
                    margin: 0 auto;
                    padding: 0 24px;
                }

                /* --- TOP SECTION --- */
                .footer-top {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 4rem;
                    margin-bottom: 3rem;
                }

                /* Brand Column */
                .brand-column {
                    flex: 1;
                    min-width: 300px;
                    max-width: 400px;
                }

                .logo-wrapper {
                    width: 200px;
                    height: 50px;
                    margin-bottom: 1.5rem;
                    cursor: pointer;
                    display: block;
                }
                .logo-img {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                    object-position: left;
                }

                .brand-desc {
                    color: #94a3b8;
                    line-height: 1.6;
                    font-size: 0.95rem;
                    margin-bottom: 2rem;
                }

                .contact-list {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }

                .contact-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 0.9rem;
                    color: #cbd5e1;
                }

                .icon-box {
                    width: 32px;
                    height: 32px;
                    border-radius: 6px;
                    background: rgba(255,255,255,0.05);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: ${BRAND_COLOR};
                }

                /* --- NETWORK GRID (The Complex Link Section) --- */
                .network-grid {
                    flex: 2;
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
                    gap: 2rem;
                }

                .col-header {
                    color: #fff;
                    font-size: 0.9rem;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                    margin-bottom: 1.5rem;
                    padding-bottom: 0.5rem;
                    border-bottom: 2px solid ${BRAND_COLOR};
                    display: inline-block;
                }

                .link-group {
                    display: flex;
                    flex-direction: column;
                    gap: 0.8rem;
                }

                .footer-link {
                    color: #94a3b8;
                    font-size: 0.95rem;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    width: fit-content;
                }

                .footer-link:hover {
                    color: ${BRAND_COLOR};
                    transform: translateX(4px);
                }

                .footer-link.highlight {
                    color: #fff;
                    font-weight: 600;
                }
                .footer-link.highlight:hover {
                    color: ${BRAND_COLOR};
                }

                .tag {
                    font-size: 0.7rem;
                    background: ${BRAND_COLOR};
                    color: white;
                    padding: 2px 6px;
                    border-radius: 4px;
                    font-weight: 700;
                    margin-left: 6px;
                }

                /* --- DIVIDER --- */
                .divider {
                    height: 1px;
                    background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0) 100%);
                    margin: 2rem 0;
                }

                /* --- BOTTOM SECTION --- */
                .footer-bottom {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 1.5rem;
                }

                .copyright {
                    font-size: 0.85rem;
                    color: #64748b;
                }

                .social-links {
                    display: flex;
                    gap: 1rem;
                }

                .social-btn {
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    background: rgba(255,255,255,0.05);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #94a3b8;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .social-btn:hover {
                    background: ${BRAND_COLOR};
                    color: white;
                    transform: translateY(-3px);
                    box-shadow: 0 4px 12px rgba(208, 48, 15, 0.3);
                }

                /* --- RESPONSIVE --- */
                @media (max-width: 768px) {
                    .footer-top {
                        flex-direction: column;
                        gap: 3rem;
                    }
                    .brand-column {
                        max-width: 100%;
                    }
                    .network-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 480px) {
                    .network-grid {
                        grid-template-columns: 1fr;
                    }
                    .footer-bottom {
                        flex-direction: column;
                        text-align: center;
                    }
                }
            `}</style>
        </footer>
    );
}
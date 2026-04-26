import React from 'react';
import Image from 'next/image';
import { Smartphone, Star, ShieldCheck } from 'lucide-react';

export default function AppDownloadCard() {
    return (
        <section className="app-section">
            <div className="app-container">
                
                {/* Decorative Background Glows */}
                <div className="glow glow-left"></div>
                <div className="glow glow-right"></div>

                <div className="content-col">
                    <div className="badge">
                        <Star size={14} className="star-icon" fill="#ffffff" color="#d0300f" />
                        <span>Top Rated Event App</span>
                    </div>
                    
                    <h2>
                        Plan your perfect event.<br />
                        <span className="text-highlight">Anytime. Anywhere.</span>
                    </h2>
                    
                    <p>
                        Download the Management Baba app to browse premium vendors, track your bookings, and manage payments securely from your pocket.
                    </p>

                    <div className="features">
                        <span><ShieldCheck size={16} className="feature-icon" /> Secure Payments</span>
                        <span><Smartphone size={16} className="feature-icon" /> Live Tracking</span>
                    </div>

                    <a href="https://instagram.com/irspatel" target="_blank" rel="noopener noreferrer" className="playstore-btn" style={{ display: 'inline-block' }}>
                        <Image 
                            src="/play-store.png" 
                            alt="Get it on Google Play" 
                            width={350} 
                            height={70} 
                            style={{ objectFit: 'contain' }}
                            priority
                        />
                    </a>
                </div>

                <div className="image-col">
                    <Image 
                        src="/mockup.webp" 
                        alt="App Mockup" 
                        width={360} 
                        height={520} 
                        className="phone-mockup-img"
                        priority
                    />
                </div>
            </div>

            <style jsx>{`
                /* --- SECTION WRAPPER WITH FLORAL BACKGROUND --- */
                .app-section {
                    position: relative;
                    width: 100%;
                    padding: 80px 20px;
                    display: flex;
                    justify-content: center;
                    background-color: #f8fafc;
                    font-family: 'Inter', system-ui, sans-serif;
                    overflow: hidden;
                }

                /* Low Opacity Floral Background */
                .app-section::before {
                    content: '';
                    position: absolute;
                    inset: 0;
                    background-image: url('/floral.webp');
                    background-size: cover;
                    background-position: center;
                    background-repeat: no-repeat;
                    opacity: 0.4; /* Very subtle opacity to look premium */
                    z-index: 0;
                    pointer-events: none;
                }

                /* --- DESKTOP CARD (Max 1200px) --- */
                .app-container {
                    width: 100%;
                    max-width: 1200px;
                    background-color: #0f172a;
                    border-radius: 24px;
                    display: flex;
                    align-items: center;
                    position: relative;
                    overflow: hidden;
                    z-index: 1; /* Keeps card above the floral background */
                }

                /* --- DECORATIVE GLOWS --- */
                .glow {
                    position: absolute;
                    width: 350px;
                    height: 350px;
                    background: #d0300f;
                    filter: blur(120px);
                    border-radius: 50%;
                    opacity: 0.15;
                    z-index: 0;
                    pointer-events: none;
                }
                .glow-left { top: -100px; left: -100px; }
                .glow-right { bottom: -100px; right: -100px; opacity: 0.2; }

                /* --- CONTENT COLUMN --- */
                .content-col {
                    flex: 1;
                    padding: 60px 80px;
                    position: relative;
                    z-index: 2;
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start;
                }

                .badge {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    background: #d0300f;
                    border: #d0300f;
                    padding: 6px 14px;
                    border-radius: 20px;
                    margin-bottom: 20px;
                }
                .badge span {
                    color: #ffffff;
                    font-size: 0.8rem;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }

                h2 {
                    color: #ffffff;
                    font-size: 2.6rem;
                    font-weight: 700; /* Strict Max 700 */
                    line-height: 1.2;
                    margin: 0 0 16px 0;
                }
                .text-highlight {
                    color: #d0300f;
                }

                p {
                    color: #94a3b8;
                    font-size: 1.05rem;
                    line-height: 1.6;
                    font-weight: 500;
                    margin: 0 0 28px 0;
                    max-width: 480px;
                }

                .features {
                    display: flex;
                    gap: 24px;
                    margin-bottom: 36px;
                }
                .features span {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    color: #cbd5e1;
                    font-size: 0.95rem;
                    font-weight: 600;
                }
                .feature-icon {
                    color: #d0300f;
                }

                /* --- PLAYSTORE BUTTON --- */
                .playstore-btn {
                    background: transparent;
                    border: none;
                    padding: 0;
                    cursor: pointer;
                    border-radius: 8px; /* For the focus outline */
                }
                .playstore-btn:hover {

                }

                /* --- IMAGE/MOCKUP COLUMN --- */
                .image-col {
                    flex: 1;
                    display: flex;
                    justify-content: flex-end;
                    align-items: flex-end;
                    position: relative;
                    z-index: 2;
                    padding-right: 80px;
                    height: 100%;
                    min-height: 480px;
                }

/* --- IMAGE MOCKUP --- */
                .phone-mockup-img {
                    width: 270px;
                    height: auto;
                    position: absolute;
                    bottom: -60px; /* Peeks off the bottom of the card */
                    object-fit: contain;
                    filter: drop-shadow(-20px 20px 40px rgba(0, 0, 0, 0.4)); /* Replicates the exact original shadow */
                }

                /* =========================================================
                   MOBILE RESPONSIVE (Vertical Rectangle Layout)
                   ========================================================= */
                @media (max-width: 900px) {
                    .app-section {
                        padding: 40px 16px;
                    }
                    .app-container {
                        flex-direction: column;
                        border-radius: 24px;
                        padding-top: 40px;
                    }

                    .content-col {
                        flex: none;
                        padding: 0 20px;
                        align-items: center;
                        text-align: center;
                    }

                    .badge {
                        margin-bottom: 16px;
                    }

                    h2 {
                        font-size: 1.7rem;
                        margin-bottom: 12px;
                    }

                    p {
                        font-size: 0.95rem;
                        margin-bottom: 24px;
                        max-width: 100%;
                    }

                    /* Features visible, wrapping nicely */
                    .features {
                        flex-wrap: wrap;
                        justify-content: center;
                        gap: 16px;
                        margin-bottom: 32px;
                    }

                    .image-col {
                        flex: none;
                        width: 100%;
                        padding: 0;
                        height: auto; /* --- FIXED: Overrides desktop height --- */
                        min-height: auto; /* --- FIXED: Removes massive empty gap --- */
                        justify-content: center;
                        align-items: flex-end;
                        margin-top: 40px; /* Clean gap below the button */
                    }

                    .phone-mockup-img {
                        width: 240px;
                        height: auto;
                        position: relative;
                        bottom: -40px; 
                        margin-bottom: -40px; /* --- FIXED: Prevents the card from stretching extra at the bottom --- */
                        filter: drop-shadow(0 -10px 40px rgba(0, 0, 0, 0.4));
                    }
                    .glow-left { top: -50px; left: -50px; width: 250px; height: 250px; }
                }
            `}</style>
        </section>
    );
}
import { ShieldCheck, Users, Map, Star, HeartHandshake, Lock } from 'lucide-react';

export default function WhyChooseUs() {
    // 6 Cards for a perfectly balanced 3-column desktop / 2-column mobile grid
    const features = [
        { 
            id: 1, 
            title: "Trusted marketplace from Management Baba", 
            icon: <ShieldCheck size={24} color="#e11d48" />, 
            bg: "#ffeded", 
            iconBg: "#fecdd3" 
        },
        { 
            id: 2, 
            title: "20 Lakh+ and counting happy customers", 
            icon: <Users size={24} color="#2563eb" />, 
            bg: "#eff4ff", 
            iconBg: "#dbeafe" 
        },
        { 
            id: 3, 
            title: "2.8 Lakh+ trusted vendors across 40+ cities", 
            icon: <Map size={24} color="#0d9488" />, 
            bg: "#e6fcfa", 
            iconBg: "#99f6e4" 
        },
        { 
            id: 4, 
            title: "Choose best vendors based on user reviews", 
            icon: <Star size={24} color="#d97706" />, 
            bg: "#fff7e6", 
            iconBg: "#fde68a" 
        },
        { 
            id: 5, 
            title: "2.3 million connections with 60K+ vendors", 
            icon: <HeartHandshake size={24} color="#7c3aed" />, 
            bg: "#f4eaff", 
            iconBg: "#e9d5ff" 
        },
        { 
            id: 6, 
            title: "100% Secure & verified online bookings", 
            icon: <Lock size={24} color="#059669" />, 
            bg: "#e6ffec", 
            iconBg: "#a7f3d0" 
        },
    ];

    return (
        <section className="why-choose-us">
            <div className="container">
                <h2 className="section-title">Why Management Baba?</h2>
                
                <div className="features-grid">
                    {features.map((feature) => (
                        <div 
                            key={feature.id} 
                            className="feature-card" 
                            style={{ backgroundColor: feature.bg }}
                        >
                            {/* Star-like Scalloped Badge */}
                            <div className="icon-badge" style={{ backgroundColor: feature.iconBg }}>
                                {feature.icon}
                            </div>
                            
                            <h3 className="feature-title">{feature.title}</h3>
                        </div>
                    ))}
                </div>
            </div>

            <style jsx>{`
                /* --- SECTION WRAPPER --- */
                .why-choose-us {
                    padding: 60px 0;
                    background-color: #ffffff;
                    font-family: 'Inter', system-ui, sans-serif;
                }

                .container {
                    max-width: 1200px;
                    margin: 0 auto;
                    padding: 0 24px;
                }

                /* --- TYPOGRAPHY --- */
                .section-title {
                    font-size: 2.2rem;
                    font-weight: 700; /* Max weight 700 */
                    color: #0f172a;
                    margin: 0 0 32px 0;
                    letter-spacing: -0.5px;
                }

                /* --- GRID LAYOUT --- */
                .features-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr); /* 3 Columns on Desktop */
                    gap: 24px;
                }

                /* --- CARD UI --- */
                .feature-card {
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    padding: 24px;
                    border-radius: 10px;
                    min-height: 200px;
                    transition: transform 0.3s ease, box-shadow 0.3s ease;
                }

                .feature-card:hover {
                }

                /* --- SCALLOPED ICON BADGE --- */
                .icon-badge {
                    width: 54px;
                    height: 54px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 24px;
                    /* Using a custom clip-path to mimic the 12-point jagged star from the design */
                    clip-path: polygon(50% 0%, 65% 5%, 82% 0%, 87% 15%, 100% 25%, 95% 40%, 100% 58%, 85% 68%, 82% 84%, 65% 79%, 50% 93%, 35% 79%, 18% 84%, 15% 68%, 0% 58%, 5% 40%, 0% 25%, 13% 15%, 18% 0%, 35% 5%);
                }

                .feature-title {
                    margin: 0;
                    font-size: 1.15rem;
                    font-weight: 700; /* Max weight 700 */
                    color: #0f172a;
                    line-height: 1.4;
                }

                /* --- MOBILE RESPONSIVENESS --- */
                @media (max-width: 900px) {
                    .features-grid {
                        grid-template-columns: repeat(2, 1fr); /* 2 Columns on Tablet */
                    }
                }

                @media (max-width: 600px) {
                    .why-choose-us {
                        padding: 40px 0;
                    }
                    .container {
                        padding: 0 16px;
                    }
                    
                    /* EXACTLY 2 COLUMNS ON MOBILE FOR BALANCE */
                    .features-grid {
                        grid-template-columns: repeat(2, 1fr); 
                        gap: 12px; /* Tighter gap on mobile */
                    }

                    .section-title {
                        font-size: 1.5rem; /* Smaller mobile title */
                        margin-bottom: 20px;
                        text-align: center;
                    }

                    .feature-card {
                        padding: 16px;
                        min-height: 150px; /* Shorter card on mobile */
                        border-radius: 12px;
                    }

                    .icon-badge {
                        width: 40px; /* Smaller icon wrapper */
                        height: 40px;
                        margin-bottom: 16px;
                    }

                    /* Scale down the Lucide icon via targeting svg */
                    .icon-badge :global(svg) {
                        width: 18px;
                        height: 18px;
                    }

                    .feature-title {
                        font-size: 0.85rem; /* Smaller font on mobile */
                        line-height: 1.3;
                    }
                }
            `}</style>
        </section>
    );
}
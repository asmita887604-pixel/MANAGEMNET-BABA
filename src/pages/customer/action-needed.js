import Head from 'next/head';
import { useRouter } from 'next/router';
import { ArrowLeft, AlertCircle, Sparkles } from 'lucide-react';
import DashboardLayout from '../../components/customer/DashboardLayout';
import AlternativeVendors from '../../components/customer/AlternativeVendors';

export default function ActionNeeded() {
    const router = useRouter();
    const { reason, category, excluded } = router.query;

    return (
        <DashboardLayout title="Action Required">
            <Head>
                <title>Action Needed | Management Baba</title>
            </Head>

            <div className="action-page-wrapper fade-in">
                
                <div className="page-header">
                    <button className="back-btn" onClick={() => router.push('/customer/booking-management')}>
                        <ArrowLeft size={18} /> Back to Bookings
                    </button>
                </div>

                {/* PREMIUM STATUS BOX */}
                <div className="status-box">
                    <div className="sb-icon">
                        <AlertCircle size={40} color="#d0300f" />
                    </div>
                    <h2 className="sb-title">Vendor Update</h2>
                    <p className="sb-desc">
                        Unfortunately, the vendor you requested was unable to accept your booking for the following reason:
                    </p>
                    
                    {/* HIGHLIGHTED REASON CARD */}
                    <div className="reason-card">
                        <span className="quote-mark">"</span>
                        {reason || 'The vendor is currently unavailable for this request.'}
                        <span className="quote-mark">"</span>
                    </div>
                    
                    <div className="sb-assurance">
                        <Sparkles size={18} color="#d0300f" className="flex-shrink-0" />
                        <span>Don't worry! We have plenty of other amazing professionals ready to help make your event perfect.</span>
                    </div>
                </div>

                {/* ALTERNATIVES SECTION */}
                <div className="alternatives-section">
                    <div className="sec-header">
                        <h3 className="sec-title">Recommended Alternatives</h3>
                        <p className="sec-desc">Top-rated <strong style={{ color: '#0f172a' }}>{category || 'vendors'}</strong> available for booking right now.</p>
                    </div>

                    <AlternativeVendors 
                        category={category} 
                        excludedVendorId={excluded} 
                    />
                </div>
            </div>

            <style jsx>{`
                .action-page-wrapper { 
                    max-width: 1000px; 
                    margin: 0 auto; 
                    padding-bottom: 60px; 
                    font-family: 'Inter', system-ui, sans-serif;
                }
                
                .page-header { margin-bottom: 24px; }
                
                .back-btn { 
                    display: flex; 
                    align-items: center; 
                    gap: 8px; 
                    background: transparent; 
                    border: none; 
                    color: #64748b; 
                    font-weight: 700; 
                    font-size: 0.95rem;
                    cursor: pointer; 
                    padding: 0; 
                    transition: color 0.2s; 
                }
                .back-btn:hover { color: #0f172a; }

                /* Status Box */
                .status-box { 
                    background: white; 
                    border: 1px solid #e2e8f0; 
                    border-radius: 16px; 
                    padding: 40px 24px; 
                    text-align: center; 
                    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.03); 
                    margin-bottom: 40px; 
                }
                
                .sb-icon { 
                    width: 70px; 
                    height: 70px; 
                    margin: 0 auto 20px; 
                    background: #fff1f2; 
                    border-radius: 50%; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center; 
                    border: 1px dashed #fda4af;
                }
                
                .sb-title { 
                    margin: 0 0 10px 0; 
                    font-size: 1.5rem; 
                    font-weight: 700; 
                    color: #0f172a; 
                    letter-spacing: -0.5px; 
                }
                
                .sb-desc { 
                    color: #64748b; 
                    font-size: 1rem; 
                    margin: 0 auto 24px; 
                    max-width: 600px;
                    line-height: 1.6;
                }
                
                /* Reason Card */
                .reason-card { 
                    background: #f8fafc; 
                    border: 1px solid #e2e8f0; 
                    padding: 20px 30px; 
                    border-radius: 12px; 
                    font-size: 1.15rem; 
                    font-weight: 700; 
                    color: #d0300f; 
                    max-width: 700px; 
                    margin: 0 auto 30px; 
                    line-height: 1.5; 
                    position: relative;
                    display: inline-block;
                }
                .quote-mark { 
                    color: #cbd5e1; 
                    font-size: 1.5rem; 
                    font-family: Georgia, serif; 
                    margin: 0 4px; 
                    vertical-align: top;
                    line-height: 0.5;
                }
                
                /* Assurance Banner */
                .sb-assurance { 
                    display: flex; 
                    align-items: center; 
                    justify-content: center; 
                    gap: 12px; 
                    color: #0f172a; 
                    font-weight: 600; 
                    font-size: 0.95rem; 
                    background: #f1f5f9; 
                    padding: 14px 24px; 
                    border-radius: 10px; 
                    width: fit-content; 
                    margin: 0 auto; 
                    border: 1px solid #e2e8f0;
                }
                .flex-shrink-0 { flex-shrink: 0; }

                /* Alternatives Section */
                .sec-header { margin-bottom: 24px; }
                .sec-title { 
                    margin: 0 0 6px 0; 
                    font-size: 1.3rem; 
                    font-weight: 700; 
                    color: #0f172a; 
                    letter-spacing: -0.5px;
                }
                .sec-desc { 
                    margin: 0; 
                    color: #64748b; 
                    font-size: 0.95rem; 
                }

                .fade-in { animation: fadeIn 0.4s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

                /* Mobile Responsiveness */
                @media (max-width: 768px) {
                    .status-box { padding: 30px 16px; border-radius: 12px; }
                    .sb-title { font-size: 1.3rem; }
                    .sb-desc { font-size: 0.9rem; }
                    .reason-card { font-size: 1rem; padding: 16px; width: 100%; box-sizing: border-box; }
                    .sb-assurance { flex-direction: column; text-align: center; font-size: 0.85rem; padding: 16px; width: 100%; box-sizing: border-box; }
                    .sec-title { font-size: 1.15rem; }
                    .sec-desc { font-size: 0.85rem; }
                }
            `}</style>
        </DashboardLayout>
    );
}
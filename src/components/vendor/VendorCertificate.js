import { useState, useEffect, useRef } from 'react';
import { Award, Download, X } from 'lucide-react';

export default function VendorCertificate({ user, show, onClose }) {
    const containerRef = useRef(null);
    const [scale, setScale] = useState(1);

    // --- MAGIC SCALING LOGIC (No Scrolling Needed!) ---
    useEffect(() => {
        if (!show) return;
        const updateScale = () => {
            if (containerRef.current) {
                // Get the exact usable width inside the container (subtracting the 48px horizontal padding)
                const availableWidth = containerRef.current.clientWidth - 48;
                // Our fixed certificate width is 1000px. Scale it down to exactly fit.
                setScale(availableWidth / 1000);
            }
        };
        
        updateScale();
        window.addEventListener('resize', updateScale);
        setTimeout(updateScale, 50); 
        return () => window.removeEventListener('resize', updateScale);
    }, [show]);

    if (!show) return null;

    const handleGeneratePDF = () => {
        // Triggers the browser's built-in PDF/Print engine which hooks into our @media print CSS
        window.print();
    };

    return (
        <>
            {/* 1. VISUAL PREVIEW MODAL */}
            <div className="cert-modal-backdrop no-print" onClick={onClose}>
                <div className="cert-modal-box" onClick={e => e.stopPropagation()}>
                    <div className="cert-modal-header">
                        <h3>Verified Partner Certificate</h3>
                        <div className="header-actions">
                            <button onClick={handleGeneratePDF} className="cert-btn-print">
                                <Download size={16}/> Generate & Download PDF
                            </button>
                            <button onClick={onClose} className="cert-btn-close">
                                <X size={20}/>
                            </button>
                        </div>
                    </div>

                    <div className="cert-preview-area" ref={containerRef}>
                        {/* THE SCALED CONTAINER (Forces exact fit, killing scrollbars) */}
                        <div style={{
                            width: '1000px',
                            height: '707px',
                            transform: `scale(${scale})`,
                            transformOrigin: 'top center',
                            marginBottom: `-${707 * (1 - scale)}px` // Removes empty space below scaled element
                        }}>
                            <div className="premium-cert preview-mode">
                                <div className="cert-border-outer">
                                    <div className="cert-border-inner">
                                        <div className="cert-watermark"><img src="/logo.png" alt="" /></div>
                                        
                                        <div className="cert-top">
                                            <img src="/Management-Baba.png" alt="Company Logo" className="cert-logo" />
                                        </div>
                                        
                                        <div className="cert-body">
                                            <h1 className="cert-title">CERTIFICATE OF PARTNERSHIP</h1>
                                            <p className="cert-subtitle">This is proudly presented to</p>
                                            <h2 className="cert-vendor">{user?.name?.toUpperCase() || 'VALUED PARTNER'}</h2>
                                            <p className="cert-text">
                                                For successfully meeting the quality standards and compliance requirements to operate as an officially <strong>Verified & Trusted Service Provider</strong> on the Management Baba platform.
                                            </p>
                                        </div>
                                        
                                        <div className="cert-footer">
                                            <div className="cert-sig-block">
                                                <img src="/seal_placeholder_raushan.png" alt="Signature" className="cert-signature-img" />
                                                <div className="sig-line"></div>
                                                <span className="sig-text">Authorized Signatory<br/>Management Baba</span>
                                            </div>
                                            <div className="cert-seal">
                                                <Award size={70} color="#d4af37" strokeWidth={1.5} />
                                            </div>
                                            <div className="cert-date-block">
                                                <span className="date-lbl">Date of Issue:</span>
                                                <span className="date-val">{new Date(user?.created_at || Date.now()).toLocaleDateString('en-IN')}</span>
                                                <span className="date-id">Partner ID: {user?.id?.split('-')[0].toUpperCase()}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. ACTUAL 1-PAGE PRINT ENGINE (Hidden until PDF generation is triggered) */}
            <div className="print-engine-wrapper">
                <div className="premium-cert print-mode">
                    <div className="cert-border-outer">
                        <div className="cert-border-inner">
                            <div className="cert-watermark"><img src="/logo.png" alt="" /></div>
                            
                            <div className="cert-top">
                                <img src="/Management-Baba.png" alt="Company Logo" className="cert-logo" />
                            </div>
                            
                            <div className="cert-body">
                                <h1 className="cert-title">CERTIFICATE OF PARTNERSHIP</h1>
                                <p className="cert-subtitle">This is proudly presented to</p>
                                <h2 className="cert-vendor">{user?.name?.toUpperCase() || 'VALUED PARTNER'}</h2>
                                <p className="cert-text">
                                    For successfully meeting the quality standards and compliance requirements to operate as an officially <strong>Verified & Trusted Service Provider</strong> on the Management Baba platform.
                                </p>
                            </div>
                            
                            <div className="cert-footer">
                            <div className="cert-sig-block">
                                    <img src="/seal_placeholder_raushan.png" alt="Signature" className="cert-signature-img" />
                                    <div className="sig-line"></div>
                                    <span className="sig-text">Authorized Signatory<br/>Management Baba</span>
                                </div>
                                <div className="cert-seal">
                                    <Award size={70} color="#d4af37" strokeWidth={1.5} />
                                </div>
                                <div className="cert-date-block">
                                    <span className="date-lbl">Date of Issue:</span>
                                    <span className="date-val">{new Date(user?.created_at || Date.now()).toLocaleDateString('en-IN')}</span>
                                    <span className="date-id">Partner ID: {user?.id?.split('-')[0].toUpperCase()}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                /* --- MODAL WRAPPER UI (Desktop) --- */
                .cert-modal-backdrop { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15,23,42,0.8); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px); padding: 20px; }
                
                .cert-modal-box { 
                    background: #f8fafc; 
                    width: 100%; 
                    max-width: 750px; /* SMALLER DESKTOP POPUP */
                    border-radius: 10px; /* STRICT 10PX BORDER RADIUS */
                    display: flex; 
                    flex-direction: column; 
                    overflow: hidden; /* STRICT NO SCROLLING ON DESKTOP */
                    box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); 
                    animation: zoomIn 0.3s ease; 
                }
                @keyframes zoomIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
                
                .cert-modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; background: white; border-bottom: 1px solid #cbd5e1; }
                .cert-modal-header h3 { margin: 0; color: #0f172a; font-size: 1.25rem; font-weight: 700; } /* MAX FONT WEIGHT 700 */
                
                .header-actions { display: flex; gap: 12px; }
                .cert-btn-print { display: flex; align-items: center; gap: 8px; background: #0f172a; border: 1px solid #0f172a; color: white; padding: 10px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; transition: 0.2s; font-size: 0.9rem; }
                .cert-btn-print:hover { background: #d0300f; border-color: #d0300f; }
                
                .cert-btn-close { background: #f1f5f9; border: none; padding: 8px; border-radius: 8px; color: #64748b; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
                .cert-btn-close:hover { background: #fee2e2; color: #ef4444; }
                
                .cert-preview-area { padding: 24px; display: flex; justify-content: center; width: 100%; overflow: hidden; } /* NO SCROLLING */

                /* --- RIGID CERTIFICATE DESIGN (Ensures perfect layout before scaling) --- */
                .premium-cert { position: relative; color: #0f172a; box-sizing: border-box; background: white; }
                
                .preview-mode { 
                    width: 1000px; 
                    height: 707px; 
                    box-shadow: 0 10px 25px rgba(0,0,0,0.15); 
                    border-radius: 8px; 
                    overflow: hidden; 
                }
                
                .cert-border-outer { width: 100%; height: 100%; padding: 16px; box-sizing: border-box; background: white; }
                .cert-border-inner { width: 100%; height: 100%; border: 3px solid #d4af37; padding: 12px; box-sizing: border-box; position: relative; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; }
                .cert-border-inner::before { content: ''; position: absolute; top: 6px; left: 6px; right: 6px; bottom: 6px; border: 1px solid #0f172a; pointer-events: none; }
                
                .cert-watermark { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: 0.04; pointer-events: none; z-index: 1; }
                .cert-watermark img { width: 450px; height: auto; }
                
                .cert-top { margin-bottom: 30px; z-index: 2; }
                .cert-logo { height: 70px; object-fit: contain; }
                
                .cert-body { z-index: 2; display: flex; flex-direction: column; align-items: center; width: 100%; }
                .cert-title { font-family: 'Times New Roman', serif; font-size: 42px; color: #0f172a; margin: 0 0 16px 0; letter-spacing: 4px; font-weight: 700; text-transform: uppercase; } /* MAX WEIGHT 700 */
                .cert-subtitle { font-family: Arial, sans-serif; font-size: 16px; color: #64748b; font-style: italic; margin: 0 0 12px 0; }
                .cert-vendor { font-family: 'Times New Roman', serif; font-size: 48px; color: #d0300f; margin: 0 0 24px 0; border-bottom: 2px solid #d4af37; padding-bottom: 8px; width: 75%; font-style: italic; font-weight: 700; } /* MAX WEIGHT 700 */
                .cert-text { font-family: Arial, sans-serif; font-size: 16px; color: #334155; line-height: 1.6; max-width: 80%; margin: 0; }
                
                .cert-footer { display: flex; justify-content: space-between; align-items: flex-end; width: 85%; margin-top: 50px; z-index: 2; }
                
                .cert-sig-block { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 220px; height: 120px; }
                .cert-signature-img { height: 75px; width: auto; object-fit: contain; margin-bottom: -8px; position: relative; z-index: 10; mix-blend-mode: multiply; }
                .sig-line { width: 100%; border-bottom: 1px solid #0f172a; margin-bottom: 10px; }
                .sig-text { font-family: Arial, sans-serif; font-size: 14px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; } /* MAX WEIGHT 700 */
                
                .cert-seal { background: white; border-radius: 50%; padding: 6px; box-shadow: inset 0 0 15px rgba(212,175,55,0.2); }
                
                .cert-date-block { display: flex; flex-direction: column; align-items: flex-end; width: 220px; }
                .date-lbl { font-family: Arial, sans-serif; font-size: 13px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
                .date-val { font-family: 'Times New Roman', serif; font-size: 20px; color: #0f172a; font-weight: 700; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px; width: 100%; text-align: right; } /* MAX WEIGHT 700 */
                .date-id { font-family: monospace; font-size: 12px; color: #94a3b8; }

                /* --- MAGIC 1-PAGE PDF PRINT ENGINE --- */
                .print-engine-wrapper { display: none; }

                @media print {
                    :global(body), :global(html) {
                        margin: 0 !important; padding: 0 !important; width: 100vw !important;
                        height: 100vh !important; overflow: hidden !important; background: white !important;
                    }
                    :global(body *) { visibility: hidden !important; }

                    @page { size: A4 landscape; margin: 0mm; }

                    .print-engine-wrapper, .print-engine-wrapper * { visibility: visible !important; }

                    .print-engine-wrapper {
                        display: flex !important; position: fixed !important; left: 0 !important; top: 0 !important;
                        width: 100vw !important; height: 100vh !important; align-items: center !important;
                        justify-content: center !important; z-index: 999999 !important; background: white !important;
                    }

                    .premium-cert.print-mode {
                        width: 297mm !important; height: 210mm !important; padding: 12mm !important;
                        background: white !important; border: none !important; box-shadow: none !important;
                        page-break-after: avoid !important; page-break-before: avoid !important; page-break-inside: avoid !important;
                    }
                    
                    .cert-watermark { opacity: 0.03 !important; }
                    .cert-watermark img { width: 500px !important; }
                }

                /* --- EXACT ENQUIRYMODAL (14).js MOBILE RESPONSIVENESS --- */
                @media (max-width: 900px) {
                    .cert-modal-backdrop { 
                        padding: 0; 
                        align-items: flex-end; 
                    } 
                    .cert-modal-box { 
                        border-radius: 20px 20px 0 0; 
                        max-height: 85vh; 
                        width: 100%;
                        max-width: 100%;
                        overflow-y: auto; /* Allows natural scroll on small mobile screens */
                        /* --- HIDE SCROLLBARS ON MOBILE --- */
                        scrollbar-width: none; /* Firefox */
                        -ms-overflow-style: none; /* IE and Edge */
                    }
                    /* Hides scrollbar on Chrome, Safari, Opera */
                    .cert-modal-box::-webkit-scrollbar { display: none; }
                    
                    .cert-modal-header { 
                        flex-direction: column; 
                        align-items: flex-start; 
                        gap: 16px; 
                        padding: 24px 20px; 
                    }
                    .header-actions { 
                        width: 100%; 
                        display: flex; 
                        flex-direction: row; 
                        gap: 10px; 
                    }
                    .cert-btn-print { 
                        flex: 1; 
                        justify-content: center; 
                    }
                    .cert-preview-area { 
                        padding: 20px; 
                    }
                }
            `}</style>
        </>
    );
}
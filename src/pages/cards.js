import Head from 'next/head';
import { useState, useRef } from 'react';
import { Download, Type, Calendar, MapPin, Heart, PartyPopper, Gem } from 'lucide-react';
import { toast, Toaster } from 'react-hot-toast';
import dynamic from 'next/dynamic'; // --- FIXED: Import Next.js Dynamic Module ---

// 1. Rename the main function to an internal component
function InvitationGeneratorComponent() {
    const cardRef = useRef(null);
    const [isDownloading, setIsDownloading] = useState(false);

    // --- LIVE CARD STATE ---
    const [cardData, setCardData] = useState({
        theme: 'floral-elegance', 
        eventType: 'wedding', 
        title: 'Save the Date',
        subtitle: 'For the wedding of',
        primaryName: 'Helena',
        secondaryName: 'James',
        date: 'October 24, 2025',
        time: 'At 5:00 PM',
        venue: '123 Anywhere St., Any City\nState, Country 12345',
        rsvp: 'RSVP by September 1st to 555-0123'
    });

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setCardData(prev => ({ ...prev, [name]: value }));
    };

    const setPreset = (type) => {
        if (type === 'wedding') {
            setCardData(prev => ({ ...prev, eventType: 'wedding', title: 'Save the Date', subtitle: 'For the wedding of', primaryName: 'Helena', secondaryName: 'James', theme: 'floral-elegance' }));
        } else if (type === 'engagement') {
            setCardData(prev => ({ ...prev, eventType: 'engagement', title: "You're Invited", subtitle: 'To celebrate the engagement of', primaryName: 'Sarah', secondaryName: 'Michael', theme: 'classic-gold' }));
        } else if (type === 'birthday') {
            setCardData(prev => ({ ...prev, eventType: 'birthday', title: "Let's Celebrate", subtitle: 'Join us for the birthday of', primaryName: 'Eleanor', secondaryName: '', theme: 'modern-minimal' }));
        }
    };

    // --- DOWNLOAD LOGIC (Dynamically Imported) ---
    const downloadCard = async () => {
        if (typeof window === 'undefined' || !cardRef.current) return;
        setIsDownloading(true);
        const toastId = toast.loading('Generating high-quality image...');
        
        try {
            // Dynamic import prevents Server-Side DOM crashes
            const html2canvas = (await import('html2canvas')).default;
            
            const canvas = await html2canvas(cardRef.current, {
                scale: 3, // High resolution for printing
                useCORS: true,
                allowTaint: true, // Prevents CORS blocks on external images
                backgroundColor: cardData.theme === 'floral-elegance' ? '#fffdfc' : cardData.theme === 'classic-gold' ? '#ffffff' : '#fafafa'
            });
            
            const image = canvas.toDataURL('image/jpeg', 1.0);
            const link = window.document.createElement('a');
            link.href = image;
            link.download = `${cardData.primaryName}-Invitation.jpg`;
            
            window.document.body.appendChild(link); 
            link.click();
            window.document.body.removeChild(link);
            
            toast.success('Invitation downloaded successfully!', { id: toastId });
        } catch (error) {
            console.error('Error generating image:', error);
            toast.error('Failed to generate image.', { id: toastId });
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="generator-layout">
            <Head>
                <title>Create Invitation | Management Baba</title>
                <link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Inter:wght@300;400;500&display=swap" rel="stylesheet" />
            </Head>
            <Toaster position="bottom-right" />

            {/* --- LEFT COLUMN: EDITOR CONTROLS --- */}
            <div className="editor-sidebar">
                <div className="editor-header">
                    <h2>Invitation Studio</h2>
                    <div className="header-desc">Customize your perfect digital invite.</div>
                </div>

                <div className="editor-section">
                    <label className="sec-label">Event Type</label>
                    <div className="preset-buttons">
                        <button className={`preset-btn ${cardData.eventType === 'wedding' ? 'active' : ''}`} onClick={() => setPreset('wedding')}>
                            <Heart size={16}/> <span>Wedding</span>
                        </button>
                        <button className={`preset-btn ${cardData.eventType === 'engagement' ? 'active' : ''}`} onClick={() => setPreset('engagement')}>
    <Gem size={16}/> <span>Engagement</span>
</button>
                        <button className={`preset-btn ${cardData.eventType === 'birthday' ? 'active' : ''}`} onClick={() => setPreset('birthday')}>
                            <PartyPopper size={16}/> <span>Birthday</span>
                        </button>
                    </div>
                </div>

                <div className="editor-section">
                    <label className="sec-label">Design Theme</label>
                    <select name="theme" value={cardData.theme} onChange={handleInputChange} className="form-input">
                        <option value="floral-elegance">Floral Elegance (Recommended)</option>
                        <option value="modern-minimal">Modern Minimal</option>
                        <option value="classic-gold">Classic Gold Border</option>
                    </select>
                </div>

                <div className="editor-section">
                    <label className="sec-label"><Type size={14}/> Typography & Names</label>
                    <input type="text" name="title" value={cardData.title} onChange={handleInputChange} placeholder="Heading (e.g., Save the Date)" className="form-input mb-2" />
                    <input type="text" name="subtitle" value={cardData.subtitle} onChange={handleInputChange} placeholder="Subtitle (e.g., For the wedding of)" className="form-input mb-2" />
                    
                    <div className="form-row">
                        <input type="text" name="primaryName" value={cardData.primaryName} onChange={handleInputChange} placeholder="First Name" className="form-input" />
                        {cardData.eventType !== 'birthday' && (
                            <>
                                <span className="ampersand">&</span>
                                <input type="text" name="secondaryName" value={cardData.secondaryName} onChange={handleInputChange} placeholder="Second Name" className="form-input" />
                            </>
                        )}
                    </div>
                </div>

                <div className="editor-section">
                    <label className="sec-label"><Calendar size={14}/> Date & Time</label>
                    <div className="form-row">
                        <input type="text" name="date" value={cardData.date} onChange={handleInputChange} placeholder="Date" className="form-input" />
                        <input type="text" name="time" value={cardData.time} onChange={handleInputChange} placeholder="Time" className="form-input" />
                    </div>
                </div>

                <div className="editor-section">
                    <label className="sec-label"><MapPin size={14}/> Venue & RSVP</label>
                    <textarea name="venue" value={cardData.venue} onChange={handleInputChange} placeholder="Venue Details" rows="2" className="form-input mb-2" />
                    <input type="text" name="rsvp" value={cardData.rsvp} onChange={handleInputChange} placeholder="RSVP Info" className="form-input" />
                </div>

                <div className="editor-footer">
                    <button className="download-btn" onClick={downloadCard} disabled={isDownloading}>
                        {isDownloading ? 'Generating...' : <><Download size={18} /> <span>Download High-Res Image</span></>}
                    </button>
                    <div className="help-text">Downloads as a high-quality JPG ready to share on WhatsApp or print!</div>
                </div>
            </div>

            {/* --- RIGHT COLUMN: LIVE PREVIEW --- */}
            <div className="preview-container">
                <div className="preview-wrapper">
                    
                    {/* THE EXPORTABLE CARD */}
                    <div ref={cardRef} className={`invitation-card ${cardData.theme}`}>
                        
                        {/* Corner Decors for Floral Theme */}
                        {cardData.theme === 'floral-elegance' && (
                            <>
                                <img src="https://cdn.pixabay.com/photo/2021/04/23/07/04/flowers-6200921_960_720.png" className="floral-top-left" alt="decor" crossOrigin="anonymous" />
                                <img src="https://cdn.pixabay.com/photo/2021/04/23/07/04/flowers-6200921_960_720.png" className="floral-bottom-right" alt="decor" crossOrigin="anonymous" />
                            </>
                        )}
                        
                        {/* Classic Gold Borders */}
                        {cardData.theme === 'classic-gold' && <div className="gold-border-inner"></div>}

                        <div className="card-content">
                            <div className="card-title">{cardData.title}</div>
                            <div className="card-subtitle">{cardData.subtitle}</div>
                            
                            <div className="card-names">
                                <span>{cardData.primaryName}</span>
                                {cardData.secondaryName && (
                                    <>
                                        <span className="card-ampersand"> & </span>
                                        <span>{cardData.secondaryName}</span>
                                    </>
                                )}
                            </div>

                            <div className="card-divider"></div>

                            <div className="card-details">
                                <div className="card-date">{cardData.date}</div>
                                <div className="card-time">{cardData.time}</div>
                                <div className="card-venue" style={{ whiteSpace: 'pre-line' }}>{cardData.venue}</div>
                            </div>

                            <div className="card-rsvp">{cardData.rsvp}</div>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                /* --- LAYOUT --- */
                .generator-layout { display: flex; height: 100vh; background: #f1f5f9; overflow: hidden; font-family: 'Inter', sans-serif; }
                
                /* --- SIDEBAR EDITOR --- */
                .editor-sidebar { width: 450px; background: white; height: 100%; overflow-y: auto; border-right: 1px solid #e2e8f0; padding: 30px; display: flex; flex-direction: column; flex-shrink: 0; box-shadow: 2px 0 10px rgba(0,0,0,0.02); z-index: 10; }
                .editor-header { margin-bottom: 30px; }
                .editor-header h2 { margin: 0 0 4px 0; color: #0f172a; font-size: 1.5rem; font-weight: 700; }
                .header-desc { margin: 0; color: #64748b; font-size: 0.9rem; }

                .editor-section { margin-bottom: 24px; padding-bottom: 24px; border-bottom: 1px solid #f1f5f9; }
                .sec-label { display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
                
                .preset-buttons { display: flex; gap: 8px; flex-wrap: wrap; }
                .preset-btn { flex: 1; padding: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.85rem; font-weight: 600; color: #475569; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s; }
                .preset-btn.active { background: #0f172a; color: white; border-color: #0f172a; }
                
                .form-input { width: 100%; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; font-family: inherit; transition: 0.2s; outline: none; box-sizing: border-box; }
                .form-input:focus { border-color: #0f172a; box-shadow: 0 0 0 2px rgba(15,23,42,0.1); }
                .mb-2 { margin-bottom: 12px; }
                .form-row { display: flex; align-items: center; gap: 12px; }
                .ampersand { font-weight: 700; color: #94a3b8; }

                .editor-footer { margin-top: auto; padding-top: 20px; }
                .download-btn { width: 100%; background: #d0300f; color: white; border: none; padding: 16px; border-radius: 12px; font-weight: 700; font-size: 1.05rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; box-shadow: 0 4px 12px rgba(208, 48, 15, 0.2); }
                .download-btn:hover { background: #b91c1c; transform: translateY(-2px); }
                .download-btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }
                .help-text { text-align: center; font-size: 0.75rem; color: #94a3b8; margin-top: 12px; }

                /* --- PREVIEW CONTAINER --- */
                .preview-container { flex: 1; display: flex; align-items: center; justify-content: center; padding: 40px; overflow-y: auto; background: #e2e8f0; background-image: radial-gradient(#cbd5e1 1px, transparent 1px); background-size: 20px 20px; }
                .preview-wrapper { box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); border-radius: 4px; overflow: hidden; }

                /* --- THE CARD --- */
                .invitation-card { 
                    width: 500px; height: 700px; background: #ffffff; 
                    position: relative; overflow: hidden; display: flex; 
                    align-items: center; justify-content: center; text-align: center;
                    box-sizing: border-box; padding: 40px;
                }

                .floral-elegance { background: #fffdfc; }
                .floral-top-left { position: absolute; top: -50px; left: -50px; width: 350px; opacity: 0.85; transform: rotate(180deg); pointer-events: none; }
                .floral-bottom-right { position: absolute; bottom: -50px; right: -50px; width: 350px; opacity: 0.85; pointer-events: none; }
                
                .modern-minimal { background: #fafafa; border: 20px solid #ffffff; outline: 1px solid #e2e8f0; outline-offset: -20px; }
                .classic-gold { background: #ffffff; }
                .gold-border-inner { position: absolute; inset: 20px; border: 2px solid #ca8a04; outline: 1px solid #ca8a04; outline-offset: 4px; pointer-events: none; }

                .card-content { position: relative; z-index: 5; display: flex; flex-direction: column; align-items: center; width: 100%; }
                
                .card-title { font-family: 'Great Vibes', cursive; font-size: 3.5rem; color: #0f172a; margin: 0 0 10px 0; font-weight: 400; line-height: 1; }
                .floral-elegance .card-title { color: #854d0e; }
                .classic-gold .card-title { color: #ca8a04; }

                .card-subtitle { font-family: 'Inter', sans-serif; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 3px; color: #475569; margin: 0 0 20px 0; font-weight: 500; }
                
                .card-names { font-family: 'Playfair Display', serif; font-size: 2.8rem; font-weight: 600; color: #0f172a; line-height: 1.2; margin-bottom: 24px; display: flex; flex-direction: column; }
                .card-ampersand { font-family: 'Great Vibes', cursive; font-size: 2.5rem; color: #ca8a04; margin: -10px 0; }
                
                .card-divider { width: 40px; height: 1px; background: #cbd5e1; margin: 0 auto 24px auto; }
                .floral-elegance .card-divider { background: #ca8a04; }

                .card-details { font-family: 'Playfair Display', serif; font-size: 1.1rem; color: #334155; line-height: 1.6; margin-bottom: 30px; }
                .card-date { font-weight: 700; color: #0f172a; font-size: 1.2rem; letter-spacing: 1px; margin: 0 0 4px 0; text-transform: uppercase; }
                .card-time { margin: 0 0 16px 0; font-style: italic; }
                .card-venue { margin: 0; font-family: 'Inter', sans-serif; font-size: 0.9rem; font-weight: 300; letter-spacing: 1px; text-transform: uppercase; line-height: 1.8; }
                
                .card-rsvp { font-family: 'Inter', sans-serif; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 2px; color: #64748b; margin: 0; position: absolute; bottom: -80px; width: 100%; text-align: center; }

                @media (max-width: 1024px) {
                    .generator-layout { flex-direction: column; overflow-y: auto; height: auto; }
                    .editor-sidebar { width: 100%; height: auto; border-right: none; border-bottom: 1px solid #e2e8f0; padding: 20px; }
                    .preview-container { padding: 20px; min-height: 700px; align-items: flex-start; }
                    .invitation-card { transform: scale(0.7); transform-origin: top center; }
                    .preview-wrapper { height: 500px; box-shadow: none; }
                }
            `}</style>
        </div>
    );
}

// 2. EXPORT AS DYNAMIC (Disables Server-Side Rendering specifically for this tool)
export default dynamic(() => Promise.resolve(InvitationGeneratorComponent), { ssr: false });
export default function VendorAbout({ details, liveStats }) {
    return (
        <div className="section-card about-card">
            <h3 className="section-title">About Business</h3>
            
            <p className="about-text">{details?.about || "No description provided by the vendor."}</p>
            
            <div className="divider"></div>
            
            <div className="stats-row">
                <div className="stat-item">
                    <span className="stat-lbl">EXPERIENCE</span>
                    <span className="stat-val">{details?.experience || 'N/A'} Years</span>
                </div>
                <div className="stat-item">
                    <span className="stat-lbl">RESPONSE TIME</span>
                    <span className="stat-val">{liveStats.responseTimeString}</span>
                </div>
                <div className="stat-item">
                    <span className="stat-lbl">ONGOING</span>
                    <span className="stat-val">{liveStats.ongoingCount} Events</span>
                </div>
                <div className="stat-item">
                    <span className="stat-lbl">COMPLETED</span>
                    <span className="stat-val">{liveStats.completedCount} Events</span>
                </div>
            </div>

            <style jsx>{`
                .about-card { padding: 32px; background: white; border-radius: 16px; border: 1px solid #e2e8f0; margin-bottom: 24px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
                .section-title { font-size: 1.4rem; font-weight: 700; color: #0f172a; margin: 0 0 20px 0; }
                
                .about-text { font-size: 1.05rem; color: #475569; line-height: 1.6; margin: 0; }
                
                .divider { height: 1px; background: #f1f5f9; margin: 28px 0; }
                
                .stats-row { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 20px; }
                .stat-item { display: flex; flex-direction: column; gap: 6px; }
                .stat-lbl { font-size: 0.8rem; text-transform: uppercase; color: #94a3b8; font-weight: 700; letter-spacing: 0.5px; }
                .stat-val { font-size: 1.15rem; color: #0f172a; font-weight: 700; }
                
                @media (max-width: 900px) {
                    .stats-row { grid-template-columns: 1fr 1fr; display: grid; }
                }
            `}</style>
        </div>
    );
}
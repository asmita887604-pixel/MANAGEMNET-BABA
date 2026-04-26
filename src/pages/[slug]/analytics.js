import Head from 'next/head';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { Eye, ArrowLeft, Heart, Share2, Loader, Calendar } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function VendorAnalytics() {
    const router = useRouter();
    const { slug } = router.query;
    
    const [loading, setLoading] = useState(true);
    const [rawData, setRawData] = useState([]);
    const [timeFilter, setTimeFilter] = useState('7'); // Default to 7 Days

    useEffect(() => {
        const vendorId = localStorage.getItem('vendor_id');
        if (!vendorId) {
            router.replace('/vendor/login');
            return;
        }

        const fetchAnalytics = async () => {
            try {
                const res = await fetch(`/api/analytics?vendorId=${vendorId}`);
                const data = await res.json();
                if (data.success) {
                    setRawData(data.rawData);
                }
            } catch (error) {
                console.error("Failed to load analytics", error);
            } finally {
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, []);

    // --- DATA FILTERING ENGINE ---
    const filteredData = useMemo(() => {
        if (!rawData.length) return [];
        const now = new Date();
        const daysToSubtract = parseInt(timeFilter);
        
        if (daysToSubtract === 0) return rawData; // '0' means All Time
        
        const cutoffDate = new Date(now.setDate(now.getDate() - daysToSubtract));
        return rawData.filter(row => new Date(row.date) >= cutoffDate);
    }, [rawData, timeFilter]);

    // --- CALCULATE DYNAMIC TOTALS ---
    const totals = useMemo(() => {
        return filteredData.reduce((acc, row) => ({
            page_view: acc.page_view + (row.page_view || 0),
            shortlist_add: acc.shortlist_add + (row.shortlist_add || 0),
            share: acc.share + (row.share || 0)
        }), { page_view: 0, shortlist_add: 0, share: 0 });
    }, [filteredData]);

    if (loading) {
        return (
            <div className="loader-container">
                <Loader className="spin-loader" size={40} color="#d0300f" />
                <style jsx>{`
                    .loader-container { height: 100vh; display: flex; align-items: center; justify-content: center; }
                    .spin-loader { animation: spin 1s linear infinite; }
                    @keyframes spin { 100% { transform: rotate(360deg); } }
                `}</style>
            </div>
        );
    }

    return (
        <div className="analytics-container">
            <Head><title>Profile Analytics | Management Baba</title></Head>
            
            <button onClick={() => router.back()} className="back-btn">
                <ArrowLeft size={18}/> Back to Dashboard
            </button>

            {/* HEADER & FILTER */}
            <div className="header-section">
                <div>
                    <h1 className="page-title">Audience Analytics</h1>
                    <p className="page-subtitle">Track how customers are interacting with your profile.</p>
                </div>
                
                <div className="filter-box">
                    <Calendar size={18} color="#64748b" />
                    <select 
                        value={timeFilter} 
                        onChange={(e) => setTimeFilter(e.target.value)}
                        className="filter-select"
                    >
                        <option value="7">Last 7 Days</option>
                        <option value="30">Last 30 Days</option>
                        <option value="180">Last 6 Months</option>
                        <option value="365">This Year</option>
                        <option value="0">All Time</option>
                    </select>
                </div>
            </div>

            {/* DYNAMIC TOTALS CARDS */}
            <div className="cards-grid">
                <div className="stat-card">
                    <div className="card-header">
                        <div className="icon-wrapper icon-brand"><Eye size={24}/></div>
                    </div>
                    <h2 className="stat-value">{totals.page_view}</h2>
                    <p className="stat-label">Profile Views</p>
                </div>

                <div className="stat-card">
                    <div className="card-header">
                        <div className="icon-wrapper icon-red"><Heart size={24}/></div>
                    </div>
                    <h2 className="stat-value">{totals.shortlist_add}</h2>
                    <p className="stat-label">Shortlists</p>
                </div>

                <div className="stat-card">
                    <div className="card-header">
                        <div className="icon-wrapper icon-green"><Share2 size={24}/></div>
                    </div>
                    <h2 className="stat-value">{totals.share}</h2>
                    <p className="stat-label">Profile Shares</p>
                </div>
            </div>

            {/* TIMELINE GRAPH */}
            <div className="chart-section">
                <h3 className="chart-title">Traffic Overview</h3>
                
                {filteredData.length > 0 ? (
                    <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={filteredData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis 
                                    dataKey="date" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} 
                                    tickFormatter={(val) => {
                                        const d = new Date(val);
                                        return `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
                                    }}
                                    dy={10}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} 
                                />
                                <Tooltip 
                                    contentStyle={{ 
                                        backgroundColor: '#0f172a', 
                                        borderRadius: '12px', 
                                        border: 'none', 
                                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
                                        color: '#ffffff',
                                        padding: '16px'
                                    }}
                                    itemStyle={{ fontWeight: 700, fontSize: '1rem', paddingBottom: '4px' }}
                                    labelStyle={{ color: '#94a3b8', marginBottom: '12px', fontWeight: 600, borderBottom: '1px solid #1e293b', paddingBottom: '8px' }}
                                    labelFormatter={(val) => new Date(val).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
                                    cursor={{ stroke: '#e2e8f0', strokeWidth: 2, strokeDasharray: '4 4' }}
                                />
                                <Legend wrapperStyle={{ paddingTop: '20px', fontWeight: 600, fontSize: '0.9rem' }} iconType="circle" />
                                <Line type="monotone" name="Profile Views" dataKey="page_view" stroke="#d0300f" strokeWidth={4} dot={{ r: 4, fill: '#d0300f', strokeWidth: 0 }} activeDot={{ r: 8, stroke: '#fff', strokeWidth: 2 }} />
                                <Line type="monotone" name="Shortlists" dataKey="shortlist_add" stroke="#e11d48" strokeWidth={3} dot={{ r: 3, fill: '#e11d48', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                                <Line type="monotone" name="Shares" dataKey="share" stroke="#16a34a" strokeWidth={3} dot={{ r: 3, fill: '#16a34a', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div className="empty-state">
                        No traffic data recorded in this period.
                    </div>
                )}
            </div>

            {/* --- COMPONENT STYLES --- */}
            <style jsx>{`
                .analytics-container {
                    padding: 40px;
                    max-width: 1000px;
                    margin: 0 auto;
                    font-family: 'Inter', sans-serif;
                    color: #0f172a;
                }
                
                .back-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    background: none;
                    border: none;
                    color: #64748b;
                    cursor: pointer;
                    margin-bottom: 24px;
                    font-weight: 600;
                    font-size: 1rem;
                    padding: 0;
                    transition: color 0.2s ease;
                }
                .back-btn:hover {
                    color: #0f172a;
                }

                .header-section {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-end;
                    margin-bottom: 32px;
                    flex-wrap: wrap;
                    gap: 16px;
                }
                
                .page-title {
                    font-size: 2rem;
                    color: #0f172a;
                    margin: 0 0 8px 0;
                    letter-spacing: -0.5px;
                    font-weight: 700;
                }
                
                .page-subtitle {
                    color: #64748b;
                    margin: 0;
                    font-size: 1rem;
                    font-weight: 400;
                }

                .filter-box {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    background: white;
                    padding: 8px 16px;
                    border-radius: 8px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.02);
                }

                .filter-select {
                    border: none;
                    outline: none;
                    background: transparent;
                    font-size: 0.95rem;
                    font-weight: 700;
                    color: #0f172a;
                    cursor: pointer;
                }

                .cards-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                    gap: 20px;
                    margin-bottom: 32px;
                }

                .stat-card {
                    background: white;
                    padding: 24px;
                    border-radius: 12px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.02);
                    transition: transform 0.2s ease, box-shadow 0.2s ease;
                }
                .stat-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 15px rgba(0,0,0,0.05);
                }

                .card-header {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 16px;
                }

                .icon-wrapper {
                    padding: 12px;
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                
                .icon-brand { background: #fef2f2; color: #d0300f; }
                .icon-red { background: #fff1f2; color: #e11d48; }
                .icon-green { background: #f0fdf4; color: #16a34a; }

                .stat-value {
                    font-size: 2.2rem;
                    margin: 0 0 4px 0;
                    color: #0f172a;
                    font-weight: 700;
                }

                .stat-label {
                    margin: 0;
                    color: #64748b;
                    font-weight: 600;
                    font-size: 0.95rem;
                }

                .chart-section {
                    background: white;
                    padding: 32px 24px;
                    border-radius: 12px;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.02);
                }

                .chart-title {
                    margin: 0 0 24px 0;
                    color: #0f172a;
                    font-size: 1.2rem;
                    font-weight: 700;
                }

                .chart-wrapper {
                    width: 100%;
                    height: 380px;
                }

                .empty-state {
                    height: 300px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #94a3b8;
                    background: #f8fafc;
                    border-radius: 8px;
                    font-weight: 600;
                }

                /* --- MOBILE RESPONSIVE STYLES --- */
                @media (max-width: 768px) {
                    .analytics-container {
                        padding: 16px;
                    }
                    
                    .back-btn {
                        margin-bottom: 20px;
                        font-size: 0.9rem;
                    }
                    
                    .header-section {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 16px;
                        margin-bottom: 24px;
                    }
                    
                    .page-title {
                        font-size: 1.5rem;
                    }
                    
                    .page-subtitle {
                        font-size: 0.9rem;
                    }
                    
                    .filter-box {
                        width: 100%;
                        justify-content: space-between;
                        padding: 10px 14px;
                    }
                    
                    .cards-grid {
                        grid-template-columns: 1fr;
                        gap: 12px;
                        margin-bottom: 24px;
                    }
                    
                    .stat-card {
                        padding: 16px;
                        display: flex;
                        flex-direction: column;
                        position: relative;
                    }
                    
                    .card-header {
                        margin-bottom: 8px;
                        position: absolute;
                        top: 16px;
                        right: 16px;
                    }
                    
                    .icon-wrapper {
                        padding: 8px;
                    }
                    
                    .stat-value {
                        font-size: 1.8rem;
                        margin-top: 8px;
                    }
                    
                    .chart-section {
                        padding: 20px 12px;
                    }
                    
                    .chart-title {
                        font-size: 1.1rem;
                        margin-bottom: 16px;
                    }

                    .chart-wrapper {
                        height: 280px; /* Smaller chart for mobile */
                    }
                }
            `}</style>
        </div>
    );
}
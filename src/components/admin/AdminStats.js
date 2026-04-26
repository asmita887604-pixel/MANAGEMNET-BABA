import { Users, DollarSign, Activity, AlertCircle } from 'lucide-react';

export default function AdminStats() {
    const stats = [
        { label: 'Total Revenue', value: '₹12.4L', change: '+18%', icon: <DollarSign size={22} />, color: 'bg-green-100 text-green-600' },
        { label: 'Active Vendors', value: '1,240', change: '+56', icon: <Users size={22} />, color: 'bg-blue-100 text-blue-600' },
        { label: 'Pending Approvals', value: '18', change: 'Urgent', icon: <AlertCircle size={22} />, color: 'bg-orange-100 text-orange-600' },
        { label: 'Platform Traffic', value: '45k', change: '+12%', icon: <Activity size={22} />, color: 'bg-purple-100 text-purple-600' },
    ];

    return (
        <div className="stats-grid">
            {stats.map((stat, i) => (
                <div key={i} className="stat-card">
                    <div className="top-row">
                        <div className={`icon-box ${stat.color}`}>{stat.icon}</div>
                        <span className="badge">{stat.change}</span>
                    </div>
                    <h3>{stat.value}</h3>
                    <p>{stat.label}</p>
                </div>
            ))}
            <style jsx>{`
                .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 24px; margin-bottom: 30px; }
                .stat-card { background: white; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0,0,0,0.02); transition: transform 0.2s; }
                .stat-card:hover { transform: translateY(-4px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }
                
                .top-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
                .icon-box { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
                
                /* Tailwind-like utilities for JSX */
                .bg-green-100 { background: #dcfce7; color: #166534; }
                .bg-blue-100 { background: #dbeafe; color: #1e40af; }
                .bg-orange-100 { background: #ffedd5; color: #c2410c; }
                .bg-purple-100 { background: #f3e8ff; color: #6b21a8; }

                .badge { font-size: 0.75rem; font-weight: 600; padding: 4px 8px; background: #f8fafc; border-radius: 6px; color: #64748b; border: 1px solid #e2e8f0; }
                h3 { font-size: 2rem; font-weight: 700; color: #0f172a; margin: 0; line-height: 1; }
                p { color: #64748b; font-size: 0.95rem; margin: 8px 0 0 0; }
            `}</style>
        </div>
    );
}
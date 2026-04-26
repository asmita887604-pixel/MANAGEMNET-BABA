import DashboardLayout from '../../components/customer/DashboardLayout';
import CustomerReferAndEarn from '../../components/customer/CustomerReferAndEarn';

export default function CustomerReferPage() {
    return (
        <DashboardLayout title="Refer & Earn">
            
            
            {/* INJECTS THE REFERRAL LOGIC UI WE JUST BUILT */}
            <div className="fade-in" style={{ animationDelay: '0.1s' }}>
                <CustomerReferAndEarn />
            </div>

            <style jsx>{`
                .page-header { margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
                .page-header h2 { margin: 0 0 8px 0; font-size: 1.5rem; color: #0f172a; font-weight: 700; }
                .page-header p { margin: 0; color: #64748b; font-size: 0.95rem; }
                
                .fade-in { animation: fadeIn 0.4s ease forwards; opacity: 0; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </DashboardLayout>
    );
}
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Home, MoveLeft, AlertCircle } from 'lucide-react';

export default function Custom404() {
    const router = useRouter();
    const BRAND_COLOR = '#d0300f';

    return (
        <div className="error-root">
            <Head>
                <title>Page Not Found | Management Baba</title>
                <meta name="viewport" content="width=device-width, initial-scale=1" />
            </Head>

            <div className="container">
                {/* Visual Icon/Graphic */}
                <div className="icon-wrapper">
                    <AlertCircle size={64} strokeWidth={1.5} color={BRAND_COLOR} />
                </div>

                {/* Main 404 Text */}
                <h1 className="error-code">404</h1>
                
                <h2 className="error-title">Page Not Found</h2>
                
                <p className="error-desc">
                    The page you are looking for might have been removed, had its name changed, 
                    or is temporarily unavailable.
                </p>

                {/* Action Buttons */}
                <div className="action-row">
                    <button className="btn-primary" onClick={() => router.push('/')}>
                        <Home size={18} /> Back to Home
                    </button>
                    
                    <button className="btn-secondary" onClick={() => router.back()}>
                        <MoveLeft size={18} /> Go Back
                    </button>
                </div>
            </div>

            <style jsx>{`
                .error-root {
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background-color: #0f172a; /* Brand Dark Slate */
                    color: white;
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                    position: relative;
                    overflow: hidden;
                }

                /* Subtle Background Glow Effect */
                .error-root::before {
                    content: '';
                    position: absolute;
                    top: -20%;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 600px;
                    height: 600px;
                    background: radial-gradient(circle, rgba(208, 48, 15, 0.15) 0%, rgba(15, 23, 42, 0) 70%);
                    z-index: 0;
                    pointer-events: none;
                }

                .container {
                    position: relative;
                    z-index: 1;
                    text-align: center;
                    max-width: 500px;
                    padding: 2rem;
                }

                .icon-wrapper {
                    margin-bottom: 1rem;
                    display: inline-flex;
                    padding: 1rem;
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 50%;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }

                .error-code {
                    font-size: 8rem;
                    font-weight: 700;
                    line-height: 1;
                    margin: 0;
                    background: linear-gradient(135deg, #fff 30%, ${BRAND_COLOR} 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    letter-spacing: -4px;
                }

                .error-title {
                    font-size: 2rem;
                    font-weight: 700;
                    margin: 0.5rem 0 1rem;
                    color: white;
                }

                .error-desc {
                    color: #94a3b8; /* Slate-400 */
                    font-size: 1.05rem;
                    line-height: 1.6;
                    margin-bottom: 2.5rem;
                }

                /* --- Buttons --- */
                .action-row {
                    display: flex;
                    gap: 1rem;
                    justify-content: center;
                }

                .btn-primary {
                    background: ${BRAND_COLOR};
                    color: white;
                    border: none;
                    padding: 12px 24px;
                    border-radius: 8px;
                    font-weight: 600;
                    font-size: 0.95rem;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    transition: all 0.2s ease;
                }
                .btn-primary:hover {
                    background: #b91c1c; /* Darker Red */
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(208, 48, 15, 0.3);
                }

                .btn-secondary {
                    background: transparent;
                    color: #cbd5e1;
                    border: 1px solid #334155;
                    padding: 12px 24px;
                    border-radius: 8px;
                    font-weight: 600;
                    font-size: 0.95rem;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    transition: all 0.2s ease;
                }
                .btn-secondary:hover {
                    background: rgba(255, 255, 255, 0.05);
                    border-color: #cbd5e1;
                    color: white;
                }

                /* --- Responsive --- */
                @media (max-width: 600px) {
                    .error-code { font-size: 6rem; }
                    .error-title { font-size: 1.5rem; }
                    .action-row { flex-direction: column; width: 100%; }
                    .btn-primary, .btn-secondary { width: 100%; justify-content: center; }
                }
            `}</style>
        </div>
    );
}
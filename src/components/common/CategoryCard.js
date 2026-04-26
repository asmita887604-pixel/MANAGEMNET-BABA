import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export default function CategoryCard({ name, count, image, slug }) {
    return (
        <Link href={`/vendors/${slug}`} className="card-link">
            <div className="cat-card">
            <div className="img-wrapper">
                    <Image 
                        src={image} 
                        alt={name} 
                        fill 
                        sizes="(max-width: 768px) 50vw, 200px"
                        style={{ objectFit: 'cover' }}
                        priority={true} /* --- FIXED: Forces instant pre-loading without waiting for scroll --- */
                    />
                </div>
                <div className="card-content">
                    <h3 className="cat-name">{name}</h3>
                    <div className="cat-meta">
                        <span className="count">{count}</span>
                        <ChevronRight size={14} className="icon"/>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .card-link { text-decoration: none; display: block; height: 100%; }
                
                .cat-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    overflow: hidden;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    transition: all 0.2s ease;
                }
                .cat-card:hover {
                    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
                    transform: translateY(-4px);
                    border-color: #cbd5e1;
                }

                .img-wrapper {
                    position: relative;
                    width: 100%;
                    padding-top: 75%; /* 4:3 Aspect Ratio */
                    background: #f1f5f9;
                }

                .card-content {
                    padding: 12px 16px;
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                }

                .cat-name {
                    font-size: 1rem;
                    font-weight: 700;
                    color: #0f172a;
                    margin: 0 0 4px 0;
                }

                .cat-meta {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    color: #64748b;
                    font-size: 0.85rem;
                }

                .icon { 
                    opacity: 0.6; 
                    transition: transform 0.2s;
                }
                .cat-card:hover .icon {
                    transform: translateX(3px);
                    color: #d0300f; /* Brand Color */
                    opacity: 1;
                }
            `}</style>
        </Link>
    );
}
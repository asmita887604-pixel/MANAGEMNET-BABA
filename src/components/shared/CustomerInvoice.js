import { useRef, useState } from 'react';
import { X, Download, ShieldCheck, Clock, MapPin, Phone, Mail } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export default function CustomerInvoice({ booking, onClose }) {
    const invoiceRef = useRef(null);
    const [isGenerating, setIsGenerating] = useState(false);

    if (!booking) return null;

    // --- FINANCIAL MATH (100% ALIGNED WITH PACKAGE BUILDER) ---
    let sDetails = booking.service_details || {};
    if (typeof sDetails === 'string') try { sDetails = JSON.parse(sDetails); } catch(e) {}
    
    const getNum = (v) => parseInt(String(v).replace(/[^0-9]/g, ''), 10) || 0;

    // 1. Package Math (Extract Final Package Price, Calculate Base)
    // Fetches EXACTLY from the Package Builder's saved `price` field
    const packageFinalPrice = getNum(sDetails.price) || 0;
    const packageBasePrice = Math.round(packageFinalPrice / 1.18);

    // 2. Add-on Math (Extract Final Addon Price, Multiply by Qty, Calculate Base)
    // Fetches EXACTLY from the Package Builder's saved `addon_price` field
    const extraQty = parseInt(sDetails.extraUnits || sDetails.details?.extraUnits) || 0;
    const addonFinalPricePerUnit = getNum(sDetails.addon_price) || 0;
    const addonTotalFinalPrice = extraQty * addonFinalPricePerUnit;
    const addonTotalBasePrice = Math.round(addonTotalFinalPrice / 1.18);

    // 3. Grand Totals
    const totalBaseAmount = packageBasePrice + addonTotalBasePrice;
    const grandTotalFinal = packageFinalPrice + addonTotalFinalPrice;
    const totalGstAmount = grandTotalFinal - totalBaseAmount;

    // 4. Payments
    const advancePaid = Math.round(grandTotalFinal * 0.30);
    let cashReceived = 0;
    let lastPaymentDate = null;

    if (Array.isArray(sDetails.cash_transactions)) {
        sDetails.cash_transactions.forEach(tx => {
            cashReceived += (parseInt(tx.amount) || 0);
            if (tx.date) lastPaymentDate = tx.date; // Tracks the date of the newest payment
        });
    }
    
    let balanceDue = grandTotalFinal - advancePaid - cashReceived;
    if (balanceDue < 0) balanceDue = 0;

    // --- LEGAL INVOICE & DATE LOGIC ---
    const isFullyPaid = balanceDue === 0;
    const documentType = isFullyPaid ? "TAX INVOICE" : "PAYMENT RECEIPT";
    const invoiceNumber = isFullyPaid ? `INV-${new Date(booking.created_at).getFullYear()}-${booking.id.substring(0, 6).toUpperCase()}` : "PENDING FULL PAYMENT";
    
    // THE DATE FIX: If fully paid, use the date the last payment cleared or the booking was marked completed
    let finalDocDate = booking.created_at;
    if (isFullyPaid) {
        finalDocDate = lastPaymentDate || booking.updated_at || booking.created_at;
    }
    const documentDate = new Date(finalDocDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    // --- ROBUST CUSTOMER DATA FETCHING ---
    const custName = booking.customers?.name || sDetails.customer_name || sDetails.customerName || sDetails.name || 'Customer';
    const custPhone = booking.customers?.phone || sDetails.customer_mobile || sDetails.customerPhone || sDetails.phone || sDetails.mobile || 'N/A';
    const custEmail = booking.customers?.email || sDetails.customer_email || sDetails.customerEmail || sDetails.email || sDetails.contactEmail || booking.customer_email || booking.email || 'N/A';

    // --- A4 PDF GENERATOR (OPTIMIZED) ---
    const generatePDF = async () => {
        setIsGenerating(true);
        try {
            const element = invoiceRef.current;
            const canvas = await html2canvas(element, { scale: 2, useCORS: true, logging: false });
            
            // Compressed JPEG format fixes the 10MB file size issue
            const imgData = canvas.toDataURL('image/jpeg', 0.80);
            
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            
            pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
            pdf.save(`${documentType.replace(' ', '_')}_${booking.id.substring(0, 8)}.pdf`);
        } catch (error) {
            console.error("PDF Generation Failed", error);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="invoice-modal-overlay">
            <div className="invoice-modal-container">
                
                {/* MODAL HEADER CONTROLS */}
                <div className="invoice-controls">
                    <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.1rem' }}>Document Viewer</h3>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button onClick={generatePDF} disabled={isGenerating} className="btn-download">
                            <Download size={16} /> {isGenerating ? 'Generating PDF...' : 'Download A4 PDF'}
                        </button>
                        <button onClick={onClose} className="btn-close"><X size={20} /></button>
                    </div>
                </div>

                {/* --- EXACT A4 PRINTABLE AREA --- */}
                <div className="a4-wrapper">
                    <div className="a4-document" ref={invoiceRef}>
                        
                        {/* DOC HEADER */}
                        <div className="doc-header">
                            <div className="company-info">
                                <img src="/Management-Baba.png" alt="Management Baba" className="brand-logo" />
                                <p>Gandhi Chowk Madhuban<br/>East Champaran, Bihar - 845420, India<br/>GSTIN: 22AAAAA0000A1Z5</p>
                            </div>
                            <div className="doc-meta">
                                <h2 className="text-brand">{documentType}</h2>
                                <div className="meta-grid">
                                    <span>Document No:</span> <strong>{invoiceNumber}</strong>
                                    <span>Date:</span> <strong>{documentDate}</strong>
                                    <span>Booking ID:</span> <strong>#{booking.id.substring(0, 8).toUpperCase()}</strong>
                                </div>
                            </div>
                        </div>

                        {/* PARTIES INFO */}
                        <div className="parties-section">
                            <div className="party-box">
                                <div className="party-title text-brand">Billed To (Customer):</div>
                                <strong>{custName}</strong>
                                <span><Phone size={12}/> +91 {custPhone.replace('+91', '').trim()}</span>
                                <span><Mail size={12}/> {custEmail}</span>
                            </div>
                            <div className="party-box text-right">
                                <div className="party-title text-brand">Service Provider (Vendor):</div>
                                <strong>{booking.vendors?.name || 'Assigned Vendor'}</strong>
                                <span>{booking.vendors?.category || 'Service'} Category</span>
                                <span>Event Date: {sDetails.event_dates || new Date(booking.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>

                        {/* EXPLICIT COMPONENT TABLE */}
                        <table className="invoice-table">
                            <thead>
                                <tr>
                                    <th style={{ textAlign: 'left' }}>Description of Service</th>
                                    <th style={{ textAlign: 'center' }}>Qty</th>
                                    <th style={{ textAlign: 'right' }}>Base Price (W/O GST)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {/* BASE PACKAGE ROW */}
                                <tr>
                                    <td>
                                        <strong>{sDetails.name || 'Event Booking Service'}</strong>
                                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                                            Base Package (Includes {sDetails.unit_count || 1} {sDetails.unit_type || 'Unit'})
                                            <br/>Venue: {sDetails.location || 'Not Specified'}
                                        </div>
                                    </td>
                                    <td style={{ textAlign: 'center', fontWeight: '600' }}>1</td>
                                    <td style={{ textAlign: 'right', fontWeight: '600', fontSize: '1.05rem' }}>₹{packageBasePrice.toLocaleString()}</td>
                                </tr>

                                {/* DYNAMIC ADD-ON ROW */}
                                {extraQty > 0 && (
                                    <tr>
                                        <td>
                                            <strong>Extra {sDetails.unit_type?.replace(/s$/, '') || 'Unit'} Add-ons</strong>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                                                Additional units requested beyond base package
                                            </div>
                                        </td>
                                        <td style={{ textAlign: 'center', fontWeight: '600' }}>{extraQty}</td>
                                        <td style={{ textAlign: 'right', fontWeight: '600', fontSize: '1.05rem' }}>₹{addonTotalBasePrice.toLocaleString()}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>

                        {/* FINANCIAL SUMMARY */}
                        <div className="summary-section">
                            <div className="payment-status-box">
                                <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>Payment Status</div>
                                {isFullyPaid ? (
                                    <div className="status-badge paid"><ShieldCheck size={24}/> FULLY PAID</div>
                                ) : (
                                    <div className="status-badge partial"><Clock size={24}/> BALANCE PENDING</div>
                                )}
                            </div>

                            <div className="totals-box">
                                <div className="total-row">
                                    <span>Total Base Value:</span>
                                    <span>₹{totalBaseAmount.toLocaleString()}</span>
                                </div>
                                <div className="total-row">
                                    <span>Add: 18% GST:</span>
                                    <span>₹{totalGstAmount.toLocaleString()}</span>
                                </div>
                                
                                <div className="total-row final text-brand" style={{ borderTop: '2px solid #e2e8f0', paddingTop: '10px', margin: '4px 0 10px 0' }}>
                                    <span>Final Invoice Value:</span>
                                    <span>₹{grandTotalFinal.toLocaleString()}</span>
                                </div>

                                <div className="total-row advance">
                                    <span>Less: Advance Paid (Platform):</span>
                                    <span>- ₹{advancePaid.toLocaleString()}</span>
                                </div>
                                {cashReceived > 0 && (
                                    <div className="total-row advance">
                                        <span>Less: Cash/Online Received:</span>
                                        <span>- ₹{cashReceived.toLocaleString()}</span>
                                    </div>
                                )}
                                
                                {balanceDue > 0 && (
                                    <div className="total-row final text-red" style={{ borderTop: '2px dashed #cbd5e1', paddingTop: '10px', marginTop: '6px' }}>
                                        <span>Balance Due:</span>
                                        <span>₹{balanceDue.toLocaleString()}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* FOOTER & TERMS */}
                        <div className="doc-footer">
                            <p className="text-brand"><strong>Terms & Conditions:</strong></p>
                            <ol>
                                <li>This is a digitally generated document and does not require a physical signature.</li>
                                <li>{isFullyPaid ? 'This document serves as a final tax invoice for the completed service.' : 'This document is a temporary payment receipt. A final Tax Invoice will be generated upon full settlement of the balance due.'}</li>
                                <li>For support, please contact support@managementbaba.com.</li>
                            </ol>
                        </div>

                    </div>
                </div>
            </div>

            <style jsx>{`
                .invoice-modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.8); backdrop-filter: blur(4px); z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 20px; }
                .invoice-modal-container { background: #f1f5f9; width: 100%; max-width: 900px; max-height: 95vh; border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); }
                
                .invoice-controls { background: white; padding: 16px 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; z-index: 10; }
                .btn-download { background: #d0300f; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: 0.2s; }
                .btn-download:hover:not(:disabled) { background: #b0260b; }
                .btn-download:disabled { opacity: 0.7; cursor: wait; }
                .btn-close { background: #f1f5f9; border: none; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #475569; }
                .btn-close:hover { background: #e2e8f0; color: #d0300f; }

                /* A4 PDF CONTAINER */
                .a4-wrapper { flex: 1; overflow-y: auto; padding: 32px; display: flex; justify-content: center; background: #e2e8f0; }
                .a4-document { 
                    background: white; 
                    width: 210mm; 
                    min-height: 297mm; 
                    padding: 20mm; 
                    box-sizing: border-box; 
                    box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); 
                    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                    color: #0f172a;
                }

                /* INVOICE STYLING */
                .doc-header { display: flex; justify-content: space-between; border-bottom: 3px solid #d0300f; padding-bottom: 24px; margin-bottom: 24px; }
                .brand-logo { height: 60px; object-fit: contain; margin-bottom: 12px; }
                .company-info p { margin: 0; font-size: 0.85rem; color: #475569; line-height: 1.5; }
                
                .doc-meta { text-align: right; }
                .doc-meta h2 { margin: 0 0 12px 0; font-size: 1.8rem; font-weight: 900; letter-spacing: 1px; }
                .text-brand { color: #d0300f !important; }
                .text-red { color: #dc2626 !important; }
                
                .meta-grid { display: grid; grid-template-columns: auto auto; gap: 6px 12px; text-align: left; font-size: 0.85rem; background: #fff5f3; padding: 12px; border-radius: 6px; border: 1px solid #fee2e2; }
                .meta-grid span { color: #64748b; font-weight: 600; text-transform: uppercase; }

                .parties-section { display: flex; justify-content: space-between; margin-bottom: 32px; }
                .party-box { display: flex; flex-direction: column; gap: 4px; font-size: 0.9rem; }
                .party-title { font-size: 0.75rem; text-transform: uppercase; font-weight: 700; margin-bottom: 4px; }
                .party-box strong { font-size: 1.1rem; color: #0f172a; }
                .party-box span { display: flex; align-items: center; gap: 6px; color: #334155; }
                .text-right { text-align: right; align-items: flex-end; }

                .invoice-table { width: 100%; border-collapse: collapse; margin-bottom: 32px; }
                .invoice-table th { background: #d0300f; color: white; padding: 12px 16px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.5px; }
                .invoice-table td { padding: 16px; border-bottom: 1px solid #e2e8f0; }

                .summary-section { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
                .status-badge { display: inline-flex; align-items: center; gap: 8px; font-size: 1.25rem; font-weight: 900; padding: 12px 24px; border-radius: 8px; border: 2px solid; }
                .status-badge.paid { color: #16a34a; border-color: #16a34a; background: #f0fdf4; }
                .status-badge.partial { color: #b45309; border-color: #b45309; background: #fffbeb; }

                .totals-box { width: 380px; display: flex; flex-direction: column; gap: 6px; }
                .total-row { display: flex; justify-content: space-between; font-size: 0.95rem; font-weight: 600; color: #334155; }
                .total-row.advance { color: #64748b; font-size: 0.9rem; }
                .total-row.final { font-size: 1.3rem; font-weight: 900; }

                .doc-footer { border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 0.75rem; color: #64748b; }
                .doc-footer ol { padding-left: 16px; margin-top: 8px; line-height: 1.6; }

                @media (max-width: 768px) {
                    .a4-wrapper { padding: 16px; }
                    .a4-document { transform: scale(0.45); transform-origin: top center; margin-bottom: -400px; }
                }
                @media (max-width: 480px) {
                    .a4-document { transform: scale(0.35); margin-bottom: -500px; }
                }
            `}</style>
        </div>
    );
}
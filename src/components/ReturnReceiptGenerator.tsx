'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import jsPDF from 'jspdf';
import { toJpeg } from 'html-to-image';
import Swal from 'sweetalert2';
import { parseOrderItems } from '@/utils/order-utils';

export type ReceiptData = {
  id: string;
  customer: string;
  phone: string;
  address?: string;
  institution?: string;
  items: string;
  itemsJson?: string;
  total?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  dpNominal?: number;
  discountAmount?: number;
  startDate?: string;
  endDate?: string;
  transferUrl?: string | null;
};

export interface ReturnReceiptRef {
  generateAndSend: (data: ReceiptData, skipWa?: boolean) => Promise<void>;
}

const ReturnReceiptGenerator = forwardRef<ReturnReceiptRef, {}>((props, ref) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);

  useImperativeHandle(ref, () => ({
    generateAndSend: async (data: ReceiptData, skipWa?: boolean) => {
      setReceiptData(data);
      // Wait for React to render the data
      await new Promise(r => setTimeout(r, 200));

      if (!receiptRef.current) return;
      
      try {
        const page1 = receiptRef.current.querySelector('#receipt-page') as HTMLElement;
        const page2 = receiptRef.current.querySelector('#receipt-page-2') as HTMLElement;
        
        const imgData1 = await toJpeg(page1, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8 });
        const imgData2 = page2 ? await toJpeg(page2, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8 }) : null;
        
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const imgProps = pdf.getImageProperties(imgData1);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
        pdf.addImage(imgData1, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        
        if (imgData2) {
          pdf.addPage();
          const imgProps2 = pdf.getImageProperties(imgData2);
          const pdfHeight2 = (imgProps2.height * pdfWidth) / imgProps2.width;
          pdf.addImage(imgData2, 'JPEG', 0, 0, pdfWidth, pdfHeight2);
        }
        
        pdf.save(`${data.id}_Nota_Pengembalian_${data.customer.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
        const pdfBlob = pdf.output('blob');
        const filename = `${data.id}_Nota_Pengembalian_${data.customer.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

        if (!skipWa) {
          // Format Phone Number to WhatsApp format
          let formattedPhone = (data.phone || '').trim().replace(/\D/g, '');
          if (formattedPhone.startsWith('0')) formattedPhone = '62' + formattedPhone.substring(1);
          
          const message = `Halo ${data.customer}, terima kasih telah mengembalikan alat yang disewa di Skyrent (Order: *${data.id}*). Status pesanan sudah dinyatakan SELESAI dan LUNAS.\n\nBerikut lampiran nota pengembalian alat Anda.`;
          
          const formData = new FormData();
          formData.append('phone', formattedPhone);
          formData.append('orderId', data.id);
          formData.append('message', message);
          formData.append('file', pdfBlob, filename);
          formData.append('filename', filename);

          const waRes = await fetch('/api/whatsapp', {
            method: 'POST',
            body: formData
          });
          const waData = await waRes.json();
          
          if (!waData.success) {
            console.error("WhatsApp Bot WA failed:", waData.error);
          }
        }

      } catch (error: any) {
        console.error(error);
        Swal.fire('Gagal', 'Gagal membuat Nota Pengembalian: ' + error.message, 'error');
      }
    }
  }));

  if (!receiptData) return null;

  return (
    <div ref={receiptRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}>
      <div id="receipt-page" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #16a34a', paddingBottom: '24px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
             <img src="/logo.png" alt="Skyrent Logo" style={{ height: '80px', objectFit: 'contain' }} onError={(e) => e.currentTarget.style.display = 'none'} />
             <div>
               <h1 style={{ fontSize: '36px', fontWeight: '800', color: '#16a34a', margin: 0 }}>SKYRENT</h1>
               <p style={{ color: '#191919', marginTop: '4px', margin: 0, fontWeight: '600', fontSize: '14px' }}>Camera Rental & Accessories</p>
             </div>
          </div>
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#16a34a', margin: 0 }}>NOTA PENGEMBALIAN</h2>
            <p style={{ color: '#666666', fontWeight: '500', margin: 0 }}>{receiptData.id}</p>
            <p style={{ color: '#666666', marginTop: '8px', margin: 0 }}>Tanggal Selesai: {new Date().toLocaleDateString('id-ID')}</p>
          </div>
        </div>

        <div style={{ marginBottom: '40px', backgroundColor: '#f0fdf4', padding: '24px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
          <h3 style={{ color: '#166534', fontWeight: 'bold', marginBottom: '8px', textTransform: 'uppercase', fontSize: '14px', letterSpacing: '0.05em', margin: 0 }}>Detail Pelanggan:</h3>
          <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#191919', margin: '8px 0' }}>{receiptData.customer}</p>
          {receiptData.institution && (
            <p style={{ color: '#166534', margin: '4px 0', fontWeight: 'bold', fontSize: '14px' }}>{receiptData.institution}</p>
          )}
          <p style={{ color: '#4b5563', margin: '4px 0' }}>{receiptData.phone}</p>
          <p style={{ color: '#4b5563', margin: '4px 0' }}>{receiptData.address || '-'}</p>
          
          <div style={{ marginTop: '15px' }}>
            {receiptData && (() => {
              const parsed = parseOrderItems(receiptData);
              
              if (!parsed.hasParsedItems) {
                return (
                  <div style={{ backgroundColor: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                    <h4 style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '8px', color: '#1f2937' }}>Daftar Alat</h4>
                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#4b5563', lineHeight: '1.6' }}>
                      {receiptData.items.split(/,\s*(?![^()]*\))/g).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                );
              }

              return (
                <div style={{ backgroundColor: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '8px', color: '#1f2937' }}>Daftar Sewa Awal</h4>
                  <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse', marginBottom: '8px' }}>
                    <tbody>
                      {parsed.originalItems.map((item: any, idx: number) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                          <td style={{ padding: '4px 0', color: '#4b5563' }}>{item.name}</td>
                          <td style={{ padding: '4px 0', color: '#1f2937', fontWeight: 'bold', textAlign: 'right' }}>{item.qty}x</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {parsed.addedItems.length > 0 && (
                    <>
                      <h4 style={{ fontSize: '13px', fontWeight: 'bold', margin: '12px 0 8px', color: '#0369a1' }}>Tambahan Sewa</h4>
                      <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                        <tbody>
                          {parsed.addedItems.map((item: any, idx: number) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                              <td style={{ padding: '4px 0', color: '#4b5563' }}>{item.name}</td>
                              <td style={{ padding: '4px 0', color: '#1f2937', fontWeight: 'bold', textAlign: 'right' }}>{item.qty}x</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          {/* LUNAS STAMP */}
          <div style={{ padding: '16px 32px', borderRadius: '12px', border: '4px solid #16a34a', transform: 'rotate(-5deg)' }}>
            <h1 style={{ color: '#16a34a', margin: 0, fontSize: '36px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              LUNAS & SELESAI
            </h1>
            <p style={{ margin: 0, textAlign: 'center', fontWeight: 'bold', color: '#15803d', fontSize: '12px', marginTop: '4px' }}>Alat sudah diterima kembali</p>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <div style={{ width: '300px', backgroundColor: '#f0fdf4', padding: '24px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
              {receiptData && (() => {
                  const parsed = parseOrderItems(receiptData);
                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ color: '#6b7280', fontSize: '12px' }}>Metode Pembayaran:</span>
                        <span style={{ color: '#1f2937', fontWeight: 'bold', fontSize: '12px' }}>{receiptData.paymentMethod || 'Cash'}</span>
                      </div>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ color: '#6b7280', fontSize: '12px' }}>Subtotal:</span>
                        <span style={{ color: '#1f2937', fontSize: '12px' }}>Rp {parsed.subTotal.toLocaleString('id-ID')}</span>
                      </div>

                      {parsed.discountAmount > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#059669', fontWeight: 'bold', fontSize: '12px' }}>
                          <span>Diskon:</span>
                          <span>- Rp {parsed.discountAmount.toLocaleString('id-ID')}</span>
                        </div>
                      )}
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid #e5e7eb', marginTop: '8px', fontSize: '14px', fontWeight: 'bold', color: '#111827' }}>
                        <span>Grand Total Lunas:</span>
                        <span>Rp {parsed.newGrandTotal.toLocaleString('id-ID')}</span>
                      </div>
                    </>
                  );
                })()}
            </div>
          </div>
        </div>

      </div>

      {/* PAGE 2: Transfer Proof (Optional) */}
      {receiptData.transferUrl && (
        <div id="receipt-page-2" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderTop: '8px solid #16a34a' }}>
          <div style={{ marginBottom: '40px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#15803d', borderBottom: '2px solid #bbf7d0', display: 'inline-block', paddingBottom: '8px', paddingLeft: '32px', paddingRight: '32px', margin: 0 }}>LAMPIRAN BUKTI TRANSFER</h2>
          </div>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
            <img src={receiptData.transferUrl} alt="Bukti Transfer" style={{ maxWidth: '100%', maxHeight: '900px', objectFit: 'contain', borderRadius: '12px', border: '2px solid #e5e7eb' }} crossOrigin="anonymous" />
          </div>
        </div>
      )}
    </div>
  );
});

export default ReturnReceiptGenerator;

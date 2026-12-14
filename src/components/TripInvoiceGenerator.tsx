'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import jsPDF from 'jspdf';
import { toJpeg } from 'html-to-image';

export type TripInvoiceData = {
  id: string;
  agen: string;
  keterangan: string;
  mulai: string;
  selesai: string;
  nominal: number;
  phone: string;
};

export interface TripInvoiceRef {
  generateAndSend: (data: TripInvoiceData, skipWa?: boolean) => Promise<{ waSent: boolean; waError?: string }>;
}

const TripInvoiceGenerator = forwardRef<TripInvoiceRef, {}>((props, ref) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<TripInvoiceData | null>(null);

  useImperativeHandle(ref, () => ({
    generateAndSend: async (invoiceData: TripInvoiceData, skipWa?: boolean) => {
      setData(invoiceData);
      // Wait for React to render the data
      await new Promise(r => setTimeout(r, 300));

      if (!invoiceRef.current) return { waSent: false, waError: 'Template invoice belum siap.' };
      
      try {
        const page1 = invoiceRef.current.querySelector('#trip-invoice-page') as HTMLElement;
        const imgData = await toJpeg(page1, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true });
        
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        
        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        
        const filename = `${invoiceData.id}_Invoice_Trip_${invoiceData.agen.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
        pdf.save(filename);
        
        const pdfBlob = pdf.output('blob');

        let waSent = false;
        let waError: string | undefined;

        if (!skipWa && invoiceData.phone) {
          // Format Phone Number to WhatsApp format
          let formattedPhone = (invoiceData.phone || '').trim().replace(/\D/g, '');
          if (formattedPhone.startsWith('0')) formattedPhone = '62' + formattedPhone.substring(1);
          else if (formattedPhone.startsWith('8')) formattedPhone = '62' + formattedPhone;
          
          const message = `Halo ${invoiceData.agen}, berikut kami lampirkan Invoice untuk kegiatan Trip:\n\n*Keterangan:* ${invoiceData.keterangan}\n*Periode:* ${invoiceData.mulai} s/d ${invoiceData.selesai}\n*Total Tagihan:* Rp ${invoiceData.nominal.toLocaleString('id-ID')}\n\nTerima kasih atas kerjasamanya!`;
          
          const formData = new FormData();
          formData.append('phone', formattedPhone);
          formData.append('orderId', invoiceData.id);
          formData.append('message', message);
          formData.append('file', pdfBlob, filename);
          formData.append('filename', filename);

          try {
            const waRes = await fetch('/api/whatsapp', {
              method: 'POST',
              body: formData
            });
            let waData: any = null;
            try {
              waData = await waRes.json();
            } catch {
              waData = { success: false, error: `Respons server tidak valid (HTTP ${waRes.status}).` };
            }
            
            if (!waData?.success) {
              waError = waData?.error || 'Gagal mengirim WhatsApp.';
              console.error("WhatsApp Bot WA failed:", waError);
            } else {
              waSent = true;
            }
          } catch (waFetchError: any) {
            waError = waFetchError?.message || 'Gagal menghubungi server WhatsApp.';
            console.error('WA Error:', waError);
          }
        }

        return { waSent, waError };
      } catch (error: any) {
        console.error("Failed to generate PDF", error);
        return { waSent: false, waError: error?.message || 'Gagal membuat PDF invoice.' };
      }
    }
  }));

  if (!data) {
    return <div ref={invoiceRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}></div>;
  }

  return (
    <div ref={invoiceRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}>
      <div id="trip-invoice-page" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0284c7', paddingBottom: '24px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <img src="/logo.png" alt="MM Tour and Travel Logo" style={{ height: '80px', objectFit: 'contain' }} onError={(e) => e.currentTarget.style.display = 'none'} />
            <div>
              <h1 style={{ fontSize: '36px', fontWeight: '800', color: '#0284c7', margin: 0 }}>MM TOUR AND TRAVEL</h1>
              <p style={{ color: '#191919', marginTop: '4px', margin: 0, fontWeight: '600', fontSize: '14px' }}>Camera Rental & Accessories</p>
              <p style={{ color: '#666666', marginTop: '4px', margin: 0, fontSize: '11px', maxWidth: '350px', lineHeight: '1.4' }}>
                Jl. Kemuning Perumahan Villa Ijen No.Blok B7, Watubuncul, Boyolangu, Kec. Glagah, Kabupaten Banyuwangi, Jawa Timur 68424<br/>
                📞 +62 812-4904-4638
              </p>
            </div>
          </div>
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#191919', margin: 0 }}>INVOICE TRIP</h2>
            <p style={{ color: '#666666', fontWeight: '500', margin: 0 }}>{data.id}</p>
            <p style={{ color: '#666666', marginTop: '8px', margin: 0 }}>Tanggal Terbit: {new Date().toLocaleDateString('id-ID')}</p>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div style={{ flex: 1, backgroundColor: '#f0f9ff', padding: '24px', borderRadius: '8px', border: '1px solid #e0f2fe' }}>
            <h3 style={{ color: '#075985', fontWeight: 'bold', marginBottom: '8px', textTransform: 'uppercase', fontSize: '14px', letterSpacing: '0.05em', margin: 0 }}>Detail Agen / Trip:</h3>
            <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#191919', margin: '8px 0' }}>{data.agen}</p>
            <p style={{ color: '#4b5563', margin: '4px 0' }}>{data.phone || 'Nomor HP Tidak Tersedia'}</p>
          </div>
        </div>

        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', marginBottom: '32px' }}>
          <thead>
            <tr style={{ backgroundColor: '#0284c7', color: '#ffffff' }}>
              <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Keterangan Kegiatan</th>
              <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Periode</th>
              <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px', textAlign: 'right' }}>Nominal</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
              <td style={{ padding: '16px', fontWeight: '500', color: '#1f2937' }}>
                {data.keterangan}
              </td>
              <td style={{ padding: '16px', color: '#4b5563' }}>
                {data.mulai} s/d {data.selesai}
              </td>
              <td style={{ padding: '16px', color: '#191919', textAlign: 'right', fontWeight: '600' }}>
                Rp {data.nominal.toLocaleString('id-ID')}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
          <div style={{ width: '300px', backgroundColor: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #cbd5e1', paddingTop: '12px', marginTop: '12px', fontWeight: 'bold', fontSize: '18px', color: '#0f172a' }}>
              <span>TOTAL</span>
              <span>Rp {data.nominal.toLocaleString('id-ID')}</span>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '40px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'center' }}>
          <p style={{ textAlign: 'center', color: '#64748b', fontSize: '12px' }}>
            Dokumen ini dibuat secara komputerisasi dan sah meskipun tanpa tanda tangan.
            <br/>Terima kasih atas kepercayaan Anda bersama MM Tour and Travel.
          </p>
        </div>
      </div>
    </div>
  );
});

TripInvoiceGenerator.displayName = 'TripInvoiceGenerator';
export default TripInvoiceGenerator;

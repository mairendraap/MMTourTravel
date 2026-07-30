'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import jsPDF from 'jspdf';
import { toJpeg } from 'html-to-image';

export type PickupInvoiceData = {
  id: string;
  customer: string;
  phone: string;
  address?: string;
  items: string; // "Item 1 (1x), Item 2 (2x)"
  total: string;
  discountAmount: number;
  dpNominal: number;
  paymentStatus: string;
  startDate: string;
  endDate: string;
  photoKtp?: string | null;
  photoCustomer?: string | null;
  gender?: string;
  transferUrl?: string | null;
  institution?: string;
};

export interface PickupInvoiceRef {
  generateAndSend: (data: PickupInvoiceData, skipWa?: boolean) => Promise<void>;
}

const PickupInvoiceGenerator = forwardRef<PickupInvoiceRef, {}>((props, ref) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<PickupInvoiceData | null>(null);

  useImperativeHandle(ref, () => ({
    generateAndSend: async (invoiceData: PickupInvoiceData, skipWa?: boolean) => {
      setData(invoiceData);
      // Wait for React to render the data
      await new Promise(r => setTimeout(r, 300));

      if (!invoiceRef.current) return;
      
      try {
        const page1 = invoiceRef.current.querySelector('#invoice-page-1') as HTMLElement;
        const page2 = invoiceRef.current.querySelector('#invoice-page-2') as HTMLElement;
        const page3 = invoiceRef.current.querySelector('#invoice-page-3') as HTMLElement;
        const page4 = invoiceRef.current.querySelector('#invoice-page-4') as HTMLElement;
        
        const imgData1 = await toJpeg(page1, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8 });
        const imgData2 = await toJpeg(page2, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8 });
        const imgData3 = page3 ? await toJpeg(page3, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8 }) : null;
        
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        
        const imgProps1 = pdf.getImageProperties(imgData1);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight1 = (imgProps1.height * pdfWidth) / imgProps1.width;
        pdf.addImage(imgData1, 'JPEG', 0, 0, pdfWidth, pdfHeight1);
        
        pdf.addPage();
        
        const imgProps2 = pdf.getImageProperties(imgData2);
        const pdfHeight2 = (imgProps2.height * pdfWidth) / imgProps2.width;
        pdf.addImage(imgData2, 'JPEG', 0, 0, pdfWidth, pdfHeight2);
        
        if (imgData3) {
          pdf.addPage();
          const imgProps3 = pdf.getImageProperties(imgData3);
          const pdfHeight3 = (imgProps3.height * pdfWidth) / imgProps3.width;
          pdf.addImage(imgData3, 'JPEG', 0, 0, pdfWidth, pdfHeight3);
        }
        
        pdf.save(`${invoiceData.id}_Invoice_Update_${invoiceData.customer.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
        const pdfBlob = pdf.output('blob');
        const filename = `${invoiceData.id}_Invoice_Update_${invoiceData.customer.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

        if (!skipWa) {
          // Format Phone Number to WhatsApp format
          let formattedPhone = (invoiceData.phone || '').trim().replace(/\D/g, '');
          if (formattedPhone.startsWith('0')) formattedPhone = '62' + formattedPhone.substring(1);
          
          const message = `Halo ${invoiceData.customer}, alat Anda (Order: *${invoiceData.id}*) telah berhasil diambil dan status pesanan kini menjadi *SEDANG DISEWA*.\n\nStatus Pembayaran saat ini: *${invoiceData.paymentStatus}*\n\nBerikut kami lampirkan PDF Invoice terbaru.`;
          
          const formData = new FormData();
          formData.append('phone', formattedPhone);
          formData.append('orderId', invoiceData.id);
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
      } catch (error) {
        console.error("Failed to generate PDF", error);
      }
    }
  }));

  if (!data) {
    return <div ref={invoiceRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}></div>;
  }

  // Parse items string into array
  const itemsArray = data.items ? data.items.split(/,\s*(?![^()]*\))/g).map(i => {
    // Extract name and qty if it looks like "Item Name (2x)"
    const match = i.match(/(.+?)\s*\((\d+)x\)$/);
    if (match) {
      return { name: match[1].trim(), qty: match[2] };
    }
    return { name: i, qty: '1' };
  }) : [];

  return (
    <div ref={invoiceRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}>
      {/* PAGE 1: Order Details */}
      <div id="invoice-page-1" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0284c7', paddingBottom: '24px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <img src="/logo.png" alt="Skyrent Logo" style={{ height: '80px', objectFit: 'contain' }} onError={(e) => e.currentTarget.style.display = 'none'} />
            <div>
              <h1 style={{ fontSize: '36px', fontWeight: '800', color: '#0284c7', margin: 0 }}>SKYRENT</h1>
              <p style={{ color: '#191919', marginTop: '4px', margin: 0, fontWeight: '600', fontSize: '14px' }}>Camera Rental & Accessories</p>
              <p style={{ color: '#666666', marginTop: '4px', margin: 0, fontSize: '11px', maxWidth: '350px', lineHeight: '1.4' }}>
                Jl. Kemuning Perumahan Villa Ijen No.Blok B7, Watubuncul, Boyolangu, Kec. Glagah, Kabupaten Banyuwangi, Jawa Timur 68424<br/>
                📞 +62 812-4904-4638
              </p>
            </div>
          </div>
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#191919', margin: 0 }}>INVOICE (UPDATE)</h2>
            <p style={{ color: '#666666', fontWeight: '500', margin: 0 }}>{data.id}</p>
            <p style={{ color: '#666666', marginTop: '8px', margin: 0 }}>Tanggal Ambil: {data.startDate ? data.startDate.replace('T', ' ') : '-'}</p>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div style={{ flex: 1, backgroundColor: '#f0f9ff', padding: '24px', borderRadius: '8px', border: '1px solid #e0f2fe', marginRight: '24px' }}>
            <h3 style={{ color: '#075985', fontWeight: 'bold', marginBottom: '8px', textTransform: 'uppercase', fontSize: '14px', letterSpacing: '0.05em', margin: 0 }}>Ditagihkan Kepada:</h3>
            <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#191919', margin: '8px 0' }}>{data.customer || 'Nama Pelanggan'}</p>
            <p style={{ color: '#4b5563', margin: '4px 0' }}>{data.phone || 'Nomor HP'}</p>
            <p style={{ color: '#4b5563', margin: '4px 0' }}>{data.address || 'Alamat Pelanggan'}</p>
          </div>
          
          <div style={{ border: '1px solid #e5e7eb', padding: '12px', borderRadius: '12px', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(typeof window !== 'undefined' ? `${window.location.origin}/active-rentals?orderId=${data.id}` : data.id)}`} 
              alt="QR Code" 
              style={{ width: '120px', height: '120px' }} 
              crossOrigin="anonymous"
            />
            <p style={{ margin: '8px 0 0 0', fontSize: '10px', color: '#4b5563', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scan untuk Pesanan</p>
          </div>
        </div>

        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', marginBottom: '32px' }}>
          <thead>
            <tr style={{ backgroundColor: '#0284c7', color: '#ffffff' }}>
              <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Nama Barang</th>
              <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px', textAlign: 'center' }}>Qty</th>
            </tr>
          </thead>
          <tbody>
            {itemsArray.map((item, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '16px', fontWeight: '500', color: '#1f2937' }}>
                  <div style={{ marginBottom: '4px' }}>{item.name}</div>
                </td>
                <td style={{ padding: '16px', color: '#4b5563', textAlign: 'center' }}>{item.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>

          <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            {/* PAYMENT STATUS */}
            <div style={{ padding: '16px 24px', borderRadius: '8px', backgroundColor: data.paymentStatus === 'Lunas' ? '#dcfce7' : data.paymentStatus === 'DP' ? '#fef9c3' : data.paymentStatus === 'Booking' ? '#f3f4f6' : '#fee2e2', border: `1px solid ${data.paymentStatus === 'Lunas' ? '#86efac' : data.paymentStatus === 'DP' ? '#fde047' : data.paymentStatus === 'Booking' ? '#e5e7eb' : '#fca5a5'}` }}>
              <p style={{ margin: 0, fontSize: '12px', color: '#4b5563', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status Pembayaran</p>
              <p style={{ margin: '4px 0 0 0', fontSize: '24px', fontWeight: '900', color: data.paymentStatus === 'Booking' ? '#4b5563' : data.paymentStatus === 'Lunas' ? '#16a34a' : data.paymentStatus === 'DP' ? '#d97706' : '#dc2626' }}>
                {data.paymentStatus}
              </p>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <div style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', color: '#4b5563', fontSize: '14px' }}>
                {(() => {
                  const start = data.startDate ? new Date(data.startDate) : new Date();
                  const end = data.endDate ? new Date(data.endDate) : new Date();
                  let dur = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                  if (dur < 1) dur = 1;
                  const gt = Number(data.total || 0);
                  const disc = Number(data.discountAmount || 0);
                  const base = gt + disc;
                  return (
                    <>
                      <div>Durasi Sewa: <strong>{dur} Hari</strong></div>
                      <div>Subtotal: <strong>Rp {base.toLocaleString('id-ID')}</strong></div>
                    </>
                  );
                })()}
                {Number(data.discountAmount || 0) > 0 && (
                  <div style={{ color: '#059669' }}>Diskon: <strong>- Rp {Number(data.discountAmount || 0).toLocaleString('id-ID')}</strong></div>
                )}
                {data.paymentStatus === 'DP' && (
                  <div style={{ color: '#d97706' }}>DP Dibayar ({data.paymentMethod || 'Cash'}): <strong>- Rp {Number(data.dpNominal || 0).toLocaleString('id-ID')}</strong></div>
                )}
              </div>
              <div style={{ width: '300px', backgroundColor: '#f0f9ff', padding: '24px', borderRadius: '8px', border: '1px solid #e0f2fe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 'bold', color: '#374151' }}>
                    {data.paymentStatus === 'DP' ? 'SISA TAGIHAN' : 'GRAND TOTAL'}
                    {data.paymentStatus === 'Lunas' && (
                      <span style={{ display: 'block', fontSize: '11px', fontWeight: 'normal', color: '#0369a1', marginTop: '4px' }}>
                        {data.dpNominal > 0 ? `DP (${data.paymentMethod || 'Cash'}) & Pelunasan (${data.pelunasanMethod || 'Cash'})` : (data.pelunasanMethod || data.paymentMethod || 'Cash')}
                      </span>
                    )}
                  </span>
                  <span style={{ fontSize: '24px', fontWeight: '900', color: '#0369a1' }}>Rp {Math.max(0, Number(data.total || 0) - (data.paymentStatus === 'DP' ? Number(data.dpNominal || 0) : 0)).toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>
          </div>

        <div style={{ borderTop: '1px solid #e5e7eb', marginTop: '40px', paddingTop: '24px', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9ca3af' }}>
          <p>Terima kasih telah mempercayakan kebutuhan sewa Anda kepada kami.</p>
          <p>Halaman 1/2</p>
        </div>
      </div>

      {/* PAGE 2: SYARAT & KETENTUAN */}
      <div id="invoice-page-2" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#0284c7', marginBottom: '24px', borderBottom: '2px solid #e0f2fe', paddingBottom: '16px' }}>Syarat & Ketentuan Penyewaan</h2>
        
        <div style={{ fontSize: '13px', color: '#374151', lineHeight: '1.6', columnCount: 2, columnGap: '32px' }}>
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>1. Persyaratan Identitas</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Penyewa WAJIB menyerahkan minimal 1 (satu) identitas asli yang masih berlaku (E-KTP/SIM/KTM/Paspor) sebagai jaminan.</li>
              <li>Identitas jaminan harus atas nama penyewa sendiri dan sesuai dengan wajah penyewa.</li>
              <li>Pihak Skyrent berhak menolak penyewaan apabila identitas diragukan.</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>2. Pembayaran & Durasi</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Pembayaran sewa WAJIB dilunasi di awal saat pengambilan alat.</li>
              <li>Hitungan sewa adalah per hari (24 Jam) atau setengah hari (12 Jam) sesuai kesepakatan tertulis di nota.</li>
              <li>Tidak ada pengembalian dana (refund) untuk pengembalian alat lebih awal dari jadwal yang disepakati.</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>3. Keterlambatan Pengembalian</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Keterlambatan lebih dari toleransi 1 (satu) jam akan dikenakan denda sesuai tarif harian alat (dihitung sewa +1 hari).</li>
              <li>Penyewa WAJIB mengonfirmasi perpanjangan sewa paling lambat 6 jam sebelum waktu sewa habis.</li>
              <li>Apabila alat tidak dikembalikan lebih dari 2x24 jam tanpa konfirmasi, Skyrent berhak menempuh jalur hukum atas tindakan penggelapan.</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>4. Kerusakan & Kehilangan</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Penyewa WAJIB memeriksa kondisi dan kelengkapan fungsi alat saat serah terima. Alat yang dibawa keluar dianggap dalam kondisi baik 100%.</li>
              <li>Segala bentuk kerusakan fisik, malfungsi, atau cacat alat selama masa sewa menjadi tanggung jawab mutlak Penyewa.</li>
              <li>Untuk kerusakan yang dapat diservis, Penyewa WAJIB mengganti biaya servis penuh beserta biaya sewa selama alat menginap di tempat servis (Maks 7 hari).</li>
              <li>Untuk kehilangan atau kerusakan fatal (mati total/tidak bisa diservis), Penyewa WAJIB mengganti dengan alat bekas/baru bertipe SAMA, atau membayar seharga barang seken di pasaran saat itu.</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>5. Tanggung Jawab Data</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Penyewa wajib mem-backup mandiri seluruh file/data sebelum memori dikembalikan.</li>
              <li>Skyrent akan melakukan format memori seketika saat alat dikembalikan. Skyrent TIDAK bertanggung jawab atas hilangnya data yang belum dipindahkan.</li>
            </ul>
          </div>
        </div>
        
        <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ textAlign: 'center', width: '250px' }}>
            <p style={{ marginBottom: '40px', color: '#4b5563', fontSize: '14px' }}>Hormat Kami, Pihak Skyrent</p>
            <div style={{ borderBottom: '1px solid #9ca3af', width: '200px', margin: '0 auto' }}></div>
            <p style={{ marginTop: '8px', fontWeight: 'bold', color: '#111827', fontSize: '14px' }}>SKYRENT TEAM</p>
          </div>
          <div style={{ textAlign: 'center', width: '250px' }}>
            <p style={{ marginBottom: '40px', color: '#4b5563', fontSize: '14px' }}>Yang Menerima, Penyewa</p>
            <div style={{ borderBottom: '1px solid #9ca3af', width: '200px', margin: '0 auto' }}></div>
            <p style={{ marginTop: '8px', fontWeight: 'bold', color: '#111827', fontSize: '14px', marginBottom: '4px' }}>{data.customer}</p>
            <p style={{ margin: '0 0 2px 0', color: '#4b5563', fontSize: '12px' }}>{data.phone || '-'}</p>
            <p style={{ margin: 0, color: '#4b5563', fontSize: '12px', lineHeight: '1.4' }}>{data.address || '-'}</p>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #e5e7eb', marginTop: '40px', paddingTop: '24px', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9ca3af' }}>
          <p>Dengan menerima nota ini, Penyewa dianggap telah membaca dan menyetujui seluruh ketentuan di atas.</p>
          <p>Halaman 2/3</p>
        </div>
      </div>

      {/* PAGE 3: Customer Details */}
      {(data.photoKtp || data.photoCustomer) && (
        <div id="invoice-page-3" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderTop: '8px solid #0284c7', position: 'relative' }}>
          <div style={{ marginBottom: '40px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#0369a1', borderBottom: '2px solid #bae6fd', display: 'inline-block', paddingBottom: '8px', paddingLeft: '32px', paddingRight: '32px', margin: 0 }}>DATA PELANGGAN</h2>
          </div>

          <div style={{ display: 'flex', gap: '48px', justifyContent: 'center', marginBottom: '64px' }}>
            {data.photoKtp && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <p style={{ fontWeight: 'bold', color: '#374151', marginBottom: '16px', backgroundColor: '#f3f4f6', padding: '8px 24px', borderRadius: '9999px', margin: 0, paddingBottom: '8px' }}>Identitas KTP</p>
                <img src={data.photoKtp} alt="KTP" style={{ width: '320px', height: 'auto', borderRadius: '12px', border: '1px solid #e5e7eb', marginTop: '16px' }} crossOrigin="anonymous" />
              </div>
            )}
            {data.photoCustomer && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <p style={{ fontWeight: 'bold', color: '#374151', marginBottom: '16px', backgroundColor: '#f3f4f6', padding: '8px 24px', borderRadius: '9999px', margin: 0, paddingBottom: '8px' }}>Foto Wajah</p>
                <img src={data.photoCustomer} alt="Wajah" style={{ width: '256px', height: 'auto', borderRadius: '12px', border: '1px solid #e5e7eb', marginTop: '16px' }} crossOrigin="anonymous" />
              </div>
            )}
          </div>

          <div style={{ backgroundColor: '#f0f9ff', borderRadius: '16px', padding: '32px', border: '1px solid #e0f2fe', flex: 1 }}>
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#075985', marginBottom: '24px', borderBottom: '1px solid #bae6fd', paddingBottom: '8px', margin: 0 }}>Informasi Lengkap</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px 48px', fontSize: '18px', marginTop: '24px' }}>
              <div>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Nama Lengkap</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px' }}>{data.customer || '-'}</p>
              </div>
              <div>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Instansi / Perusahaan</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px' }}>{data.institution || '-'}</p>
              </div>
              <div>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Nomor HP</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px' }}>{data.phone || '-'}</p>
              </div>
              <div>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Jenis Kelamin</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px' }}>{data.gender === 'L' ? 'Laki-laki' : data.gender === 'P' ? 'Perempuan' : '-'}</p>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Alamat</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px', minHeight: '48px' }}>{data.address || '-'}</p>
              </div>
            </div>
          </div>
          
          <div style={{ marginTop: '32px', textAlign: 'center', color: '#9ca3af', fontSize: '14px' }}>
            <p style={{ margin: 0 }}>Dokumen ini adalah bukti resmi penyewaan di Skyrent.</p>
          </div>
        </div>
      )}

      {/* PAGE 3: Transfer Proof (Optional) */}
      {data?.transferUrl && (
        <div id="invoice-page-3" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderTop: '8px solid #0284c7' }}>
          <div style={{ marginBottom: '40px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#0369a1', borderBottom: '2px solid #bae6fd', display: 'inline-block', paddingBottom: '8px', paddingLeft: '32px', paddingRight: '32px', margin: 0 }}>LAMPIRAN BUKTI TRANSFER</h2>
          </div>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
            <img src={data.transferUrl} alt="Bukti Transfer" style={{ maxWidth: '100%', maxHeight: '900px', objectFit: 'contain', borderRadius: '12px', border: '2px solid #e5e7eb' }} crossOrigin="anonymous" />
          </div>
        </div>
      )}
    </div>
  );
});

PickupInvoiceGenerator.displayName = 'PickupInvoiceGenerator';
export default PickupInvoiceGenerator;

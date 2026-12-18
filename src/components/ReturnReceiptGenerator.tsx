'use client';

import { forwardRef, useImperativeHandle, useRef, useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import { toJpeg } from 'html-to-image';

export type PickupInvoiceData = {
  id: string;
  customer: string;
  phone: string;
  address?: string;
  items: string; // "Item 1 (1x), Item 2 (2x)"
  itemsJson?: string;
  total: string;
  discountAmount: number;
  dpNominal: number;
  paymentStatus: string;
  paymentMethod?: string;
  pelunasanMethod?: string;
  startDate: string;
  endDate: string;
  photoKtp?: string | null;
  photoCustomer?: string | null;
  gender?: string;
  transferUrl?: string | null;
  institution?: string;
  signatureUrl?: string | null;
};

export interface ReturnReceiptRef {
  generateAndSend: (data: PickupInvoiceData, skipWa?: boolean) => Promise<{ waSent: boolean; waError?: string }>;
}

const ReturnReceiptGenerator = forwardRef<ReturnReceiptRef, {}>((props, ref) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<PickupInvoiceData | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  useEffect(() => {
    if (data?.id) {
      import('qrcode').then(QRCode => {
        const url = typeof window !== 'undefined' ? `${window.location.origin}/admin/active-rentals?orderId=${data.id}` : data.id;
        QRCode.default.toDataURL(url, { width: 120, margin: 1, color: { dark: '#000000', light: '#ffffff' } })
          .then(setQrCodeUrl)
          .catch(console.error);
      });
    }
  }, [data?.id]);

  useImperativeHandle(ref, () => ({
    generateAndSend: async (invoiceData: PickupInvoiceData, skipWa?: boolean) => {
      setData(invoiceData);
      setData(invoiceData);
      // Wait for React to render the data and load images
      await new Promise(r => setTimeout(r, 1000));

      if (!invoiceRef.current) return { waSent: false, waError: 'Template nota belum siap.' };
      
      try {
        const page1 = invoiceRef.current.querySelector('#invoice-page-1') as HTMLElement;
        const page2 = invoiceRef.current.querySelector('#invoice-page-2') as HTMLElement;
        const page3 = invoiceRef.current.querySelector('#invoice-page-3') as HTMLElement;
        const page4 = invoiceRef.current.querySelector('#invoice-page-4') as HTMLElement;
        
        const imgData1 = await toJpeg(page1, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true });
        const imgData2 = await toJpeg(page2, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true });
        const imgData3 = page3 ? await toJpeg(page3, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true }) : null;
        const imgData4 = page4 ? await toJpeg(page4, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true }) : null;
        
        // Create a temporary jsPDF instance to access getImageProperties safely
        const tempPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        
        const imgProps1 = tempPdf.getImageProperties(imgData1);
        const pdfWidth = 210; // A4 width in mm
        const pdfHeight1 = (imgProps1.height * pdfWidth) / imgProps1.width;
        
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [pdfWidth, Math.max(297, pdfHeight1)] });
        pdf.addImage(imgData1, 'JPEG', 0, 0, pdfWidth, pdfHeight1);
        
        // Page 1 Continuations (Dynamic)
        let contIndex = 0;
        while (true) {
          const contPage = invoiceRef.current.querySelector(`#invoice-page-1-cont-${contIndex}`) as HTMLElement;
          if (!contPage) break;
          const contImgData = await toJpeg(contPage, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true });
          const contImgProps = tempPdf.getImageProperties(contImgData);
          const contPdfHeight = (contImgProps.height * pdfWidth) / contImgProps.width;
          pdf.addPage([pdfWidth, Math.max(297, contPdfHeight)]);
          pdf.addImage(contImgData, 'JPEG', 0, 0, pdfWidth, contPdfHeight);
          contIndex++;
        }
        
        const imgProps2 = tempPdf.getImageProperties(imgData2);
        const pdfHeight2 = (imgProps2.height * pdfWidth) / imgProps2.width;
        pdf.addPage([pdfWidth, Math.max(297, pdfHeight2)]);
        pdf.addImage(imgData2, 'JPEG', 0, 0, pdfWidth, pdfHeight2);
        
        if (imgData3) {
          const imgProps3 = tempPdf.getImageProperties(imgData3);
          const pdfHeight3 = (imgProps3.height * pdfWidth) / imgProps3.width;
          pdf.addPage([pdfWidth, Math.max(297, pdfHeight3)]);
          pdf.addImage(imgData3, 'JPEG', 0, 0, pdfWidth, pdfHeight3);
        }

        if (imgData4) {
          const imgProps4 = tempPdf.getImageProperties(imgData4);
          const pdfHeight4 = (imgProps4.height * pdfWidth) / imgProps4.width;
          pdf.addPage([pdfWidth, Math.max(297, pdfHeight4)]);
          pdf.addImage(imgData4, 'JPEG', 0, 0, pdfWidth, pdfHeight4);
        }
        
        pdf.save(`${invoiceData.id}_Nota_Pengembalian_${invoiceData.customer.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
        const pdfBlob = pdf.output('blob');
        const filename = `${invoiceData.id}_Nota_Pengembalian_${invoiceData.customer.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

        let waSent = false;
        let waError: string | undefined;

        if (!skipWa) {
          // Format Phone Number to WhatsApp format
          let formattedPhone = (invoiceData.phone || '').trim().replace(/\D/g, '');
          if (formattedPhone.startsWith('0')) formattedPhone = '62' + formattedPhone.substring(1);
          else if (formattedPhone.startsWith('8')) formattedPhone = '62' + formattedPhone;
          
          const statusText = invoiceData.paymentStatus !== 'Lunas' ? `SUDAH DIKEMBALIKAN namun status pesanan BELUM LUNAS` : `SELESAI dan LUNAS`;
          const message = `Halo ${invoiceData.customer}, terima kasih telah mengembalikan alat yang disewa di MM Tour and Travel (Order: *${invoiceData.id}*). Alat ${statusText}.\n\nBerikut lampiran nota pengembalian alat Anda.`;
          
          const formData = new FormData();
          formData.append('phone', formattedPhone);
          formData.append('orderId', invoiceData.id);
          formData.append('message', message);
          formData.append('file', pdfBlob, filename);
          formData.append('filename', filename);

          try {
            const waRes = await fetch('/api/whatsapp', {
              method: 'POST',
              body: formData,
            });

            let waData: any = null;
            try {
              waData = await waRes.json();
            } catch {
              waData = { success: false, error: `Respons server tidak valid (HTTP ${waRes.status}).` };
            }

            if (!waData?.success) {
              waError = waData?.error || 'Gagal mengirim WhatsApp.';
              console.error('WA Error:', waError);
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
        console.error('Error generating or sending PDF:', error);
        return { waSent: false, waError: error?.message || 'Gagal membuat PDF nota.' };
      }
    }
  }));

  if (!data) {
    return <div ref={invoiceRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}></div>;
  }

  const itemsParsed = (() => {
    try {
      if (data.itemsJson) {
        return JSON.parse(data.itemsJson);
      }
    } catch (e) {}
    return [];
  })();

  const originalItems = itemsParsed.length > 0 ? itemsParsed.filter((i:any) => !i.isAdded) : data.items ? data.items.split(/,\s*(?![^()]*\))/g).map(i => {
    const match = i.match(/(.+?)\s*\((\d+)x\)$/);
    if (match) {
      return { name: match[1].trim(), qty: match[2], pricePerDay: 0 };
    }
    return { name: i, qty: 1, pricePerDay: 0 };
  }) : [];
  
  const addedItems = itemsParsed.length > 0 ? itemsParsed.filter((i:any) => i.isAdded) : [];

  const getProxiedUrl = (url: string | null | undefined) => {
    if (!url) return undefined;
    if (url.startsWith('data:')) return url;
    
    let finalUrl = url;
    if (url.startsWith('/uploads/')) {
       finalUrl = `/api/uploads/${url.split('/').pop()}`;
    }
    
    if (finalUrl.startsWith('/')) {
       if (typeof window !== 'undefined') {
          return `${window.location.origin}${finalUrl}`;
       }
       return finalUrl;
    }
    
    return `/api/proxy-image?url=${encodeURIComponent(url)}`;
  };

  const calculateDays = (start: string, end: string) => {
    if (!start || !end) return 1;
    const s = new Date(start);
    const e = new Date(end);
    if (e > s) {
      return Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
    }
    return 1;
  };

  const globalDays = calculateDays(data.startDate, data.endDate);
  
  const originalTotalCalc = originalItems.reduce((acc: number, item: any) => acc + (Number(item.pricePerDay || 0) * item.qty), 0) * globalDays;
  const originalSubtotal = itemsParsed.length > 0 ? originalTotalCalc : 0;
  
  const addedTotalCalc = addedItems.reduce((acc: number, item: any) => {
    const isOneTimeFee = item.isCustom && item.isOneTimeFee;
    const days = isOneTimeFee ? 1 : calculateDays(item.startDate, item.endDate);
    return acc + (Number(item.pricePerDay || 0) * item.qty * days);
  }, 0);

  const subTotal = itemsParsed.length > 0 ? originalSubtotal + addedTotalCalc : Number(data.total || 0) + Number(data.discountAmount || 0);
  const discountAmount = Number(data.discountAmount || 0);
  const newGrandTotal = Math.max(0, subTotal - discountAmount);

  // Calculate how much has already been paid
  let originalPaid = 0;
  if (data.paymentStatus === 'Lunas') {
    originalPaid = itemsParsed.length > 0 ? Math.max(0, originalSubtotal - discountAmount) : Number(data.total || 0);
  } else if (Number(data.dpNominal || 0) > 0) {
    // Covers both 'DP' and 'Booking' with DP payment
    originalPaid = Number(data.dpNominal);
  }
  let additionalPaid = 0;
  if (itemsParsed.length > 0) {
    addedItems.forEach((item: any) => {
      if (item.additionalPaymentStatus === 'Lunas') {
        const isOneTimeFee = item.isCustom && item.isOneTimeFee;
        const days = isOneTimeFee ? 1 : calculateDays(item.startDate, item.endDate);
        additionalPaid += Number(item.pricePerDay || 0) * item.qty * days;
      } else if (item.additionalPaymentStatus === 'DP') {
        additionalPaid += Number(item.additionalDpNominal || 0);
      }
    });
  }
  
  const sisaTagihan = itemsParsed.length > 0 ? Math.max(0, newGrandTotal - originalPaid - additionalPaid) : Math.max(0, Number(data.total || 0) - originalPaid);

  return (
    <div ref={invoiceRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}>
      
      {/* PAGE 1: INVOICE */}
      <div id="invoice-page-1" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative' }}>
        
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#191919', margin: 0 }}>NOTA PENGEMBALIAN</h2>
              {data.paymentStatus === 'Lunas' ? (
                <span style={{ backgroundColor: '#22c55e', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontSize: '14px', fontWeight: '600' }}>LUNAS</span>
              ) : data.paymentStatus === 'Belum Lunas' ? (
                <span style={{ backgroundColor: '#ef4444', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontSize: '14px', fontWeight: '600' }}>BELUM LUNAS</span>
              ) : null}
            </div>
            <p style={{ color: '#666666', fontWeight: '500', margin: 0 }}>{data.id}</p>
            <p style={{ color: '#666666', marginTop: '8px', margin: 0 }}>Tanggal Ambil: {data.startDate ? data.startDate.replace('T', ' ') : '-'}</p>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px' }}>
          <div style={{ backgroundColor: '#f0f9ff', padding: '24px', borderRadius: '12px', border: '1px solid #e0f2fe', flex: 1, marginRight: '24px' }}>
            <h3 style={{ color: '#075985', fontWeight: 'bold', marginBottom: '8px', textTransform: 'uppercase', fontSize: '14px', letterSpacing: '0.05em', margin: 0 }}>Ditagihkan Kepada:</h3>
            <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#191919', margin: '8px 0' }}>{data.customer || 'Nama Pelanggan'}</p>
            <p style={{ color: '#4b5563', margin: '4px 0', fontSize: '14px', fontWeight: '500' }}>{data.phone || 'Nomor HP'}</p>
            <p style={{ color: '#6b7280', margin: '4px 0', fontSize: '13px', wordWrap: 'break-word', wordBreak: 'break-all' }}>{data.address || 'Alamat Pelanggan'}</p>
          </div>
          
          <div style={{ border: '1px solid #e5e7eb', padding: '12px', borderRadius: '12px', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
            {qrCodeUrl && (
              <img 
                src={qrCodeUrl} 
                alt="QR Code" 
                style={{ width: '120px', height: '120px' }} 
              />
            )}
            <p style={{ margin: '8px 0 0 0', fontSize: '10px', color: '#4b5563', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scan untuk Pesanan</p>
          </div>
        </div>

        {/* ITEMS LIST */}
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', marginBottom: '16px' }}>
          <thead>
            <tr style={{ backgroundColor: '#0284c7', color: '#ffffff' }}>
              <th style={{ padding: '8px 16px', fontWeight: '600', fontSize: '12px' }}>Nama Barang</th>
              <th style={{ padding: '8px 16px', fontWeight: '600', fontSize: '12px', textAlign: 'center' }}>Waktu</th>
              <th style={{ padding: '8px 16px', fontWeight: '600', fontSize: '12px', textAlign: 'center' }}>Qty</th>
              <th style={{ padding: '8px 16px', fontWeight: '600', fontSize: '12px', textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {itemsParsed.slice(0, 6).map((item:any, i:number) => {
              const isAddedItem = !!item.isAddedItem;
              const isOneTimeFee = item.isCustom && item.isOneTimeFee;
              const itemDays = isAddedItem ? (isOneTimeFee ? 1 : calculateDays(item.startDate, item.endDate)) : globalDays;
              
              return (
                <tr key={i} style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: isAddedItem ? '#f0f9ff' : '#f9fafb' }}>
                  <td style={{ padding: '12px 16px', fontWeight: '500', color: '#1f2937' }}>
                    <div style={{ marginBottom: '4px' }}>
                      {item.name}
                      {isAddedItem && <span style={{ color: '#0ea5e9', fontSize: '10px', marginLeft: '4px', border: '1px solid #bae6fd', padding: '2px 4px', borderRadius: '4px', backgroundColor: '#e0f2fe' }}>Tambahan</span>}
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#4b5563', textAlign: 'center', fontSize: '11px' }}>
                    {isAddedItem ? (
                      <>
                        {item.startDate?.slice(5, 10)} s/d {item.endDate?.slice(5, 10)}
                        <br/><span style={{ color: '#0284c7' }}>({itemDays} Hari)</span>
                      </>
                    ) : (
                      `${globalDays} Hari`
                    )}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#4b5563', textAlign: 'center' }}>{item.qty}</td>
                  <td style={{ padding: '12px 16px', color: '#4b5563', textAlign: 'right' }}>Rp {(Number(item.pricePerDay || 0) * item.qty * itemDays).toLocaleString('id-ID')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {itemsParsed.length > 6 && (
          <p style={{ color: '#0284c7', fontStyle: 'italic', fontSize: '12px', margin: 0, marginBottom: '16px' }}>*Daftar barang berlanjut ke halaman berikutnya...</p>
        )}

        <div style={{ marginTop: 'auto' }}>
          {/* RINCIAN PEMBAYARAN */}
          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
            <p style={{ margin: '0 0 12px 0', fontSize: '13px', fontWeight: '700', color: '#334155', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rincian Pembayaran</p>
            
            {itemsParsed.length > 0 && addedItems.length > 0 ? (
              <>
                {/* Sewa Awal Section */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e5e7eb', marginBottom: '8px' }}>
                  <div>
                    <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>Total Sewa Awal</span>
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#1f2937' }}>Rp {originalSubtotal.toLocaleString('id-ID')}</span>
                </div>

                {/* Tambahan Sewa Section */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: '#f0f9ff', borderRadius: '8px', border: '1px dashed #bae6fd', marginBottom: '8px' }}>
                  <div>
                    <span style={{ fontSize: '13px', fontWeight: '600', color: '#0369a1' }}>Total Sewa Tambahan</span>
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#0369a1' }}>Rp {addedTotalCalc.toLocaleString('id-ID')}</span>
                </div>

                {/* Subtotal + Diskon + Grand Total */}
                <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: '8px', marginTop: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#4b5563', marginBottom: '4px' }}>
                    <span>Total Keseluruhan</span>
                    <span style={{ fontWeight: '600' }}>Rp {subTotal.toLocaleString('id-ID')}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#059669', marginBottom: '4px' }}>
                      <span>Diskon Merger</span>
                      <span style={{ fontWeight: '600' }}>- Rp {discountAmount.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#111827', fontWeight: '700', borderTop: '1px solid #e2e8f0', paddingTop: '6px', marginTop: '4px' }}>
                    <span>Grand Total</span>
                    <span>Rp {newGrandTotal.toLocaleString('id-ID')}</span>
                  </div>
                  {originalPaid > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#d97706', marginTop: '4px' }}>
                      <span>Sudah Dibayar (Sewa Awal)</span>
                      <span style={{ fontWeight: '600' }}>- Rp {originalPaid.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {additionalPaid > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#d97706', marginTop: '4px' }}>
                      <span>Sudah Dibayar (Tambahan)</span>
                      <span style={{ fontWeight: '600' }}>- Rp {additionalPaid.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Normal order (no additions) */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#4b5563', marginBottom: '4px' }}>
                  <span>Durasi Sewa</span>
                  <span style={{ fontWeight: '600' }}>{globalDays} Hari</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#4b5563', marginBottom: '4px' }}>
                  <span>Subtotal</span>
                  <span style={{ fontWeight: '600' }}>Rp {(Number(data.total || 0) + discountAmount).toLocaleString('id-ID')}</span>
                </div>
                {discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#059669', marginBottom: '4px' }}>
                    <span>Diskon</span>
                    <span style={{ fontWeight: '600' }}>- Rp {discountAmount.toLocaleString('id-ID')}</span>
                  </div>
                )}
                {data.paymentStatus === 'DP' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#d97706', marginBottom: '4px' }}>
                    <span>DP Dibayar ({data.paymentMethod || 'Cash'})</span>
                    <span style={{ fontWeight: '600' }}>- Rp {Number(data.dpNominal || 0).toLocaleString('id-ID')}</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* GRAND TOTAL / SISA TAGIHAN BOX */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <div style={{ padding: '12px 20px', borderRadius: '8px', backgroundColor: data.paymentStatus === 'Lunas' ? '#dcfce7' : data.paymentStatus === 'DP' ? '#fef9c3' : data.paymentStatus === 'Booking' ? '#f3f4f6' : '#fee2e2', border: `1px solid ${data.paymentStatus === 'Lunas' ? '#86efac' : data.paymentStatus === 'DP' ? '#fde047' : data.paymentStatus === 'Booking' ? '#e5e7eb' : '#fca5a5'}` }}>
              <p style={{ margin: 0, fontSize: '11px', color: '#4b5563', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status Pembayaran</p>
              <p style={{ margin: '4px 0 0 0', fontSize: '20px', fontWeight: '900', color: data.paymentStatus === 'Booking' ? '#4b5563' : data.paymentStatus === 'Lunas' ? '#16a34a' : data.paymentStatus === 'DP' ? '#d97706' : '#dc2626' }}>
                {data.paymentStatus}
              </p>
            </div>
            
            <div style={{ backgroundColor: '#f0f9ff', padding: '16px 24px', borderRadius: '8px', border: '1px solid #e0f2fe', textAlign: 'right' }}>
              <p style={{ margin: 0, fontSize: '11px', fontWeight: '700', color: '#374151', textTransform: 'uppercase' }}>
                {data.paymentStatus === 'Lunas' ? 'GRAND TOTAL' : (itemsParsed.length > 0 && addedItems.length > 0 ? 'SISA TAGIHAN TAMBAHAN' : (data.paymentStatus === 'DP' ? 'SISA TAGIHAN' : 'GRAND TOTAL'))}
              </p>
              <p style={{ margin: '4px 0 0 0', fontSize: '24px', fontWeight: '900', color: '#0369a1' }}>Rp {(data.paymentStatus === 'Lunas' ? newGrandTotal : sisaTagihan).toLocaleString('id-ID')}</p>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto' }}>
            <div style={{ textAlign: 'center', width: '250px' }}>
              <p style={{ marginBottom: '10px', color: '#4b5563', fontSize: '14px' }}>Yang Menyerahkan, Penyewa</p>
              <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                {data.signatureUrl && <img src={getProxiedUrl(data.signatureUrl)} crossOrigin="anonymous" alt="Customer Signature" style={{ maxHeight: '70px', maxWidth: '150px', objectFit: 'contain' }} />}
              </div>
              <div style={{ borderBottom: '1px solid #9ca3af', width: '200px', margin: '0 auto' }}></div>
              <p style={{ marginTop: '8px', fontWeight: 'bold', color: '#111827', fontSize: '14px', marginBottom: '4px' }}>{data.customer}</p>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #e5e7eb', marginTop: '40px', paddingTop: '24px', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9ca3af' }}>
          <p>Invoice ini dibuat secara otomatis oleh sistem MM Tour and Travel.</p>
          <p>Halaman 1/3</p>
        </div>
      </div>

      {/* PAGE 1 CONTINUATIONS (DYNAMIC) */}
      {Array.from({ length: Math.ceil(Math.max(0, itemsParsed.length - 6) / 12) }).map((_, pageIndex) => {
        const startIdx = 6 + (pageIndex * 12);
        const endIdx = startIdx + 12;
        const pageItems = itemsParsed.slice(startIdx, endIdx);
        
        return (
          <div key={`cont-${pageIndex}`} id={`invoice-page-1-cont-${pageIndex}`} style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative', borderTop: '8px solid #0284c7' }}>
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#0284c7', margin: 0 }}>Lanjutan Daftar Barang (Order: {data.id})</h2>
            </div>
            
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0284c7', color: '#ffffff' }}>
                  <th style={{ padding: '8px 16px', fontWeight: '600', fontSize: '12px' }}>Nama Barang</th>
                  <th style={{ padding: '8px 16px', fontWeight: '600', fontSize: '12px', textAlign: 'center' }}>Waktu</th>
                  <th style={{ padding: '8px 16px', fontWeight: '600', fontSize: '12px', textAlign: 'center' }}>Qty</th>
                  <th style={{ padding: '8px 16px', fontWeight: '600', fontSize: '12px', textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item:any, i:number) => {
                  const isAddedItem = !!item.isAddedItem;
                  const isOneTimeFee = item.isCustom && item.isOneTimeFee;
                  const itemDays = isAddedItem ? (isOneTimeFee ? 1 : calculateDays(item.startDate, item.endDate)) : globalDays;
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: isAddedItem ? '#f0f9ff' : '#f9fafb' }}>
                      <td style={{ padding: '12px 16px', fontWeight: '500', color: '#1f2937' }}>
                        <div style={{ marginBottom: '4px' }}>
                          {item.name}
                          {isAddedItem && <span style={{ color: '#0ea5e9', fontSize: '10px', marginLeft: '4px', border: '1px solid #bae6fd', padding: '2px 4px', borderRadius: '4px', backgroundColor: '#e0f2fe' }}>Tambahan</span>}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#4b5563', textAlign: 'center', fontSize: '11px' }}>
                        {isAddedItem ? (
                          <>
                            {item.startDate?.slice(5, 10)} s/d {item.endDate?.slice(5, 10)}
                            <br/><span style={{ color: '#0284c7' }}>({itemDays} Hari)</span>
                          </>
                        ) : (
                          `${globalDays} Hari`
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#4b5563', textAlign: 'center' }}>{item.qty}</td>
                      <td style={{ padding: '12px 16px', color: '#4b5563', textAlign: 'right' }}>Rp {(Number(item.pricePerDay || 0) * item.qty * itemDays).toLocaleString('id-ID')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div style={{ marginTop: 'auto', textAlign: 'center', color: '#9ca3af', fontSize: '12px' }}>
              Halaman {pageIndex + 2} dari Total Halaman Invoice
            </div>
          </div>
        );
      })}

      {/* PAGE 2: SYARAT DAN KETENTUAN */}
      <div id="invoice-page-2" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderTop: '8px solid #0284c7' }}>
        <div style={{ marginBottom: '40px', textAlign: 'center' }}>
          <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#0369a1', borderBottom: '2px solid #bae6fd', display: 'inline-block', paddingBottom: '8px', paddingLeft: '32px', paddingRight: '32px', margin: 0 }}>SYARAT & KETENTUAN SEWA</h2>
        </div>

        <div style={{ flex: 1, color: '#374151', fontSize: '14px', lineHeight: '1.6' }}>
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>1. Persyaratan Identitas</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Penyewa wajib menitipkan KTP/SIM/Paspor asli yang masih berlaku selama masa sewa.</li>
              <li>Identitas yang dititipkan harus milik penyewa yang mengambil alat atau terdaftar dalam nota.</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>2. Pengembalian dan Keterlambatan</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Alat dikembalikan sesuai dengan waktu yang tertera pada nota.</li>
              <li>Keterlambatan pengembalian akan dikenakan denda sesuai tarif harian alat per hari keterlambatan.</li>
              <li>Toleransi keterlambatan maksimal 2 jam dari waktu pengembalian. Lebih dari itu dihitung denda 1 hari.</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>3. Kerusakan dan Kehilangan</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Penyewa wajib memeriksa kondisi alat saat pengambilan. Komplain setelah meninggalkan lokasi tidak dilayani.</li>
              <li>Jika terjadi kerusakan, penyewa wajib menanggung biaya perbaikan fisik/mesin atau mengganti sparepart yang rusak (misal: layar pecah, body penyok, lensa baret).</li>
              <li>Jika terjadi kehilangan barang/aksesoris, penyewa wajib mengganti rugi senilai harga barang baru yang sepadan di pasaran saat itu.</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>4. Larangan</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Dilarang membongkar, memodifikasi, atau memperbaiki alat sendiri tanpa izin MM Tour and Travel.</li>
              <li>Dilarang menyewakan kembali (sub-rental) alat kepada pihak ketiga.</li>
              <li>Dilarang membawa alat ke area ekstrem (air laut, hujan lebat) tanpa pelindung memadai (underwater case/rain cover).</li>
            </ul>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>5. Tanggung Jawab Data</h4>
            <ul style={{ paddingLeft: '16px', margin: 0 }}>
              <li>Penyewa wajib mem-backup mandiri seluruh file/data sebelum memori dikembalikan.</li>
              <li>MM Tour and Travel akan melakukan format memori seketika saat alat dikembalikan. MM Tour and Travel TIDAK bertanggung jawab atas hilangnya data yang belum dipindahkan.</li>
            </ul>
          </div>
        </div>
        
        <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ textAlign: 'center', width: '250px', position: 'relative' }}>
            <p style={{ marginBottom: '10px', color: '#4b5563', fontSize: '14px' }}>Hormat Kami, Pihak MM Tour and Travel</p>
            <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
              <img src="/admin-signature.png" alt="Admin Signature" style={{ maxHeight: '70px', maxWidth: '150px', objectFit: 'contain' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </div>
            <div style={{ borderBottom: '1px solid #9ca3af', width: '200px', margin: '0 auto' }}></div>
            <p style={{ marginTop: '8px', fontWeight: 'bold', color: '#111827', fontSize: '14px', marginBottom: '2px' }}>ANANDA ALDIANSYAH</p>
            <p style={{ margin: 0, color: '#4b5563', fontSize: '12px' }}>MM Tour and Travel Team</p>
          </div>
          <div style={{ textAlign: 'center', width: '250px' }}>
            <p style={{ marginBottom: '10px', color: '#4b5563', fontSize: '14px' }}>Yang Menyerahkan, Penyewa</p>
            <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
              {data.signatureUrl && <img src={getProxiedUrl(data.signatureUrl)} crossOrigin="anonymous" alt="Customer Signature" style={{ maxHeight: '70px', maxWidth: '150px', objectFit: 'contain' }} />}
            </div>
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
                <img src={getProxiedUrl(data.photoKtp)} crossOrigin="anonymous" alt="KTP" style={{ width: '320px', height: 'auto', borderRadius: '12px', border: '1px solid #e5e7eb', marginTop: '16px' }} />
              </div>
            )}
            {data.photoCustomer && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <p style={{ fontWeight: 'bold', color: '#374151', marginBottom: '16px', backgroundColor: '#f3f4f6', padding: '8px 24px', borderRadius: '9999px', margin: 0, paddingBottom: '8px' }}>Foto Wajah</p>
                <img src={getProxiedUrl(data.photoCustomer)} crossOrigin="anonymous" alt="Wajah" style={{ width: '256px', height: 'auto', borderRadius: '12px', border: '1px solid #e5e7eb', marginTop: '16px' }} />
              </div>
            )}
            {data.signatureUrl && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <p style={{ fontWeight: 'bold', color: '#374151', marginBottom: '16px', backgroundColor: '#f3f4f6', padding: '8px 24px', borderRadius: '9999px', margin: 0, paddingBottom: '8px' }}>Tanda Tangan</p>
                <img src={getProxiedUrl(data.signatureUrl)} crossOrigin="anonymous" alt="Tanda Tangan" style={{ width: '256px', height: 'auto', borderRadius: '12px', border: '1px solid #e5e7eb', marginTop: '16px', backgroundColor: '#ffffff' }} />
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
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px', minHeight: '48px', wordWrap: 'break-word', wordBreak: 'break-all' }}>{data.address || '-'}</p>
              </div>
            </div>
          </div>
          
          <div style={{ marginTop: '32px', textAlign: 'center', color: '#9ca3af', fontSize: '14px' }}>
            <p style={{ margin: 0 }}>Dokumen ini adalah bukti resmi penyewaan di MM Tour and Travel.</p>
          </div>
        </div>
      )}

      {/* PAGE 4: Transfer Proof (Optional) */}
      {data?.transferUrl && (
        <div id="invoice-page-4" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderTop: '8px solid #0284c7' }}>
          <div style={{ marginBottom: '40px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#0369a1', borderBottom: '2px solid #bae6fd', display: 'inline-block', paddingBottom: '8px', paddingLeft: '32px', paddingRight: '32px', margin: 0 }}>LAMPIRAN BUKTI TRANSFER</h2>
          </div>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
            <img src={getProxiedUrl(data.transferUrl)} crossOrigin="anonymous" alt="Bukti Transfer" style={{ maxWidth: '100%', maxHeight: '900px', objectFit: 'contain', borderRadius: '12px', border: '2px solid #e5e7eb' }} />
          </div>
        </div>
      )}
    </div>
  );
});

ReturnReceiptGenerator.displayName = 'ReturnReceiptGenerator';
export default ReturnReceiptGenerator;

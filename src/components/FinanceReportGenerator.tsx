'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import jsPDF from 'jspdf';
import { toJpeg } from 'html-to-image';

export type FinanceReportData = {
  transactions: any[];
  totalIncome: number;
  sewaAlatIncome: number;
  tripIncome: number;
  cashIncome: number;
  transferIncome: number;
  qrisIncome: number;
  printDate: string;
};

export interface FinanceReportRef {
  generatePDF: (data: FinanceReportData) => Promise<void>;
}

const FinanceReportGenerator = forwardRef<FinanceReportRef, {}>((props, ref) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<FinanceReportData | null>(null);

  useImperativeHandle(ref, () => ({
    generatePDF: async (reportData: FinanceReportData) => {
      setData(reportData);
      // Wait for React to render the data
      await new Promise(r => setTimeout(r, 500));

      if (!invoiceRef.current) return;
      
      try {
        const pages = invoiceRef.current.querySelectorAll('.report-page');
        if (pages.length === 0) return;

        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        
        for (let i = 0; i < pages.length; i++) {
          const pageEl = pages[i] as HTMLElement;
          const imgData = await toJpeg(pageEl, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8 });
          
          if (i > 0) pdf.addPage();
          
          const imgProps = pdf.getImageProperties(imgData);
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
          pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        }
        
        pdf.save(`Rekap_Keuangan_${reportData.printDate.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
      } catch (error) {
        console.error("Failed to generate PDF", error);
      }
    }
  }));

  if (!data) {
    return <div ref={invoiceRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}></div>;
  }

  // Chunk transactions into pages (approx 15-20 per page)
  const chunkSize = 20;
  const pagesData = [];
  for (let i = 0; i < data.transactions.length; i += chunkSize) {
    pagesData.push(data.transactions.slice(i, i + chunkSize));
  }
  
  if (pagesData.length === 0) {
    pagesData.push([]); // At least one empty page if no transactions
  }

  return (
    <div ref={invoiceRef} style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1 }}>
      {pagesData.map((pageTransactions, pageIndex) => (
        <div key={pageIndex} className="report-page" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative' }}>
          
          {/* Header (Only on page 1) */}
          {pageIndex === 0 && (
            <>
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
                  <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#191919', margin: 0 }}>LAPORAN KEUANGAN</h2>
                  <p style={{ color: '#666666', marginTop: '8px', margin: 0, fontWeight: 'bold' }}>Tanggal Cetak: {data.printDate}</p>
                </div>
              </div>

              {/* Summary Cards */}
              <div style={{ display: 'flex', gap: '16px', marginBottom: '32px' }}>
                <div style={{ flex: 1, backgroundColor: '#f0f9ff', padding: '16px', borderRadius: '8px', border: '1px solid #bae6fd' }}>
                  <p style={{ margin: 0, fontSize: '12px', color: '#0369a1', fontWeight: 'bold' }}>Total Keseluruhan</p>
                  <p style={{ margin: '8px 0 0 0', fontSize: '24px', fontWeight: 'bold', color: '#0c4a6e' }}>Rp {data.totalIncome.toLocaleString('id-ID')}</p>
                </div>
                <div style={{ flex: 1, backgroundColor: '#f0fdf4', padding: '16px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                  <p style={{ margin: 0, fontSize: '12px', color: '#15803d', fontWeight: 'bold' }}>Pendapatan Sewa Alat</p>
                  <p style={{ margin: '8px 0 0 0', fontSize: '20px', fontWeight: 'bold', color: '#14532d' }}>Rp {data.sewaAlatIncome.toLocaleString('id-ID')}</p>
                </div>
                <div style={{ flex: 1, backgroundColor: '#eff6ff', padding: '16px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                  <p style={{ margin: 0, fontSize: '12px', color: '#1d4ed8', fontWeight: 'bold' }}>Pendapatan Trip</p>
                  <p style={{ margin: '8px 0 0 0', fontSize: '20px', fontWeight: 'bold', color: '#1e3a8a' }}>Rp {data.tripIncome.toLocaleString('id-ID')}</p>
                </div>
              </div>
            </>
          )}

          {/* Transactions Table */}
          <div style={{ flex: 1 }}>
            {pageIndex === 0 && <h3 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '2px solid #e5e7eb', paddingBottom: '8px', marginBottom: '16px' }}>Rincian Transaksi</h3>}
            {pageIndex > 0 && <h3 style={{ fontSize: '14px', fontWeight: 'bold', color: '#6b7280', marginBottom: '16px' }}>Lanjutan Rincian Transaksi (Halaman {pageIndex + 1})</h3>}
            
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f3f4f6' }}>
                  <th style={{ padding: '10px', fontSize: '12px', fontWeight: 'bold', color: '#4b5563' }}>TANGGAL</th>
                  <th style={{ padding: '10px', fontSize: '12px', fontWeight: 'bold', color: '#4b5563' }}>ORDER ID</th>
                  <th style={{ padding: '10px', fontSize: '12px', fontWeight: 'bold', color: '#4b5563' }}>PELANGGAN</th>
                  <th style={{ padding: '10px', fontSize: '12px', fontWeight: 'bold', color: '#4b5563' }}>JENIS</th>
                  <th style={{ padding: '10px', fontSize: '12px', fontWeight: 'bold', color: '#4b5563' }}>METODE</th>
                  <th style={{ padding: '10px', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', textAlign: 'right' }}>NOMINAL</th>
                </tr>
              </thead>
              <tbody>
                {pageTransactions.map((trx, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '10px', fontSize: '12px' }}>{trx.date}<br/><span style={{ color: '#6b7280', fontSize: '10px' }}>{trx.time}</span></td>
                    <td style={{ padding: '10px', fontSize: '12px', fontWeight: 'bold', color: '#0284c7' }}>{trx.orderId}</td>
                    <td style={{ padding: '10px', fontSize: '12px' }}>{trx.customerName}</td>
                    <td style={{ padding: '10px', fontSize: '12px' }}>
                      <span style={{ backgroundColor: trx.type === 'DP' ? '#fef3c7' : '#d1fae5', color: trx.type === 'DP' ? '#d97706' : '#059669', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold', fontSize: '10px' }}>
                        {trx.type}
                      </span>
                    </td>
                    <td style={{ padding: '10px', fontSize: '12px', fontWeight: '500' }}>{trx.paymentMethod}</td>
                    <td style={{ padding: '10px', fontSize: '12px', fontWeight: 'bold', textAlign: 'right' }}>Rp {trx.amount.toLocaleString('id-ID')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 'auto', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #e5e7eb', fontSize: '10px', color: '#9ca3af' }}>
            <span>Dicetak oleh Sistem MM Tour and Travel</span>
            <span>Halaman {pageIndex + 1} dari {pagesData.length}</span>
          </div>
        </div>
      ))}
    </div>
  );
});

FinanceReportGenerator.displayName = 'FinanceReportGenerator';
export default FinanceReportGenerator;

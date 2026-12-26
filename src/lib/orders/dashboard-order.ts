import { forgetQris } from '@/lib/orders/payment';
import { jakartaStamp } from '@/lib/jakarta-time';
import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';
import { textCell } from '@/lib/clean-text';
import { calculateDays } from '@/utils/order-utils';
import { saveProof, saveUpload, sheetLink } from '@/lib/uploads';
import { revalidateTag } from 'next/cache';
import { CATALOG_TAG } from '@/lib/catalog/sheet-catalog';

// Function to save base64 image to local disk
async function saveImageLocally(base64Data: string, filename: string) {
  try {
    return saveUpload(filename, base64Data);
  } catch (error: any) {
    console.error(`Error saving ${filename} locally:`, error.message);
    return 'Gagal Upload: ' + error.message;
  }
}

/** Mencatat pesanan ke Orders, Schedule, Cashflow, dan Catalog. Pemanggilnya yang memeriksa siapa yang boleh. */
export async function createDashboardOrder(request: Request) {
  try {
    const body = await request.json();
    const { 
      customerInfo, items, totalPerDay, startDate, endDate, 
      photoKtp, photoCustomer, paymentStatus, discountAmount = 0, voucherCode = '',
      photoProofUrl: photoProof = '', grandTotal, notes = '', orderId: frontendOrderId, isEditMode = false,
      additionalPayment, signatureUrl
    } = body;

    const SPREADSHEET_ID = getSpreadsheetId();

    const auth = new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: [
        'https://www.googleapis.com/auth/spreadsheets'
      ],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    // Use frontend orderId if provided, otherwise generate one
    const orderId = frontendOrderId || `RNT-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
    
    // Bukti transfer dari kasir berupa foto, disimpan di folder uploads/ yang hanya bisa dibuka admin.
    const photoProofUrl = saveProof(`TRANSFER_${orderId}`, photoProof);

    let ktpLink = 'Tidak Ada';
    let customerLink = 'Tidak Ada';
    
    // Mode edit bisa mengirim tautan foto yang sudah ada. Itu bukan foto baru, jadi file aslinya tidak ditimpa.
    if (String(photoKtp ?? '').startsWith('data:')) {
      ktpLink = await saveImageLocally(photoKtp, `KTP_${orderId}.jpg`);
    }
    if (String(photoCustomer ?? '').startsWith('data:')) {
      customerLink = await saveImageLocally(photoCustomer, `WAJAH_${orderId}.jpg`);
    }

    // Calculate total duration
    const durationDays = calculateDays(startDate, endDate);
    
    const totalPrice = grandTotal !== undefined ? grandTotal : (totalPerDay * durationDays);

    const isBookingStatus = paymentStatus === 'Booking';
    const scheduleStatus = isBookingStatus ? 'Book' : 'Active';

    // 1. Append to Orders Sheet
    const itemsDetails = items.map((i: any) => `${i.name} (${i.qty}x)`).join(', ');
    const dpNominal = customerInfo.dpNominal || 0;
    const paymentMethod = customerInfo.paymentMethod || 'Cash';
    
    const itemsJson = JSON.stringify(items);
    let newItems = isEditMode ? items.filter((item: any) => item.isAdded) : items;
    
    if (isEditMode && frontendOrderId) {
      // Edit mode: We must find the row and update it.
      const ordersRes = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Orders!A:W' });
      const rows = ordersRes.data.values || [];
      const rowIndex = rows.findIndex(r => r[0] === frontendOrderId);
      
      if (rowIndex !== -1) {
        const existingRow = rows[rowIndex];
        // Preserve original payment data from the existing row
        const originalPaymentStatus = existingRow[12] || 'Belum Lunas';  // Column M
        const originalDpNominal = existingRow[15] ? Number(existingRow[15]) : 0;                   // Column P
        const originalPaymentMethod = existingRow[16] || 'Cash';          // Column Q
        const originalPhotoProof = existingRow[17] || '';                  // Column R
        const originalNotes = existingRow[18] || '';                       // Column S
        const originalInstitution = existingRow[19] || '';                 // Column T
        const originalPelunasanMethod = existingRow[20] || '';             // Column U

        // Alat yang sudah tercatat di edit sebelumnya tidak dijadwalkan dua kali.
        try {
          const saved = JSON.parse(existingRow[21] || '[]').map((item: any) => item.id);
          newItems = newItems.filter((item: any) => !saved.includes(item.id));
        } catch {}

        let newDpNominal = originalDpNominal;
        let newPaymentStatus = originalPaymentStatus;

        if (additionalPayment && additionalPayment.nominal) {
          newDpNominal += Number(additionalPayment.nominal);
          if (additionalPayment.status === 'Lunas') {
            newPaymentStatus = 'Lunas';
          } else if (originalPaymentStatus === 'Belum Lunas') {
            newPaymentStatus = 'DP';
          }
        }
        
        // Prepare updated row - preserve original payment data, only update items/total/dp
        const rowData = [
          frontendOrderId,
          textCell(existingRow[1] || startDate || jakartaStamp().date),  // Keep original start date
          textCell(existingRow[2] || endDate || jakartaStamp().date),    // Keep original end date
          existingRow[3] || customerInfo.name,    // Keep original customer name
          textCell(existingRow[4] || customerInfo.phone),    // Keep original phone
          existingRow[5] || customerInfo.gender,   // Keep original gender
          existingRow[6] || customerInfo.address,  // Keep original address
          totalPrice,                               // Updated grand total
          existingRow[8] || 'Sedang Disewa',       // Keep original status
          itemsDetails,                             // Updated items list
          existingRow[10] || customerLink,          // Keep original photo
          existingRow[11] || ktpLink,               // Keep original KTP
          newPaymentStatus,                         // Keep/Update payment status
          discountAmount,                           // Updated discount (merged)
          existingRow[14] || voucherCode,           // Keep original voucher
          newDpNominal,                             // Updated DP nominal
          originalPaymentMethod,                    // Keep original payment method
          originalPhotoProof,                       // Keep original proof
          originalNotes,                            // Keep original notes
          originalInstitution,                      // Keep original institution
          originalPelunasanMethod,                  // Keep original pelunasan method
          itemsJson,                                // Updated items JSON
          existingRow[22] || ''                     // Keep original signature URL (Column W)
        ];

        console.log("UPDATE ROW LENGTHS:");
        rowData.forEach((val, idx) => {
          if (typeof val === 'string' && val.length > 1000) {
            console.log(`Column ${idx} is suspiciously long: ${val.length} chars`);
          }
        });

        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `Orders!A${rowIndex + 1}:W${rowIndex + 1}`,
          valueInputOption: 'USER_ENTERED',
          requestBody: { values: [rowData] }
        });
      }
    } else {
      const appendData = [
        orderId,
        textCell(startDate || jakartaStamp().date),
        textCell(endDate || jakartaStamp().date),
        customerInfo.name,
        textCell(customerInfo.phone),
        customerInfo.gender,
        customerInfo.address,
        totalPrice,
        isBookingStatus ? 'Book' : 'Sedang Disewa',
        itemsDetails,
        customerLink,
        ktpLink,
        paymentStatus || 'Belum Lunas',
        discountAmount,
        voucherCode,
        dpNominal,
        paymentMethod,
        photoProofUrl || '',
        notes,
        customerInfo.institution || '',
        '', // pelunasanMethod (Column U)
        JSON.stringify(items), // Items JSON (Column V)
        sheetLink(signatureUrl) // Signature URL (Column W)
      ];

      console.log("APPEND ROW LENGTHS:");
      appendData.forEach((val, idx) => {
        if (typeof val === 'string' && val.length > 1000) {
          console.log(`Column ${idx} is suspiciously long: ${val.length} chars`);
        }
      });

      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Orders!A:A',
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values: [appendData]
        }
      });
    }

    // Log to Cashflow if there's payment (Only log if it's new order or there's explicit payment instruction)
    // Include Booking orders that pay a DP upfront
    const hasPayment = paymentStatus === 'DP' || paymentStatus === 'Lunas' || (paymentStatus === 'Booking' && dpNominal > 0);
    if (!isEditMode && hasPayment) {
      const nominalPaid = paymentStatus === 'Lunas' ? totalPrice : dpNominal;
      const transType = paymentStatus === 'Lunas' ? 'Lunas Awal' : 'DP Booking';
      
      const { date: dateStr, time: timeStr } = jakartaStamp();

      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Cashflow!A:A',
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values: [
            [
              dateStr,
              timeStr,
              orderId,
              customerInfo.name,
              transType,
              paymentMethod,
              nominalPaid,
              photoProofUrl
            ]
          ]
        }
      });
    } else if (isEditMode && additionalPayment) {
      // Sub-transaction for add-ons!
      const transType = additionalPayment.status === 'Lunas' ? 'Tambahan Lunas' : 'Tambahan DP';
      const nominalPaid = additionalPayment.nominal;
      const paymentMethod = additionalPayment.method || 'Cash';
      
      const { date: dateStr, time: timeStr } = jakartaStamp();

      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Cashflow!A:A',
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values: [
            [
              dateStr,
              timeStr,
              orderId, // Important: Use the same orderId so it's tied together!
              customerInfo?.name || 'Customer',
              transType,
              paymentMethod,
              nominalPaid,
              photoProofUrl || ''
            ]
          ]
        }
      });
    }

    // 2. Append to Schedule Sheet for each item
    // In edit mode, only schedule NEWLY ADDED items to avoid duplicates
    const itemsToSchedule = newItems;
    
    if (itemsToSchedule.length > 0) {
      const scheduleValues = itemsToSchedule.map((item: any) => [
        `BKG-${Math.floor(Math.random() * 10000)}`,
        item.catalogId || item.id || 'CUSTOM',
        orderId,
        textCell(item.startDate || startDate || jakartaStamp().date),
        textCell(item.endDate || endDate || jakartaStamp().date),
        scheduleStatus
      ]);

      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Schedule!A:A',
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values: scheduleValues
        }
      });
    }

    // 3. Update Catalog Status
    try {
      const catalogRes = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Catalog!A:E' });
      const catalogRows = catalogRes.data.values || [];
      const catalogUpdates: any[] = [];
      
      // Check if it's a booking
      const statusToSet = isBookingStatus ? 'Book' : 'Disewa';

      // In edit mode, only update catalog status for newly added items
      const itemsToUpdateCatalog = newItems;
      itemsToUpdateCatalog.forEach((item: any) => {
        const catId = item.catalogId || item.id;
        if (!item.isCustom && catId) {
          const catIdx = catalogRows.findIndex(row => row[0] === catId);
          if (catIdx !== -1) {
            catalogUpdates.push({
              range: `Catalog!E${catIdx + 1}`,
              values: [[statusToSet]]
            });
          }
        }
      });

      if (catalogUpdates.length > 0) {
        await sheets.spreadsheets.values.batchUpdate({
          spreadsheetId: SPREADSHEET_ID,
          requestBody: {
            valueInputOption: 'USER_ENTERED',
            data: catalogUpdates
          }
        });
      }
    } catch (catError) {
      console.warn("Gagal update status katalog, diabaikan:", catError);
    }

    // Stok atau isi katalog berubah: landing membaca ulang katalog di kunjungan berikutnya.
    revalidateTag(CATALOG_TAG, { expire: 0 });

    // Tagihan ini sudah tersimpan: QRIS berikutnya untuk pesanan yang sama harus QR baru.
    forgetQris(orderId);
    return NextResponse.json({ success: true, orderId });
  } catch (error: any) {
    console.error('Error saving to sheets/drive:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}



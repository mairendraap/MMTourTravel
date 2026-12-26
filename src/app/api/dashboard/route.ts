import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const SPREADSHEET_ID = getSpreadsheetId();

    const auth = new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const [ordersRes, itemsRes] = await Promise.all([
      sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Orders!A:W' }),
      sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Catalog!A:D' })
    ]);

    const orderRows = ordersRes.data.values || [];

    // Parse Data
    // Use Indonesia timezone (WIB) for today's date safely
    const today = new Date(new Date().toLocaleString("en-US", {timeZone: "Asia/Jakarta"}));
    const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

    // 1. Active Orders
    // Column 8 is Status (0-indexed)
    let activeOrders = 0;
    let pendingPickups = 0;
    const recentActivity: any[] = [];
    const pendingReturnItems: any[] = [];

    // Skip header row if exists
    const orderDataRaw = orderRows.length > 0 && orderRows[0][0] === 'Order_ID' ? orderRows.slice(1) : orderRows;

    // Deduplicate by orderId — keep the LAST occurrence (most recent) for each orderId
    const orderMap = new Map<string, any[]>();
    for (const row of orderDataRaw) {
      if (!row || row.length === 0 || !row[0]) continue;
      orderMap.set(row[0], row); // Overwrites earlier duplicates
    }
    const orderData = Array.from(orderMap.values());

    for (const row of orderData) {
      if (!row || row.length === 0) continue;
      
      const orderId = row[0];
      const endDate = row[2]; // Tanggal_Kembali
      const customerName = row[3];
      const status = row[8]; // Status
      const items = row[9]; // Detail_Barang
      
      if (status === 'Sedang Disewa' || status === 'Sedang Dipinjam') {
        activeOrders++;
      }

      let isDueOrOverdue = false;
      if (endDate === todayStr || (endDate && endDate.startsWith(todayStr))) {
        isDueOrOverdue = true;
      } else if (endDate) {
        let targetTime = new Date(endDate).getTime();
        if (!endDate.includes(':')) {
          targetTime = new Date(endDate + 'T23:59:59').getTime();
        }
        if (targetTime < today.getTime()) {
          isDueOrOverdue = true;
        }
      }

      // Clean payment status from trailing spaces/cases
      let paymentStatus = 'Belum Lunas';
      if (row[12]) {
        const raw = String(row[12]).trim().toLowerCase();
        if (raw === 'lunas') paymentStatus = 'Lunas';
        else if (raw === 'dp') paymentStatus = 'DP';
        else paymentStatus = String(row[12]).trim();
      }

      const scheduleStatus = (status === 'Book') ? 'Book' : 'Active';
      const itemCodes = items; // Fallback since we don't map to IDs strictly anymore

      const orderObj = {
        id: orderId,
        startDate: row[1] || '-',
        endDate,
        customer: customerName,
        phone: row[4] || '-',
        gender: row[5] || '',
        address: row[6] || '-',
        total: row[7] || 0,
        status: status,
        items: items,
        itemCodes: itemCodes,
        photoCustomer: row[10] || null,
        photoKtp: row[11] || null,
        paymentStatus,
        scheduleStatus,
        discountAmount: row[13] ? Number(row[13]) : 0,
        voucherCode: row[14] || '',
        dpNominal: row[15] ? Number(row[15]) : 0,
        paymentMethod: row[16] || 'Cash',
        photoTransferUrl: row[17] || null,
        notes: row[18] || '',
        institution: row[19] || '',
        pelunasanMethod: row[20] || '',
        itemsJson: row[21] || '[]',
        signatureUrl: row[22] || ''
      };

      recentActivity.push(orderObj);

      if ((status === 'Sedang Disewa' || status === 'Sedang Dipinjam') && isDueOrOverdue) {
        pendingReturnItems.push(orderObj);
      }

      // Count pending pickups (Book status)
      if (status === 'Book') {
        pendingPickups++;
      }
    }

    // Sort recent activity (assuming appended to bottom means newest is last)
    recentActivity.reverse();
    // Return all recent activities so the QR scanner can find any order
    const latestActivity = recentActivity;

    return NextResponse.json({
      success: true,
      data: {
        activeOrders,
        pendingPickups,
        pendingReturns: pendingReturnItems.length,
        pendingReturnItems,
        recentActivity: latestActivity
      }
    });

  } catch (error: any) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

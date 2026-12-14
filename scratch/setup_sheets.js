const { google } = require('googleapis');
const path = require('path');

async function setupSheets() {
  try {
    const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
    const CREDENTIALS_PATH = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

    const auth = new google.auth.GoogleAuth({
      keyFile: CREDENTIALS_PATH,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    // Get existing sheets
    const res = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
    const existingTitles = res.data.sheets.map(s => s.properties.title);

    const requests = [];

    if (!existingTitles.includes('Vouchers')) {
      requests.push({
        addSheet: {
          properties: {
            title: 'Vouchers'
          }
        }
      });
    }
    
    if (!existingTitles.includes('Cashflow')) {
      requests.push({
        addSheet: {
          properties: {
            title: 'Cashflow'
          }
        }
      });
    }

    if (requests.length > 0) {
      console.log('Creating missing sheets...');
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        requestBody: {
          requests: requests
        }
      });
      
      // Add Headers
      if (!existingTitles.includes('Vouchers')) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: 'Vouchers!A1:E1',
          valueInputOption: 'USER_ENTERED',
          requestBody: {
            values: [['Kode_Voucher', 'Tipe', 'Nilai', 'Status', 'Catatan']]
          }
        });
      }
      
      if (!existingTitles.includes('Cashflow')) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: 'Cashflow!A1:G1',
          valueInputOption: 'USER_ENTERED',
          requestBody: {
            values: [['Tanggal', 'Waktu', 'Order_ID', 'Nama_Pelanggan', 'Jenis_Transaksi', 'Metode_Pembayaran', 'Nominal']]
          }
        });
      }
      console.log('Sheets created successfully.');
    } else {
      console.log('Sheets already exist.');
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

setupSheets();

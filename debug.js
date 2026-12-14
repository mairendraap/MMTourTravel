const { google } = require('googleapis');
const path = require('path');

async function test() {
  const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
  const CREDENTIALS_PATH = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

  const auth = new google.auth.GoogleAuth({
    keyFile: CREDENTIALS_PATH,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const sheets = google.sheets({ version: 'v4', auth });
  
  const res = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
  });

  console.log("Sheets available:");
  res.data.sheets.forEach(s => console.log(s.properties.title));
}

test().catch(console.error);

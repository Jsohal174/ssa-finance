import { google } from "googleapis";
import keys from "../lib/google-credentials.json"; // your service account JSON

const auth = new google.auth.GoogleAuth({
  credentials: keys,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});

const sheets = google.sheets({ version: "v4", auth });

export async function appendTransactionToSheet({ date, event, amount, category, notes, uploadedBy }) {
  const spreadsheetId = "YOUR_SPREADSHEET_ID";
  const values = [[
    date.toLocaleDateString(),
    event,
    amount,
    category,
    notes || "",
    uploadedBy
  ]];

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "Transactions!A:F", // adjust sheet name & columns
    valueInputOption: "USER_ENTERED",
    resource: { values },
  });
}

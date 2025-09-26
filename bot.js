bot.js
const TelegramBot = require('node-telegram-bot-api');
const { GoogleSpreadsheet } = require('google-spreadsheet');
const { JWT } = require('google-auth-library');

// Ambil dari environment variables di Vercel
const TOKEN = process.env.BOT_TOKEN;
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const CLIENT_EMAIL = process.env.CLIENT_EMAIL;
const PRIVATE_KEY = process.env.PRIVATE_KEY.replace(/\\n/g, '\n');

const bot = new TelegramBot(TOKEN, { polling: true });

const SHEET_MASYAFET = 'Mas Yafet';
const SHEET_ALPHA = 'Alpha';

const doc = new GoogleSpreadsheet(SPREADSHEET_ID);
const auth = new JWT({
email: CLIENT_EMAIL,
key: PRIVATE_KEY,
scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

// Parsing sederhana
function parseField(text, field) {
const regex = new RegExp(${field}\\s*[:\\-]\\s*(.+), 'i');
const match = text.match(regex);
return match ? match[1].trim() : '';
}

// Tentukan sheet target
function getTargetSheet(text) {
const lower = text.toLowerCase();
const masYafetKeywords = ['sby 1', 'sby 3', 'surabaya 1', 'surabaya 3'];
for (let kw of masYafetKeywords) if (lower.includes(kw)) return SHEET_MASYAFET;
return SHEET_ALPHA;
}

// Cari baris kosong
async function findFirstEmptyRow(sheet, startRow = 5, col = 'B') {
await sheet.loadCells();
for (let i = startRow; i <= sheet.rowCount; i++) {
const cell = sheet.getCellByA1(${col}${i});
if (!cell.value || cell.value.toString().trim() === '') return i;
}
return sheet.rowCount + 1;
}

// Inisialisasi spreadsheet
(async () => {
await doc.useServiceAccountAuth(auth);
await doc.loadInfo();
console.log(✅ Spreadsheet: ${doc.title});
})();

// Listener pesan Telegram
bot.on('message', async (msg) => {
const chatId = msg.chat.id;
const text = msg.text;
if (!text) return;

const track = parseField(text, 'TRACK');
const nama = parseField(text, 'NAMA(?: CALANG)?');
const paket = parseField(text, 'PAKET');

if (!track) {
bot.sendMessage(chatId, '❌ Tidak menemukan TRACK. Pastikan format benar.');
return;
}

try {
const targetSheet = getTargetSheet(text);
const sheet = doc.sheetsByTitle[targetSheet];
const rowIndex = await findFirstEmptyRow(sheet, 5, 'B');

sheet.getCellByA1(`B${rowIndex}`).value = track;  
sheet.getCellByA1(`C${rowIndex}`).value = nama;  
sheet.getCellByA1(`D${rowIndex}`).value = paket;  
await sheet.saveUpdatedCells();  

bot.sendMessage(  
  chatId,  
  `✅ Data berhasil disimpan ke "${targetSheet}" (baris ${rowIndex})!\nTRACK: ${track}\nNAMA: ${nama}\nPAKET: ${paket}`  
);  

console.log(`✅ Data masuk baris ${rowIndex} sheet ${targetSheet}`);

} catch (err) {
console.error(err);
bot.sendMessage(chatId, '❌ Gagal simpan ke sheet');
}
});

console.log('🚀 Bot sudah jalan...');


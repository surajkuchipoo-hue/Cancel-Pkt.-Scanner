import * as XLSX from 'xlsx';
import { EcommercePanel, PanelMeta, CancelType, PacketCondition, ScannedPacket, ScanStats } from '../types/scanner';

export const PANELS: PanelMeta[] = [
  {
    id: 'Ajio',
    name: 'Ajio',
    color: 'text-sky-600 dark:text-sky-400',
    bgColor: 'bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300',
    borderColor: 'border-sky-500/40',
    hotkey: '1',
    prefixHints: ['AJIO', 'AJ', 'RL', 'DELAJ', '16', 'JIO'],
  },
  {
    id: 'Meesho',
    name: 'Meesho',
    color: 'text-pink-600 dark:text-pink-400',
    bgColor: 'bg-pink-500/10 hover:bg-pink-500/20 text-pink-700 dark:text-pink-300',
    borderColor: 'border-pink-500/40',
    hotkey: '2',
    prefixHints: ['183', '88', '19', '17', 'MSH', 'MEE', 'XBME'],
  },
  {
    id: 'FirstCry',
    name: 'FirstCry',
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
    borderColor: 'border-yellow-500/40',
    hotkey: '3',
    prefixHints: ['FC', 'FIRST', 'CRY', 'BRN', 'BR', 'BB'],
  },
  {
    id: 'Shopify',
    name: 'Shopify',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgColor: 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300',
    borderColor: 'border-emerald-500/40',
    hotkey: '4',
    prefixHints: ['SPF', 'SHPF', 'SFY', 'SHP', 'SHOP'],
  },
  {
    id: 'CRED',
    name: 'CRED',
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300',
    borderColor: 'border-purple-500/40',
    hotkey: '5',
    prefixHints: ['CRD', 'CRED', 'CD', 'CR'],
  },
  {
    id: 'Nykaa',
    name: 'Nykaa',
    color: 'text-fuchsia-600 dark:text-fuchsia-400',
    bgColor: 'bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300',
    borderColor: 'border-fuchsia-500/40',
    hotkey: '6',
    prefixHints: ['NYK', 'NYKAA', 'NK', '15'],
  },
  {
    id: 'Myntra',
    name: 'Myntra',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300',
    borderColor: 'border-red-500/40',
    hotkey: '7',
    prefixHints: ['MYN', 'MYNT', 'MN', '143', 'M-'],
  },
  {
    id: 'Snapdeal',
    name: 'Snapdeal',
    color: 'text-rose-600 dark:text-rose-400',
    bgColor: 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300',
    borderColor: 'border-rose-500/40',
    hotkey: '8',
    prefixHints: ['SNP', 'SD', 'SNAP', 'SND'],
  },
  {
    id: 'Flipkart',
    name: 'Flipkart',
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300',
    borderColor: 'border-blue-500/40',
    hotkey: '9',
    prefixHints: ['FMP', 'FK', 'OD', 'EKART', '133', '135', 'WSR'],
  },
  {
    id: 'Amazon',
    name: 'Amazon',
    color: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300',
    borderColor: 'border-amber-500/40',
    hotkey: '0',
    prefixHints: ['TBA', '140', '40', 'AMZ', 'ATS', 'IN'],
  },
  {
    id: 'Other',
    name: 'Custom / Other',
    color: 'text-slate-600 dark:text-slate-400',
    bgColor: 'bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-slate-300',
    borderColor: 'border-slate-500/40',
    hotkey: '-',
    prefixHints: [],
  },
];

export const CANCEL_TYPES: CancelType[] = [
  'RTO (Undelivered)',
  'Customer Cancelled',
  'Courier Cancelled',
  'Damaged / Issue',
  'Empty Box Fraud',
];

export const CONDITIONS: PacketCondition[] = [
  'Intact / Good',
  'Seal Broken',
  'Damaged Box',
  'Wrong Item Received',
  'Empty Box',
];

/**
 * Clean barcode input received from USB scanner gun
 */
export function cleanBarcode(raw: string): string {
  if (!raw) return '';
  return raw.trim().replace(/[\r\n\t]/g, '').toUpperCase();
}

/**
 * Intelligent automatic detection of panel from tracking / AWB prefix:
 * Auto-routes directly to the right panel!
 */
export function detectPanelFromTracking(tracking: string): EcommercePanel | null {
  const cleaned = cleanBarcode(tracking);
  if (!cleaned) return null;

  for (const panel of PANELS) {
    if (panel.prefixHints && panel.prefixHints.length > 0) {
      for (const prefix of panel.prefixHints) {
        if (cleaned.startsWith(prefix.toUpperCase())) {
          return panel.id;
        }
      }
    }
  }
  return null;
}

/**
 * Check if barcode was already scanned
 */
export function findDuplicatePacket(
  tracking: string,
  packets: ScannedPacket[]
): ScannedPacket | undefined {
  const cleaned = cleanBarcode(tracking);
  return packets.find((p) => cleanBarcode(p.trackingNumber) === cleaned);
}

/**
 * Get today's local date string YYYY-MM-DD
 */
export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  return now.toTimeString().split(' ')[0]; // HH:MM:SS
}

/**
 * Format Indian date DD/MM/YYYY for standard Indian sellers
 */
export function formatIndianDate(isoDateStr: string): string {
  if (!isoDateStr) return '';
  const parts = isoDateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDateStr;
}

/**
 * Compute scanner statistics across all 10 panels
 */
export function calculateStats(packets: ScannedPacket[]): ScanStats {
  const today = getTodayDateString();

  const byPanel: Record<EcommercePanel, number> = {
    Ajio: 0,
    Meesho: 0,
    FirstCry: 0,
    Shopify: 0,
    CRED: 0,
    Nykaa: 0,
    Myntra: 0,
    Snapdeal: 0,
    Flipkart: 0,
    Amazon: 0,
    Other: 0,
  };

  const byCancelType: Record<CancelType, number> = {
    'RTO (Undelivered)': 0,
    'Customer Cancelled': 0,
    'Courier Cancelled': 0,
    'Damaged / Issue': 0,
    'Empty Box Fraud': 0,
  };

  let todayCount = 0;
  let damagedCount = 0;

  for (const p of packets) {
    if (p.date === today) {
      todayCount++;
    }
    if (byPanel[p.panel] !== undefined) {
      byPanel[p.panel]++;
    } else {
      byPanel.Other++;
    }
    if (byCancelType[p.cancelType] !== undefined) {
      byCancelType[p.cancelType]++;
    }
    if (p.condition !== 'Intact / Good') {
      damagedCount++;
    }
  }

  return {
    total: packets.length,
    todayCount,
    byPanel,
    byCancelType,
    damagedCount,
  };
}

/**
 * Group packets by panel for multi-tab sheets
 */
export function groupPacketsByPanel(packets: ScannedPacket[]): Record<string, ScannedPacket[]> {
  const grouped: Record<string, ScannedPacket[]> = {
    Master: [...packets],
  };

  for (const p of PANELS) {
    grouped[p.id] = packets.filter((item) => item.panel === p.id);
  }

  return grouped;
}

/**
 * Format rows for spreadsheet export: PANEL name is placed directly in front!
 */
export function formatPacketsForSheet(packets: ScannedPacket[]) {
  return packets.map((p) => ({
    'AWB NO.': p.trackingNumber,
    'PANEL (MARKETPLACE)': p.panel,
    'DATE': formatIndianDate(p.date),
    'TIME': p.time,
    'CANCEL REASON': p.cancelType,
    'CONDITION': p.condition,
    'ORDER ID': p.orderId || '-',
    'REMARKS': p.remarks || '-',
  }));
}

/**
 * Generate tab-separated text with PANEL name prominently included:
 * AWB NO. \t PANEL \t DATE
 */
export function generateClipboardTextForGoogleSheet(
  packets: ScannedPacket[],
  includePanel: boolean = true
): string {
  if (packets.length === 0) return '';
  if (includePanel) {
    return packets
      .map((p) => `${p.trackingNumber}\t${p.panel}\t${formatIndianDate(p.date)}`)
      .join('\n');
  }
  return packets
    .map((p) => `${p.trackingNumber}\t${formatIndianDate(p.date)}`)
    .join('\n');
}

/**
 * Export Multi-Sheet Excel Workbook named "Vardhman_Cancel_Pkt":
 * Master tab + separate tabs for each of the 10 panels + Daily Summary
 */
export function exportMultiSheetExcel(
  packets: ScannedPacket[],
  filenamePrefix = 'Vardhman_Cancel_Pkt'
) {
  const wb = XLSX.utils.book_new();

  // 1. Master Consolidated Sheet (Tab: Master) with exact columns AWB NO., PANEL, DATE
  const masterData = formatPacketsForSheet(packets);
  const masterWs = XLSX.utils.json_to_sheet(
    masterData.length > 0
      ? masterData
      : [{ 'AWB NO.': '', 'PANEL (MARKETPLACE)': '', 'DATE': '', 'TIME': '', 'CANCEL REASON': '', 'CONDITION': '', 'ORDER ID': '', 'REMARKS': '' }]
  );
  masterWs['!cols'] = [
    { wch: 24 }, // AWB NO.
    { wch: 18 }, // PANEL
    { wch: 14 }, // DATE
    { wch: 12 }, // TIME
    { wch: 20 }, // CANCEL REASON
    { wch: 20 }, // CONDITION
    { wch: 20 }, // ORDER ID
    { wch: 26 }, // REMARKS
  ];
  XLSX.utils.book_append_sheet(wb, masterWs, 'Master');

  // 2. Individual Sheets for Each of the 10 Panels
  for (const panel of PANELS) {
    const panelPackets = packets.filter((p) => p.panel === panel.id);
    const panelData = formatPacketsForSheet(panelPackets);
    const ws = XLSX.utils.json_to_sheet(
      panelData.length > 0
        ? panelData
        : [{ 'AWB NO.': '', 'PANEL (MARKETPLACE)': panel.name, 'DATE': '', 'TIME': '', 'CANCEL REASON': '', 'CONDITION': '', 'ORDER ID': '', 'REMARKS': '' }]
    );
    ws['!cols'] = [
      { wch: 24 }, // AWB NO.
      { wch: 18 }, // PANEL
      { wch: 14 }, // DATE
      { wch: 12 }, // TIME
      { wch: 20 }, // CANCEL REASON
      { wch: 20 }, // CONDITION
      { wch: 20 }, // ORDER ID
      { wch: 26 }, // REMARKS
    ];
    XLSX.utils.book_append_sheet(wb, ws, panel.name.slice(0, 31));
  }

  // 3. Summary Tab
  const stats = calculateStats(packets);
  const summaryRows = [
    { 'Metric': 'Spreadsheet', 'Value': 'Vardhman Cancel Pkt' },
    { 'Metric': 'Total Scanned Cancel Packets', 'Value': stats.total },
    { 'Metric': "Today's Cancel Scans", 'Value': stats.todayCount },
    { 'Metric': 'Damaged / Issue Packets', 'Value': stats.damagedCount },
    { 'Metric': '--- Panel Breakdown ---', 'Value': '' },
    ...Object.entries(stats.byPanel).map(([pName, count]) => ({
      'Metric': `${pName} Cancelled`,
      'Value': count,
    })),
  ];
  const summaryWs = XLSX.utils.json_to_sheet(summaryRows);
  summaryWs['!cols'] = [{ wch: 30 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Daily_Summary');

  const today = getTodayDateString();
  XLSX.writeFile(wb, `${filenamePrefix}_${today}.xlsx`);
}

/**
 * Google Apps Script Webhook Code Generator:
 * Tailored specifically for user's spreadsheet "Vardhman Cancel Pkt" with exact columns:
 * "AWB NO. | PANEL | DATE | TIME | CANCEL REASON | CONDITION"
 * Supports both POST (batch / live scan) and GET (fallback) and includes direct Test function!
 */
export function generateGoogleAppsScriptCode(): string {
  return `/**
 * =========================================================================
 * GOOGLE APPS SCRIPT: VARDHMAN CANCEL PKT AUTO-SYNC WEBHOOK
 * Panels: Ajio | Meesho | FirstCry | Shopify | CRED | Nykaa | Myntra | Snapdeal | Flipkart | Amazon
 * Columns: AWB NO. | PANEL | DATE | TIME | CANCEL REASON | CONDITION
 * =========================================================================
 * 
 * 1. Open your Google Sheet: "Vardhman Cancel Pkt"
 * 2. Click "Extensions" > "Apps Script" in the top menu.
 * 3. Delete existing code in Code.gs and PASTE ALL OF THIS CODE.
 * 4. Click "Deploy" > "New deployment" (blue button on top right).
 * 5. Click the gear icon ⚙️ and select "Web app".
 * 6. Execute as: "Me (your email)".
 * 7. Who has access: "Anyone" (CRITICAL: Do not select "Only myself").
 * 8. Click "Deploy", copy the Web App URL, and paste it into your Scanner Tool!
 * 
 * Scans will automatically be saved simultaneously into:
 * - Tab 1: 'Master' (All scans with Panel name in front)
 * - Tab 2: That specific panel tab ('Ajio', 'Meesho', 'Flipkart', 'Amazon', etc.)
 */

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);

  try {
    var rawData = "";
    if (e && e.postData && e.postData.contents) {
      rawData = e.postData.contents;
    }

    var payload = null;
    if (rawData) {
      try {
        payload = JSON.parse(rawData);
      } catch (jsonErr) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    if (!payload) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "error",
        message: "No data payload received"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var packets = Array.isArray(payload) ? payload : (payload.packets ? payload.packets : [payload]);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // Exact column headers with PANEL placed prominently in front!
    var headers = [
      "AWB NO.",
      "PANEL",
      "DATE",
      "TIME",
      "CANCEL REASON",
      "CONDITION",
      "ORDER ID",
      "REMARKS"
    ];

    var addedCount = 0;
    packets.forEach(function(item) {
      if (!item || !item.trackingNumber) return;

      var indianDate = item.date || "";
      if (item.date && item.date.indexOf('-') > -1) {
        var dParts = item.date.split('-');
        if (dParts.length === 3) {
          indianDate = dParts[2] + '/' + dParts[1] + '/' + dParts[0];
        }
      }

      var rowValues = [
        item.trackingNumber,
        item.panel || "Other",
        indianDate,
        item.time || "",
        item.cancelType || "RTO (Undelivered)",
        item.condition || "Intact / Good",
        item.orderId || "-",
        item.remarks || "-"
      ];

      // 1. Append to Master Sheet
      var masterSheet = getOrCreateSheet(ss, "Master", headers);
      masterSheet.appendRow(rowValues);

      // 2. Append to Specific Panel Sheet (e.g. Ajio, Meesho, FirstCry, Shopify, CRED, Nykaa, Myntra, Snapdeal, Flipkart, Amazon)
      var panelName = (item.panel || "Other").replace(/[^a-zA-Z0-9]/g, "_");
      var panelSheet = getOrCreateSheet(ss, panelName, headers);
      panelSheet.appendRow(rowValues);
      addedCount++;
    });

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      count: addedCount,
      timestamp: new Date().toISOString()
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);

  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  // Allow GET fallback if single packet passed via URL query
  if (e && e.parameter && e.parameter.trackingNumber) {
    return doPost(e);
  }
  return ContentService.createTextOutput(JSON.stringify({
    status: "online",
    sheet: "Vardhman Cancel Pkt Webhook Active!",
    time: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    // If master sheet and sheet has default blank "Sheet1", use it directly!
    var sheets = ss.getSheets();
    if (sheetName === "Master" && sheets.length > 0 && (sheets[0].getName() === "Sheet1" || sheets[0].getName() === "शीट1" || sheets[0].getLastRow() <= 1)) {
      sheet = sheets[0];
      sheet.setName("Master");
    } else {
      sheet = ss.insertSheet(sheetName);
    }
  }

  // If sheet is empty, add formatted headers
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#0f172a");
    headerRange.setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Run this directly in Apps Script editor to test if your Sheet is working!
 */
function testAddRow() {
  var dummy = {
    trackingNumber: "TEST-AWB-" + Math.floor(100000 + Math.random() * 900000),
    panel: "Meesho",
    date: new Date().toISOString().split('T')[0],
    time: "12:00:00",
    cancelType: "RTO (Undelivered)",
    condition: "Intact / Good",
    orderId: "TEST-ORD-01",
    remarks: "Direct Test from Apps Script Editor"
  };
  var fakeEvent = { postData: { contents: JSON.stringify([dummy]) } };
  var res = doPost(fakeEvent);
  Logger.log(res.getContent());
}
`;
}

/**
 * Generate full tab-separated values ready for Ctrl+V direct paste into Google Sheet
 */
export function generateFullSheetTsv(packets: ScannedPacket[]): string {
  if (packets.length === 0) return '';
  const rows = [
    // Header
    ['AWB NO.', 'PANEL', 'DATE', 'TIME', 'CANCEL REASON', 'CONDITION', 'ORDER ID', 'REMARKS'].join('\t'),
    // Data rows
    ...packets.map((p) =>
      [
        p.trackingNumber,
        p.panel,
        formatIndianDate(p.date),
        p.time,
        p.cancelType,
        p.condition,
        p.orderId || '-',
        p.remarks || '-',
      ].join('\t')
    ),
  ];
  return rows.join('\n');
}

/**
 * Universal sender to Google Apps Script Webhook.
 * Uses 'text/plain;charset=utf-8' with no-cors to avoid CORS preflight blocks.
 */
export async function sendPacketsToGoogleSheet(
  webhookUrl: string,
  packets: ScannedPacket | ScannedPacket[]
): Promise<{ success: boolean; message: string; count: number }> {
  const cleanUrl = webhookUrl.trim();
  if (!cleanUrl) {
    return {
      success: false,
      message: 'Google Sheet URL set nahi hai. Pehle "Google Sheet Link" par click karke URL set karein.',
      count: 0,
    };
  }

  if (cleanUrl.includes('docs.google.com/spreadsheets')) {
    return {
      success: false,
      message: 'Aapne direct Google Sheet link daala hai. Niche diye gaye 4 steps se Apps Script "Web app URL" daalein jo https://script.google.com/macros/s/... se shuru hota hai.',
      count: 0,
    };
  }

  const packetList = Array.isArray(packets) ? packets : [packets];
  if (packetList.length === 0) {
    return {
      success: false,
      message: 'Koi cancel packets scan nahi hue hain. Pehle packet scan karein.',
      count: 0,
    };
  }

  try {
    // Sending with text/plain;charset=utf-8 prevents preflight OPTIONS request
    // and allows Google Apps Script doPost(e) to read e.postData.contents cleanly.
    await fetch(cleanUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(packetList),
    });

    return {
      success: true,
      message: `${packetList.length} Cancel Packet(s) Google Sheet me Master & Panel Tabs me safaltapoorvak add ho gaye!`,
      count: packetList.length,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Connection error occurred while syncing.',
      count: 0,
    };
  }
}

export interface SheetDiagnosis {
  status: 'empty' | 'is_spreadsheet_link' | 'is_editor_link' | 'not_anyone' | 'success' | 'unknown_error';
  title: string;
  message: string;
  stepsToFix: string[];
}

/**
 * Diagnostic tool to tell the user EXACTLY why data is not reflecting in their Google Sheet.
 */
export async function diagnoseGoogleSheetConnection(url: string): Promise<SheetDiagnosis> {
  const cleanUrl = (url || '').trim();

  // 1. Is URL empty?
  if (!cleanUrl) {
    return {
      status: 'empty',
      title: 'Google Sheet Web App URL Missing',
      message: 'Aapne abhi tak Google Apps Script ka "Web App URL" save nahi kiya hai.',
      stepsToFix: [
        'Apni Google Sheet ("Vardhman Cancel Pkt") kholein.',
        'Extensions > Apps Script me jayein.',
        'Diya gaya Script Code paste karein.',
        'Upar Deploy > New deployment dabayein, "Who has access: Anyone" chunein, aur URL yahan daalein.',
      ],
    };
  }

  // 2. Is it direct spreadsheet link?
  if (cleanUrl.includes('docs.google.com/spreadsheets')) {
    return {
      status: 'is_spreadsheet_link',
      title: 'Direct Google Sheet Browser Link Daala Hai',
      message: 'Aapne spreadsheet ka link daal diya hai (docs.google.com/spreadsheets/...). Is link par browser security ki wajah se live data nahi ja sakta.',
      stepsToFix: [
        'Aapko Apps Script ka Web App link chahiye jo https://script.google.com/macros/s/.../exec hota hai.',
        'Apni Google Sheet me upar "Extensions" > "Apps Script" kholein.',
        'Blue button "Deploy" > "New deployment" par click karein.',
        'Gear icon ⚙️ me "Web app" select karein.',
        '"Who has access" me "Anyone" chunein aur "Deploy" dabakar aakhri Web App URL copy karein.',
      ],
    };
  }

  // 3. Is it script editor link?
  if (cleanUrl.includes('script.google.com') && (cleanUrl.includes('/edit') || cleanUrl.includes('/dev') || cleanUrl.includes('/home'))) {
    return {
      status: 'is_editor_link',
      title: 'Apps Script Ka Editor Link Daala Hai',
      message: 'Aapne Apps Script ka code editing page URL daala hai. Live sync ke liye "Deploy > New deployment" wala link chahiye jo "/exec" par end hota hai.',
      stepsToFix: [
        'Apps Script editor me upar blue "Deploy" button par click karein.',
        '"New deployment" select karein.',
        'Web app chunein aur "Who has access: Anyone" select karein.',
        'Deploy dabakar jo URL mile (jiske aakhir me /exec ho), use copy karke paste karein.',
      ],
    };
  }

  // 4. Must start with script.google.com/macros/s/
  if (!cleanUrl.startsWith('https://script.google.com/macros/s/')) {
    return {
      status: 'unknown_error',
      title: 'URL Format Galat Hai',
      message: 'Yeh link Google Apps Script Web App ka standard link nahi lag raha.',
      stepsToFix: [
        'Web App URL hamesha https://script.google.com/macros/s/... se shuru hota hai.',
        'Apps Script me Deploy > Manage deployments ya New deployment se fresh URL copy karein.',
      ],
    };
  }

  // 5. Test if reachable and check if "Anyone" permission is set
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(cleanUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.redirected && res.url.includes('accounts.google.com')) {
      return {
        status: 'not_anyone',
        title: '⚠️ Permission Issue: "Who has access" Anyone Nahi Hai!',
        message: 'Google ne data save karne se block kar diya hai kyunki Apps Script me "Who has access" me "Anyone" nahi chuna gaya tha (Google ne by default "Only myself" laga diya tha).',
        stepsToFix: [
          'Apps Script page par jayein.',
          'Upar "Deploy" > "Manage deployments" (ya New deployment) par click karein.',
          'Pencil icon ✏️ dabayein.',
          '"Who has access:" ko "Anyone" select karein (Zaroori!).',
          'Version ko "New version" karke Deploy dabayein.',
        ],
      };
    }

    return {
      status: 'success',
      title: '✅ Web App URL Active Aur Connect Hai!',
      message: 'Google Apps Script bilkul theek kaam kar raha hai! Agar Google Sheet me data nahi dikh raha to sheet ke niche tabs check karein:',
      stepsToFix: [
        'Google Sheet ke niche tabs bane honge: "Master", "Meesho", "Flipkart", "Amazon", etc.',
        'Niche "Master" tab par click karein, saara data wahan add ho raha hai!',
        'Aap upar diye gaye "🟢 Google Sheet Mein Add Karein" button ko dabakar test karein.',
      ],
    };
  } catch {
    // If CORS or redirect fail
    return {
      status: 'not_anyone',
      title: '⚠️ Permission / Authorization Check Zaroori Hai',
      message: 'Google script se connect nahi hone de raha hai. Yeh 2 aasaan settings check karein:',
      stepsToFix: [
        '1. Deploy karte waqt "Who has access" me "Anyone" zaroor select karein (Only myself mat rakhein).',
        '2. Google Sheet me code paste karne ke baad "Deploy" > "New deployment" dabana zaroori hai (sirf Save karne se nahi hota).',
        '3. Google Sheet ke niche "Master" tab par click karke check karein (data Master tab me add hota hai).',
      ],
    };
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanBarcode,
  detectPanelFromTracking,
  findDuplicatePacket,
  calculateStats,
  groupPacketsByPanel,
  formatPacketsForSheet,
  generateClipboardTextForGoogleSheet,
  generateFullSheetTsv,
} from './scannerLogic';
import { ScannedPacket } from '../types/scanner';

test('cleanBarcode trims whitespace, newlines and uppercases', () => {
  assert.equal(cleanBarcode('  fmp12345678 \r\n'), 'FMP12345678');
  assert.equal(cleanBarcode('\ttba998877\n'), 'TBA998877');
  assert.equal(cleanBarcode(''), '');
});

test('detectPanelFromTracking detects all 10 e-commerce panels accurately', () => {
  assert.equal(detectPanelFromTracking('AJIO12345678'), 'Ajio');
  assert.equal(detectPanelFromTracking('18392019382'), 'Meesho');
  assert.equal(detectPanelFromTracking('FC99887766'), 'FirstCry');
  assert.equal(detectPanelFromTracking('SPF1002938'), 'Shopify');
  assert.equal(detectPanelFromTracking('CRED887766'), 'CRED');
  assert.equal(detectPanelFromTracking('NYK11223344'), 'Nykaa');
  assert.equal(detectPanelFromTracking('MYN887766'), 'Myntra');
  assert.equal(detectPanelFromTracking('SNP776655'), 'Snapdeal');
  assert.equal(detectPanelFromTracking('FMP12345678'), 'Flipkart');
  assert.equal(detectPanelFromTracking('TBA9988776655'), 'Amazon');
  assert.equal(detectPanelFromTracking('UNKNOWN1234'), null);
});

test('findDuplicatePacket detects existing scanned tracking numbers', () => {
  const existing: ScannedPacket[] = [
    {
      id: '1',
      trackingNumber: 'FMP100',
      panel: 'Flipkart',
      cancelType: 'RTO (Undelivered)',
      condition: 'Intact / Good',
      scannedAt: '2026-10-25T10:00:00Z',
      date: '2026-10-25',
      time: '10:00:00',
    },
  ];

  const found = findDuplicatePacket('fmp100\n', existing);
  assert.ok(found);
  assert.equal(found?.id, '1');
  assert.equal(found?.panel, 'Flipkart');
});

test('formatPacketsForSheet produces PANEL right next to AWB NO. with CANCEL REASON', () => {
  const sample: ScannedPacket[] = [
    {
      id: '1',
      trackingNumber: 'AWB10099',
      panel: 'Ajio',
      cancelType: 'Customer Cancelled',
      condition: 'Intact / Good',
      scannedAt: '2026-10-25T10:00:00Z',
      date: '2026-10-25',
      time: '10:00:00',
      orderId: 'ORD-999',
    },
  ];

  const rows = formatPacketsForSheet(sample);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['AWB NO.'], 'AWB10099');
  assert.equal(rows[0]['PANEL (MARKETPLACE)'], 'Ajio');
  assert.equal(rows[0]['CANCEL REASON'], 'Customer Cancelled');
  assert.equal(rows[0]['DATE'], '25/10/2026');
});

test('generateClipboardTextForGoogleSheet includes PANEL name by default', () => {
  const sample: ScannedPacket[] = [
    {
      id: '1',
      trackingNumber: '1839201948',
      panel: 'Meesho',
      cancelType: 'RTO (Undelivered)',
      condition: 'Intact / Good',
      scannedAt: '2026-10-25T10:00:00Z',
      date: '2026-10-25',
      time: '10:00:00',
    },
  ];

  const tsv = generateClipboardTextForGoogleSheet(sample, true);
  assert.equal(tsv, '1839201948\tMeesho\t25/10/2026');
});

test('generateFullSheetTsv generates complete tab-separated table with header', () => {
  const sample: ScannedPacket[] = [
    {
      id: '1',
      trackingNumber: 'FMP998877',
      panel: 'Flipkart',
      cancelType: 'Customer Cancelled',
      condition: 'Intact / Good',
      scannedAt: '2026-10-25T10:00:00Z',
      date: '2026-10-25',
      time: '11:22:33',
      orderId: 'OD-1122',
      remarks: 'Customer cancellation',
    },
  ];

  const tsv = generateFullSheetTsv(sample);
  assert.ok(tsv.includes('AWB NO.\tPANEL\tDATE\tTIME\tCANCEL REASON\tCONDITION\tORDER ID\tREMARKS'));
  assert.ok(tsv.includes('FMP998877\tFlipkart\t25/10/2026\t11:22:33\tCustomer Cancelled\tIntact / Good\tOD-1122\tCustomer cancellation'));
});


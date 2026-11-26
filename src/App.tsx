/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { ScannerHeader } from './components/ScannerHeader';
import { ScanInputSection } from './components/ScanInputSection';
import { PacketTable } from './components/PacketTable';
import { GoogleSheetModal } from './components/GoogleSheetModal';
import { ManifestModal } from './components/ManifestModal';
import { ScannedPacket, WebhookConfig } from './types/scanner';
import {
  calculateStats,
  exportMultiSheetExcel,
  getTodayDateString,
  getCurrentTimeString,
  formatIndianDate,
  sendPacketsToGoogleSheet,
  generateFullSheetTsv,
} from './utils/scannerLogic';
import { sound } from './utils/audio';
import { CloudUpload, CheckCircle2, AlertTriangle, RefreshCw, HelpCircle, Check, X, Copy } from 'lucide-react';

const STORAGE_KEY = 'vardhman_cancel_packets_v3';
const WEBHOOK_STORAGE_KEY = 'vardhman_webhook_config_v3';
const SOUND_STORAGE_KEY = 'vardhman_sound_enabled_v3';

// Seed sample data featuring the user's requested 10 panels
const INITIAL_SEED_PACKETS: ScannedPacket[] = [
  {
    id: 'seed-1',
    trackingNumber: 'AJIO99281029',
    orderId: 'AJ-882910',
    panel: 'Ajio',
    cancelType: 'RTO (Undelivered)',
    condition: 'Intact / Good',
    scannedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    date: getTodayDateString(),
    time: '08:30:15',
    remarks: 'Customer not available at address',
    syncedToGoogleSheet: true,
  },
  {
    id: 'seed-2',
    trackingNumber: '183920194819',
    orderId: 'MSH-882910',
    panel: 'Meesho',
    cancelType: 'RTO (Undelivered)',
    condition: 'Intact / Good',
    scannedAt: new Date(Date.now() - 3600000 * 2.5).toISOString(),
    date: getTodayDateString(),
    time: '09:15:20',
    remarks: 'COD refused by customer',
    syncedToGoogleSheet: true,
  },
  {
    id: 'seed-3',
    trackingNumber: 'FC882910293',
    orderId: 'FC-991823',
    panel: 'FirstCry',
    cancelType: 'Customer Cancelled',
    condition: 'Intact / Good',
    scannedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    date: getTodayDateString(),
    time: '09:35:10',
    remarks: 'Size mismatch cancellation',
    syncedToGoogleSheet: true,
  },
  {
    id: 'seed-4',
    trackingNumber: 'FMP1092837482',
    orderId: 'OD3029182910',
    panel: 'Flipkart',
    cancelType: 'Customer Cancelled',
    condition: 'Intact / Good',
    scannedAt: new Date(Date.now() - 3600000 * 1.5).toISOString(),
    date: getTodayDateString(),
    time: '09:42:11',
    remarks: 'Customer cancelled order before delivery',
    syncedToGoogleSheet: true,
  },
  {
    id: 'seed-5',
    trackingNumber: 'TBA99201928374',
    orderId: '402-9182910-1829102',
    panel: 'Amazon',
    cancelType: 'Courier Cancelled',
    condition: 'Damaged Box',
    scannedAt: new Date(Date.now() - 3600000 * 1.2).toISOString(),
    date: getTodayDateString(),
    time: '10:05:40',
    remarks: 'Outer box damaged in transit',
    syncedToGoogleSheet: true,
  },
];

export default function App() {
  const [packets, setPackets] = useState<ScannedPacket[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {
      // Fallback
    }
    return INITIAL_SEED_PACKETS;
  });

  const [webhookConfig, setWebhookConfig] = useState<WebhookConfig>(() => {
    try {
      const stored = localStorage.getItem(WEBHOOK_STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {
      // Fallback
    }
    return { url: '', autoSync: true };
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(SOUND_STORAGE_KEY);
      if (stored !== null) return JSON.parse(stored);
    } catch {
      // Fallback
    }
    return true;
  });

  const [lastScannedPacket, setLastScannedPacket] = useState<ScannedPacket | null>(null);
  const [isGoogleSheetModalOpen, setIsGoogleSheetModalOpen] = useState(false);
  const [autoDiagnoseOnModalOpen, setAutoDiagnoseOnModalOpen] = useState(false);
  const [copiedDirectSheet, setCopiedDirectSheet] = useState(false);
  const [isManifestModalOpen, setIsManifestModalOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Dedicated Button: Push to Google Sheet State
  const [isPushingToSheet, setIsPushingToSheet] = useState(false);
  const [pushBannerMessage, setPushBannerMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const handleQuickCopyForGoogleSheet = () => {
    const tsv = generateFullSheetTsv(packets);
    if (!tsv) {
      setPushBannerMessage({
        type: 'info',
        text: 'Abhi koi packet scan nahi hua hai.',
      });
      return;
    }
    navigator.clipboard.writeText(tsv);
    setCopiedDirectSheet(true);
    setPushBannerMessage({
      type: 'success',
      text: `📋 ${packets.length} Rows Clipboard me Copy ho gayi hain! Apni Google Sheet kholein aur cell A1 par Ctrl+V dabayein. Saara data (AWB NO., PANEL, DATE etc.) turant paste ho jayega!`,
    });
    setTimeout(() => setCopiedDirectSheet(false), 4000);
  };

  // Realtime syncing status
  const [syncingState, setSyncingState] = useState<{
    isSyncing: boolean;
    lastSyncedAwb: string | null;
    syncSuccess: boolean | null;
    syncError: string | null;
  }>({
    isSyncing: false,
    lastSyncedAwb: null,
    syncSuccess: null,
    syncError: null,
  });

  // Sync sound service state
  useEffect(() => {
    sound.enabled = soundEnabled;
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(soundEnabled));
    } catch {
      // Ignore
    }
  }, [soundEnabled]);

  // Persist packets
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(packets));
    } catch {
      // Ignore
    }
  }, [packets]);

  // Persist webhook config
  useEffect(() => {
    try {
      localStorage.setItem(WEBHOOK_STORAGE_KEY, JSON.stringify(webhookConfig));
    } catch {
      // Ignore
    }
  }, [webhookConfig]);

  // Calculate live stats
  const stats = useMemo(() => calculateStats(packets), [packets]);

  // ONE-CLICK BUTTON HANDLER REQUESTED BY USER:
  // "EK BOTTON SE JISKO DBAU TO GOOGLE SHEET PE DATA ADD HO JAYE"
  const handlePushAllToGoogleSheet = async () => {
    try {
      if (!webhookConfig?.url || webhookConfig.url.trim().length === 0) {
        setIsGoogleSheetModalOpen(true);
        setPushBannerMessage({
          type: 'error',
          text: '⚠️ Google Sheet link nahi hai! Pehle "Google Sheet Link" dialog me apna Apps Script Web App URL daalein.',
        });
        return;
      }

      if (webhookConfig.url.includes('docs.google.com/spreadsheets')) {
        setIsGoogleSheetModalOpen(true);
        setPushBannerMessage({
          type: 'error',
          text: '⚠️ Aapne direct Google Sheet ka browser link paste kiya hai. Apps Script ka Web App URL chahiye jo https://script.google.com/macros/s/... se shuru hota hai.',
        });
        return;
      }

      if (packets.length === 0) {
        setPushBannerMessage({
          type: 'info',
          text: 'Koi cancel packets scan nahi hue hain. Pehle packet scan karein.',
        });
        return;
      }

      setIsPushingToSheet(true);
      setPushBannerMessage({
        type: 'info',
        text: `Google Sheet ("Vardhman Cancel Pkt") me ${packets.length} packets add kiye ja rahe hain...`,
      });

      const res = await sendPacketsToGoogleSheet(webhookConfig.url, packets);
      setIsPushingToSheet(false);

      if (res.success) {
        try {
          sound.playSuccessBeep();
        } catch {
          // Ignore
        }
        setPushBannerMessage({
          type: 'success',
          text: `✅ ${packets.length} Cancel Packets Google Sheet me Master & Panel Tabs me safaltapoorvak add ho gaye!`,
        });
        setPackets((prev) => prev.map((p) => ({ ...p, syncedToGoogleSheet: true })));
        setWebhookConfig((prev) => ({ ...prev, lastSyncAt: new Date().toISOString() }));
      } else {
        try {
          sound.playErrorBuzz();
        } catch {
          // Ignore
        }
        setPushBannerMessage({
          type: 'error',
          text: `❌ Google Sheet Sync Error: ${res.message}. Ek baar Google Sheet connection check karein.`,
        });
      }

      setTimeout(() => {
        setPushBannerMessage((curr) => (curr?.type === 'success' ? null : curr));
      }, 7000);
    } catch (err: unknown) {
      setIsPushingToSheet(false);
      setPushBannerMessage({
        type: 'error',
        text: `Error: ${err instanceof Error ? err.message : 'Unknown error during Google Sheet sync'}`,
      });
    }
  };

  // Handle a new scanned packet from USB barcode gun
  const handleScanSuccess = async (newPacket: ScannedPacket) => {
    // 1. Instantly save in state & local database
    setPackets((prev) => [newPacket, ...prev]);
    setLastScannedPacket(newPacket);

    // 2. Realtime sync to user's Google Sheet Webhook if configured
    if (webhookConfig.url && webhookConfig.autoSync) {
      setSyncingState({
        isSyncing: true,
        lastSyncedAwb: newPacket.trackingNumber,
        syncSuccess: null,
        syncError: null,
      });

      const res = await sendPacketsToGoogleSheet(webhookConfig.url, [newPacket]);

      if (res.success) {
        setSyncingState({
          isSyncing: false,
          lastSyncedAwb: newPacket.trackingNumber,
          syncSuccess: true,
          syncError: null,
        });

        // Mark packet as synced in memory
        setPackets((prev) =>
          prev.map((p) => (p.id === newPacket.id ? { ...p, syncedToGoogleSheet: true } : p))
        );
      } else {
        setSyncingState({
          isSyncing: false,
          lastSyncedAwb: newPacket.trackingNumber,
          syncSuccess: false,
          syncError: res.message,
        });
      }
    }
  };

  // Undo last scan
  const handleUndoLastScan = () => {
    if (!lastScannedPacket) return;
    setPackets((prev) => prev.filter((p) => p.id !== lastScannedPacket.id));
    setLastScannedPacket(null);
  };

  // Delete individual packet
  const handleDeletePacket = (id: string) => {
    setPackets((prev) => prev.filter((p) => p.id !== id));
    if (lastScannedPacket?.id === id) {
      setLastScannedPacket(null);
    }
  };

  // Clear data
  const handleConfirmClear = (scope: 'TODAY' | 'ALL') => {
    const today = getTodayDateString();
    if (scope === 'TODAY') {
      setPackets((prev) => prev.filter((p) => p.date !== today));
    } else {
      setPackets([]);
    }
    setLastScannedPacket(null);
    setShowClearConfirm(false);
  };

  // Export Multi-Sheet Excel Workbook (Master + 10 individual panel tabs)
  const handleExportExcel = () => {
    exportMultiSheetExcel(packets, 'Vardhman_Cancel_Pkt');
  };

  // Export current active view / tab as single sheet with exact AWB NO., PANEL, and DATE format
  const handleExportCurrentView = (filtered: ScannedPacket[], sheetTitle: string) => {
    const wb = XLSX.utils.book_new();
    const data = filtered.map((p) => ({
      'AWB NO.': p.trackingNumber,
      'PANEL': p.panel,
      'DATE': formatIndianDate(p.date),
      'TIME': p.time,
      'CANCEL REASON': p.cancelType,
      'CONDITION': p.condition,
      'ORDER ID': p.orderId || '-',
      'REMARKS': p.remarks || '-',
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [
      { wch: 24 },
      { wch: 18 },
      { wch: 14 },
      { wch: 12 },
      { wch: 20 },
      { wch: 20 },
      { wch: 20 },
      { wch: 26 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, sheetTitle.slice(0, 31));
    XLSX.writeFile(wb, `Vardhman_${sheetTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${getTodayDateString()}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      
      {/* Top Header */}
      <ScannerHeader
        stats={stats}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(!soundEnabled)}
        onExportExcel={handleExportExcel}
        onOpenGoogleSheetModal={() => setIsGoogleSheetModalOpen(true)}
        onOpenManifest={() => setIsManifestModalOpen(true)}
        onClearData={() => setShowClearConfirm(true)}
        webhookConfig={webhookConfig}
        onPushToGoogleSheet={handlePushAllToGoogleSheet}
        isPushingToSheet={isPushingToSheet}
        packetsCount={packets.length}
      />

      {/* Main Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        
        {/* Live Feedback Toast/Banner for Google Sheet Add Button */}
        {pushBannerMessage && (
          <div
            className={`mb-4 p-4 rounded-xl border-2 shadow-lg flex items-center justify-between gap-3 animate-in fade-in duration-200 ${
              pushBannerMessage.type === 'success'
                ? 'bg-emerald-500 text-white border-emerald-400'
                : pushBannerMessage.type === 'error'
                ? 'bg-rose-600 text-white border-rose-400'
                : 'bg-indigo-600 text-white border-indigo-400'
            }`}
          >
            <div className="flex items-center gap-3">
              {pushBannerMessage.type === 'success' ? (
                <CheckCircle2 className="w-6 h-6 shrink-0 text-white" />
              ) : pushBannerMessage.type === 'error' ? (
                <AlertTriangle className="w-6 h-6 shrink-0 text-white" />
              ) : (
                <RefreshCw className="w-6 h-6 shrink-0 animate-spin text-white" />
              )}
              <span className="text-xs sm:text-sm font-bold tracking-wide">
                {pushBannerMessage.text}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPushBannerMessage(null)}
              className="p-1 rounded-lg hover:bg-black/20 text-white transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Prominent Google Sheet Live Sync Status Banner */}
        <div className="mb-5">
          {webhookConfig.url ? (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border-2 border-emerald-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                    <span>🟢 Google Sheet Live Linked: Vardhman Cancel Pkt</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                  </div>
                  <div className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                    Har scan par data turant <strong>Master Tab</strong> aur sahi <strong>Panel Tab</strong> me automatic save hota hai! Ya upar diye gaye button se sabhi packets ek sath bhejein.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handlePushAllToGoogleSheet}
                  disabled={isPushingToSheet || packets.length === 0}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition shadow-sm flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isPushingToSheet ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="w-3.5 h-3.5" />
                  )}
                  <span>Sheet Mein Bhejein</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAutoDiagnoseOnModalOpen(true);
                    setIsGoogleSheetModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-200 border border-amber-500/40 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Click here if data is not reflecting in your Google Sheet"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Reflect Nahi Ho Raha?</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickCopyForGoogleSheet}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                  title="Direct Copy All for Google Sheet Paste (Ctrl+V)"
                >
                  {copiedDirectSheet ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDirectSheet ? 'Copied ✓' : '📋 Sheet Me Direct Paste (Ctrl+V)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAutoDiagnoseOnModalOpen(false);
                    setIsGoogleSheetModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition border border-slate-700 cursor-pointer"
                >
                  Settings
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border-2 border-amber-500/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-sm font-bold text-amber-950 dark:text-amber-200">
                    ⚠️ Google Sheet Abhi Link Nahi Hai (Scans Ko Live Save Karne Ke Liye Link Karein)
                  </div>
                  <div className="text-xs text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                    Aapka data browser me surakshit hai, par Google Sheet me automatic bhejne ke liye 1 minute me apna Web App URL jodein.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap self-end sm:self-center">
                <button
                  type="button"
                  onClick={handleQuickCopyForGoogleSheet}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs whitespace-nowrap shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                  title="Direct Copy All for Google Sheet Paste (Ctrl+V)"
                >
                  {copiedDirectSheet ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedDirectSheet ? 'Copied ✓ (Sheet me Ctrl+V Karein)' : '📋 Sheet Me Direct Paste (Ctrl+V)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAutoDiagnoseOnModalOpen(true);
                    setIsGoogleSheetModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs whitespace-nowrap shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>Link Google Sheet (1 Min)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Scan Input Station with Automatic Routing for 10 Panels */}
        <ScanInputSection
          onScanSuccess={handleScanSuccess}
          packets={packets}
          lastScannedPacket={lastScannedPacket}
          onUndoLastScan={handleUndoLastScan}
          webhookConfig={webhookConfig}
          onOpenGoogleSheetModal={() => setIsGoogleSheetModalOpen(true)}
          syncingState={syncingState}
          onPushToGoogleSheet={handlePushAllToGoogleSheet}
          isPushingToSheet={isPushingToSheet}
        />

        {/* Master Sheet & 10 Panel Tabs Table */}
        <PacketTable
          packets={packets}
          onDeletePacket={handleDeletePacket}
          onExportCurrentView={handleExportCurrentView}
          onPushToGoogleSheet={handlePushAllToGoogleSheet}
          isPushingToSheet={isPushingToSheet}
        />
      </main>

      {/* Google Sheet Sync Modal */}
      <GoogleSheetModal
        isOpen={isGoogleSheetModalOpen}
        onClose={() => {
          setIsGoogleSheetModalOpen(false);
          setAutoDiagnoseOnModalOpen(false);
        }}
        config={webhookConfig}
        onSaveConfig={setWebhookConfig}
        packets={packets}
        initialDiagnose={autoDiagnoseOnModalOpen}
      />

      {/* Warehouse Manifest Print Modal */}
      <ManifestModal
        isOpen={isManifestModalOpen}
        onClose={() => setIsManifestModalOpen(false)}
        packets={packets}
        stats={stats}
      />

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Clear Scanned Records
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Choose which scan records you want to reset:
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => handleConfirmClear('TODAY')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 transition text-left flex justify-between items-center"
              >
                <span>Delete Today's Scans Only</span>
                <span className="font-mono text-xs font-bold">({stats.todayCount})</span>
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClear('ALL')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-sm transition text-left flex justify-between items-center"
              >
                <span>Delete All Records (All-Time)</span>
                <span className="font-mono text-xs font-bold">({stats.total})</span>
              </button>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition mt-2"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

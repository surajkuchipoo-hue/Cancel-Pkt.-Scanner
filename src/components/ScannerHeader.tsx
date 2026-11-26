import React from 'react';
import {
  FileSpreadsheet,
  Printer,
  Volume2,
  VolumeX,
  CloudUpload,
  RotateCcw,
  PackageCheck,
  Calendar,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { ScanStats, WebhookConfig } from '../types/scanner';

interface Props {
  stats: ScanStats;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExportExcel: () => void;
  onOpenGoogleSheetModal: () => void;
  onOpenManifest: () => void;
  onClearData: () => void;
  webhookConfig: WebhookConfig;
  onPushToGoogleSheet: () => void;
  isPushingToSheet: boolean;
  packetsCount: number;
}

export const ScannerHeader: React.FC<Props> = ({
  stats,
  soundEnabled,
  onToggleSound,
  onExportExcel,
  onOpenGoogleSheetModal,
  onOpenManifest,
  onClearData,
  webhookConfig,
  onPushToGoogleSheet,
  isPushingToSheet,
  packetsCount,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white shadow-xl sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-400/30 shrink-0">
              <PackageCheck className="w-6 h-6 text-slate-950 font-bold" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  Vardhman Cancel Pkt Scanner
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                  AWB NO. &amp; DATE Master Sheet
                </span>
              </div>
              <p className="text-xs text-slate-400">
                USB Barcode Gun Auto-Logging &bull; Master Sheet + Panel Sheets (Meesho, Flipkart, Amazon, etc.)
              </p>
            </div>
          </div>

          {/* Quick Realtime Counters */}
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto py-1">
            <div className="bg-slate-800/80 border border-slate-700/60 rounded-lg px-3 py-1.5 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <div>
                <div className="text-[10px] uppercase font-semibold text-slate-400 leading-none">Today</div>
                <div className="text-base font-bold text-emerald-400 leading-tight">{stats.todayCount}</div>
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700/60 rounded-lg px-3 py-1.5 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-indigo-400" />
              <div>
                <div className="text-[10px] uppercase font-semibold text-slate-400 leading-none">Total All-Time</div>
                <div className="text-base font-bold text-indigo-300 leading-tight">{stats.total}</div>
              </div>
            </div>

            {stats.damagedCount > 0 && (
              <div className="bg-rose-950/60 border border-rose-700/50 rounded-lg px-3 py-1.5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <div>
                  <div className="text-[10px] uppercase font-semibold text-rose-300 leading-none">Damaged / Issue</div>
                  <div className="text-base font-bold text-rose-400 leading-tight">{stats.damagedCount}</div>
                </div>
              </div>
            )}
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* DIRECT ONE-CLICK BUTTON: GOOGLE SHEET MEIN ADD KAREIN */}
            <button
              type="button"
              onClick={onPushToGoogleSheet}
              disabled={isPushingToSheet || packetsCount === 0}
              title="Is button ko dabate hi sabhi scanned cancel packets aapki Google Sheet me add ho jayenge!"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wide bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 transition shadow-lg shadow-emerald-500/25 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isPushingToSheet ? (
                <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
              ) : (
                <CloudUpload className="w-4 h-4 text-slate-950" />
              )}
              <span>{isPushingToSheet ? 'Sheet Me Add Ho Raha Hai...' : '🟢 Google Sheet Mein Add Karein'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-slate-950 text-emerald-300 font-mono text-[10px]">
                {packetsCount}
              </span>
            </button>

            {/* Google Sheets Webhook Sync Settings Button */}
            <button
              onClick={onOpenGoogleSheetModal}
              title="Google Sheet Auto-Sync Setup"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition border ${
                webhookConfig.url
                  ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border-emerald-500/40'
                  : 'bg-indigo-600/30 hover:bg-indigo-600/40 text-indigo-200 border-indigo-500/40'
              }`}
            >
              <CloudUpload className="w-4 h-4" />
              <span>{webhookConfig.url ? 'Google Sheet Active' : 'Connect Google Sheet'}</span>
              {webhookConfig.url && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ml-0.5" />
              )}
            </button>

            {/* Export Multi-Sheet Excel */}
            <button
              onClick={onExportExcel}
              title="Download Vardhman Cancel Pkt Master Excel Workbook with individual sheets for each panel"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm hover:shadow-emerald-600/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Multi-Sheet (.xlsx)</span>
            </button>

            {/* Print Manifest */}
            <button
              onClick={onOpenManifest}
              title="Print Courier Handover Manifest"
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Manifest</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={onToggleSound}
              title={soundEnabled ? 'Scanner Beep Sound: ON' : 'Scanner Beep Sound: MUTED'}
              className={`p-2 rounded-lg border transition ${
                soundEnabled
                  ? 'bg-slate-800 text-emerald-400 border-slate-700 hover:bg-slate-700'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Reset / Clear Data */}
            <button
              onClick={onClearData}
              title="Clear / Reset Scans"
              className="p-2 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-800 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

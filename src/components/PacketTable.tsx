import React, { useState, useMemo } from 'react';
import {
  Search,
  Copy,
  Check,
  Trash2,
  Calendar,
  Filter,
  FileSpreadsheet,
  Download,
  AlertCircle,
  ClipboardCheck,
  Tag,
  CloudUpload,
  RefreshCw,
} from 'lucide-react';
import { EcommercePanel, ScannedPacket } from '../types/scanner';
import {
  PANELS,
  getTodayDateString,
  formatIndianDate,
  generateClipboardTextForGoogleSheet,
} from '../utils/scannerLogic';

interface Props {
  packets: ScannedPacket[];
  onDeletePacket: (id: string) => void;
  onExportCurrentView: (filtered: ScannedPacket[], sheetTitle: string) => void;
  onPushToGoogleSheet?: () => void;
  isPushingToSheet?: boolean;
}

export const PacketTable: React.FC<Props> = ({
  packets,
  onDeletePacket,
  onExportCurrentView,
  onPushToGoogleSheet,
  isPushingToSheet = false,
}) => {
  const [activeTab, setActiveTab] = useState<string>('Master');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDateFilter, setSelectedDateFilter] = useState<'ALL' | 'TODAY' | 'CUSTOM'>('ALL');
  const [customDate, setCustomDate] = useState('');
  const [selectedCancelType, setSelectedCancelType] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedClipboardTable, setCopiedClipboardTable] = useState(false);

  const todayStr = getTodayDateString();

  // Tab counts
  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Master: packets.length,
    };
    for (const p of PANELS) {
      counts[p.id] = packets.filter((item) => item.panel === p.id).length;
    }
    return counts;
  }, [packets]);

  // Filtered packets
  const filteredPackets = useMemo(() => {
    return packets.filter((p) => {
      // 1. Panel Tab
      if (activeTab !== 'Master' && p.panel !== activeTab) {
        return false;
      }

      // 2. Search query (AWB or Order ID or Remarks)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesAwb = p.trackingNumber.toLowerCase().includes(q);
        const matchesOrder = p.orderId?.toLowerCase().includes(q) ?? false;
        const matchesRemarks = p.remarks?.toLowerCase().includes(q) ?? false;
        const matchesPanel = p.panel.toLowerCase().includes(q);
        if (!matchesAwb && !matchesOrder && !matchesRemarks && !matchesPanel) {
          return false;
        }
      }

      // 3. Date filter
      if (selectedDateFilter === 'TODAY' && p.date !== todayStr) {
        return false;
      }
      if (selectedDateFilter === 'CUSTOM' && customDate && p.date !== customDate) {
        return false;
      }

      // 4. Cancel reason filter (No return word)
      if (selectedCancelType !== 'ALL' && p.cancelType !== selectedCancelType) {
        return false;
      }

      return true;
    });
  }, [packets, activeTab, searchQuery, selectedDateFilter, customDate, selectedCancelType, todayStr]);

  const handleCopySingle = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyForGoogleSheetWithPanel = () => {
    const tsvData = generateClipboardTextForGoogleSheet(filteredPackets, true);
    if (!tsvData) return;
    navigator.clipboard.writeText(tsvData);
    setCopiedClipboardTable(true);
    setTimeout(() => setCopiedClipboardTable(false), 2500);
  };

  const getActiveTabTitle = () => {
    if (activeTab === 'Master') return 'Master Sheet';
    const found = PANELS.find((p) => p.id === activeTab);
    return found ? `${found.name} Sheet` : `${activeTab} Sheet`;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      
      {/* 1. Panel Sheet Tab Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-4 pt-3 overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          
          {/* Master Consolidated Sheet Tab */}
          <button
            onClick={() => setActiveTab('Master')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition flex items-center gap-2 border-t border-l border-r ${
              activeTab === 'Master'
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border-slate-300 dark:border-slate-700 shadow-sm relative -mb-px z-10'
                : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>Master Sheet (All Cancel Packets)</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono">
              {tabCounts.Master}
            </span>
          </button>

          {/* Individual Panel Sheet Tabs */}
          {PANELS.map((p) => {
            const isActive = activeTab === p.id;
            const count = tabCounts[p.id] || 0;
            return (
              <button
                key={p.id}
                onClick={() => setActiveTab(p.id)}
                className={`px-3 py-2.5 rounded-t-xl text-xs font-bold transition flex items-center gap-1.5 border-t border-l border-r ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 shadow-sm relative -mb-px z-10'
                    : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                }`}
              >
                <span>{p.name}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    count > 0
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold'
                      : 'bg-slate-100 dark:bg-slate-800/50 text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          
          {/* Search Bar */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search AWB, Panel, or Order ID..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Date Filter */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setSelectedDateFilter('ALL')}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition ${
                selectedDateFilter === 'ALL'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              All Dates
            </button>
            <button
              onClick={() => setSelectedDateFilter('TODAY')}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition ${
                selectedDateFilter === 'TODAY'
                  ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setSelectedDateFilter('CUSTOM')}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition ${
                selectedDateFilter === 'CUSTOM'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Pick Date
            </button>
          </div>

          {selectedDateFilter === 'CUSTOM' && (
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
            />
          )}

          {/* Cancel Reason Filter (NO RETURN WORD) */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
            <select
              value={selectedCancelType}
              onChange={(e) => setSelectedCancelType(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
            >
              <option value="ALL">All Cancel Types</option>
              <option value="RTO (Undelivered)">RTO (Undelivered)</option>
              <option value="Customer Cancelled">Customer Cancelled</option>
              <option value="Courier Cancelled">Courier Cancelled</option>
              <option value="Damaged / Issue">Damaged / Issue</option>
              <option value="Empty Box Fraud">Empty Box Fraud</option>
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Direct Google Sheet Add Button */}
          {onPushToGoogleSheet && (
            <button
              type="button"
              onClick={onPushToGoogleSheet}
              disabled={isPushingToSheet || filteredPackets.length === 0}
              title="Is button ko dabate hi sabhi scanned cancel packets Google Sheet me add ho jayenge"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase tracking-wider rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isPushingToSheet ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-950" />
              ) : (
                <CloudUpload className="w-3.5 h-3.5 text-slate-950" />
              )}
              <span>{isPushingToSheet ? 'Adding...' : `👉 Google Sheet Me Add Karein (${filteredPackets.length})`}</span>
            </button>
          )}

          {/* Copy AWB + PANEL + DATE (3 Columns) */}
          <button
            onClick={handleCopyForGoogleSheetWithPanel}
            disabled={filteredPackets.length === 0}
            title="Copy columns AWB NO., PANEL, and DATE to clipboard for Google Sheet paste!"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition disabled:opacity-50"
          >
            {copiedClipboardTable ? (
              <Check className="w-3.5 h-3.5 text-emerald-200" />
            ) : (
              <ClipboardCheck className="w-3.5 h-3.5" />
            )}
            <span>{copiedClipboardTable ? 'Copied with Panel! Paste Ctrl+V' : 'Copy AWB + PANEL + DATE'}</span>
          </button>

          {/* Tab-Specific Download */}
          <button
            onClick={() => onExportCurrentView(filteredPackets, getActiveTabTitle())}
            title="Download Excel for this sheet"
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Tab</span>
          </button>
        </div>
      </div>

      {/* 3. Data Table with PANEL Name Prominently in Front (NO RETURN WORD) */}
      <div className="overflow-x-auto">
        {filteredPackets.length === 0 ? (
          <div className="py-16 text-center px-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">
              No Cancel Packets Found in {getActiveTabTitle()}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Scan barcode using your USB scanner gun above to automatically save cancel records here.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/75 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold uppercase tracking-wider">
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                  AWB NO. (Tracking)
                </th>
                <th className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                  PANEL NAME
                </th>
                <th className="py-3 px-3 font-bold text-slate-900 dark:text-slate-100">
                  DATE
                </th>
                <th className="py-3 px-3">Time</th>
                <th className="py-3 px-3">Cancel Reason</th>
                <th className="py-3 px-3">Condition</th>
                <th className="py-3 px-3">Order ID / Note</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredPackets.map((packet, idx) => {
                const panelMeta = PANELS.find((p) => p.id === packet.panel);
                const isDamaged = packet.condition !== 'Intact / Good';

                return (
                  <tr
                    key={packet.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* S.No */}
                    <td className="py-3 px-3 text-center font-mono text-slate-400 font-medium">
                      {idx + 1}
                    </td>

                    {/* AWB NO. */}
                    <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm tracking-wide font-black">{packet.trackingNumber}</span>
                        <button
                          type="button"
                          onClick={() => handleCopySingle(packet.trackingNumber, packet.id)}
                          title="Copy AWB Number"
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 transition"
                        >
                          {copiedId === packet.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* PROMINENT PANEL NAME IN FRONT OF EVERY PACKET */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black tracking-wide border shadow-xs ${
                            panelMeta
                              ? `${panelMeta.bgColor} ${panelMeta.borderColor} ring-1 ring-black/5`
                              : 'bg-slate-200 text-slate-800 border-slate-300'
                          }`}
                        >
                          <Tag className="w-3 h-3 opacity-70" />
                          <span>{packet.panel}</span>
                        </span>
                      </div>
                    </td>

                    {/* DATE */}
                    <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-900 dark:text-slate-100">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-emerald-600" />
                        <span>{formatIndianDate(packet.date)}</span>
                      </div>
                    </td>

                    {/* Time */}
                    <td className="py-3 px-3 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                      {packet.time}
                    </td>

                    {/* Cancel Reason (NO RETURN WORD) */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {packet.cancelType}
                      </span>
                    </td>

                    {/* Condition */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                          isDamaged
                            ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {packet.condition}
                      </span>
                    </td>

                    {/* Order ID & Remarks */}
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {packet.orderId && (
                        <div className="font-mono font-medium text-slate-800 dark:text-slate-200">
                          OD: {packet.orderId}
                        </div>
                      )}
                      {packet.remarks ? (
                        <div className="text-[11px] text-slate-400 truncate">{packet.remarks}</div>
                      ) : (
                        !packet.orderId && <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onDeletePacket(packet.id)}
                        title="Delete scan"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

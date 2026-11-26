import React, { useState, useRef, useEffect } from 'react';
import {
  Barcode,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Zap,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  RefreshCw,
} from 'lucide-react';
import {
  EcommercePanel,
  CancelType,
  PacketCondition,
  ScannedPacket,
  WebhookConfig,
} from '../types/scanner';
import {
  PANELS,
  CANCEL_TYPES,
  CONDITIONS,
  cleanBarcode,
  detectPanelFromTracking,
  findDuplicatePacket,
  getTodayDateString,
  getCurrentTimeString,
} from '../utils/scannerLogic';
import { sound } from '../utils/audio';

interface Props {
  onScanSuccess: (packet: ScannedPacket) => Promise<void>;
  packets: ScannedPacket[];
  lastScannedPacket: ScannedPacket | null;
  onUndoLastScan: () => void;
  webhookConfig: WebhookConfig;
  onOpenGoogleSheetModal: () => void;
  syncingState: {
    isSyncing: boolean;
    lastSyncedAwb: string | null;
    syncSuccess: boolean | null;
    syncError: string | null;
  };
  onPushToGoogleSheet: () => void;
  isPushingToSheet: boolean;
}

export const ScanInputSection: React.FC<Props> = ({
  onScanSuccess,
  packets,
  lastScannedPacket,
  onUndoLastScan,
  webhookConfig,
  onOpenGoogleSheetModal,
  syncingState,
  onPushToGoogleSheet,
  isPushingToSheet,
}) => {
  const [selectedPanel, setSelectedPanel] = useState<EcommercePanel>('Meesho');
  const [cancelType, setCancelType] = useState<CancelType>('RTO (Undelivered)');
  const [condition, setCondition] = useState<PacketCondition>('Intact / Good');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [orderIdInput, setOrderIdInput] = useState('');
  const [remarksInput, setRemarksInput] = useState('');
  const [autoDetectPanel, setAutoDetectPanel] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Duplicate scan state
  const [duplicateWarning, setDuplicateWarning] = useState<{
    tracking: string;
    existing: ScannedPacket;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Always keep focus on barcode input for USB Barcode Scanner gun
  useEffect(() => {
    inputRef.current?.focus();

    const handleWindowClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'BUTTON' ||
        target.tagName === 'SELECT' ||
        target.closest('button') ||
        target.closest('input')
      ) {
        return;
      }
      inputRef.current?.focus();
    };

    window.addEventListener('click', handleWindowClick);
    return () => window.removeEventListener('click', handleWindowClick);
  }, []);

  // Global key listener for USB barcode gun and panel hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) {
        const pMatch = PANELS.find((p) => p.hotkey === e.key);
        if (pMatch) {
          e.preventDefault();
          setSelectedPanel(pMatch.id);
          return;
        }
      }

      if (document.activeElement !== inputRef.current) {
        if (
          document.activeElement?.tagName === 'INPUT' ||
          document.activeElement?.tagName === 'TEXTAREA'
        ) {
          return;
        }
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    processBarcode(barcodeInput);
  };

  const processBarcode = (rawCode: string, forcedPanel?: EcommercePanel) => {
    const code = cleanBarcode(rawCode);
    if (!code) {
      sound.playErrorBuzz();
      return;
    }

    // Check duplicate
    const existing = findDuplicatePacket(code, packets);
    if (existing) {
      sound.playDuplicateAlert();
      setDuplicateWarning({
        tracking: code,
        existing,
      });
      setBarcodeInput('');
      return;
    }

    // Auto detect panel if enabled
    let panelToUse = forcedPanel || selectedPanel;
    if (!forcedPanel && autoDetectPanel) {
      const guessed = detectPanelFromTracking(code);
      if (guessed) {
        panelToUse = guessed;
        setSelectedPanel(guessed);
      }
    }

    const newPacket: ScannedPacket = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      trackingNumber: code,
      orderId: orderIdInput.trim() || undefined,
      panel: panelToUse,
      cancelType,
      condition,
      scannedAt: new Date().toISOString(),
      date: getTodayDateString(),
      time: getCurrentTimeString(),
      remarks: remarksInput.trim() || undefined,
      syncedToGoogleSheet: false,
    };

    // Play crisp success scan beep
    sound.playSuccessBeep();
    setDuplicateWarning(null);
    onScanSuccess(newPacket);

    // Reset input fields
    setBarcodeInput('');
    setOrderIdInput('');
    setRemarksInput('');

    // Re-focus immediately for next USB laser gun scan
    setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-4 sm:p-6 mb-6">
      
      {/* 1. Panel Selector Tabs */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <span>Cancel Packet Panels (10 Marketplaces)</span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
              ⚡ Auto-Routing Active
            </span>
          </label>
          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoDetectPanel}
              onChange={(e) => setAutoDetectPanel(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5 cursor-pointer"
            />
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Automatic Panel Detection (AWB se apne aap sahi panel me save karein)
            </span>
          </label>
        </div>

        {/* 10 Panels Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11 gap-1.5 sm:gap-2">
          {PANELS.map((p) => {
            const isSelected = selectedPanel === p.id;
            const countForPanel = packets.filter((item) => item.panel === p.id).length;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPanel(p.id);
                  inputRef.current?.focus();
                }}
                className={`relative px-2.5 py-2 rounded-xl border text-left transition flex flex-col justify-between ${
                  isSelected
                    ? `${p.bgColor} ${p.borderColor} ring-2 ring-emerald-500/40 font-bold shadow-sm`
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs truncate font-bold">{p.name}</span>
                  <span className="text-[9px] px-1 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono">
                    {p.hotkey}
                  </span>
                </div>
                <div className="text-[11px] font-semibold mt-1 opacity-90 flex items-center justify-between">
                  <span className="font-mono text-xs">{countForPanel}</span>
                  <span className="text-[9px] text-slate-400">pkts</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Cancel Reason & Condition Selector (NO RETURN WORD) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            Cancel Reason (कैंसिल का कारण)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {CANCEL_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setCancelType(type);
                  inputRef.current?.focus();
                }}
                className={`px-2.5 py-1.5 text-xs rounded-lg border font-medium transition text-left truncate ${
                  cancelType === type
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            Packet Condition (Box / Seal Status)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {CONDITIONS.map((cond) => {
              const isIssue = cond !== 'Intact / Good';
              return (
                <button
                  key={cond}
                  type="button"
                  onClick={() => {
                    setCondition(cond);
                    inputRef.current?.focus();
                  }}
                  className={`px-2.5 py-1.5 text-xs rounded-lg border font-medium transition text-left truncate ${
                    condition === cond
                      ? isIssue
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cond}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* DIRECT BUTTON REQUESTED BY USER: GOOGLE SHEET ME DATA ADD KAREIN */}
      <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border-2 border-emerald-500/50 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
            <CloudUpload className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2 flex-wrap">
              <span>Google Sheet One-Click Sync Button</span>
              {webhookConfig.url ? (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Sheet Connected</span>
                </span>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold">
                  URL Needed
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              Is button ko dabate hi sabhi scanned cancel packets turant Google Sheet (Master + Panel Tabs) me save ho jayenge!
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={onPushToGoogleSheet}
            disabled={isPushingToSheet || packets.length === 0}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/30 transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isPushingToSheet ? (
              <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-slate-950" />
            )}
            <span>{isPushingToSheet ? 'Sheet Me Add Ho Raha Hai...' : '👉 Google Sheet Mein Data Add Karein'}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-950 text-emerald-300 font-mono text-xs">
              {packets.length}
            </span>
          </button>
        </div>
      </div>

      {/* 3. USB Barcode Scanner Input */}
      <form onSubmit={handleFormSubmit} className="relative">
        
        {/* Scanner Gun Active Indicator Banner */}
        <div className="mb-2 flex items-center justify-between text-xs flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400 tracking-wide text-xs">
              USB BARCODE SCANNER ACTIVE (GUN READY)
            </span>
            <span className="text-[11px] text-slate-500">
              &bull; Auto-detects Cancel Packets: Ajio, Meesho, FirstCry, Shopify, CRED, Nykaa, Myntra, Snapdeal, Flipkart, Amazon
            </span>
          </div>

          {/* Real-time Google Sheet Sync Badge */}
          {webhookConfig.url ? (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-500/30">
              {syncingState.isSyncing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-500" />
                  <span>Syncing to Google Sheet...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Google Sheet Live Sync Active</span>
                </>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenGoogleSheetModal}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 underline flex items-center gap-1"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Google Sheet Not Linked (Click to Connect)</span>
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Barcode className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <input
              ref={inputRef}
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Cancel Packet Barcode / AWB No scan karein (Press Enter)..."
              autoComplete="off"
              spellCheck={false}
              className="w-full pl-12 pr-32 py-4 text-lg font-mono font-bold rounded-xl border-2 border-emerald-500/60 dark:border-emerald-500/50 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 transition shadow-inner"
            />
            <div className="absolute inset-y-0 right-2 flex items-center gap-1.5">
              <span className="text-[11px] px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 font-semibold flex items-center gap-1">
                <span>Gun Ready ⚡</span>
              </span>
              {barcodeInput && (
                <button
                  type="button"
                  onClick={() => setBarcodeInput('')}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="px-8 py-4 rounded-xl font-bold text-sm bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Save Cancel Pkt</span>
          </button>
        </div>

        {/* Optional Secondary Inputs Toggle */}
        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200 font-medium transition"
          >
            {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{showAdvanced ? 'Hide Optional Fields (Order ID, Remarks)' : '+ Add Order ID or Remarks (Optional)'}</span>
          </button>

          <span className="italic">
            Default Panel: <strong className="text-slate-800 dark:text-slate-200">{selectedPanel}</strong> &bull; {cancelType}
          </span>
        </div>

        {/* Collapsible extra fields */}
        {showAdvanced && (
          <div className="mt-3 p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Order ID (Optional)
              </label>
              <input
                type="text"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                placeholder="e.g. OD12345678"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Remarks / Problem Note
              </label>
              <input
                type="text"
                value={remarksInput}
                onChange={(e) => setRemarksInput(e.target.value)}
                placeholder="e.g. Customer cancelled before delivery, box torn"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        )}
      </form>

      {/* 4. DUPLICATE SCAN WARNING CARD */}
      {duplicateWarning && (
        <div className="mt-4 p-4 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border-2 border-amber-500/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-bounce">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-amber-900 dark:text-amber-200">
                ⚠️ Duplicate Cancel Scan! (Yeh Packet Pehle Se Scan Ho Chuka Hai)
              </div>
              <div className="text-xs text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                AWB: <span className="font-mono font-bold">{duplicateWarning.tracking}</span> was already logged in{' '}
                <span className="font-semibold">{duplicateWarning.existing.panel} Sheet</span> on{' '}
                <span className="font-semibold">{duplicateWarning.existing.date}</span> at{' '}
                <span>{duplicateWarning.existing.time}</span>.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDuplicateWarning(null)}
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition"
          >
            Dismiss (OK)
          </button>
        </div>
      )}

      {/* 5. SUCCESS CONFIRMATION BANNER (PROMINENT PANEL NAME) */}
      {lastScannedPacket && !duplicateWarning && (
        <div className="mt-4 p-3.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm flex items-center gap-1">
                  <span>PANEL: {lastScannedPacket.panel}</span>
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  AWB: <span className="font-mono text-sm font-black">{lastScannedPacket.trackingNumber}</span> ({lastScannedPacket.time})
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">
                  &bull; Saved in {lastScannedPacket.panel} Tab &amp; Master Tab
                </span>
              </div>

              {/* Google Sheet Sync confirmation indicator */}
              <div className="text-[11px] mt-1 flex items-center gap-1.5">
                {webhookConfig.url ? (
                  syncingState.syncSuccess ? (
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span>Google Sheet "Vardhman Cancel Pkt" me live save ho gaya! ✓</span>
                    </span>
                  ) : syncingState.isSyncing ? (
                    <span className="text-amber-600 dark:text-amber-300 font-medium flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Google Sheet me data bheja ja raha hai...</span>
                    </span>
                  ) : syncingState.syncError ? (
                    <span className="text-rose-600 dark:text-rose-400 font-medium">
                      ⚠️ Google Sheet Sync failed: {syncingState.syncError}
                    </span>
                  ) : (
                    <span className="text-slate-500">Google Sheet sync queued</span>
                  )
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    ⚠️ Google Sheet link nahi hai. Niche button se connect karein taaki live sync ho.
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <button
            type="button"
            onClick={onUndoLastScan}
            title="Undo this scan"
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 font-medium transition self-end sm:self-center"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
        </div>
      )}
    </div>
  );
};

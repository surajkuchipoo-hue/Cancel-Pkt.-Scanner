import React, { useState, useEffect } from 'react';
import {
  CloudUpload,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { WebhookConfig, ScannedPacket } from '../types/scanner';
import {
  generateGoogleAppsScriptCode,
  sendPacketsToGoogleSheet,
  generateFullSheetTsv,
  diagnoseGoogleSheetConnection,
  SheetDiagnosis,
} from '../utils/scannerLogic';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  config: WebhookConfig;
  onSaveConfig: (config: WebhookConfig) => void;
  packets: ScannedPacket[];
  initialDiagnose?: boolean;
}

export const GoogleSheetModal: React.FC<Props> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  packets,
  initialDiagnose = false,
}) => {
  const [url, setUrl] = useState(config.url || '');
  const [autoSync, setAutoSync] = useState(config.autoSync ?? true);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedTsv, setCopiedTsv] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncCountResult, setSyncCountResult] = useState<number | null>(null);
  const [diagnosis, setDiagnosis] = useState<SheetDiagnosis | null>(null);
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  useEffect(() => {
    if (isOpen && initialDiagnose) {
      handleRunDiagnosis();
    }
  }, [isOpen, initialDiagnose]);

  if (!isOpen) return null;

  const scriptCode = generateGoogleAppsScriptCode();

  const handleCopyCode = () => {
    navigator.clipboard.writeText(scriptCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleCopyAllForDirectPaste = () => {
    const tsv = generateFullSheetTsv(packets);
    if (!tsv) return;
    navigator.clipboard.writeText(tsv);
    setCopiedTsv(true);
    setTimeout(() => setCopiedTsv(false), 2500);
  };

  const isDocUrl = url.includes('docs.google.com/spreadsheets');

  const handleRunDiagnosis = async () => {
    setIsDiagnosing(true);
    try {
      const diag = await diagnoseGoogleSheetConnection(url);
      setDiagnosis(diag);
    } catch {
      setDiagnosis({
        status: 'unknown_error',
        title: 'Connection Check Error',
        message: 'Network check complete nahi ho saka.',
        stepsToFix: ['URL check karein aur Deploy > New deployment se Anyone select karein.'],
      });
    } finally {
      setIsDiagnosing(false);
    }
  };

  const handleTestConnection = async () => {
    const cleanUrl = url.trim();
    if (!cleanUrl) {
      setTestStatus('error');
      setTestMessage('Kripya Google Apps Script Web App URL daalein.');
      return;
    }

    if (isDocUrl) {
      setTestStatus('error');
      setTestMessage('Yeh Google Sheet ka direct browser link hai! Google Apps Script ka "Web App URL" daalein jo https://script.google.com/macros/s/... se shuru hota hai.');
      return;
    }

    setTestStatus('testing');
    setTestMessage('Google Sheet "Vardhman Cancel Pkt" me test packet bhej rahe hain...');

    const testPacket: ScannedPacket = {
      id: 'test-ping-' + Date.now(),
      trackingNumber: 'TEST-AWB-' + Math.floor(100000 + Math.random() * 900000),
      panel: 'Meesho',
      cancelType: 'RTO (Undelivered)',
      condition: 'Intact / Good',
      scannedAt: new Date().toISOString(),
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0],
      remarks: 'Connection Test from Vardhman Scanner',
    };

    const res = await sendPacketsToGoogleSheet(cleanUrl, [testPacket]);

    if (res.success) {
      setTestStatus('success');
      setTestMessage('✅ Connection Success! Test packet aapki Google Sheet ke "Master" aur "Meesho" tab me bhej diya gaya hai. Sheet ke niche "Master" tab kholein!');
      onSaveConfig({ url: cleanUrl, autoSync, lastSyncAt: new Date().toISOString() });
    } else {
      setTestStatus('error');
      setTestMessage('Connection Error: ' + res.message);
    }
  };

  const handleSyncAllPackets = async () => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    setSyncingAll(true);
    setSyncCountResult(null);

    const res = await sendPacketsToGoogleSheet(cleanUrl, packets);
    setSyncingAll(false);

    if (res.success) {
      setSyncCountResult(packets.length);
      onSaveConfig({ url: cleanUrl, autoSync, lastSyncAt: new Date().toISOString() });
    } else {
      setTestStatus('error');
      setTestMessage(res.message);
    }
  };

  const handleSave = () => {
    onSaveConfig({
      url: url.trim(),
      autoSync,
      lastSyncAt: config.lastSyncAt,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden my-6">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Google Sheet Live Auto-Sync Setup</h3>
              <p className="text-xs text-slate-400">
                Sheet: "Vardhman Cancel Pkt" &bull; Master Tab + 10 Panel Tabs
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg font-bold p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs sm:text-sm">

          {/* Quick Notice: Master Tab Reminder */}
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-amber-900 dark:text-amber-200 text-xs">
                Google Sheet Me Reflect Kyu Nahi Ho Raha? Pehle Yeh Dekhein:
              </div>
              <div className="text-[11px] text-amber-800/90 dark:text-amber-300/90 mt-1 space-y-1">
                <p>
                  1. <strong>Niche Tab Check Karein:</strong> Data default "Sheet1" me nahi, balki niche bane <strong>"Master"</strong> tab aur panel tab (jaise <strong>"Meesho"</strong>, <strong>"Flipkart"</strong>) me add hota hai!
                </p>
                <p>
                  2. <strong>Permission:</strong> Apps Script deploy karte waqt <strong>"Who has access: Anyone"</strong> select hona chahiye.
                </p>
              </div>
            </div>
          </div>

          {/* 1. Webhook URL Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                Google Apps Script Web App URL
              </label>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                Needs: https://script.google.com/macros/s/.../exec
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testStatus === 'testing'}
                  className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs whitespace-nowrap transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {testStatus === 'testing' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>Test Scan</span>
                </button>

                <button
                  type="button"
                  onClick={handleRunDiagnosis}
                  disabled={isDiagnosing}
                  className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs whitespace-nowrap transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  title="Check why data is not reflecting in your Google Sheet"
                >
                  {isDiagnosing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <HelpCircle className="w-3.5 h-3.5" />
                  )}
                  <span>Auto-Check Issue</span>
                </button>
              </div>
            </div>

            {/* Live Diagnosis Report */}
            {diagnosis && (
              <div
                className={`mt-3 p-3.5 rounded-xl border-2 text-xs animate-in fade-in ${
                  diagnosis.status === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-950 dark:text-emerald-100'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-950 dark:text-rose-100'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-xs sm:text-sm">
                  {diagnosis.status === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                  <span>{diagnosis.title}</span>
                </div>
                <p className="mt-1 text-slate-700 dark:text-slate-300 text-[11px] sm:text-xs">
                  {diagnosis.message}
                </p>
                {diagnosis.stepsToFix.length > 0 && (
                  <div className="mt-2.5 p-2.5 bg-white/80 dark:bg-slate-900/80 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="font-bold text-[11px] text-slate-900 dark:text-white uppercase mb-1">
                      Karein Yeh Steps:
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                      {diagnosis.stepsToFix.map((s, idx) => (
                        <li key={idx}><strong>{s}</strong></li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}

            {/* Warning if user pasted standard docs.google.com spreadsheet link */}
            {isDocUrl && (
              <div className="mt-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong>Dhyan dein:</strong> Aapne Google Sheet ka direct browser link paste kiya hai. Google Sheet me data automatically bhejne ke liye <strong>Web App URL</strong> chahiye hota hai jo niche diye gaye steps se 1 minute me mil jata hai.
                </div>
              </div>
            )}

            {testMessage && !isDocUrl && (
              <div
                className={`mt-2.5 p-3 rounded-lg text-xs flex items-center gap-2 ${
                  testStatus === 'success'
                    ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 font-medium'
                    : 'bg-rose-500/10 text-rose-800 dark:text-rose-200 border border-rose-500/30'
                }`}
              >
                {testStatus === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                )}
                <span>{testMessage}</span>
              </div>
            )}
          </div>

          {/* 2. Auto Sync Toggle */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                Instant Auto-Sync on USB Scanner Gun Scan (साथ के साथ सेव करें)
              </div>
              <div className="text-[11px] text-slate-500">
                Barcode scan hote hi data turant aapki Google Sheet me chala jayega
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {/* 3. Sync Existing Scans */}
          {packets.length > 0 && (
            <div className="flex items-center justify-between p-3.5 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-800/50">
              <div>
                <div className="font-semibold text-indigo-900 dark:text-indigo-200 text-xs">
                  Upload All {packets.length} Saved Packets to Google Sheet
                </div>
                <div className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                  Sabhi scanned AWB numbers ko ek sath Master aur Panel tabs me bhejein
                </div>
              </div>
              <button
                type="button"
                onClick={handleSyncAllPackets}
                disabled={syncingAll || !url}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition disabled:opacity-50 flex items-center gap-1.5"
              >
                {syncingAll ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5" />
                )}
                <span>Upload All Now</span>
              </button>
            </div>
          )}

          {syncCountResult !== null && (
            <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>{syncCountResult} packets successfully synchronized with your Google Sheet!</span>
            </div>
          )}

          {/* 4. Step-by-Step Setup Guide (Crystal Clear) */}
          <div className="border-2 border-emerald-500/30 dark:border-emerald-500/20 rounded-xl p-4 bg-emerald-50/20 dark:bg-slate-950/60">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-emerald-500" />
                <span>Google Sheet Link Karne Ka 1-Minute Tarika (Steps)</span>
              </h4>
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm transition"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Script Copied ✓' : '1-Click Copy Script Code'}</span>
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <strong>Step 1:</strong> Apni Google Sheet <strong>"Vardhman Cancel Pkt"</strong> kholein.
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <strong>Step 2:</strong> Upar menu me <strong>Extensions &gt; Apps Script</strong> par click karein.
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <strong>Step 3:</strong> Wahan jo pehle se code likha ho use <strong>delete (Ctrl+A then Backspace)</strong> karke upar diya gaya <strong>"1-Click Copy Script Code"</strong> paste kar dein.
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <strong>Step 4:</strong> Upar blue button <strong>Deploy &gt; New deployment</strong> dabayein:
                <ul className="list-disc list-inside mt-1 ml-2 space-y-0.5 text-slate-600 dark:text-slate-400">
                  <li>Gear icon ⚙️ click karke <strong>Web app</strong> chunein.</li>
                  <li><strong>Who has access:</strong> me <strong className="text-rose-600 dark:text-rose-400">"Anyone"</strong> select karein (Zaroori!).</li>
                  <li><strong>Deploy</strong> dabayein, aur niche jo <strong>Web app URL</strong> mile use copy karke yahan upar box me paste kar dein!</li>
                </ul>
              </div>
            </div>

            <div className="mt-3 p-2.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[11px] text-slate-700 dark:text-slate-300 font-medium">
              💡 Yeh script automatically aapki Google Sheet me <strong>Master</strong> tab aur sabhi 10 panels (<strong>Ajio</strong>, <strong>Meesho</strong>, <strong>FirstCry</strong>, <strong>Shopify</strong>, <strong>CRED</strong>, <strong>Nykaa</strong>, <strong>Myntra</strong>, <strong>Snapdeal</strong>, <strong>Flipkart</strong>, <strong>Amazon</strong>) ke alag-alag tabs bana degi!
            </div>
          </div>

          {/* 5. Direct Copy & Paste Fallback (Zero Config!) */}
          <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-800/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold text-xs text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                  <ExternalLink className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Instant Backup: Direct Copy For Google Sheet (Ctrl+V)</span>
                </div>
                <div className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                  Agar Apps Script me koi dikkat aa rahi ho, to yahan se 1-click me sabhi scanned packets copy karke apni Sheet me directly paste kar sakte hain.
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyAllForDirectPaste}
                disabled={packets.length === 0}
                className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs whitespace-nowrap shadow-sm transition disabled:opacity-50 flex items-center gap-1.5 self-start sm:self-center"
              >
                {copiedTsv ? <Check className="w-3.5 h-3.5 text-emerald-200" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedTsv ? 'Copied! Sheet me Ctrl+V karein' : `Copy All ${packets.length} Rows (Ctrl+V Ready)`}</span>
              </button>
            </div>
          </div>

          {/* 6. Why Google Sheet Might Not Reflect (Troubleshooting Checklist) */}
          <div className="p-4 bg-amber-500/10 rounded-xl border border-amber-500/30 text-xs text-slate-800 dark:text-slate-200">
            <div className="font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wide flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Google Sheet Pe Reflect Kyu Nahi Ho Raha? (Ye 3 Baatein Check Karein)</span>
            </div>
            <ul className="list-decimal list-inside space-y-1.5 text-slate-700 dark:text-slate-300">
              <li>
                <strong>"Who has access: Anyone":</strong> Deploy karte waqt agar "Only myself" chuna hoga to Google request block kar deta hai. Hamesha <strong>"Anyone"</strong> hi select karein.
              </li>
              <li>
                <strong>Web App URL vs Sheet Link:</strong> URL hamesha <code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-[10px]">https://script.google.com/macros/s/.../exec</code> hona chahiye. Spreadsheet ka direct browser URL (<code className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-[10px]">docs.google.com/spreadsheets/...</code>) nahi chalega.
              </li>
              <li>
                <strong>New Deployment (Update Version):</strong> Code paste karne ke baad <strong>Deploy &gt; New deployment</strong> dabana zaroori hota hai taaki naya code publish ho sake.
              </li>
            </ul>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-100 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition"
          >
            Save Settings &amp; Start Live Sync
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useRef } from 'react';
import { Printer, X, PackageCheck } from 'lucide-react';
import { ScannedPacket, ScanStats } from '../types/scanner';
import { PANELS, getTodayDateString } from '../utils/scannerLogic';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  packets: ScannedPacket[];
  stats: ScanStats;
}

export const ManifestModal: React.FC<Props> = ({
  isOpen,
  onClose,
  packets,
  stats,
}) => {
  const manifestPrintRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const today = getTodayDateString();
  const todayPackets = packets.filter((p) => p.date === today);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-6 print:border-none print:shadow-none print:m-0 print:w-full">
        
        {/* Modal Controls Bar (Hidden during print) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold">Courier Cancel Packet Handover Manifest</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print Manifest</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Content */}
        <div ref={manifestPrintRef} className="p-6 sm:p-8 text-slate-900 bg-white font-sans text-xs">
          
          {/* Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-5 flex items-start justify-between">
            <div>
              <h1 className="text-xl font-black uppercase tracking-wider text-slate-900">
                Vardhman Cancel Pkt - Handover Manifest
              </h1>
              <p className="text-slate-600 text-xs font-medium">
                Warehouse Cancel Packet Inward &amp; Verification Slip
              </p>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-slate-900">Date: {today}</div>
              <div className="text-slate-500 text-[11px]">Printed: {new Date().toLocaleTimeString()}</div>
            </div>
          </div>

          {/* Quick Summary Grid */}
          <div className="grid grid-cols-4 gap-3 p-3 bg-slate-100 rounded-lg mb-5 border border-slate-300">
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Today's Scanned</div>
              <div className="text-base font-black text-slate-900">{todayPackets.length} Cancel Pkts</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Total Scans</div>
              <div className="text-base font-black text-slate-900">{stats.total} Cancel Pkts</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Damaged/Tampered</div>
              <div className="text-base font-black text-rose-600">{stats.damagedCount}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Status</div>
              <div className="text-base font-bold text-emerald-700">Verified Inward ✓</div>
            </div>
          </div>

          {/* Panel Breakdown Pills */}
          <div className="mb-5">
            <div className="text-[11px] font-bold uppercase text-slate-700 mb-1.5">
              Marketplace / Panel Breakdown:
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {PANELS.map((p) => {
                const count = packets.filter((item) => item.panel === p.id && item.date === today).length;
                return (
                  <div key={p.id} className="p-2 border border-slate-200 rounded flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">{p.name}:</span>
                    <span className="font-mono font-bold text-slate-900">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Packet Table */}
          <div className="mb-6">
            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-200 text-slate-800 font-bold">
                  <th className="border border-slate-300 p-1.5 text-center w-10">S.No</th>
                  <th className="border border-slate-300 p-1.5 text-left">Tracking / AWB No</th>
                  <th className="border border-slate-300 p-1.5 text-left">Panel Name</th>
                  <th className="border border-slate-300 p-1.5 text-left">Cancel Reason</th>
                  <th className="border border-slate-300 p-1.5 text-left">Condition</th>
                  <th className="border border-slate-300 p-1.5 text-left">Time</th>
                </tr>
              </thead>
              <tbody>
                {todayPackets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center p-4 text-slate-500 italic">
                      Aaj koi cancel packet scan nahi hua hai.
                    </td>
                  </tr>
                ) : (
                  todayPackets.map((pkt, idx) => (
                    <tr key={pkt.id} className="even:bg-slate-50">
                      <td className="border border-slate-300 p-1 text-center font-mono">{idx + 1}</td>
                      <td className="border border-slate-300 p-1 font-mono font-bold">{pkt.trackingNumber}</td>
                      <td className="border border-slate-300 p-1 font-semibold">{pkt.panel}</td>
                      <td className="border border-slate-300 p-1">{pkt.cancelType}</td>
                      <td className="border border-slate-300 p-1">
                        <span className={pkt.condition !== 'Intact / Good' ? 'text-rose-600 font-bold' : ''}>
                          {pkt.condition}
                        </span>
                      </td>
                      <td className="border border-slate-300 p-1 font-mono text-slate-600">{pkt.time}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Signatures */}
          <div className="pt-8 border-t-2 border-slate-400 grid grid-cols-2 gap-8 text-xs mt-8">
            <div>
              <div className="h-12 border-b border-dashed border-slate-400 mb-2"></div>
              <div className="font-bold text-slate-800">Delivery Associate / Courier Driver Signature</div>
              <div className="text-[10px] text-slate-500">Name / Agency / Mobile: _______________________</div>
            </div>

            <div>
              <div className="h-12 border-b border-dashed border-slate-400 mb-2"></div>
              <div className="font-bold text-slate-800">Warehouse Inward Supervisor Signature</div>
              <div className="text-[10px] text-slate-500">Verified Stamp &amp; Date: _______________________</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef } from "react";
import { Zap, ArrowLeft, Download, Upload, Trash2, ShieldAlert, Award, AlertTriangle, Layers, Eye, RefreshCw } from "lucide-react";
import { Entry, CombinationStats, EntryOutcome, SweepQuality, OteRetrace, ReactionType, SameH1Reaction, SameH1Mitigation } from "../types";
import { 
  getSessionDay, 
  calculateCombinationStats, 
  formatCombination, 
  generateDiscoveryInsights, 
  parseCombinationKey,
  buildCombinationKey
} from "../lib/analytics";

const ASSETS_LIST = [
  "v10", "v25", "v50", "v75", "v100", 
  "v10-1s", "v15-1s", "v25-1s", "v30-1s", "v50-1s", "v75-1s", "v90-1s", "v100-1s"
];

interface Page2Props {
  entries: Entry[];
  onNavigateToTracking: () => void;
  onClearAllEntries: () => void;
  onImportBulk: (entries: Entry[]) => void;
  onDeleteEntry: (id: string) => void;
}

export default function Page2({ entries, onNavigateToTracking, onClearAllEntries, onImportBulk, onDeleteEntry }: Page2Props) {
  const [selectedDiscoveryAsset, setSelectedDiscoveryAsset] = useState<string>("ALL");
  const [sessionScope, setSessionScope] = useState<"ALL_TIME" | "CURRENT_SESSION">("ALL_TIME");
  const [selectedSessionDay, setSelectedSessionDay] = useState<string>("TODAY");
  const [searchTerm, setSearchTerm] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentLiveSessionDay = getSessionDay(Date.now());

  // Filter entries based on overall view scope
  const filteredEntries = entries.filter((e) => {
    if (sessionScope === "CURRENT_SESSION") {
      return e.session_day === currentLiveSessionDay;
    }
    return true; // ALL_TIME
  });

  // Unique session days available in database
  const availableSessionDays = Array.from(new Set(entries.map((e) => e.session_day))).sort((a, b) => b.localeCompare(a));

  // Compute stats based on the selected scope
  const combinationStats = calculateCombinationStats(filteredEntries);

  // Discovery engine automatic alerts
  const insights = generateDiscoveryInsights(entries, currentLiveSessionDay, selectedDiscoveryAsset);

  // Outcome aggregate count helpers for the daily summary or total scope
  const getOutcomeCounts = (dataset: Entry[]) => {
    let elite = 0, high = 0, medium = 0, low = 0, void_count = 0, pending = 0;
    for (const e of dataset) {
      if (e.outcome === "ELITE") elite++;
      else if (e.outcome === "HIGH") high++;
      else if (e.outcome === "MEDIUM") medium++;
      else if (e.outcome === "LOW") low++;
      else if (e.outcome === "VOID") void_count++;
      else if (e.outcome === "PENDING") pending++;
    }
    return { elite, high, medium, low, void_count, pending };
  };

  // Session summary counts (using either active live session or selected historical day)
  const sessionForSummary = selectedSessionDay === "TODAY" ? currentLiveSessionDay : selectedSessionDay;
  const sessionEntries = entries.filter((e) => e.session_day === sessionForSummary);
  const sessionSummary = getOutcomeCounts(sessionEntries);

  // All-time aggregate counts
  const allTimeSummary = getOutcomeCounts(entries);

  // Grouped Producer Panels (using all filter scope dataset)
  // Ranks based on total matches of outcome.
  // We can sort combinations by specific percentages to identify patterns.
  const eliteProducers = [...combinationStats]
    .filter((c) => c.elite_count > 0)
    .sort((a, b) => b.elite_count - a.elite_count || b.elite_pct - a.elite_pct)
    .slice(0, 5);

  const highProducers = [...combinationStats]
    .filter((c) => c.high_count > 0)
    .sort((a, b) => b.high_count - a.high_count || b.high_pct - a.high_pct)
    .slice(0, 5);

  const mediumProducers = [...combinationStats]
    .filter((c) => c.medium_count > 0)
    .sort((a, b) => b.medium_count - a.medium_count || b.medium_pct - a.medium_pct)
    .slice(0, 5);

  const lowProducers = [...combinationStats]
    .filter((c) => c.low_count > 0)
    .sort((a, b) => b.low_count - a.low_count || b.low_pct - a.low_pct)
    .slice(0, 5);

  const voidProducers = [...combinationStats]
    .filter((c) => c.void_count > 0)
    .sort((a, b) => b.void_count - a.void_count || b.void_pct - a.void_pct)
    .slice(0, 5);

  // Export to CSV Function
  const handleCSVExport = () => {
    if (entries.length === 0) {
      alert("No data available to export.");
      return;
    }

    const headers = [
      "ID",
      "Timestamp",
      "Session Day",
      "H1 Sweep",
      "Sweep Quality",
      "OTE Retrace",
      "Reaction Type",
      "Same H1 Reaction",
      "Same H1 Mitigation",
      "Status",
      "Outcome",
      "Resolved Timestamp",
      "Notes",
    ];

    const rows = entries.map((e) => [
      e.id,
      new Date(e.timestamp).toISOString(),
      e.session_day,
      e.h1_sweep,
      e.sweep_quality,
      e.ote,
      e.reaction_type,
      e.same_h1_reaction,
      e.same_h1_mitigation,
      e.status,
      e.outcome,
      e.resolved_timestamp ? new Date(e.resolved_timestamp).toISOString() : "N/A",
      // Sanitize notes for CSV insertion
      `"${(e.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `GODSPEED_framework_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to JSON Function
  const handleJSONExport = () => {
    if (entries.length === 0) {
      alert("No data available to export.");
      return;
    }
    const dataStr = JSON.stringify(entries, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `GODSPEED_data_backup_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Trigger Local file import
  const handleJSONImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          // Semi-validation
          const isValid = parsed.every(p => p.id && p.timestamp && p.sweep_quality);
          if (isValid) {
            onImportBulk(parsed as Entry[]);
            alert(`Aggregated database updated successfully. Loaded ${parsed.length} entries.`);
          } else {
            alert("JSON import validation error: File does not follow the GODSPEED Stored Data Model schema.");
          }
        } else {
          alert("Import failed. Root level element in backup must be an evaluation array.");
        }
      } catch (err) {
        alert("Parser exception on JSON. Please ensure the target block is uncorrupted.");
      }
    };
    reader.readAsText(file);
    // Reset file input value
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-screen bg-[#111111] text-[#F2F2F2] font-inter p-4 md:p-8 space-y-6 select-none pb-24">
      
      {/* HEADER CONTROLS BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2A2A2A] pb-4">
        <div>
          <button
            onClick={onNavigateToTracking}
            className="flex items-center gap-2 mb-2 text-xs font-gothic font-bold text-[#8A8A8A] hover:text-[#F2F2F2] tracking-widest uppercase cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> [ ← GODSPEED WORKSPACE ]
          </button>
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-2xl md:text-3xl font-gothic font-extrabold tracking-tight text-[#F2F2F2] leading-none uppercase">
              INTELLIGENCE CENTER
            </h1>
            <p className="text-sm md:text-base tracking-widest text-[#8A8A8A] font-gothic font-bold uppercase hidden sm:block border-l border-[#2A2A2A] pl-4">
              Institutional Audit & Core Framework Matrix
            </p>
          </div>
        </div>

        {/* DATA CONTROLS */}
        <div className="flex flex-wrap gap-2">
          {/* EXPORTS */}
          <button
            onClick={handleCSVExport}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#181818] border border-[#2A2A2A] hover:border-[#8A8A8A] text-[#8A8A8A] hover:text-[#F2F2F2] text-xs font-mono tracking-wider transition-colors uppercase cursor-pointer"
            title="Download database as CSV"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={handleJSONExport}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#181818] border border-[#2A2A2A] hover:border-[#8A8A8A] text-[#8A8A8A] hover:text-[#F2F2F2] text-xs font-mono tracking-wider transition-colors uppercase cursor-pointer"
            title="Download raw JSON backup"
          >
            <Download className="w-3.5 h-3.5" /> Backup JSON
          </button>
          
          {/* IMPORTS */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#181818] border border-[#2A2A2A] hover:border-[#8A8A8A] text-[#8A8A8A] hover:text-[#F2F2F2] text-xs font-mono tracking-wider transition-colors uppercase cursor-pointer"
            title="Restore database backup"
          >
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleJSONImport}
            accept=".json"
            className="hidden"
          />

          {/* CLEAR ENTIRE PORTFOLIO */}
          <button
            onClick={() => {
              if (window.confirm("CRITICAL WARNING: This clears all stored IndexedDB observations immediately. Run a JSON backup first. Confirm erasure?")) {
                onClearAllEntries();
              }
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-red-950/45 text-red-400 border border-red-950 font-bold hover:bg-red-900/60 text-xs font-mono tracking-wider transition-colors uppercase cursor-pointer"
            title="Erase all records from device"
          >
            <Trash2 className="w-3.5 h-3.5" /> ERASE ALL
          </button>
        </div>
      </div>

      {/* 01. CHRONOLOGICAL WORKSPACE RECORD PANEL */}
      <div className="bg-[#181818] border border-[#2A2A2A] p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#2A2A2A] mb-4 gap-3">
          <h2 className="text-xs font-cinzel-800 tracking-widest text-[#F2F2F2] uppercase flex items-center gap-1.5 font-bold">
            01. Chronological Workspace Records
          </h2>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-[#8A8A8A] uppercase">Select Active Session:</span>
              <select
                value={selectedSessionDay}
                onChange={(e) => setSelectedSessionDay(e.target.value)}
                className="p-1 px-1.5 bg-[#111111] border border-[#2A2A2A] focus:border-[#F2F2F2] text-xs font-mono text-[#F2F2F2] outline-none"
              >
                <option value="TODAY">TODAY'S ACTIVE ({currentLiveSessionDay})</option>
                {availableSessionDays.map((sd) => (
                  <option key={sd} value={sd}>
                    SESSION DAY: {sd}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[10px] font-mono text-[#8A8A8A] uppercase bg-[#111111] px-2 py-1 border border-[#2A2A2A]">
              TIME BOUND: <span className="text-yellow-500 font-bold">20:00 EST → 19:59 EST</span>
            </div>
          </div>
        </div>

        {/* CHRONOLOGICAL DATA LIST */}
        {entries.filter((e) => e.session_day === (selectedSessionDay === "TODAY" ? currentLiveSessionDay : selectedSessionDay)).length > 0 ? (
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {entries
              .filter((e) => e.session_day === (selectedSessionDay === "TODAY" ? currentLiveSessionDay : selectedSessionDay))
              .sort((a, b) => a.timestamp - b.timestamp) // Ascending chronological order
              .map((e) => {
                const outcomeStyles = 
                  e.outcome === "ELITE" ? "text-[#a3f3a3] bg-[#142814]/70 border-emerald-900" :
                  e.outcome === "HIGH" ? "text-[#bcdff5] bg-[#0d1f2d]/70 border-blue-900" :
                  e.outcome === "MEDIUM" ? "text-slate-200 bg-zinc-850/60 border-zinc-700" :
                  e.outcome === "LOW" ? "text-[#ffc1a1] bg-[#271d17]/70 border-amber-900" :
                  e.outcome === "VOID" ? "text-[#ffa3a3] bg-[#2a1313]/70 border-red-900" :
                  "text-yellow-500 bg-yellow-950/60 border-yellow-900";

                return (
                  <div key={e.id} className="p-3 bg-[#111111] border border-[#2A2A2A] flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#161616] transition-colors">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[#8A8A8A] text-[10px] bg-[#181818] border border-[#2A2A2A] px-1.5 py-0.5 font-mono">
                          {new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                        </span>
                        <span className="text-[10px] bg-red-950/20 border border-red-900/60 text-red-400 font-bold px-2 py-0.5 font-mono select-all uppercase">
                          {e.asset || "v10"}
                        </span>
                        <span className="text-xs font-bold text-[#F2F2F2] font-mono">
                          {e.sweep_quality} SWEEP • {e.ote === "YES" ? "OTE" : "NO OTE"} • {e.reaction_type}
                        </span>
                        <span className={`px-1.5 py-0.2 border text-[9px] font-mono ${e.status === "OPEN" ? "bg-yellow-950/60 border-yellow-900 text-yellow-500" : "bg-neutral-900 border-neutral-700 text-[#8A8A8A]"}`}>
                          {e.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8A8A8A] uppercase font-mono">
                        Same H1 Reaction: {e.same_h1_reaction} • Same H1 Mitigation: {e.same_h1_mitigation}
                      </div>
                      {e.notes && (
                        <p className="text-[11px] font-mono text-[#8a8a8a] italic pl-2 border-l border-[#222] mt-1">
                          "{e.notes}"
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 border text-[10px] font-bold font-mono ${outcomeStyles}`}>
                        {e.outcome === "PENDING" ? "OPEN / PENDING" : `${e.outcome}`}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        ) : (
          <p className="text-xs font-mono text-[#8A8A8A] text-center py-8 uppercase">No entries logged for this session day.</p>
        )}
      </div>

      {/* PRODUCERS PANELS - FIVE COLUMNS FOR DETAILED PERFORMANCE ANALYSIS */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        
        {/* ELITE PRODUCERS (Target: -4 STDV) */}
        <div className="p-4 bg-[#181818] border border-[#2A2A2A] flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-mono tracking-widest text-[#a3f3a3] pb-2 border-b border-[#2A2A2A] mb-3 uppercase font-bold flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> Elite Producers
            </h3>
            
            {eliteProducers.length > 0 ? (
              <div className="space-y-3">
                {eliteProducers.map((pct, idx) => (
                  <div key={idx} className="p-2.5 bg-[#111111] border border-[#2A2A2A] text-[11px] font-mono">
                    <p className="text-[#8A8A8A] mb-1 line-clamp-3">
                      {formatCombination(pct)}
                    </p>
                    <div className="flex justify-between text-[#a3f3a3] font-bold mt-1 uppercase">
                      <span>ELITE Pct: {Math.round(pct.elite_pct)}%</span>
                      <span>{pct.elite_count}/{pct.occurrences}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] font-mono text-[#8A8A8A] text-center p-3 uppercase">No combinations logged.</p>
            )}
          </div>
        </div>

        {/* HIGH PRODUCERS (Target: -2.5 STDV) */}
        <div className="p-4 bg-[#181818] border border-[#2A2A2A] flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-mono tracking-widest text-[#bcdff5] pb-2 border-b border-[#2A2A2A] mb-3 uppercase font-bold flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> High Producers
            </h3>
            
            {highProducers.length > 0 ? (
              <div className="space-y-3">
                {highProducers.map((pct, idx) => (
                  <div key={idx} className="p-2.5 bg-[#111111] border border-[#2A2A2A] text-[11px] font-mono">
                    <p className="text-[#8A8A8A] mb-1 line-clamp-3">
                      {formatCombination(pct)}
                    </p>
                    <div className="flex justify-between text-[#bcdff5] font-bold mt-1 uppercase">
                      <span>HIGH Pct: {Math.round(pct.high_pct)}%</span>
                      <span>{pct.high_count}/{pct.occurrences}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] font-mono text-[#8A8A8A] text-center p-3 uppercase">No combinations logged.</p>
            )}
          </div>
        </div>

        {/* MEDIUM PRODUCERS (Target: -1 STDV) */}
        <div className="p-4 bg-[#181818] border border-[#2A2A2A] flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-mono tracking-widest text-[#d4d4d8] pb-2 border-b border-[#2A2A2A] mb-3 uppercase font-bold flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> Medium Producers
            </h3>
            
            {mediumProducers.length > 0 ? (
              <div className="space-y-3">
                {mediumProducers.map((pct, idx) => (
                  <div key={idx} className="p-2.5 bg-[#111111] border border-[#2A2A2A] text-[11px] font-mono">
                    <p className="text-[#8A8A8A] mb-1 line-clamp-3">
                      {formatCombination(pct)}
                    </p>
                    <div className="flex justify-between text-[#d4d4d8] font-bold mt-1 uppercase">
                      <span>MED Pct: {Math.round(pct.medium_pct)}%</span>
                      <span>{pct.medium_count}/{pct.occurrences}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] font-mono text-[#8A8A8A] text-center p-3 uppercase">No combinations logged.</p>
            )}
          </div>
        </div>

        {/* LOW PRODUCERS */}
        <div className="p-4 bg-[#181818] border border-[#2A2A2A] flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-mono tracking-widest text-[#ffc1a1] pb-2 border-b border-[#2A2A2A] mb-3 uppercase font-bold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Low Producers
            </h3>
            
            {lowProducers.length > 0 ? (
              <div className="space-y-3">
                {lowProducers.map((pct, idx) => (
                  <div key={idx} className="p-2.5 bg-[#111111] border border-[#2A2A2A] text-[11px] font-mono">
                    <p className="text-[#8A8A8A] mb-1 line-clamp-3">
                      {formatCombination(pct)}
                    </p>
                    <div className="flex justify-between text-[#ffc1a1] font-bold mt-1 uppercase">
                      <span>LOW Pct: {Math.round(pct.low_pct)}%</span>
                      <span>{pct.low_count}/{pct.occurrences}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] font-mono text-[#8A8A8A] text-center p-3 uppercase">No combinations logged.</p>
            )}
          </div>
        </div>

        {/* VOID PRODUCERS */}
        <div className="p-4 bg-[#181818] border border-[#2A2A2A] flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-mono tracking-widest text-[#ffa3a3] pb-2 border-b border-[#2A2A2A] mb-3 uppercase font-bold flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Void Producers
            </h3>
            
            {voidProducers.length > 0 ? (
              <div className="space-y-3">
                {voidProducers.map((pct, idx) => (
                  <div key={idx} className="p-2.5 bg-[#111111] border border-[#2A2A2A] text-[11px] font-mono">
                    <p className="text-[#8A8A8A] mb-1 line-clamp-3">
                      {formatCombination(pct)}
                    </p>
                    <div className="flex justify-between text-[#ffa3a3] font-bold mt-1 uppercase">
                      <span>VOID Pct: {Math.round(pct.void_pct)}%</span>
                      <span>{pct.void_count}/{pct.occurrences}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] font-mono text-[#8A8A8A] text-center p-3 uppercase">No combinations logged.</p>
            )}
          </div>
        </div>

      </div>

      {/* CORE FRAMEWORK MATRIX TABLE */}
      <div className="p-4 bg-[#181818] border border-[#2A2A2A]">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-[#2A2A2A] mb-4 gap-3 uppercase">
          <h2 className="text-xs font-mono tracking-widest text-[#F2F2F2] flex items-center gap-1.5 font-bold">
            <Layers className="w-4 h-4" /> Comprehensive Framework Matrix
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-[#8A8A8A]">Search:</span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Ex: LOW, YES, ENGULFING..."
              className="px-2 py-1 bg-[#111111] border border-[#2A2A2A] focus:border-[#F2F2F2] text-xs font-mono text-[#F2F2F2] outline-none w-48 uppercase select-none"
            />
          </div>
        </div>

        {/* TABLE WRAPPER OVERFLOW CONTAINER */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono uppercase">
            <thead>
              <tr className="border-b border-[#2A2A2A] text-[#8A8A8A]">
                <th className="py-2.5 px-2">SWEEP QUALITY</th>
                <th className="py-2.5 px-2 text-center">OTE</th>
                <th className="py-2.5 px-2">REACTION</th>
                <th className="py-2.5 px-2 text-center">SAME H1 RX</th>
                <th className="py-2.5 px-2 text-center">MITIGATION</th>
                <th className="py-2.5 px-2 text-center text-[#F2F2F2]">OCCURRENCES</th>
                <th className="py-2.5 px-2 text-center text-[#a3f3a3]">ELITE %</th>
                <th className="py-2.5 px-2 text-center text-[#bcdff5]">HIGH %</th>
                <th className="py-2.5 px-2 text-center text-[#d4d4d8]">MEDIUM %</th>
                <th className="py-2.5 px-2 text-center text-[#ffc1a1]">LOW %</th>
                <th className="py-2.5 px-2 text-center text-[#ffa3a3]">VOID %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2A]/40">
              {combinationStats
                .filter((c) => {
                  if (!searchTerm) return true;
                  const term = searchTerm.toUpperCase();
                  return (
                    c.sweep_quality.includes(term) ||
                    c.ote.includes(term) ||
                    c.reaction_type.includes(term) ||
                    c.same_h1_reaction.includes(term) ||
                    c.same_h1_mitigation.includes(term)
                  );
                })
                .map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#1C1C1C] transition-colors">
                    <td className="py-2 px-2 text-[#F2F2F2] font-semibold">{row.sweep_quality}</td>
                    <td className="py-2 px-2 text-center">{row.ote}</td>
                    <td className="py-2 px-2 text-left">{row.reaction_type}</td>
                    <td className="py-2 px-2 text-center">{row.same_h1_reaction}</td>
                    <td className="py-2 px-2 text-center">{row.same_h1_mitigation}</td>
                    <td className="py-2 px-2 text-center bg-[#1D1D1D] font-bold text-[#F2F2F2]">
                      {row.occurrences}
                    </td>
                    <td className="py-2 px-2 text-center text-[#a3f3a3] font-semibold">
                      {Math.round(row.elite_pct)}%
                    </td>
                    <td className="py-2 px-2 text-center text-[#bcdff5] font-semibold">
                      {Math.round(row.high_pct)}%
                    </td>
                    <td className="py-2 px-2 text-center text-[#d4d4d8] font-semibold">
                      {Math.round(row.medium_pct)}%
                    </td>
                    <td className="py-2 px-2 text-center text-[#ffc1a1] font-semibold">
                      {Math.round(row.low_pct)}%
                    </td>
                    <td className="py-2 px-2 text-center text-[#ffa3a3] font-semibold">
                      {Math.round(row.void_pct)}%
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECENT HISTORICAL FEED LOG */}
      <div className="p-4 bg-[#181818] border border-[#2A2A2A]">
        <h2 className="text-xs font-cinzel-800 tracking-widest text-[#F2F2F2] pb-2 border-b border-[#2A2A2A] mb-4 uppercase font-bold flex items-center justify-between">
          <span>02. Historical Logs Journal (7-Day Retention Limit)</span>
          <span className="text-[10px] text-[#8A8A8A] font-normal font-mono">CHRONOLOGICAL RECENT (MAX 100)</span>
        </h2>
        
        {(() => {
          const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
          const sevenDayEntries = filteredEntries.filter((e) => e.timestamp >= sevenDaysAgoMs);

          if (sevenDayEntries.length > 0) {
            return (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono uppercase">
                  <thead>
                    <tr className="border-b border-[#2A2A2A] text-[#8A8A8A]">
                      <th className="py-2 px-2">TIME</th>
                      <th className="py-2 px-2 text-red-400">ASSET</th>
                      <th className="py-2 px-2">SWEEP</th>
                      <th className="py-2 px-2">QUALITY</th>
                      <th className="py-2 px-2">OTE</th>
                      <th className="py-2 px-2">REACTION</th>
                      <th className="py-2 px-2">SAME H1</th>
                      <th className="py-2 px-2">MITIGATION</th>
                      <th className="py-2 px-2">STATUS</th>
                      <th className="py-2 px-2">OUTCOME</th>
                      <th className="py-2 px-2">NOTES</th>
                      <th className="py-2 px-2 text-center">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2A2A2A]/40 text-[#8A8A8A]">
                    {sevenDayEntries.slice(0, 100).map((e) => {
                      const outcomeStyles = 
                        e.outcome === "ELITE" ? "text-[#a3f3a3] bg-[#142814]/70 border-emerald-900" :
                        e.outcome === "HIGH" ? "text-[#bcdff5] bg-[#0d1f2d]/70 border-blue-900" :
                        e.outcome === "MEDIUM" ? "text-slate-200 bg-zinc-850/60 border-zinc-700" :
                        e.outcome === "LOW" ? "text-[#ffc1a1] bg-[#271d17]/70 border-amber-900" :
                        e.outcome === "VOID" ? "text-[#ffa3a3] bg-[#2a1313]/70 border-red-900" :
                        "text-yellow-500 bg-yellow-950/60 border-yellow-900";

                      return (
                        <tr key={e.id} className="hover:bg-[#1C1C1C] transition-colors text-[11px]">
                          <td className="py-2 px-2 text-[#F2F2F2]">
                            {new Date(e.timestamp).toLocaleDateString([], { month: "2-digit", day: "2-digit" })}{" "}
                            {new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                          </td>
                          <td className="py-2 px-2 font-bold text-red-450 select-all font-mono text-[11.5px]">{e.asset || "v10"}</td>
                          <td className="py-2 px-2">{e.h1_sweep}</td>
                          <td className="py-2 px-2 font-medium">{e.sweep_quality}</td>
                          <td className="py-2 px-2">{e.ote}</td>
                          <td className="py-2 px-2">{e.reaction_type}</td>
                          <td className="py-2 px-2">{e.same_h1_reaction}</td>
                          <td className="py-2 px-2">{e.same_h1_mitigation}</td>
                          <td className="py-2 px-2">
                            <span className={`px-1.5 py-0.5 border text-[10px] ${e.status === "OPEN" ? "bg-yellow-950/60 border-yellow-900 text-yellow-500" : "bg-neutral-900 border-neutral-700 text-[#8A8A8A]"}`}>
                              {e.status}
                            </span>
                          </td>
                          <td className="py-2 px-2">
                            <span className={`px-1.5 py-0.5 border text-[10px] font-bold ${outcomeStyles}`}>
                              {e.outcome}
                            </span>
                          </td>
                          <td className="py-2 px-2 max-w-xs truncate text-[10px] italic text-[#6a6a6a]" title={e.notes}>
                            {e.notes || "—"}
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              onClick={() => {
                                if (window.confirm("Delete this logged entry permanently?")) {
                                  onDeleteEntry(e.id);
                                }
                              }}
                              className="text-red-900 hover:text-red-400 p-1 cursor-pointer transition-colors"
                              title="Delete entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          } else {
            return (
              <p className="text-xs font-mono text-[#8A8A8A] text-center py-6 uppercase">No historical records saved within the limits of the 7-day retention constraint.</p>
            );
          }
        })()}
      </div>

      {/* DISCOVERY ENGINE SECTION - MOVED TO THE VERY BOTTOM */}
      <div className="bg-[#181818] border border-[#2A2A2A] p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#2A2A2A] mb-3 gap-3">
          <h2 className="text-xs font-cinzel-800 tracking-widest text-[#F2F2F2] uppercase flex items-center gap-1.5 font-bold">
            <span>03. Algorithmic Discovery Engine</span>
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-[#8A8A8A] uppercase">Analyze Asset:</span>
            <select
              value={selectedDiscoveryAsset}
              onChange={(e) => setSelectedDiscoveryAsset(e.target.value)}
              className="p-1 px-1.5 bg-[#111111] border border-[#2A2A2A] focus:border-[#F2F2F2] text-xs font-mono text-[#F2F2F2] outline-none uppercase cursor-pointer"
              id="discovery-asset-select"
            >
              <option value="ALL">ALL ASSETS</option>
              {ASSETS_LIST.map((assetName) => (
                <option key={assetName} value={assetName}>
                  {assetName}
                </option>
              ))}
            </select>
            <span className="text-[9px] bg-[#111111] px-1.5 py-0.5 border border-[#2A2A2A] text-[#8A8A8A] font-mono leading-none flex items-center">
              REAL-TIME SCANNING
            </span>
          </div>
        </div>
        <div className="space-y-2.5">
          {insights.map((insight, idx) => (
            <div
              key={idx}
              className="p-3 bg-[#111111] border-l-2 border-yellow-500/80 text-xs text-[#F2F2F2] font-mono leading-relaxed"
            >
              <span className="text-[#8A8A8A] mr-2">{"[AUDITLOG]"}</span>
              {insight}
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

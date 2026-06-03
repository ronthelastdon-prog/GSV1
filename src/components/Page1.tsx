import React, { useState, useEffect } from "react";
import { Zap, ArrowRight, BookOpen, Clock, AlertCircle } from "lucide-react";
import { Entry, H1Sweep, SweepQuality, OteRetrace, ReactionType, SameH1Reaction, SameH1Mitigation, EntryOutcome } from "../types";
import { getSessionDay } from "../lib/analytics";

interface Page1Props {
  entries: Entry[];
  onAddEntry: (entry: Omit<Entry, "id" | "timestamp" | "session_day" | "resolved_timestamp">) => void;
  onResolveEntry: (id: string, outcome: EntryOutcome) => void;
  onNavigateToAnalytics: () => void;
}

const ASSETS_LIST = [
  "v10", "v25", "v50", "v75", "v100", 
  "v10-1s", "v15-1s", "v25-1s", "v30-1s", "v50-1s", "v75-1s", "v90-1s", "v100-1s"
];

export default function Page1({ entries, onAddEntry, onResolveEntry, onNavigateToAnalytics }: Page1Props) {
  // Form state
  const [activeAsset, setActiveAsset] = useState<string>("v10");
  const [h1Sweep, setH1Sweep] = useState<H1Sweep | null>(null);
  const [sweepQuality, setSweepQuality] = useState<SweepQuality | null>(null);
  const [ote, setOte] = useState<OteRetrace | null>(null);
  const [reactionType, setReactionType] = useState<ReactionType | null>(null);
  const [sameH1Reaction, setSameH1Reaction] = useState<SameH1Reaction | null>(null);
  const [sameH1Mitigation, setSameH1Mitigation] = useState<SameH1Mitigation | null>(null);
  const [notes, setNotes] = useState<string>("");

  // Filter open setups
  const openEntries = entries.filter((e) => e.status === "OPEN");

  // Determine if form is complete
  const canSave =
    h1Sweep !== null &&
    sweepQuality !== null &&
    ote !== null &&
    reactionType !== null &&
    sameH1Reaction !== null &&
    sameH1Mitigation !== null;

  // Handle Form Logging
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    onAddEntry({
      h1_sweep: h1Sweep,
      sweep_quality: sweepQuality,
      ote: ote,
      reaction_type: reactionType,
      same_h1_reaction: sameH1Reaction,
      same_h1_mitigation: sameH1Mitigation,
      notes: notes.trim(),
      status: sameH1Mitigation === "YES" ? "OPEN" : "CLOSED",
      outcome: sameH1Mitigation === "YES" ? "PENDING" : "LOW",
      asset: activeAsset,
    });

    // Reset Form
    setH1Sweep(null);
    setSweepQuality(null);
    setOte(null);
    setReactionType(null);
    setSameH1Reaction(null);
    setSameH1Mitigation(null);
    setNotes("");
  };

  // Telemetry details
  const todaySession = getSessionDay(Date.now());
  const todayCount = entries.filter((e) => e.session_day === todaySession).length;
  const openCount = openEntries.length;
  const totalCount = entries.length;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#111111] text-[#F2F2F2] font-inter antialiased select-none p-3 md:p-6">
      
      {/* HEADER SECTION - 10% height approx */}
      <header className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#2A2A2A] pb-3 mb-2 md:mb-4 shrink-0 gap-3">
        <div className="flex items-center gap-4">
          <div className="select-none flex items-center shrink-0">
            <h1 className="text-2xl md:text-3xl font-gothic font-extrabold tracking-tight text-[#F2F2F2] leading-none uppercase">
              GODSPEED
            </h1>
          </div>
          <p className="text-sm md:text-base tracking-widest text-[#8A8A8A] font-gothic font-bold uppercase border-l border-[#2A2A2A] pl-4">
            H1 Liquidity Process
          </p>
        </div>
        
        {/* RIGHT SIDE CONTROLS: ASSET SELECT dropdown & NAVIGATION BUTTON */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-[#181818] border border-[#2A2A2A] px-2.5 py-1.5 hover:border-[#8A8A8A] transition-colors shrink-0">
            <span className="text-[10px] md:text-xs font-gothic font-bold text-[#8A8A8A] tracking-wider uppercase">ASSET:</span>
            <select
              value={activeAsset}
              onChange={(e) => setActiveAsset(e.target.value)}
              className="bg-transparent text-white font-gothic font-bold text-xs md:text-sm outline-none cursor-pointer tracking-wider uppercase"
              id="header-asset-select"
            >
              {ASSETS_LIST.map((assetName) => (
                <option key={assetName} value={assetName} className="bg-[#111111] text-[#F2F2F2]">
                  {assetName}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={onNavigateToAnalytics}
            className="flex items-center gap-1 px-3 py-1.5 bg-[#181818] border border-[#2A2A2A] hover:border-[#8A8A8A] text-[#F2F2F2] hover:text-[#F2F2F2] text-xs font-gothic font-bold tracking-wider uppercase transition-all duration-150 cursor-pointer active:scale-95 text-center shrink-0"
            id="btn-goto-analytics"
          >
            Analytics <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* WORKSPACE CONTENT */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 py-1">
        
        {/* LEFT COMPONENT - GRID QUESTIONS FORM (Cols 1-7) */}
        <form onSubmit={handleSave} className="md:col-span-7 flex flex-col justify-between space-y-3">
          <div className="space-y-2.5 pr-1">
            
            {/* ROW 1: H1 SWEEP */}
            <div>
              <span className="block text-xs font-mono tracking-widest text-[#8A8A8A] mb-1 uppercase">
                01. H1 Sweep? <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2" id="form-h1-sweep">
                {(["YES", "NO"] as H1Sweep[]).map((opt) => (
                  <button
                     key={opt}
                     type="button"
                     onClick={() => setH1Sweep(opt)}
                     className={`py-1.5 text-[11px] font-mono tracking-wider transition-all duration-100 border text-center cursor-pointer ${
                       h1Sweep === opt
                         ? "bg-[#F2F2F2] text-[#111111] border-[#F2F2F2] font-bold"
                         : "bg-[#181818] text-[#8A8A8A] border-[#2A2A2A] hover:border-[#8A8A8A] hover:text-[#F2F2F2]"
                     }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* ROW 2: SWEEP QUALITY */}
            <div>
              <span className="block text-xs font-mono tracking-widest text-[#8A8A8A] mb-1 uppercase">
                02. Sweep Quality <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-4 gap-2" id="form-sweep-quality">
                {(["LOW", "MEDIUM", "HIGH", "ELITE"] as SweepQuality[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSweepQuality(opt)}
                    className={`py-1.5 text-[9.5px] md:text-[11px] font-mono tracking-wider transition-all duration-100 border text-center cursor-pointer ${
                      sweepQuality === opt
                        ? "bg-[#F2F2F2] text-[#111111] border-[#F2F2F2] font-bold"
                        : "bg-[#181818] text-[#8A8A8A] border-[#2A2A2A] hover:border-[#8A8A8A] hover:text-[#F2F2F2]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* ROW 3: OTE RETRACE */}
            <div>
              <span className="block text-xs font-mono tracking-widest text-[#8A8A8A] mb-1 uppercase">
                03. OTE Retrace? <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2" id="form-ote">
                {(["YES", "NO"] as OteRetrace[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setOte(opt)}
                    className={`py-1.5 text-[11px] font-mono tracking-wider transition-all duration-100 border text-center cursor-pointer ${
                      ote === opt
                        ? "bg-[#F2F2F2] text-[#111111] border-[#F2F2F2] font-bold"
                        : "bg-[#181818] text-[#8A8A8A] border-[#2A2A2A] hover:border-[#8A8A8A] hover:text-[#F2F2F2]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* ROW 4: REACTION TYPE */}
            <div>
              <span className="block text-xs font-mono tracking-widest text-[#8A8A8A] mb-1 uppercase">
                04. Reaction Type <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-3 gap-2" id="form-reaction">
                {(["ENGULFING", "DISPLACEMENT", "NONE"] as ReactionType[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setReactionType(opt)}
                    className={`py-1.5 text-[9.5px] md:text-[11px] font-mono tracking-wider transition-all duration-100 border text-center cursor-pointer ${
                      reactionType === opt
                        ? "bg-[#F2F2F2] text-[#111111] border-[#F2F2F2] font-bold"
                        : "bg-[#181818] text-[#8A8A8A] border-[#2A2A2A] hover:border-[#8A8A8A] hover:text-[#F2F2F2]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* ROW 5: SAME H1 REACTION */}
            <div>
              <span className="block text-xs font-mono tracking-widest text-[#8A8A8A] mb-1 uppercase">
                05. Same H1 Reaction? <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2" id="form-same-h1-reaction">
                {(["YES", "NO"] as SameH1Reaction[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSameH1Reaction(opt)}
                    className={`py-1.5 text-[11px] font-mono tracking-wider transition-all duration-100 border text-center cursor-pointer ${
                      sameH1Reaction === opt
                        ? "bg-[#F2F2F2] text-[#111111] border-[#F2F2F2] font-bold"
                        : "bg-[#181818] text-[#8A8A8A] border-[#2A2A2A] hover:border-[#8A8A8A] hover:text-[#F2F2F2]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* ROW 6: SAME H1 MITIGATION */}
            <div>
              <span className="block text-xs font-mono tracking-widest text-[#8A8A8A] mb-1 uppercase">
                06. Same H1 Mitigation? <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2" id="form-same-h1-mitigation">
                {(["YES", "NO"] as SameH1Mitigation[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSameH1Mitigation(opt)}
                    className={`py-1.5 text-[11px] font-mono tracking-wider transition-all duration-100 border text-center cursor-pointer ${
                      sameH1Mitigation === opt
                        ? "bg-[#F2F2F2] text-[#111111] border-[#F2F2F2] font-bold"
                        : "bg-[#181818] text-[#8A8A8A] border-[#2A2A2A] hover:border-[#8A8A8A] hover:text-[#F2F2F2]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* DYNAMIC LOGGING DICTATION PANEL */}
          {canSave && (
            <div className="p-2.5 bg-[#181818] border border-[#2A2A2A] text-xs font-mono text-[#8A8A8A]">
              SYSTEM ROUTING:
              <span className="text-[#F2F2F2] ml-1.5">
                {sameH1Mitigation === "YES" 
                  ? "MITIGATION DETECTED → CREATING [OPEN] PENDING ENTRY" 
                  : "MITIGATION FAILED → CREATING [CLOSED] LOW OUTCOME ENTRY"}
              </span>
            </div>
          )}
        </form>

        {/* RIGHT COMPONENT - NOTES + DIRECT ACTIVE SETUPS LOADER (Cols 8-12) */}
        <div className="md:col-span-5 flex flex-col justify-between space-y-4">
          
          {/* TOP RIGHT BLOCK: ACTIVE RESOLVER (OR DIAGNOSTIC FALLBACK) */}
          <div className="flex-1 min-h-[220px] flex flex-col justify-start border border-[#2A2A2A] bg-[#181818] p-4 overflow-hidden">
            <h2 className="text-xs font-cinzel-800 tracking-widest text-[#F2F2F2] flex items-center justify-between border-b border-[#2A2A2A] pb-2 mb-3 shrink-0 uppercase">
              <span>Setup Resolution Center</span>
              {openCount > 0 ? (
                <span className="px-1.5 py-0.5 bg-red-950 text-red-400 border border-red-900 text-[10px] font-mono">
                  {openCount} ACTIVE
                </span>
              ) : (
                <span className="text-[#8A8A8A] text-[10px] font-mono">ALL CLOSED</span>
              )}
            </h2>

            {openCount > 0 ? (
              <div className="flex-1 overflow-y-auto space-y-3 pr-1" id="active-setups-list">
                {openEntries.map((e) => (
                  <div key={e.id} className="p-3 bg-[#111111] border border-[#2A2A2A] shrink-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-mono text-[#8A8A8A] flex items-center gap-1">
                        {new Date(e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} • <span className="text-yellow-400 font-bold bg-[#181818] px-1 py-0.5 border border-[#2A2A2A] text-[9.5px] font-mono select-all">{e.asset || "v10"}</span> • {e.sweep_quality} SWEEP
                      </span>
                      <span className="px-1.5 py-0.2 bg-yellow-950 text-yellow-500 border border-yellow-900 text-[9px] font-mono font-bold">
                        OPEN
                      </span>
                    </div>
                    
                    <p className="text-xs text-[#F2F2F2] font-mono break-all mb-3">
                      {e.ote === "YES" ? "OTE" : "NO OTE"} • {e.reaction_type} • Rx {e.same_h1_reaction}
                    </p>

                    {e.notes && (
                      <p className="text-[11px] text-[#8A8A8A] leading-relaxed italic border-l-2 border-[#2A2A2A] pl-2 mb-3 line-clamp-2">
                        "{e.notes}"
                      </p>
                    )}

                    {/* STDV RESOLVE BUTTONS */}
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { label: "-4 STDV", value: "ELITE" },
                        { label: "-2.5 STDV", value: "HIGH" },
                        { label: "-1 STDV", value: "MEDIUM" },
                        { label: "LOW", value: "LOW" },
                        { label: "VOID", value: "VOID" },
                      ].map((btn) => (
                        <button
                          key={btn.value}
                          type="button"
                          onClick={() => onResolveEntry(e.id, btn.value as EntryOutcome)}
                          className="py-0.5 px-0.5 bg-[#181818] border border-[#2A2A2A] hover:border-[#8A8A8A] text-[#F2F2F2] hover:text-[#F2F2F2] text-[9px] font-mono tracking-tight text-center cursor-pointer transition-colors active:scale-95 shrink-0"
                          title={`Resolve as ${btn.value}`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                <AlertCircle className="w-8 h-8 text-[#262626] mb-2" />
                <p className="text-xs font-mono text-[#8A8A8A] max-w-xs leading-relaxed uppercase">
                  No open setups logged.
                </p>
                <p className="text-[10px] font-mono text-[#8A8A8A] max-w-xs mt-1">
                  Log a setup with MITIGATION = YES to display it here.
                </p>
              </div>
            )}
          </div>

          {/* LOWER RIGHT BLOCK: NOTES WRITER & BIG SAVE BUTTON */}
          <div className="space-y-2 shrink-0">
            <div>
              <div className="flex justify-between items-center text-xs font-mono text-[#8A8A8A] mb-1 uppercase">
                <span>07. Observations / Notes</span>
                <span className={notes.length > 500 ? "text-red-500 font-bold" : ""}>
                  {notes.length}/500
                </span>
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value.substring(0, 500))}
                placeholder="Ex. 1.25R, structural breaker block shift, local high tag..."
                className="w-full h-14 p-2 bg-[#181818] border border-[#2A2A2A] hover:border-[#8A8A8A] focus:border-[#F2F2F2] text-[#F2F2F2] text-xs font-mono tracking-wide placeholder-[#5a5a5a] outline-none transition-colors overflow-y-auto resize-none"
                id="notes-textarea"
              />
            </div>

            <button
              onClick={handleSave}
              disabled={!canSave}
              className={`w-full py-1.5 text-[11px] font-cinzel-900 tracking-widest uppercase transition-all duration-150 cursor-pointer ${
                canSave
                  ? "bg-[#F2F2F2] text-[#111111] hover:bg-[#D4D4D4] active:scale-[0.99]"
                  : "bg-[#181818] text-[#444444] border border-[#2a2a2a] cursor-not-allowed"
              }`}
              id="btn-save-framework"
            >
              SAVE FRAMEWORK ⚡
            </button>
          </div>

        </div>

      </div>

      {/* TELEMETRY FOOTER - 10% height, lockable space */}
      <footer className="mt-4 pt-3 border-t border-[#2A2A2A] flex flex-wrap justify-between items-center text-xs font-mono select-none shrink-0 uppercase gap-2">
        <div className="flex flex-wrap items-center gap-y-1 gap-x-6">
          <div className="flex items-center gap-2">
            <span className="text-[#8A8A8A]">TODAY:</span>
            <span className="text-[#F2F2F2] font-bold">{todayCount}</span>
          </div>
          <div className="flex items-center gap-2 border-l border-[#222222] pl-5">
            <span className="text-[#8A8A8A]">OPEN:</span>
            <span className="text-yellow-500 font-bold">{openCount}</span>
          </div>
          <div className="flex items-center gap-2 border-l border-[#222222] pl-5">
            <span className="text-[#8A8A8A]">TOTAL:</span>
            <span className="text-[#F2F2F2] font-bold">{totalCount}</span>
          </div>
          <div className="flex items-center gap-2 border-l border-[#222222] pl-5" id="telemetry-active-asset-today">
            <span className="text-[#8A8A8A]">{activeAsset}:</span>
            <span className="text-emerald-400 font-bold">
              {entries.filter((e) => e.session_day === todaySession && (e.asset || "v10") === activeAsset).length} TODAY
            </span>
          </div>
          <div className="flex items-center gap-2 border-l border-[#222222] pl-5" id="telemetry-active-asset-total">
            <span className="text-emerald-500 font-bold">
              {entries.filter((e) => (e.asset || "v10") === activeAsset).length} ALL-TIME
            </span>
          </div>
        </div>
        <div className="text-[10.5px] text-[#8A8A8A] tracking-wider hidden lg:block">
          SESSION CLOSE: {todaySession} @ 19:59 EST
        </div>
      </footer>

    </div>
  );
}

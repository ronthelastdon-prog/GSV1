import React, { useState, useEffect } from "react";
import { Entry, EntryOutcome } from "./types";
import { getAllEntries, saveEntry, deleteEntry, clearAllEntries, importEntriesBulk } from "./lib/db";
import { getSessionDay } from "./lib/analytics";
import Page1 from "./components/Page1";
import Page2 from "./components/Page2";

export default function App() {
  const [currentPage, setCurrentPage] = useState<"page1" | "page2">("page1");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  // Load entries on mount
  useEffect(() => {
    async function loadData() {
      try {
        const stored = await getAllEntries();
        if (stored.length === 0) {
          // No data exists? Let's pre-populate with 14 high-quality realistic historical setups
          // spread dynamically relative to current time so the charts are fully integrated instantly.
          const baseTime = Date.now();
          const pData: Entry[] = [
            {
              id: "seed-1",
              timestamp: baseTime - 1000 * 60 * 30, // 30 minutes ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 30),
              h1_sweep: "YES",
              sweep_quality: "ELITE",
              ote: "YES",
              reaction_type: "ENGULFING",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "Elite sweep matching -4 STDV premium extension. Highly liquid breaker.",
              status: "OPEN", // Keep this one OPEN so they see an active resolved card in Page 1!
              outcome: "PENDING",
              resolved_timestamp: null,
              asset: "v100",
            },
            {
              id: "seed-2",
              timestamp: baseTime - 1000 * 60 * 60 * 3, // 3 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 3),
              h1_sweep: "YES",
              sweep_quality: "LOW",
              ote: "YES",
              reaction_type: "ENGULFING",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "Low sweep quality, swift reaction inside discount OTE retrace.",
              status: "CLOSED",
              outcome: "ELITE",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 2,
              asset: "v10",
            },
            {
              id: "seed-3",
              timestamp: baseTime - 1000 * 60 * 60 * 5, // 5 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 5),
              h1_sweep: "YES",
              sweep_quality: "HIGH",
              ote: "YES",
              reaction_type: "DISPLACEMENT",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "Displacement block tag, reached -2.5 STDV target with minimal slip.",
              status: "CLOSED",
              outcome: "HIGH",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 4,
              asset: "v25",
            },
            {
              id: "seed-4",
              timestamp: baseTime - 1000 * 60 * 60 * 10, // 10 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 10),
              h1_sweep: "YES",
              sweep_quality: "MEDIUM",
              ote: "NO",
              reaction_type: "NONE",
              same_h1_reaction: "NO",
              same_h1_mitigation: "NO",
              notes: "Failed mitigation structure, instant fail low outcome trading setup.",
              status: "CLOSED",
              outcome: "LOW",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 10,
              asset: "v50-1s",
            },
            {
              id: "seed-5",
              timestamp: baseTime - 1000 * 60 * 60 * 14, // 14 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 14),
              h1_sweep: "YES",
              sweep_quality: "ELITE",
              ote: "YES",
              reaction_type: "ENGULFING",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "Elite daily sweep inside trading execution bounds.",
              status: "CLOSED",
              outcome: "ELITE",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 12,
              asset: "v100-1s",
            },
            // Yesterday's session day entries
            {
              id: "seed-6",
              timestamp: baseTime - 1000 * 60 * 60 * 25, // 25 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 25),
              h1_sweep: "YES",
              sweep_quality: "HIGH",
              ote: "YES",
              reaction_type: "NONE",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "No fast displacement reaction, took standard stop hitting VOID.",
              status: "CLOSED",
              outcome: "VOID",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 24,
              asset: "v10-1s",
            },
            {
              id: "seed-7",
              timestamp: baseTime - 1000 * 60 * 60 * 30, // 30 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 30),
              h1_sweep: "YES",
              sweep_quality: "LOW",
              ote: "YES",
              reaction_type: "ENGULFING",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "Low sweep combo, reached highest STDV level cleanly.",
              status: "CLOSED",
              outcome: "ELITE",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 28,
              asset: "v15-1s",
            },
            {
              id: "seed-8",
              timestamp: baseTime - 1000 * 60 * 60 * 35, // 35 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 35),
              h1_sweep: "YES",
              sweep_quality: "MEDIUM",
              ote: "NO",
              reaction_type: "DISPLACEMENT",
              same_h1_reaction: "NO",
              same_h1_mitigation: "YES",
              notes: "Displacement reaction, but lacked proper OTE depth. Reached -1 STDV.",
              status: "CLOSED",
              outcome: "MEDIUM",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 33,
              asset: "v25-1s",
            },
            {
              id: "seed-9",
              timestamp: baseTime - 1000 * 60 * 60 * 48, // 48 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 48),
              h1_sweep: "YES",
              sweep_quality: "ELITE",
              ote: "YES",
              reaction_type: "ENGULFING",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "Perfect H1 premium mitigation, beautiful response.",
              status: "CLOSED",
              outcome: "ELITE",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 46,
              asset: "v50",
            },
            {
              id: "seed-10",
              timestamp: baseTime - 1000 * 60 * 60 * 52, // 52 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 52),
              h1_sweep: "YES",
              sweep_quality: "MEDIUM",
              ote: "NO",
              reaction_type: "NONE",
              same_h1_reaction: "NO",
              same_h1_mitigation: "NO",
              notes: "No mitigation structure.",
              status: "CLOSED",
              outcome: "LOW",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 52,
              asset: "v75-1s",
            },
            {
              id: "seed-11",
              timestamp: baseTime - 1000 * 60 * 60 * 56, // 56 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 56),
              h1_sweep: "YES",
              sweep_quality: "HIGH",
              ote: "YES",
              reaction_type: "DISPLACEMENT",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "Displacement speed retrace target reached.",
              status: "CLOSED",
              outcome: "HIGH",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 54,
              asset: "v90-1s",
            },
            {
              id: "seed-12",
              timestamp: baseTime - 1000 * 60 * 60 * 72, // 72 hours ago
              session_day: getSessionDay(baseTime - 1000 * 60 * 60 * 72),
              h1_sweep: "YES",
              sweep_quality: "HIGH",
              ote: "YES",
              reaction_type: "NONE",
              same_h1_reaction: "YES",
              same_h1_mitigation: "YES",
              notes: "Invalid structural breakdown, stop loss void.",
              status: "CLOSED",
              outcome: "VOID",
              resolved_timestamp: baseTime - 1000 * 60 * 60 * 70,
              asset: "v100-1s",
            },
          ];

          await importEntriesBulk(pData);
          setEntries(pData);
        } else {
          setEntries(stored);
        }
      } catch (err) {
        console.error("IndexedDB bootstrap exception:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Handler to add a new observation entry (under 100ms)
  const handleAddEntry = async (newEntryData: Omit<Entry, "id" | "timestamp" | "session_day" | "resolved_timestamp">) => {
    const timestamp = Date.now();
    const id = "godspeed_" + Math.random().toString(36).substring(2, 11) + "_" + timestamp;
    const session_day = getSessionDay(timestamp);

    const fullEntry: Entry = {
      ...newEntryData,
      id,
      timestamp,
      session_day,
      resolved_timestamp: newEntryData.status === "CLOSED" ? timestamp : null,
    };

    // React Optimistic State Update
    setEntries((prev) => [fullEntry, ...prev]);

    try {
      await saveEntry(fullEntry);
    } catch (err) {
      console.error("Failed to commit entry to local database store:", err);
    }
  };

  // Handler to resolve an active OPEN setup
  const handleResolveEntry = async (id: string, outcome: EntryOutcome) => {
    const resolved_timestamp = Date.now();
    
    setEntries((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          return {
            ...e,
            status: "CLOSED",
            outcome,
            resolved_timestamp,
          };
        }
        return e;
      })
    );

    // Save to IndexedDB
    try {
      const stored = await getAllEntries();
      const match = stored.find((e) => e.id === id);
      if (match) {
        match.status = "CLOSED";
        match.outcome = outcome;
        match.resolved_timestamp = resolved_timestamp;
        await saveEntry(match);
      }
    } catch (err) {
      console.error("Failed to update status resolution:", err);
    }
  };

  // Handler to delete a specific entry
  const handleDeleteEntry = async (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    try {
      await deleteEntry(id);
    } catch (err) {
      console.error("Failed to erase entry:", err);
    }
  };

  // Handler to erase the entire portfolio
  const handleClearAll = async () => {
    setEntries([]);
    try {
      await clearAllEntries();
    } catch (err) {
      console.error("Failed to clear portfolio schema:", err);
    }
  };

  // Bulk Import handler
  const handleImportBulk = async (importedEntries: Entry[]) => {
    try {
      await importEntriesBulk(importedEntries);
      const updated = await getAllEntries();
      setEntries(updated);
    } catch (err) {
      console.error("Bulk database update exception:", err);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen bg-[#111111] flex flex-col justify-center items-center font-mono">
        <div className="text-yellow-400 text-3xl font-bold animate-pulse mb-3 select-none">
          GODSPEED ⚡
        </div>
        <div className="text-[#8A8A8A] text-xs tracking-widest uppercase animate-pulse">
          Synchronizing Local Vault...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111111] text-[#F2F2F2]">
      {currentPage === "page1" ? (
        <Page1
          entries={entries}
          onAddEntry={handleAddEntry}
          onResolveEntry={handleResolveEntry}
          onNavigateToAnalytics={() => setCurrentPage("page2")}
        />
      ) : (
        <Page2
          entries={entries}
          onNavigateToTracking={() => setCurrentPage("page1")}
          onClearAllEntries={handleClearAll}
          onImportBulk={handleImportBulk}
          onDeleteEntry={handleDeleteEntry}
        />
      )}
    </div>
  );
}

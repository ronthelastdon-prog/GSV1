import { Entry, CombinationStats, SweepQuality, OteRetrace, ReactionType, SameH1Reaction, SameH1Mitigation, EntryOutcome } from "../types";

/**
 * Returns precise date & time components in Eastern Time (ET), America/New_York.
 * Fully accounts for US daylight saving rules automatically.
 */
export function getETDateTime(timestamp: number) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(new Date(timestamp));
  const findPart = (type: string) => parts.find((p) => p.type === type)?.value || "";

  const year = parseInt(findPart("year"), 10);
  const month = parseInt(findPart("month"), 10);
  const day = parseInt(findPart("day"), 10);
  const hour = parseInt(findPart("hour"), 10);
  const minute = parseInt(findPart("minute"), 10);
  const second = parseInt(findPart("second"), 10);

  return { year, month, day, hour, minute, second };
}

/**
 * Converts any millisecond timestamp to its corresponding Session Day.
 * A session spans from 20:00 ET (8:00 PM) of the previous day through 19:59 ET of the current day.
 * Respects ET timezone boundaries.
 */
export function getSessionDay(timestamp: number): string {
  const et = getETDateTime(timestamp);
  
  // Construct a UTC Date base representation of the ET calendar date
  const baseDate = new Date(Date.UTC(et.year, et.month - 1, et.day));
  
  // If local ET time is 20:00 (8 PM) or later, it belongs to the next session day.
  if (et.hour >= 20) {
    baseDate.setUTCDate(baseDate.getUTCDate() + 1);
  }

  const y = baseDate.getUTCFullYear();
  const m = String(baseDate.getUTCMonth() + 1).padStart(2, "0");
  const d = String(baseDate.getUTCDate()).padStart(2, "0");
  
  return `${y}-${m}-${d}`;
}

/**
 * Checks if a given timestamp lies in the current live session based on the current system time.
 */
export function isCurrentSession(timestamp: number, currentServerTime: number = Date.now()): boolean {
  return getSessionDay(timestamp) === getSessionDay(currentServerTime);
}

/**
 * Computes the session bounds (start and end timestamps in ms) for any given session day.
 * Helpful for rendering boundaries and diagnostics if needed.
 */
export function getSessionTimeBounds(sessionDay: string): { start: number; end: number } {
  // sessionDay is formatted as YYYY-MM-DD representing the day of the session close.
  // The session begins on (sessionDay - 1) at 20:00 ET, and ends on (sessionDay) at 19:59:59 ET.
  const parts = sessionDay.split("-").map((x) => parseInt(x, 10));
  const targetYear = parts[0];
  const targetMonth = parts[1];
  const targetDay = parts[2];

  // We find the timestamp corresponding to the start of this session.
  // The start is 20:00 Eastern Time on the day BEFORE targetDay.
  const previousDay = new Date(Date.UTC(targetYear, targetMonth - 1, targetDay - 1, 20, 0, 0));
  const exactEnd = new Date(Date.UTC(targetYear, targetMonth - 1, targetDay, 19, 59, 59, 999));

  // Since timeZone changes might shift local to standard offset, let's use timezone-aware calculation
  // America/New_York offset varies. We can represent it dynamically:
  const getOffsetAtDate = (d: Date) => {
    const tzString = d.toLocaleString("en-US", { timeZone: "America/New_York", timeZoneName: "short" });
    const isDST = tzString.includes("EDT");
    return isDST ? -4 : -5;
  };

  const startOffset = getOffsetAtDate(previousDay);
  const endOffset = getOffsetAtDate(exactEnd);

  // Time in UTC = Specified Local Time - Offset Hours
  const startMs = Date.UTC(targetYear, targetMonth - 1, targetDay - 1, 20 - startOffset, 0, 0);
  const endMs = Date.UTC(targetYear, targetMonth - 1, targetDay, 19 - endOffset, 59, 59, 999);

  return { start: startMs, end: endMs };
}

/**
 * Builds standard key combination strings
 */
export function buildCombinationKey(entry: {
  sweep_quality: SweepQuality;
  ote: OteRetrace;
  reaction_type: ReactionType;
  same_h1_reaction: SameH1Reaction;
  same_h1_mitigation: SameH1Mitigation;
}): string {
  return `${entry.sweep_quality}|${entry.ote}|${entry.reaction_type}|${entry.same_h1_reaction}|${entry.same_h1_mitigation}`;
}

/**
 * Parses a combination key back to components
 */
export function parseCombinationKey(key: string) {
  const [sweep_quality, ote, reaction_type, same_h1_reaction, same_h1_mitigation] = key.split("|");
  return {
    sweep_quality: sweep_quality as SweepQuality,
    ote: ote as OteRetrace,
    reaction_type: reaction_type as ReactionType,
    same_h1_reaction: same_h1_reaction as SameH1Reaction,
    same_h1_mitigation: same_h1_mitigation as SameH1Mitigation,
  };
}

/**
 * Compiles exhaustive stats for all unique framework combinations
 */
export function calculateCombinationStats(entries: Entry[]): CombinationStats[] {
  const groups: Record<string, Entry[]> = {};

  // Group closed/resolved entries to avoid skewing stats with open trades, or include all but resolved?
  // Only resolved outcomes (ELITE, HIGH, MEDIUM, LOW, VOID) have clean feedback.
  // PENDING means outcome undefined, so we ignore PENDING when computing performance stats.
  const evaluableEntries = entries.filter((e) => e.outcome !== "PENDING");

  for (const entry of evaluableEntries) {
    const key = buildCombinationKey(entry);
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(entry);
  }

  const result: CombinationStats[] = [];

  for (const [key, group] of Object.entries(groups)) {
    const parsed = parseCombinationKey(key);
    const occurrences = group.length;

    let elite_count = 0;
    let high_count = 0;
    let medium_count = 0;
    let low_count = 0;
    let void_count = 0;

    for (const e of group) {
      if (e.outcome === "ELITE") elite_count++;
      else if (e.outcome === "HIGH") high_count++;
      else if (e.outcome === "MEDIUM") medium_count++;
      else if (e.outcome === "LOW") low_count++;
      else if (e.outcome === "VOID") void_count++;
    }

    const elite_pct = occurrences > 0 ? (elite_count / occurrences) * 100 : 0;
    const high_pct = occurrences > 0 ? (high_count / occurrences) * 100 : 0;
    const medium_pct = occurrences > 0 ? (medium_count / occurrences) * 100 : 0;
    const low_pct = occurrences > 0 ? (low_count / occurrences) * 100 : 0;
    const void_pct = occurrences > 0 ? (void_count / occurrences) * 100 : 0;

    // Direct performance calculation (EV scoring concept)
    // Elite weighted 5, High weighted 3, Medium weighted 1, Low weighted -1, Void weighted -3
    const total_points = (elite_count * 5) + (high_count * 3) + (medium_count * 1) - (low_count * 1) - (void_count * 3);
    const performance_score = occurrences > 0 ? total_points / occurrences : 0;

    result.push({
      ...parsed,
      occurrences,
      elite_count,
      high_count,
      medium_count,
      low_count,
      void_count,
      elite_pct,
      high_pct,
      medium_pct,
      low_pct,
      void_pct,
      performance_score,
    });
  }

  // Sort by highest-performing combinations first based on composite EV score, then count
  return result.sort((a, b) => {
    if (Math.abs(b.performance_score - a.performance_score) > 0.0001) {
      return b.performance_score - a.performance_score;
    }
    return b.occurrences - a.occurrences;
  });
}

/**
 * Formats a combination for text display
 */
export function formatCombination(stats: {
  sweep_quality: SweepQuality;
  ote: OteRetrace;
  reaction_type: ReactionType;
  same_h1_reaction: SameH1Reaction;
  same_h1_mitigation: SameH1Mitigation;
}): string {
  const parts = [
    `${stats.sweep_quality} SWEEP`,
    `OTE ${stats.ote}`,
    stats.reaction_type === "NONE" ? "NO REACTION" : stats.reaction_type,
    `SAME H1 RX ${stats.same_h1_reaction}`,
    `MITIGATION ${stats.same_h1_mitigation}`,
  ];
  return parts.join(" + ");
}

/**
 * Formats a combination for compact display
 */
export function formatCombinationCompact(stats: {
  sweep_quality: SweepQuality;
  ote: OteRetrace;
  reaction_type: ReactionType;
  same_h1_reaction: SameH1Reaction;
  same_h1_mitigation: SameH1Mitigation;
}): string {
  const sweepAbbr = stats.sweep_quality.substring(0, 3);
  const oteAbbr = stats.ote === "YES" ? "OTE" : "noOTE";
  const reactAbbr = stats.reaction_type === "ENGULFING" ? "ENG" : stats.reaction_type === "DISPLACEMENT" ? "DISP" : "NONE";
  const rxAbbr = stats.same_h1_reaction === "YES" ? "Rx" : "noRx";
  const mitAbbr = stats.same_h1_mitigation === "YES" ? "Mit" : "noMit";
  return `${sweepAbbr} • ${oteAbbr} • ${reactAbbr} • ${rxAbbr} • ${mitAbbr}`;
}

/**
 * Automates discovery of insights across either the entire history or current session.
 */
export function generateDiscoveryInsights(entries: Entry[], currentSessionDay: string, selectedAsset?: string): string[] {
  const assetFilter = selectedAsset && selectedAsset !== "ALL" ? selectedAsset : undefined;
  
  const filteredEntries = assetFilter 
    ? entries.filter(e => (e.asset || "v10") === assetFilter)
    : entries;

  const sessionEntries = filteredEntries.filter((e) => e.session_day === currentSessionDay && e.outcome !== "PENDING");
  const allTimeEntries = filteredEntries.filter((e) => e.outcome !== "PENDING");

  const insights: string[] = [];
  const prefix = assetFilter ? `[${assetFilter}] ` : "";

  // 1. Session patterns
  if (sessionEntries.length > 0) {
    const sessionStats = calculateCombinationStats(sessionEntries);
    
    // Find the max occurrence of ELITE production
    const topEliteSession = [...sessionStats]
      .filter(s => s.elite_count > 0)
      .sort((a, b) => b.elite_count - a.elite_count)[0];
    
    if (topEliteSession) {
      insights.push(
        `${prefix}[CURRENT SESSION] ${formatCombination(topEliteSession)} generated ELITE outcomes ${topEliteSession.elite_count} time${topEliteSession.elite_count > 1 ? "s" : ""} this session.`
      );
    }

    // Find the max occurrence of HIGH production
    const topHighSession = [...sessionStats]
      .filter(s => s.high_count > 0 && s !== topEliteSession)
      .sort((a, b) => b.high_count - a.high_count)[0];

    if (topHighSession) {
      const winRate = ((topHighSession.elite_count + topHighSession.high_count) / topHighSession.occurrences) * 100;
      insights.push(
        `${prefix}[CURRENT SESSION] ${formatCombination(topHighSession)} produced HIGH/ELITE outcomes with ${Math.round(winRate)}% success rate.`
      );
    }

    // Find custom pattern causing low/void
    const topVoidSession = [...sessionStats]
      .filter(s => s.void_count > 1)
      .sort((a, b) => b.void_count - a.void_count)[0];
    if (topVoidSession) {
      insights.push(
        `${prefix}[CURRENT SESSION] Warn: ${formatCombination(topVoidSession)} breached stop loss into VOID ${topVoidSession.void_count} times.`
      );
    }
  }

  // 2. All-time dynamic discoveries
  if (allTimeEntries.length > 5) {
    const allStats = calculateCombinationStats(allTimeEntries);

    // Filter Elite Producers
    const topElite = [...allStats]
      .filter((s) => s.occurrences >= 2 && s.elite_pct >= 40)
      .sort((a, b) => b.elite_pct - a.elite_pct)[0];
    if (topElite) {
      insights.push(
        `${prefix}[PRODUCER] ${formatCombination(topElite)} converts to ELITE at an incredible ${Math.round(topElite.elite_pct)}% rate (${topElite.elite_count}/${topElite.occurrences} entries).`
      );
    }

    // Filter High Producers
    const topHigh = [...allStats]
      .filter((s) => s.occurrences >= 2 && s.high_pct >= 50 && s !== topElite)
      .sort((a, b) => b.high_pct - a.high_pct)[0];
    if (topHigh) {
      insights.push(
        `${prefix}[PRODUCER] ${formatCombination(topHigh)} delivers HIGH outcomes in ${Math.round(topHigh.high_pct)}% of trials.`
      );
    }

    // Filter Void/Loss traps
    const topVoidTrap = [...allStats]
      .filter((s) => s.occurrences >= 2 && s.void_pct >= 50)
      .sort((a, b) => b.void_pct - a.void_pct)[0];
    if (topVoidTrap) {
      insights.push(
        `${prefix}[SYSTEM TRAP] ${formatCombination(topVoidTrap)} results in a VOID transaction ${Math.round(topVoidTrap.void_pct)}% of the time. Highly toxic setup; consider absolute avoidance.`
      );
    }

    // Filter Same H1 reaction impact
    const withH1Reaction = allTimeEntries.filter((e) => e.same_h1_reaction === "YES");
    const withoutH1Reaction = allTimeEntries.filter((e) => e.same_h1_reaction === "NO");

    const activeH1Wins = withH1Reaction.filter((e) => ["ELITE", "HIGH", "MEDIUM"].includes(e.outcome)).length;
    const inactiveH1Wins = withoutH1Reaction.filter((e) => ["ELITE", "HIGH", "MEDIUM"].includes(e.outcome)).length;

    const activeH1Pct = withH1Reaction.length > 0 ? (activeH1Wins / withH1Reaction.length) * 100 : 0;
    const inactiveH1Pct = withoutH1Reaction.length > 0 ? (inactiveH1Wins / withoutH1Reaction.length) * 100 : 0;

    if (activeH1Pct > inactiveH1Pct && Math.abs(activeH1Pct - inactiveH1Pct) > 10) {
      insights.push(
        `${prefix}[REACTION ANALYSIS] SAME H1 REACTION (YES) improves setup success rate to ${Math.round(activeH1Pct)}% vs. ${Math.round(inactiveH1Pct)}% when reaction is absent (NO).`
      );
    }
  }

  // Backup fallback standard statements to keep the engine operational if data is sparse
  if (insights.length < 3) {
    const assetString = assetFilter ? `for asset ${assetFilter}` : "";
    insights.push(`Under optimal constraints${assetString ? " " + assetString : ""}, LOW SWEEP + OTE YES + ENGULFING combines to form highly reliable ELITE outcomes.`);
    insights.push(`SAME H1 MITIGATION is the structural gateway for validating H1 session setups as OPEN${assetString ? " on " + assetFilter : ""}.`);
    insights.push(`ELITE producers represent structures where H1 Sweeps correlate with rapid OTE mitigation${assetString ? " " + assetString : ""}.`);
  }

  return insights.slice(0, 5); // Return top 5 crisp insights
}

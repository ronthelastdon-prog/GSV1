export type H1Sweep = "YES" | "NO";
export type SweepQuality = "LOW" | "MEDIUM" | "HIGH" | "ELITE";
export type OteRetrace = "YES" | "NO";
export type ReactionType = "ENGULFING" | "DISPLACEMENT" | "NONE";
export type SameH1Reaction = "YES" | "NO";
export type SameH1Mitigation = "YES" | "NO";
export type EntryStatus = "OPEN" | "CLOSED";
export type EntryOutcome = "ELITE" | "HIGH" | "MEDIUM" | "LOW" | "VOID" | "PENDING";

export interface Entry {
  id: string;
  timestamp: number;
  session_day: string;
  h1_sweep: H1Sweep;
  sweep_quality: SweepQuality;
  ote: OteRetrace;
  reaction_type: ReactionType;
  same_h1_reaction: SameH1Reaction;
  same_h1_mitigation: SameH1Mitigation;
  notes: string;
  status: EntryStatus;
  outcome: EntryOutcome;
  resolved_timestamp: number | null;
  asset?: string;
}

export interface CombinationStats {
  sweep_quality: SweepQuality;
  ote: OteRetrace;
  reaction_type: ReactionType;
  same_h1_reaction: SameH1Reaction;
  same_h1_mitigation: SameH1Mitigation;
  
  occurrences: number;
  elite_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  void_count: number;

  elite_pct: number;
  high_pct: number;
  medium_pct: number;
  low_pct: number;
  void_pct: number;
  
  // Custom combined score/performance metric for ordering
  performance_score: number;
}

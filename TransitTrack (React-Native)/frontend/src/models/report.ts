export type IssueType = "DELAY" | "OVERCROWDING" | "MISSED_STOP" | "OTHER";
export type ReportStatus = "OPEN" | "IN_REVIEW" | "RESOLVED";

export interface Report {
  id: number;
  routeId: number;
  routeNumber: string;
  routeColor: string;
  routeName: string;
  stopId: number;
  stopName: string;
  issueType: IssueType;
  description: string;
  delayMinutes: number | null;
  status: ReportStatus;
  nextStatuses: ReportStatus[];
  current: boolean;
  stillTrueVotes: number;
  noLongerVotes: number;
  createdAt: string;
  updatedAt: string;
}

export interface HistoryItem {
  oldStatus: ReportStatus | null;
  newStatus: ReportStatus;
  note: string | null;
  changedAt: string;
}

export interface ReportDetails {
  report: Report;
  history: HistoryItem[];
}

export interface NewReport {
  routeId: number;
  stopId: number;
  issueType: IssueType;
  description: string;
  delayMinutes: number | null;
  /** Random id, so sending the same report twice stores it once. */
  clientKey: string;
}

export const DESCRIPTION_MAX = 500;

export const issueText: Record<IssueType, { label: string; hint: string; draft: string }> = {
  DELAY: { label: "Running late", hint: "Later than planned, or not here yet", draft: "The bus is running late." },
  OVERCROWDING: { label: "Too full", hint: "No room to get on or stand safely", draft: "The bus is too full to get on." },
  MISSED_STOP: { label: "Did not stop", hint: "It drove past people waiting", draft: "The bus drove past without stopping." },
  OTHER: { label: "Something else", hint: "Tell us what happened", draft: "" },
};

export const statusText: Record<ReportStatus, string> = {
  OPEN: "Open",
  IN_REVIEW: "In review",
  RESOLVED: "Resolved",
};

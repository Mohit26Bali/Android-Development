import type { NewReport, Report, ReportDetails, ReportStatus } from "../models/report";
import { request } from "./api";

export const getReports = (status: ReportStatus | null) =>
  request<Report[]>("GET", status ? `/reports?status=${status}` : "/reports");
export const getReport = (id: number) => request<ReportDetails>("GET", `/reports/${id}`);
export const createReport = (report: NewReport) =>
  request<{ message: string; report: Report }>("POST", "/reports", report, { auth: "optional" });
export const voteOnReport = (id: number, stillTrue: boolean, deviceKey: string) =>
  request<Report>("POST", `/reports/${id}/votes`, { stillTrue, deviceKey });
export const updateReportStatus = (id: number, status: ReportStatus, note: string) =>
  request<ReportDetails>("PATCH", `/reports/${id}/status`, { status, note }, { auth: "required" });

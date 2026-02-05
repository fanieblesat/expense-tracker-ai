import { Category } from "./expense";

export type ExportFormat = "csv" | "json" | "xlsx" | "pdf";

export type CloudServiceId =
  | "google-sheets"
  | "dropbox"
  | "onedrive"
  | "notion"
  | "airtable"
  | "icloud";

export type ExportDestination =
  | "download"
  | "email"
  | "cloud"
  | "share-link";

export type ScheduleFrequency = "daily" | "weekly" | "monthly";

export type TemplateId =
  | "tax-report"
  | "monthly-summary"
  | "category-analysis"
  | "full-export"
  | "receipt-log"
  | "budget-review";

export interface CloudService {
  id: CloudServiceId;
  name: string;
  icon: string;
  color: string;
  connected: boolean;
  lastSync: string | null;
  autoSync: boolean;
  syncFolder: string;
}

export interface ExportTemplate {
  id: TemplateId;
  name: string;
  description: string;
  icon: string;
  format: ExportFormat;
  color: string;
  categories: Category[] | "all";
  dateRange: "all" | "this-month" | "last-month" | "this-year" | "last-90-days";
  includeCharts: boolean;
  groupBy: "none" | "category" | "month";
}

export interface ExportRecord {
  id: string;
  timestamp: string;
  destination: ExportDestination;
  destinationDetail: string;
  format: ExportFormat;
  recordCount: number;
  totalAmount: number;
  templateId: TemplateId | null;
  status: "completed" | "failed" | "pending" | "syncing";
  fileSize: string;
}

export interface ShareLink {
  id: string;
  url: string;
  createdAt: string;
  expiresAt: string;
  accessCount: number;
  isPasswordProtected: boolean;
  isActive: boolean;
  format: ExportFormat;
  recordCount: number;
}

export interface BackupSchedule {
  id: string;
  enabled: boolean;
  frequency: ScheduleFrequency;
  dayOfWeek: number; // 0-6 for weekly
  dayOfMonth: number; // 1-28 for monthly
  time: string; // HH:MM
  destination: CloudServiceId | "email";
  format: ExportFormat;
  lastRun: string | null;
  nextRun: string;
}

export interface EmailExportConfig {
  recipients: string[];
  subject: string;
  message: string;
  format: ExportFormat;
  includeInBody: boolean;
}

export type HubTab =
  | "templates"
  | "cloud"
  | "email"
  | "share"
  | "schedule"
  | "history";

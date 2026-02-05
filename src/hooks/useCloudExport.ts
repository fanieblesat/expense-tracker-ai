"use client";

import { useState, useEffect, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import { Expense } from "@/types/expense";
import {
  CloudService,
  CloudServiceId,
  ExportRecord,
  ExportTemplate,
  TemplateId,
  ShareLink,
  BackupSchedule,
  ExportFormat,
  ScheduleFrequency,
  EmailExportConfig,
} from "@/types/cloud-export";

const HISTORY_KEY = "expense-tracker-export-history";
const SERVICES_KEY = "expense-tracker-cloud-services";
const SHARES_KEY = "expense-tracker-shares";
const SCHEDULES_KEY = "expense-tracker-schedules";

// --- Default Cloud Services ---
const DEFAULT_SERVICES: CloudService[] = [
  {
    id: "google-sheets",
    name: "Google Sheets",
    icon: "sheets",
    color: "#34A853",
    connected: false,
    lastSync: null,
    autoSync: false,
    syncFolder: "/Expense Tracker",
  },
  {
    id: "dropbox",
    name: "Dropbox",
    icon: "dropbox",
    color: "#0061FF",
    connected: false,
    lastSync: null,
    autoSync: false,
    syncFolder: "/Apps/ExpenseTracker",
  },
  {
    id: "onedrive",
    name: "OneDrive",
    icon: "onedrive",
    color: "#0078D4",
    connected: false,
    lastSync: null,
    autoSync: false,
    syncFolder: "/Documents/Expenses",
  },
  {
    id: "notion",
    name: "Notion",
    icon: "notion",
    color: "#000000",
    connected: false,
    lastSync: null,
    autoSync: false,
    syncFolder: "Expense Database",
  },
  {
    id: "airtable",
    name: "Airtable",
    icon: "airtable",
    color: "#18BFFF",
    connected: false,
    lastSync: null,
    autoSync: false,
    syncFolder: "Expense Base",
  },
  {
    id: "icloud",
    name: "iCloud Drive",
    icon: "icloud",
    color: "#3693F3",
    connected: false,
    lastSync: null,
    autoSync: false,
    syncFolder: "/Expense Tracker",
  },
];

// --- Export Templates ---
export const EXPORT_TEMPLATES: ExportTemplate[] = [
  {
    id: "tax-report",
    name: "Tax Report",
    description: "IRS-ready expense report grouped by category with totals",
    icon: "tax",
    format: "pdf",
    color: "#ef4444",
    categories: "all",
    dateRange: "this-year",
    includeCharts: false,
    groupBy: "category",
  },
  {
    id: "monthly-summary",
    name: "Monthly Summary",
    description: "Overview of this month's spending with trends",
    icon: "calendar",
    format: "pdf",
    color: "#6366f1",
    categories: "all",
    dateRange: "this-month",
    includeCharts: true,
    groupBy: "category",
  },
  {
    id: "category-analysis",
    name: "Category Analysis",
    description: "Deep dive into spending patterns by category",
    icon: "chart",
    format: "xlsx",
    color: "#8b5cf6",
    categories: "all",
    dateRange: "last-90-days",
    includeCharts: true,
    groupBy: "category",
  },
  {
    id: "full-export",
    name: "Full Data Export",
    description: "Complete expense data for backup or migration",
    icon: "database",
    format: "json",
    color: "#059669",
    categories: "all",
    dateRange: "all",
    includeCharts: false,
    groupBy: "none",
  },
  {
    id: "receipt-log",
    name: "Receipt Log",
    description: "Chronological list perfect for expense reimbursement",
    icon: "receipt",
    format: "csv",
    color: "#f59e0b",
    categories: "all",
    dateRange: "this-month",
    includeCharts: false,
    groupBy: "none",
  },
  {
    id: "budget-review",
    name: "Budget Review",
    description: "Month-over-month comparison for budget planning",
    icon: "trending",
    format: "xlsx",
    color: "#0ea5e9",
    categories: "all",
    dateRange: "last-90-days",
    includeCharts: true,
    groupBy: "month",
  },
];

// --- Helpers ---
function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getNextRunDate(
  frequency: ScheduleFrequency,
  time: string,
  dayOfWeek: number,
  dayOfMonth: number
): string {
  const now = new Date();
  const [hours, minutes] = time.split(":").map(Number);
  const next = new Date(now);
  next.setHours(hours, minutes, 0, 0);

  if (frequency === "daily") {
    if (next <= now) next.setDate(next.getDate() + 1);
  } else if (frequency === "weekly") {
    next.setDate(next.getDate() + ((dayOfWeek - next.getDay() + 7) % 7 || 7));
  } else {
    next.setMonth(next.getMonth() + 1);
    next.setDate(Math.min(dayOfMonth, 28));
  }
  return next.toISOString();
}

function generateFileSize(recordCount: number, format: ExportFormat): string {
  const base = recordCount * (format === "json" ? 120 : format === "csv" ? 45 : 85);
  if (base < 1024) return `${base} B`;
  if (base < 1024 * 1024) return `${(base / 1024).toFixed(1)} KB`;
  return `${(base / (1024 * 1024)).toFixed(1)} MB`;
}

// --- Main Hook ---
export function useCloudExport(expenses: Expense[]) {
  const [history, setHistory] = useState<ExportRecord[]>([]);
  const [services, setServices] = useState<CloudService[]>(DEFAULT_SERVICES);
  const [shares, setShares] = useState<ShareLink[]>([]);
  const [schedules, setSchedules] = useState<BackupSchedule[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load from localStorage
  useEffect(() => {
    setHistory(loadFromStorage(HISTORY_KEY, []));
    setServices(loadFromStorage(SERVICES_KEY, DEFAULT_SERVICES));
    setShares(loadFromStorage(SHARES_KEY, []));
    setSchedules(loadFromStorage(SCHEDULES_KEY, []));
    setLoaded(true);
  }, []);

  // Save on changes
  useEffect(() => {
    if (loaded) localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [history, loaded]);
  useEffect(() => {
    if (loaded) localStorage.setItem(SERVICES_KEY, JSON.stringify(services));
  }, [services, loaded]);
  useEffect(() => {
    if (loaded) localStorage.setItem(SHARES_KEY, JSON.stringify(shares));
  }, [shares, loaded]);
  useEffect(() => {
    if (loaded) localStorage.setItem(SCHEDULES_KEY, JSON.stringify(schedules));
  }, [schedules, loaded]);

  // --- Cloud Services ---
  const toggleServiceConnection = useCallback((serviceId: CloudServiceId) => {
    setServices((prev) =>
      prev.map((s) =>
        s.id === serviceId
          ? { ...s, connected: !s.connected, lastSync: !s.connected ? new Date().toISOString() : s.lastSync }
          : s
      )
    );
  }, []);

  const toggleAutoSync = useCallback((serviceId: CloudServiceId) => {
    setServices((prev) =>
      prev.map((s) =>
        s.id === serviceId ? { ...s, autoSync: !s.autoSync } : s
      )
    );
  }, []);

  const syncToService = useCallback(
    (serviceId: CloudServiceId): Promise<ExportRecord> => {
      return new Promise((resolve) => {
        const service = services.find((s) => s.id === serviceId);
        const record: ExportRecord = {
          id: uuidv4(),
          timestamp: new Date().toISOString(),
          destination: "cloud",
          destinationDetail: service?.name || serviceId,
          format: serviceId === "google-sheets" || serviceId === "airtable" ? "xlsx" : "csv",
          recordCount: expenses.length,
          totalAmount: expenses.reduce((s, e) => s + e.amount, 0),
          templateId: null,
          status: "syncing",
          fileSize: generateFileSize(expenses.length, "csv"),
        };

        setHistory((prev) => [record, ...prev]);

        // Simulate sync
        setTimeout(() => {
          const completed = { ...record, status: "completed" as const };
          setHistory((prev) =>
            prev.map((r) => (r.id === record.id ? completed : r))
          );
          setServices((prev) =>
            prev.map((s) =>
              s.id === serviceId ? { ...s, lastSync: new Date().toISOString() } : s
            )
          );
          resolve(completed);
        }, 1800);
      });
    },
    [expenses, services]
  );

  // --- Template Export ---
  const exportWithTemplate = useCallback(
    (templateId: TemplateId): Promise<ExportRecord> => {
      const template = EXPORT_TEMPLATES.find((t) => t.id === templateId);
      if (!template) return Promise.reject(new Error("Template not found"));

      const now = new Date();
      let filtered = [...expenses];

      // Apply date range filter
      if (template.dateRange === "this-month") {
        const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
        filtered = filtered.filter((e) => e.date >= start);
      } else if (template.dateRange === "last-month") {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split("T")[0];
        const end = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split("T")[0];
        filtered = filtered.filter((e) => e.date >= start && e.date <= end);
      } else if (template.dateRange === "this-year") {
        const start = `${now.getFullYear()}-01-01`;
        filtered = filtered.filter((e) => e.date >= start);
      } else if (template.dateRange === "last-90-days") {
        const d = new Date();
        d.setDate(d.getDate() - 90);
        const start = d.toISOString().split("T")[0];
        filtered = filtered.filter((e) => e.date >= start);
      }

      return new Promise((resolve) => {
        const record: ExportRecord = {
          id: uuidv4(),
          timestamp: new Date().toISOString(),
          destination: "download",
          destinationDetail: template.name,
          format: template.format,
          recordCount: filtered.length,
          totalAmount: filtered.reduce((s, e) => s + e.amount, 0),
          templateId: templateId,
          status: "pending",
          fileSize: generateFileSize(filtered.length, template.format),
        };

        setHistory((prev) => [record, ...prev]);

        // Simulate processing
        setTimeout(() => {
          // Actually trigger download for CSV and JSON
          if (template.format === "csv") {
            downloadCSV(filtered, template.name);
          } else if (template.format === "json") {
            downloadJSON(filtered, template.name);
          }

          const completed = { ...record, status: "completed" as const };
          setHistory((prev) =>
            prev.map((r) => (r.id === record.id ? completed : r))
          );
          resolve(completed);
        }, 1200);
      });
    },
    [expenses]
  );

  // --- Email Export ---
  const sendEmailExport = useCallback(
    (config: EmailExportConfig): Promise<ExportRecord> => {
      return new Promise((resolve) => {
        const record: ExportRecord = {
          id: uuidv4(),
          timestamp: new Date().toISOString(),
          destination: "email",
          destinationDetail: config.recipients.join(", "),
          format: config.format,
          recordCount: expenses.length,
          totalAmount: expenses.reduce((s, e) => s + e.amount, 0),
          templateId: null,
          status: "pending",
          fileSize: generateFileSize(expenses.length, config.format),
        };

        setHistory((prev) => [record, ...prev]);

        setTimeout(() => {
          const completed = { ...record, status: "completed" as const };
          setHistory((prev) =>
            prev.map((r) => (r.id === record.id ? completed : r))
          );
          resolve(completed);
        }, 2000);
      });
    },
    [expenses]
  );

  // --- Share Links ---
  const createShareLink = useCallback(
    (
      format: ExportFormat,
      expiresInHours: number,
      isPasswordProtected: boolean
    ): ShareLink => {
      const link: ShareLink = {
        id: uuidv4(),
        url: `https://app.expensetracker.io/share/${uuidv4().slice(0, 8)}`,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(
          Date.now() + expiresInHours * 60 * 60 * 1000
        ).toISOString(),
        accessCount: 0,
        isPasswordProtected,
        isActive: true,
        format,
        recordCount: expenses.length,
      };

      setShares((prev) => [link, ...prev]);

      // Add to history
      const record: ExportRecord = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        destination: "share-link",
        destinationDetail: link.url,
        format,
        recordCount: expenses.length,
        totalAmount: expenses.reduce((s, e) => s + e.amount, 0),
        templateId: null,
        status: "completed",
        fileSize: generateFileSize(expenses.length, format),
      };
      setHistory((prev) => [record, ...prev]);

      return link;
    },
    [expenses]
  );

  const revokeShareLink = useCallback((linkId: string) => {
    setShares((prev) =>
      prev.map((s) => (s.id === linkId ? { ...s, isActive: false } : s))
    );
  }, []);

  // --- Backup Schedules ---
  const createSchedule = useCallback(
    (
      frequency: ScheduleFrequency,
      time: string,
      destination: CloudServiceId | "email",
      format: ExportFormat,
      dayOfWeek: number,
      dayOfMonth: number
    ): BackupSchedule => {
      const schedule: BackupSchedule = {
        id: uuidv4(),
        enabled: true,
        frequency,
        dayOfWeek,
        dayOfMonth,
        time,
        destination,
        format,
        lastRun: null,
        nextRun: getNextRunDate(frequency, time, dayOfWeek, dayOfMonth),
      };
      setSchedules((prev) => [...prev, schedule]);
      return schedule;
    },
    []
  );

  const toggleSchedule = useCallback((scheduleId: string) => {
    setSchedules((prev) =>
      prev.map((s) =>
        s.id === scheduleId ? { ...s, enabled: !s.enabled } : s
      )
    );
  }, []);

  const deleteSchedule = useCallback((scheduleId: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== scheduleId));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return {
    history,
    services,
    shares,
    schedules,
    loaded,
    toggleServiceConnection,
    toggleAutoSync,
    syncToService,
    exportWithTemplate,
    sendEmailExport,
    createShareLink,
    revokeShareLink,
    createSchedule,
    toggleSchedule,
    deleteSchedule,
    clearHistory,
  };
}

// --- Download Helpers ---
function downloadCSV(expenses: Expense[], templateName: string) {
  const header = "Date,Category,Description,Amount\n";
  const rows = expenses
    .map(
      (e) =>
        `${e.date},${e.category},"${e.description.replace(/"/g, '""')}",${e.amount.toFixed(2)}`
    )
    .join("\n");
  const blob = new Blob([header + rows], { type: "text/csv" });
  triggerDownload(blob, `${templateName.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.csv`);
}

function downloadJSON(expenses: Expense[], templateName: string) {
  const data = expenses.map((e) => ({
    date: e.date,
    category: e.category,
    description: e.description,
    amount: e.amount,
  }));
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  triggerDownload(blob, `${templateName.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.json`);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

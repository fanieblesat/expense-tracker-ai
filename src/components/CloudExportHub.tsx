"use client";

import { useState, useCallback, useEffect } from "react";
import { Expense } from "@/types/expense";
import { formatCurrency } from "@/lib/utils";
import {
  HubTab,
  ExportFormat,
  CloudService,
  CloudServiceId,
  ExportRecord,
  ShareLink,
  BackupSchedule,
  ScheduleFrequency,
  EmailExportConfig,
  TemplateId,
} from "@/types/cloud-export";
import { EXPORT_TEMPLATES } from "@/hooks/useCloudExport";

interface CloudExportHubProps {
  open: boolean;
  onClose: () => void;
  expenses: Expense[];
  // Cloud export hook values
  history: ExportRecord[];
  services: CloudService[];
  shares: ShareLink[];
  schedules: BackupSchedule[];
  toggleServiceConnection: (id: CloudServiceId) => void;
  toggleAutoSync: (id: CloudServiceId) => void;
  syncToService: (id: CloudServiceId) => Promise<ExportRecord>;
  exportWithTemplate: (id: TemplateId) => Promise<ExportRecord>;
  sendEmailExport: (config: EmailExportConfig) => Promise<ExportRecord>;
  createShareLink: (
    format: ExportFormat,
    expiresInHours: number,
    isPasswordProtected: boolean
  ) => ShareLink;
  revokeShareLink: (id: string) => void;
  createSchedule: (
    frequency: ScheduleFrequency,
    time: string,
    destination: CloudServiceId | "email",
    format: ExportFormat,
    dayOfWeek: number,
    dayOfMonth: number
  ) => BackupSchedule;
  toggleSchedule: (id: string) => void;
  deleteSchedule: (id: string) => void;
  clearHistory: () => void;
}

// ============================================================
// ICONS - SVG paths for all icons used in the hub
// ============================================================
const ICONS: Record<string, string> = {
  templates:
    "M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm0 8a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zm12 0a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z",
  cloud:
    "M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z",
  email:
    "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  share:
    "M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z",
  schedule:
    "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  history:
    "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
  close: "M6 18L18 6M6 6l12 12",
  check: "M5 13l4 4L19 7",
  download:
    "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4",
  link: "M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1",
  copy: "M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z",
  trash:
    "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
  plus: "M12 4v16m8-8H4",
  sync: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
  zap: "M13 10V3L4 14h7v7l9-11h-7z",
  shield:
    "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  globe:
    "M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9",
  qr: "M4 4h4v4H4V4zm12 0h4v4h-4V4zM4 16h4v4H4v-4zm14 2h2v2h-2v-2zm-2-2h2v2h-2v-2zm-2 2h2v2h-2v-2zm4-4h2v2h-2v-2zm-4 0h2v2h-2v-2zm-6-2h2v2H8v-2zm2-2h2v2h-2v-2zm2 2h2v2h-2v-2z",
  arrowRight: "M14 5l7 7m0 0l-7 7m7-7H3",
};

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={ICONS[name] || ICONS.templates}
      />
    </svg>
  );
}

// ============================================================
// SERVICE LOGOS - Colored brand icons
// ============================================================
function ServiceLogo({
  serviceId,
  size = 32,
}: {
  serviceId: CloudServiceId;
  size?: number;
}) {
  const logos: Record<CloudServiceId, { bg: string; letter: string; color: string }> = {
    "google-sheets": { bg: "#34A853", letter: "G", color: "#fff" },
    dropbox: { bg: "#0061FF", letter: "D", color: "#fff" },
    onedrive: { bg: "#0078D4", letter: "O", color: "#fff" },
    notion: { bg: "#000000", letter: "N", color: "#fff" },
    airtable: { bg: "#18BFFF", letter: "A", color: "#fff" },
    icloud: { bg: "#3693F3", letter: "i", color: "#fff" },
  };
  const logo = logos[serviceId];
  return (
    <div
      className="flex items-center justify-center rounded-lg font-bold"
      style={{
        width: size,
        height: size,
        backgroundColor: logo.bg,
        color: logo.color,
        fontSize: size * 0.45,
      }}
    >
      {logo.letter}
    </div>
  );
}

// ============================================================
// TAB CONFIG
// ============================================================
const TAB_CONFIG: { key: HubTab; label: string; icon: string }[] = [
  { key: "templates", label: "Quick Export", icon: "zap" },
  { key: "cloud", label: "Cloud Services", icon: "cloud" },
  { key: "email", label: "Email", icon: "email" },
  { key: "share", label: "Share", icon: "share" },
  { key: "schedule", label: "Backup", icon: "schedule" },
  { key: "history", label: "History", icon: "history" },
];

// ============================================================
// FORMAT BADGE
// ============================================================
function FormatBadge({ format }: { format: ExportFormat }) {
  const colors: Record<ExportFormat, string> = {
    csv: "bg-green-100 text-green-700",
    json: "bg-blue-100 text-blue-700",
    xlsx: "bg-purple-100 text-purple-700",
    pdf: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${colors[format]}`}
    >
      {format}
    </span>
  );
}

// ============================================================
// STATUS BADGE
// ============================================================
function StatusBadge({ status }: { status: ExportRecord["status"] }) {
  const styles: Record<ExportRecord["status"], string> = {
    completed: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
    pending: "bg-yellow-100 text-yellow-700",
    syncing: "bg-blue-100 text-blue-700",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {status === "syncing" && (
        <span className="h-2 w-2 animate-spin rounded-full border border-blue-600 border-t-transparent" />
      )}
      {status === "pending" && (
        <span className="h-2 w-2 animate-pulse rounded-full bg-yellow-500" />
      )}
      {status}
    </span>
  );
}

// ============================================================
// TEMPLATE ICON
// ============================================================
function TemplateIcon({ icon, color }: { icon: string; color: string }) {
  const iconPaths: Record<string, string> = {
    tax: "M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z",
    calendar:
      "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
    chart:
      "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
    database:
      "M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4",
    receipt:
      "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
    trending:
      "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
  };
  return (
    <div
      className="flex h-10 w-10 items-center justify-center rounded-xl"
      style={{ backgroundColor: color + "15" }}
    >
      <svg
        className="h-5 w-5"
        fill="none"
        stroke={color}
        viewBox="0 0 24 24"
        strokeWidth={1.5}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d={iconPaths[icon] || iconPaths.database}
        />
      </svg>
    </div>
  );
}

// ============================================================
// QR CODE (decorative SVG mockup)
// ============================================================
function QRCode({ value }: { value: string }) {
  // Generate a deterministic pattern from the value string
  const hash = value.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const grid = 9;
  const cells: boolean[][] = [];
  for (let r = 0; r < grid; r++) {
    cells[r] = [];
    for (let c = 0; c < grid; c++) {
      // Corner patterns (finder patterns)
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c >= grid - 3) || (r >= grid - 3 && c < 3);
      if (isCorner) {
        const cr = r < 3 ? r : r - (grid - 3);
        const cc = c < 3 ? c : c - (grid - 3);
        cells[r][c] = cr === 0 || cr === 2 || cc === 0 || cc === 2 || (cr === 1 && cc === 1);
      } else {
        cells[r][c] = ((hash * (r * grid + c + 1) * 7) % 11) > 4;
      }
    }
  }

  const cellSize = 6;
  const padding = 2;
  const totalSize = grid * cellSize + padding * 2;

  return (
    <svg
      width={totalSize * 2}
      height={totalSize * 2}
      viewBox={`0 0 ${totalSize} ${totalSize}`}
      className="rounded-lg"
    >
      <rect width={totalSize} height={totalSize} fill="white" />
      {cells.map((row, r) =>
        row.map(
          (cell, c) =>
            cell && (
              <rect
                key={`${r}-${c}`}
                x={padding + c * cellSize}
                y={padding + r * cellSize}
                width={cellSize}
                height={cellSize}
                fill="#1e1b4b"
                rx={0.5}
              />
            )
        )
      )}
    </svg>
  );
}

// ============================================================
// TIME AGO HELPER
// ============================================================
function timeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString();
}

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function CloudExportHub({
  open,
  onClose,
  expenses,
  history,
  services,
  shares,
  schedules,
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
}: CloudExportHubProps) {
  const [activeTab, setActiveTab] = useState<HubTab>("templates");
  const [syncing, setSyncing] = useState<string | null>(null);
  const [exportingTemplate, setExportingTemplate] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  // Email state
  const [emailTo, setEmailTo] = useState("");
  const [emailRecipients, setEmailRecipients] = useState<string[]>([]);
  const [emailSubject, setEmailSubject] = useState(
    `Expense Report - ${new Date().toLocaleDateString()}`
  );
  const [emailMessage, setEmailMessage] = useState(
    "Hi,\n\nPlease find attached my expense report.\n\nBest regards"
  );
  const [emailFormat, setEmailFormat] = useState<ExportFormat>("csv");
  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Share state
  const [shareFormat, setShareFormat] = useState<ExportFormat>("csv");
  const [shareExpiry, setShareExpiry] = useState(24);
  const [sharePassword, setSharePassword] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  // Schedule state
  const [schedFrequency, setSchedFrequency] = useState<ScheduleFrequency>("weekly");
  const [schedTime, setSchedTime] = useState("09:00");
  const [schedDest, setSchedDest] = useState<CloudServiceId | "email">("email");
  const [schedFormat, setSchedFormat] = useState<ExportFormat>("csv");
  const [schedDay, setSchedDay] = useState(1);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }

  const handleSync = useCallback(
    async (serviceId: CloudServiceId) => {
      setSyncing(serviceId);
      await syncToService(serviceId);
      setSyncing(null);
      showToast(`Synced to ${services.find((s) => s.id === serviceId)?.name}`);
    },
    [syncToService, services]
  );

  const handleTemplateExport = useCallback(
    async (templateId: TemplateId) => {
      setExportingTemplate(templateId);
      await exportWithTemplate(templateId);
      setExportingTemplate(null);
      showToast("Export completed!");
    },
    [exportWithTemplate]
  );

  const handleAddEmail = useCallback(() => {
    const email = emailTo.trim();
    if (email && email.includes("@") && !emailRecipients.includes(email)) {
      setEmailRecipients((prev) => [...prev, email]);
      setEmailTo("");
    }
  }, [emailTo, emailRecipients]);

  const handleRemoveEmail = useCallback((email: string) => {
    setEmailRecipients((prev) => prev.filter((e) => e !== email));
  }, []);

  const handleSendEmail = useCallback(async () => {
    if (emailRecipients.length === 0) return;
    setEmailSending(true);
    await sendEmailExport({
      recipients: emailRecipients,
      subject: emailSubject,
      message: emailMessage,
      format: emailFormat,
      includeInBody: false,
    });
    setEmailSending(false);
    setEmailSent(true);
    setTimeout(() => setEmailSent(false), 3000);
    showToast("Email sent successfully!");
  }, [emailRecipients, emailSubject, emailMessage, emailFormat, sendEmailExport]);

  const handleCreateShareLink = useCallback(() => {
    const link = createShareLink(shareFormat, shareExpiry, sharePassword);
    showToast("Share link created!");
    return link;
  }, [createShareLink, shareFormat, shareExpiry, sharePassword]);

  const handleCopyLink = useCallback((url: string, id: string) => {
    navigator.clipboard?.writeText(url);
    setCopiedLinkId(id);
    setTimeout(() => setCopiedLinkId(null), 2000);
  }, []);

  const handleCreateSchedule = useCallback(() => {
    createSchedule(
      schedFrequency,
      schedTime,
      schedDest,
      schedFormat,
      schedDay,
      schedDay
    );
    showToast("Backup schedule created!");
  }, [createSchedule, schedFrequency, schedTime, schedDest, schedFormat, schedDay]);

  // Reset email state when panel closes
  useEffect(() => {
    if (!open) {
      setEmailSent(false);
      setEmailSending(false);
    }
  }, [open]);

  if (!open) return null;

  const connectedCount = services.filter((s) => s.connected).length;
  const activeShares = shares.filter((s) => s.isActive).length;
  const activeSchedules = schedules.filter((s) => s.enabled).length;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Slide-over Panel */}
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="relative overflow-hidden border-b border-gray-100 px-6 py-5">
          {/* Gradient accent */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Export Hub
              </h2>
              <p className="mt-0.5 text-sm text-gray-500">
                {expenses.length} records &middot;{" "}
                {formatCurrency(
                  expenses.reduce((s, e) => s + e.amount, 0)
                )}{" "}
                total
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Status pills */}
              <div className="hidden items-center gap-2 sm:flex">
                {connectedCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    {connectedCount} connected
                  </span>
                )}
                {activeSchedules > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                    {activeSchedules} backup{activeSchedules !== 1 ? "s" : ""} active
                  </span>
                )}
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
              >
                <Icon name="close" className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <nav className="mt-4 flex gap-1 overflow-x-auto scrollbar-none">
            {TAB_CONFIG.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  activeTab === t.key
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                }`}
              >
                <Icon name={t.icon} className="h-4 w-4" />
                {t.label}
                {t.key === "history" && history.length > 0 && (
                  <span className="ml-0.5 rounded-full bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                    {history.length}
                  </span>
                )}
                {t.key === "share" && activeShares > 0 && (
                  <span className="ml-0.5 rounded-full bg-indigo-200 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                    {activeShares}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* ====== TEMPLATES TAB ====== */}
          {activeTab === "templates" && (
            <div>
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-900">
                  Export Templates
                </h3>
                <p className="text-xs text-gray-500">
                  One-click export with pre-configured settings
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {EXPORT_TEMPLATES.map((template) => {
                  const isExporting = exportingTemplate === template.id;
                  return (
                    <button
                      key={template.id}
                      onClick={() => handleTemplateExport(template.id)}
                      disabled={isExporting || expenses.length === 0}
                      className="group relative flex items-start gap-3 rounded-xl border border-gray-100 bg-white p-4 text-left transition hover:border-gray-200 hover:shadow-md disabled:opacity-50"
                    >
                      <TemplateIcon icon={template.icon} color={template.color} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">
                            {template.name}
                          </span>
                          <FormatBadge format={template.format} />
                        </div>
                        <p className="mt-0.5 text-xs text-gray-500 line-clamp-2">
                          {template.description}
                        </p>
                        <div className="mt-2 flex items-center gap-2 text-[10px] text-gray-400">
                          <span className="capitalize">
                            {template.dateRange.replace(/-/g, " ")}
                          </span>
                          {template.includeCharts && (
                            <>
                              <span>&middot;</span>
                              <span>Charts included</span>
                            </>
                          )}
                          {template.groupBy !== "none" && (
                            <>
                              <span>&middot;</span>
                              <span>
                                Grouped by {template.groupBy}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      {isExporting ? (
                        <span className="absolute right-3 top-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                      ) : (
                        <Icon
                          name="arrowRight"
                          className="absolute right-3 top-4 h-4 w-4 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-gray-500"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quick Stats Card */}
              <div className="mt-6 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 p-5 text-white">
                <div className="flex items-center gap-2">
                  <Icon name="zap" className="h-5 w-5 text-indigo-200" />
                  <h4 className="text-sm font-semibold">Export Summary</h4>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-2xl font-bold">{expenses.length}</p>
                    <p className="text-xs text-indigo-200">Records</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {formatCurrency(
                        expenses.reduce((s, e) => s + e.amount, 0)
                      )}
                    </p>
                    <p className="text-xs text-indigo-200">Total Value</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{history.length}</p>
                    <p className="text-xs text-indigo-200">Exports Made</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ====== CLOUD SERVICES TAB ====== */}
          {activeTab === "cloud" && (
            <div>
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-900">
                  Cloud Integrations
                </h3>
                <p className="text-xs text-gray-500">
                  Connect your favorite services for seamless sync
                </p>
              </div>
              <div className="space-y-3">
                {services.map((service) => (
                  <div
                    key={service.id}
                    className="rounded-xl border border-gray-100 bg-white p-4 transition hover:border-gray-200 hover:shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <ServiceLogo serviceId={service.id} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">
                            {service.name}
                          </span>
                          {service.connected ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-700">
                              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                              Connected
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-50 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                              <span className="h-1.5 w-1.5 rounded-full bg-gray-300" />
                              Not connected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400">
                          {service.connected
                            ? `Last sync: ${service.lastSync ? timeAgo(service.lastSync) : "Never"} · ${service.syncFolder}`
                            : `Sync to ${service.syncFolder}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {service.connected && (
                          <>
                            {/* Auto-sync toggle */}
                            <button
                              onClick={() => toggleAutoSync(service.id)}
                              className={`relative h-5 w-9 rounded-full transition ${
                                service.autoSync
                                  ? "bg-indigo-600"
                                  : "bg-gray-200"
                              }`}
                              title={
                                service.autoSync
                                  ? "Auto-sync on"
                                  : "Auto-sync off"
                              }
                            >
                              <span
                                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
                                  service.autoSync
                                    ? "left-[18px]"
                                    : "left-0.5"
                                }`}
                              />
                            </button>
                            {/* Sync now button */}
                            <button
                              onClick={() => handleSync(service.id)}
                              disabled={syncing === service.id}
                              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                            >
                              {syncing === service.id ? (
                                <span className="flex items-center gap-1">
                                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                                  Syncing
                                </span>
                              ) : (
                                <span className="flex items-center gap-1">
                                  <Icon name="sync" className="h-3 w-3" />
                                  Sync
                                </span>
                              )}
                            </button>
                          </>
                        )}
                        <button
                          onClick={() =>
                            toggleServiceConnection(service.id)
                          }
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                            service.connected
                              ? "border border-red-200 text-red-600 hover:bg-red-50"
                              : "bg-indigo-600 text-white hover:bg-indigo-700"
                          }`}
                        >
                          {service.connected ? "Disconnect" : "Connect"}
                        </button>
                      </div>
                    </div>
                    {/* Sync progress bar (shown when syncing) */}
                    {syncing === service.id && (
                      <div className="mt-3">
                        <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                          <div className="h-full animate-pulse rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" style={{ width: "60%" }} />
                        </div>
                        <p className="mt-1 text-[10px] text-gray-400">
                          Syncing {expenses.length} records...
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Integration Tip */}
              <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                <div className="flex items-start gap-3">
                  <Icon name="zap" className="mt-0.5 h-4 w-4 text-indigo-500" />
                  <div>
                    <p className="text-xs font-medium text-indigo-900">
                      Pro Tip: Enable Auto-Sync
                    </p>
                    <p className="mt-0.5 text-xs text-indigo-600">
                      Turn on auto-sync for any connected service to keep your
                      data automatically backed up. Changes sync every 15
                      minutes.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ====== EMAIL TAB ====== */}
          {activeTab === "email" && (
            <div>
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-900">
                  Email Export
                </h3>
                <p className="text-xs text-gray-500">
                  Send expense data directly to any email address
                </p>
              </div>

              {emailSent ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                    <Icon name="check" className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-gray-900">
                    Email Sent Successfully!
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Sent to {emailRecipients.join(", ")}
                  </p>
                  <button
                    onClick={() => setEmailSent(false)}
                    className="mt-4 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Send another
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Recipients */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-700">
                      To
                    </label>
                    <div className="rounded-lg border border-gray-200 p-2">
                      <div className="flex flex-wrap gap-1.5">
                        {emailRecipients.map((email) => (
                          <span
                            key={email}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                          >
                            {email}
                            <button
                              onClick={() => handleRemoveEmail(email)}
                              className="ml-0.5 rounded-full p-0.5 hover:bg-indigo-100"
                            >
                              <Icon name="close" className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                        <input
                          type="email"
                          value={emailTo}
                          onChange={(e) => setEmailTo(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === ",") {
                              e.preventDefault();
                              handleAddEmail();
                            }
                          }}
                          onBlur={handleAddEmail}
                          placeholder={
                            emailRecipients.length === 0
                              ? "Enter email addresses..."
                              : "Add another..."
                          }
                          className="min-w-[120px] flex-1 border-none bg-transparent px-1 py-0.5 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Subject */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-700">
                      Subject
                    </label>
                    <input
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  {/* Message */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-700">
                      Message
                    </label>
                    <textarea
                      value={emailMessage}
                      onChange={(e) => setEmailMessage(e.target.value)}
                      rows={4}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  {/* Attachment Format */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-700">
                      Attachment Format
                    </label>
                    <div className="flex gap-2">
                      {(["csv", "json", "xlsx", "pdf"] as ExportFormat[]).map(
                        (fmt) => (
                          <button
                            key={fmt}
                            onClick={() => setEmailFormat(fmt)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium uppercase transition ${
                              emailFormat === fmt
                                ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                                : "border-gray-200 text-gray-500 hover:border-gray-300"
                            }`}
                          >
                            {fmt}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs font-medium text-gray-600">
                      Attachment Preview
                    </p>
                    <div className="mt-2 flex items-center gap-2 rounded-lg border border-gray-200 bg-white p-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded bg-indigo-100 text-xs font-bold uppercase text-indigo-600">
                        {emailFormat}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-gray-900">
                          expense-report-
                          {new Date().toISOString().split("T")[0]}.{emailFormat}
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {expenses.length} records &middot;{" "}
                          {formatCurrency(
                            expenses.reduce((s, e) => s + e.amount, 0)
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Send Button */}
                  <button
                    onClick={handleSendEmail}
                    disabled={
                      emailRecipients.length === 0 ||
                      emailSending ||
                      expenses.length === 0
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {emailSending ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Icon name="email" className="h-4 w-4" />
                        Send Export
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ====== SHARE TAB ====== */}
          {activeTab === "share" && (
            <div>
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-900">
                  Share & Collaborate
                </h3>
                <p className="text-xs text-gray-500">
                  Generate shareable links and QR codes
                </p>
              </div>

              {/* Create Share */}
              <div className="rounded-xl border border-gray-100 bg-white p-4">
                <h4 className="text-xs font-semibold text-gray-700">
                  New Share Link
                </h4>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-gray-500">
                      Format
                    </label>
                    <select
                      value={shareFormat}
                      onChange={(e) =>
                        setShareFormat(e.target.value as ExportFormat)
                      }
                      className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 outline-none focus:border-indigo-500"
                    >
                      <option value="csv">CSV</option>
                      <option value="json">JSON</option>
                      <option value="xlsx">Excel</option>
                      <option value="pdf">PDF</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-gray-500">
                      Expires In
                    </label>
                    <select
                      value={shareExpiry}
                      onChange={(e) =>
                        setShareExpiry(Number(e.target.value))
                      }
                      className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 outline-none focus:border-indigo-500"
                    >
                      <option value={1}>1 hour</option>
                      <option value={24}>24 hours</option>
                      <option value={168}>7 days</option>
                      <option value={720}>30 days</option>
                    </select>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-gray-600">
                    <button
                      onClick={() => setSharePassword(!sharePassword)}
                      className={`relative h-5 w-9 rounded-full transition ${
                        sharePassword ? "bg-indigo-600" : "bg-gray-200"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
                          sharePassword ? "left-[18px]" : "left-0.5"
                        }`}
                      />
                    </button>
                    <span className="flex items-center gap-1">
                      <Icon name="shield" className="h-3.5 w-3.5" />
                      Password protect
                    </span>
                  </label>
                  <button
                    onClick={handleCreateShareLink}
                    disabled={expenses.length === 0}
                    className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Icon name="link" className="h-3.5 w-3.5" />
                    Generate Link
                  </button>
                </div>
              </div>

              {/* Active Share Links */}
              {shares.length > 0 && (
                <div className="mt-5">
                  <h4 className="mb-3 text-xs font-semibold text-gray-700">
                    Active Links ({activeShares})
                  </h4>
                  <div className="space-y-2">
                    {shares.map((share) => (
                      <div
                        key={share.id}
                        className={`rounded-xl border p-3 transition ${
                          share.isActive
                            ? "border-gray-100 bg-white"
                            : "border-gray-50 bg-gray-50 opacity-60"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {/* QR Code */}
                          <div className="shrink-0 rounded-lg border border-gray-100 p-1">
                            <QRCode value={share.url} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <FormatBadge format={share.format} />
                              {share.isPasswordProtected && (
                                <Icon
                                  name="shield"
                                  className="h-3 w-3 text-indigo-500"
                                />
                              )}
                              {!share.isActive && (
                                <span className="text-[10px] font-medium text-red-500">
                                  Revoked
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate font-mono text-xs text-gray-600">
                              {share.url}
                            </p>
                            <div className="mt-1.5 flex items-center gap-3 text-[10px] text-gray-400">
                              <span>{share.recordCount} records</span>
                              <span>&middot;</span>
                              <span>
                                Created {timeAgo(share.createdAt)}
                              </span>
                              <span>&middot;</span>
                              <span>
                                Expires{" "}
                                {new Date(
                                  share.expiresAt
                                ).toLocaleDateString()}
                              </span>
                              <span>&middot;</span>
                              <span>{share.accessCount} views</span>
                            </div>
                            <div className="mt-2 flex gap-2">
                              <button
                                onClick={() =>
                                  handleCopyLink(share.url, share.id)
                                }
                                className="flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-[10px] font-medium text-gray-600 transition hover:bg-gray-50"
                              >
                                <Icon
                                  name={
                                    copiedLinkId === share.id
                                      ? "check"
                                      : "copy"
                                  }
                                  className="h-3 w-3"
                                />
                                {copiedLinkId === share.id
                                  ? "Copied!"
                                  : "Copy Link"}
                              </button>
                              {share.isActive && (
                                <button
                                  onClick={() => revokeShareLink(share.id)}
                                  className="flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-[10px] font-medium text-red-600 transition hover:bg-red-50"
                                >
                                  <Icon name="close" className="h-3 w-3" />
                                  Revoke
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {shares.length === 0 && (
                <div className="mt-8 text-center">
                  <Icon
                    name="globe"
                    className="mx-auto h-8 w-8 text-gray-300"
                  />
                  <p className="mt-2 text-xs text-gray-400">
                    No share links yet. Generate one above to share your data
                    with others.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ====== SCHEDULE TAB ====== */}
          {activeTab === "schedule" && (
            <div>
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-900">
                  Automatic Backups
                </h3>
                <p className="text-xs text-gray-500">
                  Schedule recurring exports to keep your data safe
                </p>
              </div>

              {/* Create Schedule */}
              <div className="rounded-xl border border-gray-100 bg-white p-4">
                <h4 className="text-xs font-semibold text-gray-700">
                  New Backup Schedule
                </h4>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-gray-500">
                      Frequency
                    </label>
                    <select
                      value={schedFrequency}
                      onChange={(e) =>
                        setSchedFrequency(
                          e.target.value as ScheduleFrequency
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 outline-none focus:border-indigo-500"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-gray-500">
                      Time
                    </label>
                    <input
                      type="time"
                      value={schedTime}
                      onChange={(e) => setSchedTime(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 outline-none focus:border-indigo-500"
                    />
                  </div>
                  {(schedFrequency === "weekly" ||
                    schedFrequency === "monthly") && (
                    <div>
                      <label className="mb-1 block text-[10px] font-medium text-gray-500">
                        {schedFrequency === "weekly"
                          ? "Day of Week"
                          : "Day of Month"}
                      </label>
                      {schedFrequency === "weekly" ? (
                        <select
                          value={schedDay}
                          onChange={(e) => setSchedDay(Number(e.target.value))}
                          className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 outline-none focus:border-indigo-500"
                        >
                          {[
                            "Sunday",
                            "Monday",
                            "Tuesday",
                            "Wednesday",
                            "Thursday",
                            "Friday",
                            "Saturday",
                          ].map((d, i) => (
                            <option key={d} value={i}>
                              {d}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          value={schedDay}
                          onChange={(e) => setSchedDay(Number(e.target.value))}
                          className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 outline-none focus:border-indigo-500"
                        >
                          {Array.from({ length: 28 }, (_, i) => i + 1).map(
                            (d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            )
                          )}
                        </select>
                      )}
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-gray-500">
                      Destination
                    </label>
                    <select
                      value={schedDest}
                      onChange={(e) =>
                        setSchedDest(
                          e.target.value as CloudServiceId | "email"
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 outline-none focus:border-indigo-500"
                    >
                      <option value="email">Email</option>
                      {services
                        .filter((s) => s.connected)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-gray-500">
                      Format
                    </label>
                    <select
                      value={schedFormat}
                      onChange={(e) =>
                        setSchedFormat(e.target.value as ExportFormat)
                      }
                      className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 outline-none focus:border-indigo-500"
                    >
                      <option value="csv">CSV</option>
                      <option value="json">JSON</option>
                      <option value="xlsx">Excel</option>
                      <option value="pdf">PDF</option>
                    </select>
                  </div>
                </div>
                <button
                  onClick={handleCreateSchedule}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700"
                >
                  <Icon name="plus" className="h-3.5 w-3.5" />
                  Create Schedule
                </button>
              </div>

              {/* Active Schedules */}
              {schedules.length > 0 && (
                <div className="mt-5">
                  <h4 className="mb-3 text-xs font-semibold text-gray-700">
                    Active Schedules ({activeSchedules})
                  </h4>
                  <div className="space-y-2">
                    {schedules.map((sched) => (
                      <div
                        key={sched.id}
                        className={`rounded-xl border p-3 transition ${
                          sched.enabled
                            ? "border-gray-100 bg-white"
                            : "border-gray-50 bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              sched.enabled
                                ? "bg-indigo-50 text-indigo-600"
                                : "bg-gray-100 text-gray-400"
                            }`}
                          >
                            <Icon name="schedule" className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-gray-900">
                              {sched.frequency.charAt(0).toUpperCase() +
                                sched.frequency.slice(1)}{" "}
                              at {sched.time}
                            </p>
                            <div className="flex items-center gap-2 text-[10px] text-gray-400">
                              <span className="uppercase">{sched.format}</span>
                              <span>&middot;</span>
                              <span>
                                {sched.destination === "email"
                                  ? "Email"
                                  : services.find(
                                      (s) => s.id === sched.destination
                                    )?.name || sched.destination}
                              </span>
                              <span>&middot;</span>
                              <span>
                                Next:{" "}
                                {new Date(
                                  sched.nextRun
                                ).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => toggleSchedule(sched.id)}
                            className={`relative h-5 w-9 rounded-full transition ${
                              sched.enabled
                                ? "bg-indigo-600"
                                : "bg-gray-200"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
                                sched.enabled
                                  ? "left-[18px]"
                                  : "left-0.5"
                              }`}
                            />
                          </button>
                          <button
                            onClick={() => deleteSchedule(sched.id)}
                            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                          >
                            <Icon name="trash" className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {schedules.length === 0 && (
                <div className="mt-8 text-center">
                  <Icon
                    name="schedule"
                    className="mx-auto h-8 w-8 text-gray-300"
                  />
                  <p className="mt-2 text-xs text-gray-400">
                    No backup schedules yet. Create one above to automatically
                    export your data.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ====== HISTORY TAB ====== */}
          {activeTab === "history" && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Export History
                  </h3>
                  <p className="text-xs text-gray-500">
                    Track all your exports and sync activity
                  </p>
                </div>
                {history.length > 0 && (
                  <button
                    onClick={clearHistory}
                    className="text-xs font-medium text-gray-400 transition hover:text-red-500"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {history.length > 0 ? (
                <div className="space-y-2">
                  {history.map((record) => (
                    <div
                      key={record.id}
                      className="rounded-xl border border-gray-100 bg-white p-3 transition hover:border-gray-200"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            record.destination === "download"
                              ? "bg-green-50 text-green-600"
                              : record.destination === "email"
                                ? "bg-blue-50 text-blue-600"
                                : record.destination === "cloud"
                                  ? "bg-purple-50 text-purple-600"
                                  : "bg-indigo-50 text-indigo-600"
                          }`}
                        >
                          <Icon
                            name={
                              record.destination === "download"
                                ? "download"
                                : record.destination === "email"
                                  ? "email"
                                  : record.destination === "cloud"
                                    ? "cloud"
                                    : "link"
                            }
                            className="h-4 w-4"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-gray-900">
                              {record.destinationDetail}
                            </span>
                            <FormatBadge format={record.format} />
                            <StatusBadge status={record.status} />
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-gray-400">
                            <span>{timeAgo(record.timestamp)}</span>
                            <span>&middot;</span>
                            <span>{record.recordCount} records</span>
                            <span>&middot;</span>
                            <span>
                              {formatCurrency(record.totalAmount)}
                            </span>
                            <span>&middot;</span>
                            <span>{record.fileSize}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center">
                  <Icon
                    name="history"
                    className="mx-auto h-8 w-8 text-gray-300"
                  />
                  <p className="mt-2 text-xs text-gray-400">
                    No export history yet. Your exports will appear here.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-green-400" />
                All systems operational
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-gray-400">
              <Icon name="shield" className="h-3 w-3" />
              Encrypted &middot; SOC 2 Compliant
            </div>
          </div>
        </div>

        {/* Toast inside panel */}
        {toast && (
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 rounded-lg bg-gray-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
            {toast}
          </div>
        )}
      </div>
    </>
  );
}

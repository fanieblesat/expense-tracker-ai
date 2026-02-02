"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { Expense, Category, CATEGORIES } from "@/types/expense";
import { formatCurrency, CATEGORY_ICONS } from "@/lib/utils";

type ExportFormat = "csv" | "json" | "pdf";

interface Props {
  open: boolean;
  onClose: () => void;
  expenses: Expense[];
}

function escapeCSV(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildCSV(expenses: Expense[]): string {
  const header = "Date,Category,Amount,Description";
  const rows = expenses.map(
    (e) =>
      `${e.date},${e.category},${e.amount.toFixed(2)},${escapeCSV(e.description)}`
  );
  return [header, ...rows].join("\n");
}

function buildJSON(expenses: Expense[]): string {
  const data = expenses.map((e) => ({
    date: e.date,
    category: e.category,
    amount: e.amount,
    description: e.description,
  }));
  return JSON.stringify(data, null, 2);
}

function buildPDFContent(expenses: Expense[]): string {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const header = "EXPENSE REPORT";
  const separator = "=".repeat(72);
  const colHeader = `${"Date".padEnd(14)}${"Category".padEnd(18)}${"Amount".padStart(12)}  Description`;
  const divider = "-".repeat(72);
  const rows = expenses.map(
    (e) =>
      `${e.date.padEnd(14)}${e.category.padEnd(18)}${("$" + e.amount.toFixed(2)).padStart(12)}  ${e.description}`
  );
  return [
    header,
    separator,
    `Generated: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
    `Records: ${expenses.length}`,
    `Total: ${formatCurrency(total)}`,
    "",
    colHeader,
    divider,
    ...rows,
    divider,
    `${"".padEnd(32)}${"TOTAL".padEnd(12)}${("$" + total.toFixed(2)).padStart(12)}`,
    "",
  ].join("\n");
}

const FORMAT_META: Record<ExportFormat, { label: string; mime: string; ext: string; description: string }> = {
  csv: { label: "CSV", mime: "text/csv", ext: ".csv", description: "Spreadsheet-compatible" },
  json: { label: "JSON", mime: "application/json", ext: ".json", description: "Structured data" },
  pdf: { label: "Text Report", mime: "text/plain", ext: ".txt", description: "Printable report" },
};

export default function ExportModal({ open, onClose, expenses }: Props) {
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<Set<Category>>(
    () => new Set(CATEGORIES)
  );
  const [filename, setFilename] = useState("");
  const [exporting, setExporting] = useState(false);
  const [done, setDone] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Manage dialog open/close
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  // Reset state when opened
  useEffect(() => {
    if (open) {
      setFormat("csv");
      setDateFrom("");
      setDateTo("");
      setSelectedCategories(new Set(CATEGORIES));
      setFilename("");
      setExporting(false);
      setDone(false);
    }
  }, [open]);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (!selectedCategories.has(e.category)) return false;
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    });
  }, [expenses, selectedCategories, dateFrom, dateTo]);

  const totalAmount = useMemo(
    () => filtered.reduce((s, e) => s + e.amount, 0),
    [filtered]
  );

  const toggleCategory = useCallback((cat: Category) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        if (next.size > 1) next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  }, []);

  const selectAllCategories = useCallback(() => {
    setSelectedCategories(new Set(CATEGORIES));
  }, []);

  const defaultFilename = `expenses-${new Date().toISOString().split("T")[0]}`;

  const handleExport = useCallback(async () => {
    setExporting(true);
    // Simulate brief processing for perceived quality
    await new Promise((r) => setTimeout(r, 600));

    const meta = FORMAT_META[format];
    let content: string;
    if (format === "csv") content = buildCSV(filtered);
    else if (format === "json") content = buildJSON(filtered);
    else content = buildPDFContent(filtered);

    const blob = new Blob([content], { type: meta.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (filename || defaultFilename) + meta.ext;
    a.click();
    URL.revokeObjectURL(url);

    setExporting(false);
    setDone(true);
  }, [format, filtered, filename, defaultFilename]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="m-auto w-full max-w-2xl rounded-2xl border-0 bg-white p-0 shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[85vh] flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Export Data</h2>
            <p className="text-sm text-gray-500">
              Configure and preview your export
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Format Selection */}
          <section>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Export Format
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(Object.keys(FORMAT_META) as ExportFormat[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`rounded-xl border-2 p-3 text-left transition ${
                    format === f
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <span className="block text-sm font-semibold text-gray-900">
                    {FORMAT_META[f].label}
                  </span>
                  <span className="block text-xs text-gray-500">
                    {FORMAT_META[f].description}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Date Range */}
          <section>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Date Range
            </label>
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <span className="text-sm text-gray-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </section>

          {/* Category Filter */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Categories
              </label>
              <button
                onClick={selectAllCategories}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                Select All
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    selectedCategories.has(cat)
                      ? "bg-indigo-100 text-indigo-700"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {CATEGORY_ICONS[cat]} {cat}
                </button>
              ))}
            </div>
          </section>

          {/* Filename */}
          <section>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Filename
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder={defaultFilename}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <span className="text-sm text-gray-400">{FORMAT_META[format].ext}</span>
            </div>
          </section>

          {/* Summary */}
          <section className="rounded-xl bg-gray-50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Export Summary</p>
                <p className="text-xs text-gray-500">
                  {filtered.length} record{filtered.length !== 1 ? "s" : ""} &middot;{" "}
                  {formatCurrency(totalAmount)} total
                </p>
              </div>
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                {FORMAT_META[format].label}
              </span>
            </div>
          </section>

          {/* Preview Table */}
          {filtered.length > 0 && (
            <section>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Preview {filtered.length > 10 ? "(first 10 rows)" : ""}
              </label>
              <div className="overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium text-gray-600">Date</th>
                      <th className="px-4 py-2 text-left font-medium text-gray-600">Category</th>
                      <th className="px-4 py-2 text-right font-medium text-gray-600">Amount</th>
                      <th className="px-4 py-2 text-left font-medium text-gray-600">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.slice(0, 10).map((e) => (
                      <tr key={e.id}>
                        <td className="px-4 py-2 text-gray-700">{e.date}</td>
                        <td className="px-4 py-2 text-gray-700">
                          {CATEGORY_ICONS[e.category]} {e.category}
                        </td>
                        <td className="px-4 py-2 text-right font-medium text-gray-900">
                          {formatCurrency(e.amount)}
                        </td>
                        <td className="max-w-[180px] truncate px-4 py-2 text-gray-500">
                          {e.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {filtered.length === 0 && (
            <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center">
              <p className="text-sm text-gray-400">No records match your filters</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
          >
            Cancel
          </button>
          {done ? (
            <span className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Downloaded
            </span>
          ) : (
            <button
              onClick={handleExport}
              disabled={filtered.length === 0 || exporting}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-40"
            >
              {exporting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Exporting...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Export {filtered.length} Record{filtered.length !== 1 ? "s" : ""}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

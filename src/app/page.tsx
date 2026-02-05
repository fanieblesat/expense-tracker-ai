"use client";

import { useState } from "react";
import {
  useExpenses,
  useFilteredExpenses,
  useExpenseStats,
} from "@/hooks/useExpenses";
import { useCloudExport } from "@/hooks/useCloudExport";
import { ExpenseFilters } from "@/types/expense";
import ExpenseForm from "@/components/ExpenseForm";
import ExpenseList from "@/components/ExpenseList";
import Dashboard from "@/components/Dashboard";
import CloudExportHub from "@/components/CloudExportHub";

type Tab = "dashboard" | "expenses" | "add";

export default function Home() {
  const { expenses, loaded, addExpense, updateExpense, deleteExpense } =
    useExpenses();
  const cloudExport = useCloudExport(expenses);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [filters, setFilters] = useState<ExpenseFilters>({
    search: "",
    category: "All",
    dateFrom: "",
    dateTo: "",
  });
  const [toast, setToast] = useState("");
  const [exportHubOpen, setExportHubOpen] = useState(false);

  const filtered = useFilteredExpenses(expenses, filters);
  const stats = useExpenseStats(expenses);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: "dashboard", label: "Dashboard", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
    { key: "expenses", label: "Expenses", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" },
    { key: "add", label: "Add", icon: "M12 4v16m8-8H4" },
  ];

  const connectedServices = cloudExport.services.filter((s) => s.connected).length;

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Expense Tracker</h1>
          <p className="text-sm text-gray-500">
            Manage your personal finances
          </p>
        </div>
        <button
          onClick={() => setExportHubOpen(true)}
          disabled={expenses.length === 0}
          className="group flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:from-indigo-700 hover:to-purple-700 hover:shadow-md active:scale-[0.98] disabled:opacity-40"
        >
          <svg
            className="h-4 w-4 transition group-hover:scale-110"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"
            />
          </svg>
          Export Hub
          {connectedServices > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold">
              {connectedServices}
            </span>
          )}
        </button>
      </header>

      {/* Navigation */}
      <nav className="mb-6 flex gap-1 rounded-xl bg-gray-100 p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
              tab === t.key
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={t.icon}
              />
            </svg>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Content */}
      {tab === "dashboard" && (
        <Dashboard
          total={stats.total}
          monthlyTotal={stats.monthlyTotal}
          topCategory={stats.topCategory}
          categoryData={stats.categoryData}
          monthlyTrend={stats.monthlyTrend}
          expenseCount={expenses.length}
        />
      )}

      {tab === "expenses" && (
        <ExpenseList
          expenses={filtered}
          filters={filters}
          onFiltersChange={setFilters}
          onUpdate={(id, data) => {
            updateExpense(id, data);
            showToast("Expense updated");
          }}
          onDelete={(id) => {
            deleteExpense(id);
            showToast("Expense deleted");
          }}
        />
      )}

      {tab === "add" && (
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Add New Expense
          </h2>
          <ExpenseForm
            onSubmit={(data) => {
              addExpense(data);
              showToast("Expense added");
              setTab("expenses");
            }}
          />
        </div>
      )}

      {/* Cloud Export Hub */}
      <CloudExportHub
        open={exportHubOpen}
        onClose={() => setExportHubOpen(false)}
        expenses={expenses}
        history={cloudExport.history}
        services={cloudExport.services}
        shares={cloudExport.shares}
        schedules={cloudExport.schedules}
        toggleServiceConnection={cloudExport.toggleServiceConnection}
        toggleAutoSync={cloudExport.toggleAutoSync}
        syncToService={cloudExport.syncToService}
        exportWithTemplate={cloudExport.exportWithTemplate}
        sendEmailExport={cloudExport.sendEmailExport}
        createShareLink={cloudExport.createShareLink}
        revokeShareLink={cloudExport.revokeShareLink}
        createSchedule={cloudExport.createSchedule}
        toggleSchedule={cloudExport.toggleSchedule}
        deleteSchedule={cloudExport.deleteSchedule}
        clearHistory={cloudExport.clearHistory}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-gray-900 px-5 py-3 text-sm font-medium text-white shadow-lg animate-in fade-in slide-in-from-bottom-4">
          {toast}
        </div>
      )}
    </div>
  );
}

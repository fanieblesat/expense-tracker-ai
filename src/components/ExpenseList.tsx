"use client";

import { useState } from "react";
import { Expense, ExpenseFilters, CATEGORIES } from "@/types/expense";
import { formatCurrency, CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/utils";
import ExpenseForm from "./ExpenseForm";

interface Props {
  expenses: Expense[];
  filters: ExpenseFilters;
  onFiltersChange: (f: ExpenseFilters) => void;
  onUpdate: (id: string, data: Omit<Expense, "id">) => void;
  onDelete: (id: string) => void;
}

export default function ExpenseList({
  expenses,
  filters,
  onFiltersChange,
  onUpdate,
  onDelete,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const inputClass =
    "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20";

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search expenses..."
          value={filters.search}
          onChange={(e) =>
            onFiltersChange({ ...filters, search: e.target.value })
          }
          className={inputClass + " flex-1 min-w-[180px]"}
        />
        <select
          value={filters.category}
          onChange={(e) =>
            onFiltersChange({
              ...filters,
              category: e.target.value as ExpenseFilters["category"],
            })
          }
          className={inputClass}
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filters.dateFrom}
          onChange={(e) =>
            onFiltersChange({ ...filters, dateFrom: e.target.value })
          }
          className={inputClass}
        />
        <input
          type="date"
          value={filters.dateTo}
          onChange={(e) =>
            onFiltersChange({ ...filters, dateTo: e.target.value })
          }
          className={inputClass}
        />
      </div>

      {/* List */}
      {expenses.length === 0 ? (
        <div className="py-12 text-center text-gray-400">
          <p className="text-lg">No expenses found</p>
          <p className="text-sm">
            {filters.search || filters.category !== "All" || filters.dateFrom || filters.dateTo
              ? "Try adjusting your filters"
              : "Add your first expense above"}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {expenses.map((expense) =>
            editingId === expense.id ? (
              <div
                key={expense.id}
                className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4"
              >
                <ExpenseForm
                  initial={expense}
                  onSubmit={(data) => {
                    onUpdate(expense.id, data);
                    setEditingId(null);
                  }}
                  onCancel={() => setEditingId(null)}
                />
              </div>
            ) : (
              <div
                key={expense.id}
                className="group flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-4 transition hover:shadow-md"
              >
                <div
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-lg"
                  style={{
                    backgroundColor:
                      CATEGORY_COLORS[expense.category] + "18",
                  }}
                >
                  {CATEGORY_ICONS[expense.category]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-gray-900">
                    {expense.description}
                  </p>
                  <p className="text-sm text-gray-500">
                    <span
                      className="mr-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium text-white"
                      style={{
                        backgroundColor: CATEGORY_COLORS[expense.category],
                      }}
                    >
                      {expense.category}
                    </span>
                    {new Date(expense.date + "T00:00:00").toLocaleDateString(
                      "en-US",
                      { month: "short", day: "numeric", year: "numeric" }
                    )}
                  </p>
                </div>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(expense.amount)}
                </p>
                <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => setEditingId(expense.id)}
                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-indigo-600"
                    title="Edit"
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
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                  </button>
                  {deletingId === expense.id ? (
                    <button
                      onClick={() => {
                        onDelete(expense.id);
                        setDeletingId(null);
                      }}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                      title="Confirm delete"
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
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </button>
                  ) : (
                    <button
                      onClick={() => setDeletingId(expense.id)}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete"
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
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

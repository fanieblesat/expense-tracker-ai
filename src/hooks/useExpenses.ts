"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { v4 as uuidv4 } from "uuid";
import { Expense, ExpenseFilters } from "@/types/expense";

const STORAGE_KEY = "expense-tracker-data";

function loadExpenses(): Expense[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveExpenses(expenses: Expense[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setExpenses(loadExpenses());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveExpenses(expenses);
  }, [expenses, loaded]);

  const addExpense = useCallback(
    (data: Omit<Expense, "id">) => {
      setExpenses((prev) => [{ ...data, id: uuidv4() }, ...prev]);
    },
    []
  );

  const updateExpense = useCallback((id: string, data: Omit<Expense, "id">) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...data, id } : e))
    );
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return { expenses, loaded, addExpense, updateExpense, deleteExpense };
}

export function useFilteredExpenses(
  expenses: Expense[],
  filters: ExpenseFilters
) {
  return useMemo(() => {
    return expenses.filter((e) => {
      if (
        filters.search &&
        !e.description.toLowerCase().includes(filters.search.toLowerCase())
      )
        return false;
      if (filters.category !== "All" && e.category !== filters.category)
        return false;
      if (filters.dateFrom && e.date < filters.dateFrom) return false;
      if (filters.dateTo && e.date > filters.dateTo) return false;
      return true;
    });
  }, [expenses, filters]);
}

export function useExpenseStats(expenses: Expense[]) {
  return useMemo(() => {
    const total = expenses.reduce((s, e) => s + e.amount, 0);

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];
    const monthlyExpenses = expenses.filter((e) => e.date >= monthStart);
    const monthlyTotal = monthlyExpenses.reduce((s, e) => s + e.amount, 0);

    const byCategory: Record<string, number> = {};
    expenses.forEach((e) => {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
    });
    const categoryData = Object.entries(byCategory)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const topCategory = categoryData[0]?.name || "N/A";

    // monthly trend (last 6 months)
    const monthlyTrend: { month: string; amount: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
      });
      const amount = expenses
        .filter((e) => e.date.startsWith(key))
        .reduce((s, e) => s + e.amount, 0);
      monthlyTrend.push({ month: label, amount });
    }

    return { total, monthlyTotal, topCategory, categoryData, monthlyTrend };
  }, [expenses]);
}

export function exportToCSV(expenses: Expense[]) {
  const header = "Date,Category,Description,Amount\n";
  const rows = expenses
    .map(
      (e) =>
        `${e.date},${e.category},"${e.description.replace(/"/g, '""')}",${e.amount.toFixed(2)}`
    )
    .join("\n");
  const blob = new Blob([header + rows], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `expenses-${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

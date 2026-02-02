"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { formatCurrency, CATEGORY_COLORS } from "@/lib/utils";

interface Props {
  total: number;
  monthlyTotal: number;
  topCategory: string;
  categoryData: { name: string; value: number }[];
  monthlyTrend: { month: string; amount: number }[];
  expenseCount: number;
}

export default function Dashboard({
  total,
  monthlyTotal,
  topCategory,
  categoryData,
  monthlyTrend,
  expenseCount,
}: Props) {
  const cards = [
    { label: "Total Spending", value: formatCurrency(total), color: "bg-indigo-50 text-indigo-700" },
    { label: "This Month", value: formatCurrency(monthlyTotal), color: "bg-emerald-50 text-emerald-700" },
    { label: "Top Category", value: topCategory, color: "bg-amber-50 text-amber-700" },
    { label: "Transactions", value: expenseCount.toString(), color: "bg-purple-50 text-purple-700" },
  ];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className={`mt-1 text-2xl font-bold ${card.color.split(" ")[1]}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Trend */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-gray-900">Monthly Trend</h3>
          {monthlyTrend.some((m) => m.amount > 0) ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={monthlyTrend}>
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(v: any) => formatCurrency(Number(v))}
                  contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb" }}
                />
                <Bar dataKey="amount" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-20 text-center text-sm text-gray-400">
              No data yet
            </p>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-gray-900">
            By Category
          </h3>
          {categoryData.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={240}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={50}
                  >
                    {categoryData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={CATEGORY_COLORS[entry.name] || "#6b7280"}
                      />
                    ))}
                  </Pie>
                  <Tooltip // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(v: any) => formatCurrency(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {categoryData.map((c) => (
                  <div key={c.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{
                          backgroundColor:
                            CATEGORY_COLORS[c.name] || "#6b7280",
                        }}
                      />
                      <span className="text-gray-600">{c.name}</span>
                    </div>
                    <span className="font-medium text-gray-900">
                      {formatCurrency(c.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-20 text-center text-sm text-gray-400">
              No data yet
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

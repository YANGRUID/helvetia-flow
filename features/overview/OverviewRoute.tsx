"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  ShieldAlert,
  WalletCards,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, ErrorState, Skeleton } from "@/design-system/components";
import {
  formatDateTime,
  formatMoney,
  formatShortDate,
  type Currency,
  type Transaction,
} from "../treasury/domain";
import { overviewQueryOptions } from "../treasury/queries";

function statusTone(status: Transaction["status"]) {
  if (status === "completed") return "positive" as const;
  if (status === "failed") return "danger" as const;
  if (status === "review") return "warning" as const;
  return "info" as const;
}

function OverviewLoading() {
  return (
    <main className="page" aria-label="Loading overview">
      <Skeleton className="skeleton-title" />
      <div className="metric-grid">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="skeleton-card" />
        ))}
      </div>
      <Skeleton className="skeleton-panel" />
    </main>
  );
}

export default function OverviewRoute() {
  const overview = useQuery(overviewQueryOptions);

  if (overview.isPending) return <OverviewLoading />;
  if (overview.isError) {
    return (
      <main className="page">
        <ErrorState onRetry={() => overview.refetch()} />
      </main>
    );
  }

  const data = overview.data;
  return (
    <main className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Treasury command centre</p>
          <h1>Good morning, Elena.</h1>
          <p>Liquidity is healthy. Two movements need your attention today.</p>
        </div>
        <p className="as-of">Position as of {formatDateTime(data.asOf)}</p>
      </header>

      <section className="metric-grid" aria-label="Key treasury metrics">
        <article className="metric-card metric-primary">
          <span className="metric-icon">
            <Landmark aria-hidden="true" />
          </span>
          <p>Total balance</p>
          <strong>{formatMoney(data.totalBalanceChf)}</strong>
          <small>
            <ArrowUpRight aria-hidden="true" /> 1.2% vs. yesterday
          </small>
        </article>
        <article className="metric-card">
          <span className="metric-icon">
            <Activity aria-hidden="true" />
          </span>
          <p>Daily net flow</p>
          <strong>{formatMoney(data.dailyNetFlowChf)}</strong>
          <small className="positive">
            <ArrowUpRight aria-hidden="true" /> Net positive today
          </small>
        </article>
        <article className="metric-card">
          <span className="metric-icon">
            <WalletCards aria-hidden="true" />
          </span>
          <p>Available liquidity</p>
          <strong>{formatMoney(data.availableLiquidityChf)}</strong>
          <small>81.3% of total balance</small>
        </article>
        <article className="metric-card metric-risk">
          <span className="metric-icon">
            <ShieldAlert aria-hidden="true" />
          </span>
          <p>Risk alerts</p>
          <strong>{data.riskAlerts}</strong>
          <small>2 require manual review</small>
        </article>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Accounts</p>
            <h2>Currency positions</h2>
          </div>
          <span>4 operating accounts</span>
        </div>
        <div className="account-grid">
          {data.accounts.map((account) => (
            <article className="account-card" key={account.currency}>
              <div className="account-card-top">
                <span
                  className={`currency-mark currency-${account.currency.toLowerCase()}`}
                >
                  {account.currency.slice(0, 1)}
                </span>
                <span>
                  {account.currency} ·· {account.ibanSuffix}
                </span>
              </div>
              <strong>{formatMoney(account.balance, account.currency)}</strong>
              <div className="account-meta">
                <span>
                  Available
                  <br />
                  <b>{formatMoney(account.available, account.currency)}</b>
                </span>
                <span
                  className={
                    account.deltaPercent >= 0 ? "positive" : "negative"
                  }
                >
                  {account.deltaPercent >= 0 ? "+" : ""}
                  {account.deltaPercent.toFixed(1)}%
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="overview-lower-grid">
        <section className="panel chart-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">30-day position</p>
              <h2>Cash flow</h2>
            </div>
            <div className="chart-legend">
              <span className="legend-inflow">Inflow</span>
              <span className="legend-outflow">Outflow</span>
            </div>
          </div>
          <div
            className="chart"
            role="img"
            aria-label="Area chart showing cash inflow and outflow over the last 30 days"
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data.cashFlow}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="inflow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16376f" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#16376f" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="outflow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#b7772d" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#b7772d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 4"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={38}
                />
                <YAxis
                  tickFormatter={(value: number) =>
                    `${Math.round(value / 1000)}k`
                  }
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  labelFormatter={(value) => formatShortDate(String(value))}
                  formatter={(value) => formatMoney(Number(value))}
                  contentStyle={{
                    background: "var(--surface-elevated)",
                    border: "1px solid var(--border)",
                    borderRadius: 4,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="inflow"
                  stroke="#16376f"
                  strokeWidth={2}
                  fill="url(#inflow)"
                />
                <Area
                  type="monotone"
                  dataKey="outflow"
                  stroke="#b7772d"
                  strokeWidth={2}
                  fill="url(#outflow)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel activity-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Latest movements</p>
              <h2>Recent activity</h2>
            </div>
          </div>
          <div className="activity-list">
            {data.recentActivity.map((transaction) => (
              <article key={transaction.id}>
                <span className={`activity-icon ${transaction.direction}`}>
                  {transaction.direction === "inbound" ? (
                    <ArrowDownLeft aria-hidden="true" />
                  ) : (
                    <ArrowUpRight aria-hidden="true" />
                  )}
                </span>
                <div>
                  <strong>{transaction.counterparty.name}</strong>
                  <small>
                    {transaction.id} · {formatShortDate(transaction.bookedAt)}
                  </small>
                </div>
                <div className="activity-amount">
                  <strong>
                    {transaction.direction === "outbound" ? "−" : "+"}
                    {formatMoney(
                      transaction.amount,
                      transaction.currency as Currency,
                    )}
                  </strong>
                  <Badge tone={statusTone(transaction.status)}>
                    {transaction.status}
                  </Badge>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

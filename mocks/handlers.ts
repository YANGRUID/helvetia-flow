import { delay, http, HttpResponse } from "msw";
import {
  seedAccounts,
  seedApprovals,
  seedAudit,
  seedCashFlow,
  seedTransactions,
} from "@/features/treasury/data";
import type {
  Approval,
  AuditEvent,
  Transaction,
} from "@/features/treasury/domain";

let transactions: Transaction[] = structuredClone(seedTransactions);
let approvals: Approval[] = structuredClone(seedApprovals);
let audit: AuditEvent[] = structuredClone(seedAudit);
let shouldFailApproval = true;

export function resetMockState() {
  transactions = structuredClone(seedTransactions);
  approvals = structuredClone(seedApprovals);
  audit = structuredClone(seedAudit);
  shouldFailApproval = true;
}

export const handlers = [
  http.get("/api/overview", async () => {
    await delay(140);
    const totalBalanceChf = seedAccounts.reduce(
      (total, account) =>
        total +
        account.balance *
          ({ CHF: 1, EUR: 0.94, USD: 0.81, GBP: 1.09 }[account.currency] ?? 1),
      0,
    );
    return HttpResponse.json({
      totalBalanceChf: Math.round(totalBalanceChf),
      dailyNetFlowChf: 284_670,
      availableLiquidityChf: 20_118_400,
      riskAlerts: transactions.filter(
        (transaction) => transaction.riskFlags.length > 0,
      ).length,
      accounts: seedAccounts,
      cashFlow: seedCashFlow,
      recentActivity: transactions.slice(0, 5),
      asOf: new Date().toISOString(),
    });
  }),

  http.get("/api/transactions", async ({ request }) => {
    await delay(120);
    const url = new URL(request.url);
    const query = url.searchParams.get("query")?.toLowerCase() ?? "";
    const status = url.searchParams.get("status") ?? "all";
    const currency = url.searchParams.get("currency") ?? "all";
    const sort = url.searchParams.get("sort") ?? "newest";
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = 8;

    const filtered = transactions
      .filter(
        (transaction) =>
          !query ||
          transaction.id.toLowerCase().includes(query) ||
          transaction.counterparty.name.toLowerCase().includes(query) ||
          transaction.reference.toLowerCase().includes(query),
      )
      .filter(
        (transaction) => status === "all" || transaction.status === status,
      )
      .filter(
        (transaction) =>
          currency === "all" || transaction.currency === currency,
      )
      .sort((left, right) => {
        if (sort === "amount-desc") return right.amount - left.amount;
        if (sort === "amount-asc") return left.amount - right.amount;
        if (sort === "oldest")
          return left.bookedAt.localeCompare(right.bookedAt);
        return right.bookedAt.localeCompare(left.bookedAt);
      });

    return HttpResponse.json({
      items: filtered.slice((page - 1) * pageSize, page * pageSize),
      total: filtered.length,
      page,
      pageSize,
    });
  }),

  http.get("/api/transactions/:id", async ({ params }) => {
    await delay(80);
    const transaction = transactions.find((item) => item.id === params.id);
    return transaction
      ? HttpResponse.json(transaction)
      : HttpResponse.json(
          { message: "Transaction not found." },
          { status: 404 },
        );
  }),

  http.get("/api/approvals", async () => {
    await delay(110);
    return HttpResponse.json({ items: approvals, audit });
  }),

  http.post("/api/approvals/:id", async ({ params, request }) => {
    await delay(520);
    const body = (await request.json()) as { action?: "approve" | "reject" };
    const approval = approvals.find((item) => item.id === params.id);

    if (!approval || !body.action) {
      return HttpResponse.json(
        { message: "Approval instruction is invalid." },
        { status: 400 },
      );
    }

    if (approval.id === "APR-2407" && shouldFailApproval) {
      shouldFailApproval = false;
      return HttpResponse.json(
        {
          message:
            "The banking partner timed out. Your decision was not applied.",
        },
        { status: 503 },
      );
    }

    const updated: Approval = {
      ...approval,
      status: body.action === "approve" ? "approved" : "rejected",
    };
    approvals = approvals.map((item) =>
      item.id === updated.id ? updated : item,
    );
    audit = [
      {
        id: `AUD-${920 + audit.length}`,
        approvalId: updated.id,
        action: `${updated.status === "approved" ? "Approved" : "Rejected"} transfer to ${updated.beneficiary}`,
        actor: "You",
        at: new Date().toISOString(),
      },
      ...audit,
    ];
    return HttpResponse.json(updated);
  }),
];

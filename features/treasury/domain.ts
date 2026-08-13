import { z } from "zod";

export const currencySchema = z.enum(["CHF", "EUR", "USD", "GBP"]);
export const transactionStatusSchema = z.enum([
  "pending",
  "processing",
  "completed",
  "failed",
  "review",
]);

export const statusEventSchema = z.object({
  status: transactionStatusSchema,
  at: z.string(),
  note: z.string(),
});

export const transactionSchema = z.object({
  id: z.string(),
  bookedAt: z.string(),
  createdAt: z.string(),
  valueDate: z.string(),
  amount: z.number(),
  currency: currencySchema,
  convertedAmountChf: z.number(),
  exchangeRate: z.number(),
  direction: z.enum(["inbound", "outbound"]),
  status: transactionStatusSchema,
  counterparty: z.object({
    name: z.string(),
    iban: z.string(),
    country: z.string(),
  }),
  accountName: z.string(),
  reference: z.string(),
  riskFlags: z.array(z.string()),
  statusHistory: z.array(statusEventSchema),
});

export const accountSchema = z.object({
  currency: currencySchema,
  balance: z.number(),
  available: z.number(),
  deltaPercent: z.number(),
  ibanSuffix: z.string(),
});

export const overviewSchema = z.object({
  totalBalanceChf: z.number(),
  dailyNetFlowChf: z.number(),
  availableLiquidityChf: z.number(),
  riskAlerts: z.number(),
  accounts: z.array(accountSchema),
  cashFlow: z.array(
    z.object({
      date: z.string(),
      inflow: z.number(),
      outflow: z.number(),
      balance: z.number(),
    }),
  ),
  recentActivity: z.array(transactionSchema),
  asOf: z.string(),
});

export const approvalSchema = z.object({
  id: z.string(),
  transactionId: z.string(),
  beneficiary: z.string(),
  amount: z.number(),
  currency: currencySchema,
  requestedBy: z.string(),
  requestedAt: z.string(),
  reason: z.string(),
  riskFlags: z.array(z.string()),
  status: z.enum(["pending", "approved", "rejected"]),
});

export const auditEventSchema = z.object({
  id: z.string(),
  approvalId: z.string(),
  action: z.string(),
  actor: z.string(),
  at: z.string(),
});

export const approvalsResponseSchema = z.object({
  items: z.array(approvalSchema),
  audit: z.array(auditEventSchema),
});

export const transactionsResponseSchema = z.object({
  items: z.array(transactionSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

export const transactionFiltersSchema = z.object({
  query: z.string().catch(""),
  status: z
    .enum(["all", "pending", "processing", "completed", "failed", "review"])
    .catch("all"),
  currency: z.enum(["all", "CHF", "EUR", "USD", "GBP"]).catch("all"),
  sort: z
    .enum(["newest", "oldest", "amount-desc", "amount-asc"])
    .catch("newest"),
  page: z.coerce.number().int().positive().catch(1),
  transaction: z.string().optional().catch(undefined),
});

export type Currency = z.infer<typeof currencySchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type Account = z.infer<typeof accountSchema>;
export type Overview = z.infer<typeof overviewSchema>;
export type Approval = z.infer<typeof approvalSchema>;
export type AuditEvent = z.infer<typeof auditEventSchema>;
export type ApprovalsResponse = z.infer<typeof approvalsResponseSchema>;
export type TransactionFilters = z.infer<typeof transactionFiltersSchema>;
export type TransactionsResponse = z.infer<typeof transactionsResponseSchema>;

export function formatMoney(amount: number, currency: Currency = "CHF") {
  return new Intl.NumberFormat("en-CH", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-CH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Zurich",
  }).format(new Date(value));
}

export function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en-CH", {
    day: "2-digit",
    month: "short",
    timeZone: "Europe/Zurich",
  }).format(new Date(value));
}

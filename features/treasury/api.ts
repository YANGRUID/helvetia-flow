import type { z } from "zod";
import {
  approvalSchema,
  approvalsResponseSchema,
  overviewSchema,
  transactionSchema,
  transactionsResponseSchema,
  type TransactionFilters,
} from "./domain";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const url = new URL(
    `/api${path}`,
    typeof window === "undefined" ? "http://localhost" : window.location.origin,
  );
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;
    throw new ApiError(
      payload?.message ?? "The request could not be completed.",
      response.status,
    );
  }

  return schema.parse(await response.json());
}

export const treasuryApi = {
  overview: () => request("/overview", overviewSchema),
  transactions: (filters: TransactionFilters) => {
    const params = new URLSearchParams({
      query: filters.query,
      status: filters.status,
      currency: filters.currency,
      sort: filters.sort,
      page: String(filters.page),
    });
    return request(`/transactions?${params}`, transactionsResponseSchema);
  },
  transaction: (id: string) =>
    request(`/transactions/${encodeURIComponent(id)}`, transactionSchema),
  approvals: () => request("/approvals", approvalsResponseSchema),
  decideApproval: (id: string, action: "approve" | "reject") =>
    request(`/approvals/${encodeURIComponent(id)}`, approvalSchema, {
      method: "POST",
      body: JSON.stringify({ action }),
    }),
};

import { queryOptions } from "@tanstack/react-query";
import { treasuryApi } from "./api";
import type { TransactionFilters } from "./domain";

export const treasuryKeys = {
  all: ["treasury"] as const,
  overview: () => [...treasuryKeys.all, "overview"] as const,
  transactions: (filters: TransactionFilters) =>
    [...treasuryKeys.all, "transactions", filters] as const,
  transaction: (id: string) =>
    [...treasuryKeys.all, "transaction", id] as const,
  approvals: () => [...treasuryKeys.all, "approvals"] as const,
};

export const overviewQueryOptions = queryOptions({
  queryKey: treasuryKeys.overview(),
  queryFn: treasuryApi.overview,
  staleTime: 30_000,
});

export const transactionsQueryOptions = (filters: TransactionFilters) =>
  queryOptions({
    queryKey: treasuryKeys.transactions(filters),
    queryFn: () => treasuryApi.transactions(filters),
    placeholderData: (previous) => previous,
  });

export const transactionQueryOptions = (id: string) =>
  queryOptions({
    queryKey: treasuryKeys.transaction(id),
    queryFn: () => treasuryApi.transaction(id),
  });

export const approvalsQueryOptions = queryOptions({
  queryKey: treasuryKeys.approvals(),
  queryFn: treasuryApi.approvals,
});

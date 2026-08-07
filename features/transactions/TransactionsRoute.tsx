"use client";

import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import type { LegacyColumnDef } from "@tanstack/react-table/legacy";
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  MoveDownLeft,
  MoveUpRight,
} from "lucide-react";
import { useCallback, useDeferredValue, useMemo, useTransition } from "react";
import {
  Badge,
  Button,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  SearchInput,
  Select,
  Skeleton,
} from "@/design-system/components";
import {
  formatDateTime,
  formatMoney,
  formatShortDate,
  type Transaction,
  type TransactionFilters,
} from "../treasury/domain";
import {
  transactionQueryOptions,
  transactionsQueryOptions,
} from "../treasury/queries";

function TransactionStatus({ status }: { status: Transaction["status"] }) {
  const tone =
    status === "completed"
      ? "positive"
      : status === "failed"
        ? "danger"
        : status === "review"
          ? "warning"
          : "info";
  return <Badge tone={tone}>{status}</Badge>;
}

function TransactionDrawer({
  id,
  onClose,
}: {
  id?: string;
  onClose: () => void;
}) {
  const details = useQuery({
    ...transactionQueryOptions(id ?? ""),
    enabled: Boolean(id),
  });
  return (
    <Drawer open={Boolean(id)} title={id ?? "Transaction"} onClose={onClose}>
      {details.isPending ? <Skeleton className="skeleton-panel" /> : null}
      {details.isError ? (
        <ErrorState onRetry={() => details.refetch()} />
      ) : null}
      {details.data ? (
        <>
          <div className="drawer-amount">
            <p>
              {details.data.direction === "outbound"
                ? "Payment sent"
                : "Payment received"}
            </p>
            <strong>
              {formatMoney(details.data.amount, details.data.currency)}
            </strong>
            <TransactionStatus status={details.data.status} />
          </div>
          {details.data.riskFlags.length ? (
            <div className="risk-callout">
              <Flag aria-hidden="true" />
              <div>
                <strong>Risk review</strong>
                {details.data.riskFlags.map((flag) => (
                  <span key={flag}>{flag}</span>
                ))}
              </div>
            </div>
          ) : null}
          <dl className="detail-list">
            <div>
              <dt>Counterparty</dt>
              <dd>{details.data.counterparty.name}</dd>
            </div>
            <div>
              <dt>IBAN / routing</dt>
              <dd>{details.data.counterparty.iban}</dd>
            </div>
            <div>
              <dt>Source account</dt>
              <dd>{details.data.accountName}</dd>
            </div>
            <div>
              <dt>Exchange rate</dt>
              <dd>
                1 {details.data.currency} ={" "}
                {details.data.exchangeRate.toFixed(4)} CHF
              </dd>
            </div>
            <div>
              <dt>CHF equivalent</dt>
              <dd>{formatMoney(details.data.convertedAmountChf)}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(details.data.createdAt)}</dd>
            </div>
            <div>
              <dt>Value date</dt>
              <dd>{formatDateTime(details.data.valueDate)}</dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd>{details.data.reference}</dd>
            </div>
          </dl>
          <section className="timeline" aria-labelledby="status-history-title">
            <h3 id="status-history-title">Status history</h3>
            {details.data.statusHistory.map((event, index) => (
              <article key={`${event.status}-${event.at}`}>
                <span className="timeline-marker" />
                <div>
                  <strong>{event.status}</strong>
                  <p>{event.note}</p>
                  <small>{formatDateTime(event.at)}</small>
                </div>
                {index < details.data.statusHistory.length - 1 ? (
                  <span className="timeline-line" />
                ) : null}
              </article>
            ))}
          </section>
        </>
      ) : null}
    </Drawer>
  );
}

export default function TransactionsRoute() {
  const search = useSearch({ from: "/transactions" });
  const navigate = useNavigate({ from: "/transactions" });
  const deferredQuery = useDeferredValue(search.query);
  const [isFiltering, startTransition] = useTransition();
  const filters: TransactionFilters = { ...search, query: deferredQuery };
  const transactions = useQuery(transactionsQueryOptions(filters));

  const updateSearch = useCallback(
    (patch: Partial<TransactionFilters>) => {
      startTransition(() => {
        void navigate({
          search: (previous) => ({ ...previous, ...patch }),
          replace: true,
        });
      });
    },
    [navigate],
  );

  const openTransaction = useCallback(
    (transaction: Transaction) => updateSearch({ transaction: transaction.id }),
    [updateSearch],
  );

  const columns = useMemo<LegacyColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: "bookedAt",
        header: "Date",
        cell: ({ row }) => (
          <span className="table-date">
            {formatShortDate(row.original.bookedAt)}
          </span>
        ),
      },
      {
        accessorKey: "counterparty.name",
        header: "Counterparty",
        cell: ({ row }) => (
          <div className="counterparty-cell">
            <span className={`direction-icon ${row.original.direction}`}>
              {row.original.direction === "inbound" ? (
                <MoveDownLeft aria-hidden="true" />
              ) : (
                <MoveUpRight aria-hidden="true" />
              )}
            </span>
            <span>
              <strong>{row.original.counterparty.name}</strong>
              <small>{row.original.id}</small>
            </span>
          </div>
        ),
      },
      {
        accessorKey: "reference",
        header: "Reference",
        cell: ({ row }) => (
          <span className="reference-cell">{row.original.reference}</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <TransactionStatus status={row.original.status} />,
      },
      {
        accessorKey: "amount",
        header: () => <span className="align-right">Amount</span>,
        cell: ({ row }) => (
          <span className="amount-cell">
            <strong>
              {row.original.direction === "outbound" ? "−" : "+"}
              {formatMoney(row.original.amount, row.original.currency)}
            </strong>
            <small>
              {formatMoney(row.original.convertedAmountChf)} equivalent
            </small>
          </span>
        ),
      },
    ],
    [],
  );

  const totalPages = transactions.data
    ? Math.max(
        1,
        Math.ceil(transactions.data.total / transactions.data.pageSize),
      )
    : 1;

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Payment operations</p>
          <h1>Transactions</h1>
          <p>Trace every movement from instruction to settlement.</p>
        </div>
        <Button variant="secondary">Export CSV</Button>
      </header>

      <section
        className="panel transaction-panel"
        aria-labelledby="transaction-list-title"
      >
        <div className="transaction-toolbar">
          <h2 id="transaction-list-title" className="sr-only">
            Transaction list
          </h2>
          <SearchInput
            aria-label="Search transactions"
            placeholder="Search ID, counterparty or reference"
            value={search.query}
            onChange={(event) =>
              updateSearch({ query: event.target.value, page: 1 })
            }
          />
          <Select
            aria-label="Filter by status"
            value={search.status}
            onChange={(event) =>
              updateSearch({
                status: event.target.value as TransactionFilters["status"],
                page: 1,
              })
            }
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="processing">Processing</option>
            <option value="pending">Pending</option>
            <option value="review">In review</option>
            <option value="failed">Failed</option>
          </Select>
          <Select
            aria-label="Filter by currency"
            value={search.currency}
            onChange={(event) =>
              updateSearch({
                currency: event.target.value as TransactionFilters["currency"],
                page: 1,
              })
            }
          >
            <option value="all">All currencies</option>
            <option value="CHF">CHF</option>
            <option value="EUR">EUR</option>
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
          </Select>
          <Select
            aria-label="Sort transactions"
            value={search.sort}
            onChange={(event) =>
              updateSearch({
                sort: event.target.value as TransactionFilters["sort"],
                page: 1,
              })
            }
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="amount-desc">Highest amount</option>
            <option value="amount-asc">Lowest amount</option>
          </Select>
          {isFiltering ? (
            <span className="filtering-label" role="status">
              Updating…
            </span>
          ) : null}
        </div>

        {transactions.isPending ? (
          <Skeleton className="skeleton-panel" />
        ) : null}
        {transactions.isError ? (
          <ErrorState onRetry={() => transactions.refetch()} />
        ) : null}
        {transactions.data?.items.length === 0 ? (
          <EmptyState
            title="No matching transactions"
            description="Try widening the status, currency or search filters."
          />
        ) : null}
        {transactions.data?.items.length ? (
          <>
            <div className="desktop-transactions">
              <DataTable
                data={transactions.data.items}
                columns={columns}
                onRowClick={openTransaction}
                rowLabel={(row) =>
                  `Open ${row.id} with ${row.counterparty.name}`
                }
              />
            </div>
            <div className="mobile-transactions">
              {transactions.data.items.map((transaction) => (
                <button
                  key={transaction.id}
                  className="transaction-mobile-card"
                  onClick={() => openTransaction(transaction)}
                >
                  <span className={`direction-icon ${transaction.direction}`}>
                    {transaction.direction === "inbound" ? (
                      <MoveDownLeft aria-hidden="true" />
                    ) : (
                      <MoveUpRight aria-hidden="true" />
                    )}
                  </span>
                  <span className="transaction-mobile-main">
                    <strong>{transaction.counterparty.name}</strong>
                    <small>
                      {transaction.id} · {formatShortDate(transaction.bookedAt)}
                    </small>
                  </span>
                  <span className="transaction-mobile-amount">
                    <strong>
                      {formatMoney(transaction.amount, transaction.currency)}
                    </strong>
                    <TransactionStatus status={transaction.status} />
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : null}

        <footer className="pagination">
          <span>
            {transactions.data
              ? `${transactions.data.total} transactions`
              : "Loading transactions"}
          </span>
          <div>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Previous page"
              disabled={search.page <= 1}
              onClick={() => updateSearch({ page: search.page - 1 })}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span>
              Page {search.page} of {totalPages}
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Next page"
              disabled={search.page >= totalPages}
              onClick={() => updateSearch({ page: search.page + 1 })}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </footer>
      </section>

      <TransactionDrawer
        id={search.transaction}
        onClose={() => updateSearch({ transaction: undefined })}
      />
    </main>
  );
}

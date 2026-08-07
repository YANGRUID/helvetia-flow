"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, Clock3, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import {
  Badge,
  Button,
  Dialog,
  ErrorState,
  Skeleton,
} from "@/design-system/components";
import { treasuryApi } from "../treasury/api";
import {
  formatDateTime,
  formatMoney,
  type ApprovalsResponse,
} from "../treasury/domain";
import { approvalsQueryOptions, treasuryKeys } from "../treasury/queries";

type Decision = {
  id: string;
  action: "approve" | "reject";
  beneficiary: string;
};

export default function ApprovalsRoute() {
  const queryClient = useQueryClient();
  const approvals = useQuery(approvalsQueryOptions);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const mutation = useMutation({
    mutationFn: ({ id, action }: Decision) =>
      treasuryApi.decideApproval(id, action),
    onMutate: async (variables) => {
      setDecision(null);
      setNotice(null);
      await queryClient.cancelQueries({ queryKey: treasuryKeys.approvals() });
      const previous = queryClient.getQueryData<ApprovalsResponse>(
        treasuryKeys.approvals(),
      );
      queryClient.setQueryData<ApprovalsResponse>(
        treasuryKeys.approvals(),
        (current) =>
          current
            ? {
                ...current,
                audit: [
                  {
                    id: `optimistic-${variables.id}`,
                    approvalId: variables.id,
                    action: `${variables.action === "approve" ? "Approving" : "Rejecting"} transfer to ${variables.beneficiary}…`,
                    actor: "You",
                    at: new Date().toISOString(),
                  },
                  ...current.audit,
                ],
              }
            : current,
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(treasuryKeys.approvals(), context.previous);
      }
      setNotice({ kind: "error", message: error.message });
    },
    onSuccess: (updated, variables) => {
      queryClient.setQueryData<ApprovalsResponse>(
        treasuryKeys.approvals(),
        (current) =>
          current
            ? {
                items: current.items.map((item) =>
                  item.id === updated.id ? updated : item,
                ),
                audit: current.audit.map((event) =>
                  event.id === `optimistic-${updated.id}`
                    ? {
                        ...event,
                        action: `${updated.status === "approved" ? "Approved" : "Rejected"} transfer to ${updated.beneficiary}`,
                      }
                    : event,
                ),
              }
            : current,
      );
      setNotice({
        kind: "success",
        message: `${variables.beneficiary} was ${updated.status}. The audit trail has been updated.`,
      });
    },
  });

  const pendingItems =
    approvals.data?.items.filter((item) => item.status === "pending") ?? [];
  const pendingId = mutation.isPending ? mutation.variables?.id : undefined;

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Dual control</p>
          <h1>Payment approvals</h1>
          <p>Review high-value and policy-flagged transfers before release.</p>
        </div>
        <div className="approval-summary">
          <ShieldCheck aria-hidden="true" />
          <span>
            <strong>{pendingItems.length}</strong> awaiting decision
          </span>
        </div>
      </header>

      {notice ? (
        <div
          className={`notification notification-${notice.kind}`}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.kind === "success" ? (
            <Check aria-hidden="true" />
          ) : (
            <AlertTriangle aria-hidden="true" />
          )}
          <span>{notice.message}</span>
          <button
            className="icon-button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="approvals-grid">
        <section aria-labelledby="pending-approvals-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Decision queue</p>
              <h2 id="pending-approvals-title">Pending approvals</h2>
            </div>
          </div>
          {approvals.isPending ? <Skeleton className="skeleton-panel" /> : null}
          {approvals.isError ? (
            <ErrorState onRetry={() => approvals.refetch()} />
          ) : null}
          <div className="approval-list">
            {pendingItems.map((approval) => {
              const isPending = pendingId === approval.id;
              return (
                <article
                  className={`approval-card ${isPending ? "is-submitting" : ""}`}
                  key={approval.id}
                >
                  <div className="approval-card-heading">
                    <div>
                      <span className="approval-id">{approval.id}</span>
                      <h3>{approval.beneficiary}</h3>
                      <p>{approval.reason}</p>
                    </div>
                    <div className="approval-amount">
                      <strong>
                        {formatMoney(approval.amount, approval.currency)}
                      </strong>
                      <small>{approval.transactionId}</small>
                    </div>
                  </div>
                  <div className="risk-flags">
                    {approval.riskFlags.map((flag) => (
                      <Badge key={flag} tone="warning">
                        <AlertTriangle aria-hidden="true" />
                        {flag}
                      </Badge>
                    ))}
                  </div>
                  <div className="approval-meta">
                    <span>
                      <strong>Requested by</strong>
                      {approval.requestedBy}
                    </span>
                    <span>
                      <strong>Received</strong>
                      {formatDateTime(approval.requestedAt)}
                    </span>
                  </div>
                  <div className="approval-actions">
                    {isPending ? (
                      <span className="pending-decision" role="status">
                        <Clock3 aria-hidden="true" /> Submitting decision…
                      </span>
                    ) : null}
                    <Button
                      variant="danger"
                      disabled={mutation.isPending}
                      onClick={() =>
                        setDecision({
                          id: approval.id,
                          action: "reject",
                          beneficiary: approval.beneficiary,
                        })
                      }
                    >
                      Reject
                    </Button>
                    <Button
                      disabled={mutation.isPending}
                      onClick={() =>
                        setDecision({
                          id: approval.id,
                          action: "approve",
                          beneficiary: approval.beneficiary,
                        })
                      }
                    >
                      Approve transfer
                    </Button>
                  </div>
                </article>
              );
            })}
            {!approvals.isPending && pendingItems.length === 0 ? (
              <div className="state-card">
                <ShieldCheck aria-hidden="true" />
                <h3>Queue cleared</h3>
                <p>Every flagged transfer has received a decision.</p>
              </div>
            ) : null}
          </div>
        </section>

        <aside className="panel audit-panel" aria-labelledby="audit-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Immutable record</p>
              <h2 id="audit-title">Audit history</h2>
            </div>
          </div>
          <div className="audit-list">
            {approvals.data?.audit.map((event) => (
              <article
                key={event.id}
                className={
                  event.id.startsWith("optimistic") ? "audit-pending" : ""
                }
              >
                <span className="audit-marker">
                  <Check aria-hidden="true" />
                </span>
                <div>
                  <strong>{event.action}</strong>
                  <p>
                    {event.actor} · {formatDateTime(event.at)}
                  </p>
                  <small>{event.approvalId}</small>
                </div>
              </article>
            ))}
          </div>
        </aside>
      </div>

      <Dialog
        open={Boolean(decision)}
        title={`${decision?.action === "approve" ? "Approve" : "Reject"} this transfer?`}
        description={`${decision?.beneficiary ?? "This beneficiary"} will be ${decision?.action === "approve" ? "released to the banking partner" : "stopped and returned to the requester"}. This decision is recorded in the audit history.`}
        onClose={() => setDecision(null)}
      >
        <Button variant="secondary" onClick={() => setDecision(null)}>
          Cancel
        </Button>
        <Button
          variant={decision?.action === "reject" ? "danger" : "primary"}
          onClick={() => decision && mutation.mutate(decision)}
        >
          Confirm {decision?.action}
        </Button>
      </Dialog>
    </main>
  );
}

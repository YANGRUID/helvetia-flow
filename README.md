# Helvetia Flow

Helvetia Flow is a production-minded treasury and transaction operations dashboard for a fictional Swiss fintech company. It demonstrates how a modern React frontend can keep complex financial workflows calm, fast, traceable, and accessible.

> **Fictional demonstration product:** Helvetia Flow is a portfolio project. It is not affiliated with any bank, financial institution, or real company, and it does not process real money.

![Helvetia Flow desktop overview](public/preview-desktop.png)

<p align="center">
  <img src="public/preview-mobile.png" width="300" alt="Helvetia Flow mobile overview" />
</p>

## Product surfaces

- **Overview** — real-time total balance, daily net flow, liquidity, risk alerts, multi-currency positions, 30-day cash flow, and recent movements.
- **Transactions** — URL-backed search, filters, sorting and pagination; an accessible desktop data table; compact mobile cards; and a detailed status-history drawer.
- **Approvals** — high-value and risk-flagged transfers with confirmation dialogs, optimistic audit updates, simulated banking-partner failure, rollback, notifications, and a visible audit trail.

Light and dark themes are supported from 360 px through large desktop layouts.

## Architecture

The project is organised by business feature. Shared components exist only where more than one concrete use justifies them.

```text
app/                    Application composition, route tree and shell
design-system/          Reusable interaction and feedback primitives
features/
  overview/             Treasury overview route
  transactions/         Searchable table, mobile list and detail drawer
  approvals/            Optimistic decision flow and audit history
  realtime/             Replaceable live transport and connection state
  treasury/             Domain schemas, seed data, API client and queries
mocks/                  MSW browser and test handlers
tests/                  Integration-style interaction tests
```

TanStack Router owns navigation and shareable URL state. TanStack Query owns remote state, caching, mutation lifecycles and rollbacks. Route components are lazy-loaded, and useful route boundaries isolate unexpected rendering failures.

## Data flow

```text
Route UI
  → TanStack Query definition
    → replaceable treasury API client
      → REST request intercepted by MSW
        → deterministic in-memory dataset
      ← JSON validated at runtime with Zod
    ← typed domain data
  ← cached server state

Simulated live transport
  → typed balance event
    → targeted TanStack Query cache update
      → overview refresh without a page reload
```

Approval decisions optimistically append a pending audit entry. A successful response commits the decision; the deterministic failure case restores the complete previous cache snapshot and presents an assertive error notification.

## Stack

- React 19 and strict TypeScript
- Vite with the Vinext Cloudflare-compatible runtime
- TanStack Router, Query and Table
- Tailwind CSS 4 plus a project-specific token layer
- MSW and deterministic mock REST endpoints
- Zod runtime response validation
- Recharts
- Vitest, React Testing Library and user-event
- ESLint, jsx-a11y and Prettier

Package versions were checked against the npm registry before installation. Tooling that participates in the bundled deployment runtime remains on its compatible pinned version.

## Run locally

Node.js 22.13 or newer is required.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The root route redirects to `/overview`.

## Quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
```

The test suite exercises:

- transaction filtering and URL-backed state;
- opening a transaction detail drawer;
- a successful approval;
- failed optimistic mutation rollback;
- an accessibility-sensitive confirmation dialog and Escape-key dismissal.

## Accessibility and performance

- Semantic headings, landmarks, tables, descriptions and status regions.
- Visible focus states and keyboard-operable rows, dialogs, drawers and navigation.
- Dialogs expose labels, descriptions and initial focus; Escape closes overlays.
- Status is never communicated by colour alone.
- The chart has a concise accessible description, while tabular and card content remains available as text.
- WCAG AA-oriented foreground and state-token contrast in both themes.
- `prefers-reduced-motion` disables non-essential motion.
- Route-level dynamic imports limit initial work.
- Memoised table column definitions and deferred search input reduce high-frequency work.
- Targeted query-cache updates avoid broad page rerenders during live events.

## Capability mapping

| Hiring signal         | Evidence in Helvetia Flow                                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| React                 | React 19 composition, Suspense-based route loading, transitions, reusable interaction primitives and error boundaries        |
| TypeScript            | Strict compiler settings, typed transports, mutation contexts, router search state and domain models                         |
| TanStack              | Router for routes and URL state, Query for remote state and optimistic rollback, Table for the accessible desktop grid       |
| Testing               | Five integration tests spanning search, overlays, success, rollback and keyboard behaviour                                   |
| REST APIs             | Replaceable fetch client, realistic resources, HTTP failures and status-aware errors                                         |
| Real-time data        | A replaceable subscription transport updates account positions and connection UI through the query cache                     |
| Scalability           | Feature-first organisation, query-key conventions, runtime contracts and route-level loading boundaries                      |
| Fintech understanding | Multi-currency positions, CHF equivalents, value dates, exchange rates, dual control, risk flags and immutable audit records |

## Trade-offs and next steps

- MSW provides a deterministic local service instead of a deployed backend. A production version would swap the transport implementation while retaining schemas and query definitions.
- The live feed is an interval-driven subscription with the same `subscribe` contract a WebSocket or SSE adapter would implement.
- Approval failure is intentionally deterministic on the first action for `APR-2407`, making the rollback visible and reliably testable.
- This focused demo does not include authentication, entitlements or real bank connectivity. Those would come next, along with server-issued idempotency keys, audit signing, observability and end-to-end browser tests in CI.
- Large datasets would move filtering and sorting fully server-side and add row virtualisation when measurement shows it is needed.

## Security note

No paid API, secret key, customer record or real financial account is used. All names, accounts, balances and transactions are fictional deterministic seed data.

## License

Copyright © 2026 Ruidong Yang.

This project is licensed under the MIT License. See `LICENSE` for details.

Third-party software, fonts, icons and starter-derived files retain their
original licenses or terms. See `THIRD_PARTY_NOTICES.md` for details.

"use client";

import {
  Link,
  Outlet,
  RouterProvider,
  createBrowserHistory,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import {
  ArrowRightLeft,
  CheckCheck,
  Command,
  LayoutDashboard,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { ErrorState, Skeleton } from "@/design-system/components";
import { useLiveStatus } from "@/features/realtime/LiveStatusProvider";
import { transactionFiltersSchema } from "@/features/treasury/domain";

const OverviewRoute = lazy(() => import("@/features/overview/OverviewRoute"));
const TransactionsRoute = lazy(
  () => import("@/features/transactions/TransactionsRoute"),
);
const ApprovalsRoute = lazy(
  () => import("@/features/approvals/ApprovalsRoute"),
);

function RouteLoading() {
  return (
    <main className="page" aria-label="Loading page">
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

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const saved = window.localStorage.getItem("helvetia-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
    const nextTheme = saved === "dark" || saved === "light" ? saved : preferred;
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }, []);

  const toggle = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("helvetia-theme", nextTheme);
  };

  return (
    <button
      className="icon-button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
    >
      {theme === "light" ? (
        <Moon aria-hidden="true" />
      ) : (
        <Sun aria-hidden="true" />
      )}
    </button>
  );
}

const navigation = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: ArrowRightLeft },
  { to: "/approvals", label: "Approvals", icon: CheckCheck },
] as const;

function AppShell() {
  const liveStatus = useLiveStatus();
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside className="sidebar" aria-label="Primary navigation">
        <Link to="/overview" className="brand" aria-label="Helvetia Flow home">
          <span className="brand-mark">
            <Command aria-hidden="true" />
          </span>
          <span>
            <strong>Helvetia</strong>
            <small>FLOW</small>
          </span>
        </Link>
        <nav>
          {navigation.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeProps={{ className: "active" }}>
              <Icon aria-hidden="true" />
              {label}
              {label === "Approvals" ? (
                <span className="nav-count">3</span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="sidebar-note-icon">
            <Search aria-hidden="true" />
          </span>
          <p>
            <strong>Morning controls</strong>2 of 3 checks complete
          </p>
          <span className="progress-track">
            <span />
          </span>
        </div>
        <div className="profile">
          <span className="avatar">ER</span>
          <span>
            <strong>Elena Rossi</strong>
            <small>Treasury Lead</small>
          </span>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark">
              <Command aria-hidden="true" />
            </span>
            <strong>Helvetia Flow</strong>
          </div>
          <div
            className={`connection connection-${liveStatus}`}
            role="status"
            aria-live="polite"
          >
            <span />
            {liveStatus === "live"
              ? "Live feed"
              : liveStatus === "offline"
                ? "Offline"
                : "Reconnecting"}
          </div>
          <div className="topbar-actions">
            <span className="environment">PRODUCTION</span>
            <ThemeToggle />
          </div>
        </header>
        <div id="main-content" tabIndex={-1}>
          <Outlet />
        </div>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} activeProps={{ className: "active" }}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

const rootRoute = createRootRoute({
  component: AppShell,
  errorComponent: ({ reset }) => (
    <main className="page">
      <ErrorState
        title="This workspace hit an unexpected error"
        description="No treasury instruction was changed. Reload this view to continue."
        onRetry={reset}
      />
    </main>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/overview" });
  },
});

const overviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/overview",
  component: () => (
    <Suspense fallback={<RouteLoading />}>
      <OverviewRoute />
    </Suspense>
  ),
});

const transactionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/transactions",
  validateSearch: (search) => transactionFiltersSchema.parse(search),
  component: () => (
    <Suspense fallback={<RouteLoading />}>
      <TransactionsRoute />
    </Suspense>
  ),
});

const approvalsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/approvals",
  component: () => (
    <Suspense fallback={<RouteLoading />}>
      <ApprovalsRoute />
    </Suspense>
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  overviewRoute,
  transactionsRoute,
  approvalsRoute,
]);

export function createAppRouter(initialEntries?: string[]) {
  const history =
    initialEntries || typeof window === "undefined"
      ? createMemoryHistory({ initialEntries: initialEntries ?? ["/overview"] })
      : createBrowserHistory();
  return createRouter({ routeTree, history, defaultPreload: "intent" });
}

export type AppRouterInstance = ReturnType<typeof createAppRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouterInstance;
  }
}

export function AppRouter({ router }: { router: AppRouterInstance }) {
  return <RouterProvider router={router} />;
}

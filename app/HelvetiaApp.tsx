"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import {
  AppRouter,
  createAppRouter,
  type AppRouterInstance,
} from "./AppRouter";
import { ErrorState, Skeleton } from "@/design-system/components";
import { LiveStatusProvider } from "@/features/realtime/LiveStatusProvider";

declare global {
  interface Window {
    __helvetiaMockWorker?: Promise<unknown>;
  }
}

function MockApiBoundary({ children }: { children: ReactNode }) {
  const isTest =
    typeof process !== "undefined" && process.env.NODE_ENV === "test";
  const [state, setState] = useState<"starting" | "ready" | "error">(
    isTest ? "ready" : "starting",
  );

  useEffect(() => {
    if (isTest) return;
    let active = true;
    window.__helvetiaMockWorker ??= import("@/mocks/browser").then(
      ({ worker }) =>
        worker.start({
          onUnhandledRequest: "bypass",
          serviceWorker: { url: "/mockServiceWorker.js" },
          quiet: true,
        }),
    );
    window.__helvetiaMockWorker
      .then(() => active && setState("ready"))
      .catch(() => active && setState("error"));
    return () => {
      active = false;
    };
  }, [isTest]);

  if (state === "error") {
    return (
      <main className="boot-state">
        <ErrorState
          title="Secure demo data could not start"
          description="Refresh the page to reconnect the local treasury service."
          onRetry={() => window.location.reload()}
        />
      </main>
    );
  }
  if (state === "starting") {
    return (
      <main className="boot-state" aria-label="Starting treasury workspace">
        <span className="brand brand-centered">
          <span className="brand-mark">HF</span>
          <strong>Helvetia Flow</strong>
        </span>
        <Skeleton className="skeleton-panel" />
      </main>
    );
  }
  return children;
}

export function HelvetiaApp({
  router: providedRouter,
  queryClient: providedQueryClient,
}: {
  router?: AppRouterInstance;
  queryClient?: QueryClient;
}) {
  const [queryClient] = useState(
    () =>
      providedQueryClient ??
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, refetchOnWindowFocus: false },
          mutations: { retry: false },
        },
      }),
  );
  const [router] = useState(() => providedRouter ?? createAppRouter());

  return (
    <MockApiBoundary>
      <QueryClientProvider client={queryClient}>
        <LiveStatusProvider>
          <AppRouter router={router} />
        </LiveStatusProvider>
      </QueryClientProvider>
    </MockApiBoundary>
  );
}

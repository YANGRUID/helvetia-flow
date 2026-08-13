"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Overview } from "../treasury/domain";
import { treasuryKeys } from "../treasury/queries";

export type ConnectionState = "live" | "reconnecting" | "offline";

interface LiveEvent {
  accountCurrency: "CHF" | "EUR" | "USD" | "GBP";
  balanceDelta: number;
}

export interface LiveTransport {
  subscribe(listener: (event: LiveEvent) => void): () => void;
}

export class SimulatedTreasuryStream implements LiveTransport {
  subscribe(listener: (event: LiveEvent) => void) {
    const events: LiveEvent[] = [
      { accountCurrency: "CHF", balanceDelta: 12_480 },
      { accountCurrency: "EUR", balanceDelta: -8_210 },
      { accountCurrency: "USD", balanceDelta: 19_740 },
    ];
    let cursor = 0;
    const timer = window.setInterval(() => {
      listener(events[cursor % events.length]);
      cursor += 1;
    }, 7_500);
    return () => window.clearInterval(timer);
  }
}

const LiveStatusContext = createContext<ConnectionState>("reconnecting");

export function LiveStatusProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ConnectionState>(
    typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "live",
  );
  const transport = useMemo(() => new SimulatedTreasuryStream(), []);

  useEffect(() => {
    const unsubscribe = transport.subscribe((event) => {
      queryClient.setQueryData<Overview>(
        treasuryKeys.overview(),
        (previous) => {
          if (!previous) return previous;
          return {
            ...previous,
            totalBalanceChf: previous.totalBalanceChf + event.balanceDelta,
            asOf: new Date().toISOString(),
            accounts: previous.accounts.map((account) =>
              account.currency === event.accountCurrency
                ? {
                    ...account,
                    balance: account.balance + event.balanceDelta,
                    available: account.available + event.balanceDelta,
                  }
                : account,
            ),
          };
        },
      );
    });
    return unsubscribe;
  }, [queryClient, transport]);

  useEffect(() => {
    let reconnectTimer: number | undefined;
    const goOffline = () => setStatus("offline");
    const reconnect = () => {
      setStatus("reconnecting");
      reconnectTimer = window.setTimeout(() => setStatus("live"), 850);
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", reconnect);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", reconnect);
      window.clearTimeout(reconnectTimer);
    };
  }, []);

  return <LiveStatusContext value={status}>{children}</LiveStatusContext>;
}

export function useLiveStatus() {
  return useContext(LiveStatusContext);
}

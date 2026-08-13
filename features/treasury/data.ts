import type {
  Account,
  Approval,
  AuditEvent,
  Currency,
  Transaction,
} from "./domain";

const counterparties = [
  ["Alpine Grid AG", "CH44 0900 0000 3152 4817 9", "CH"],
  ["Nordhavn Energy A/S", "DK50 0040 0440 1162 43", "DK"],
  ["Meridian Components Ltd", "GB29 NWBK 6016 1331 9268 19", "GB"],
  ["Rheinwerk Logistics GmbH", "DE89 3704 0044 0532 0130 00", "DE"],
  ["Atelier Lumière SAS", "FR14 2004 1010 0505 0001 3M02 606", "FR"],
  ["Northstar Systems Inc.", "US-021000021-8841", "US"],
  ["Lago Verde SA", "IT60 X054 2811 1010 0000 0123 456", "IT"],
  ["Kestrel Ventures BV", "NL91 ABNA 0417 1643 00", "NL"],
] as const;

const currencies: Currency[] = ["CHF", "EUR", "USD", "GBP"];
const rates: Record<Currency, number> = {
  CHF: 1,
  EUR: 0.94,
  USD: 0.81,
  GBP: 1.09,
};

export const seedTransactions: Transaction[] = Array.from(
  { length: 28 },
  (_, index) => {
    const currency = currencies[index % currencies.length];
    const counterparty = counterparties[index % counterparties.length];
    const outbound = index % 3 !== 0;
    const amount = 18_500 + ((index * 47_311) % 620_000);
    const status = (
      index === 2
        ? "review"
        : index === 7
          ? "failed"
          : index % 6 === 0
            ? "processing"
            : index % 9 === 0
              ? "pending"
              : "completed"
    ) as Transaction["status"];
    const timestamp = new Date(
      Date.UTC(2026, 7, 7 - index, 7 + (index % 9), 12),
    );
    const created = new Date(timestamp.getTime() - 48 * 60 * 1000);

    return {
      id: `TX-${String(84291 - index).padStart(6, "0")}`,
      bookedAt: timestamp.toISOString(),
      createdAt: created.toISOString(),
      valueDate: timestamp.toISOString(),
      amount,
      currency,
      convertedAmountChf: Math.round(amount * rates[currency]),
      exchangeRate: rates[currency],
      direction: outbound ? "outbound" : "inbound",
      status,
      counterparty: {
        name: counterparty[0],
        iban: counterparty[1],
        country: counterparty[2],
      },
      accountName: `${currency} Operating · ${currency === "CHF" ? "Zurich" : "Global"}`,
      reference: `${outbound ? "Supplier settlement" : "Customer receipt"} / ${String(index + 31).padStart(4, "0")}`,
      riskFlags:
        index === 2
          ? ["Beneficiary data changed", "Manual review"]
          : index === 11
            ? ["Amount above policy threshold"]
            : [],
      statusHistory: [
        {
          status: "pending",
          at: created.toISOString(),
          note: "Payment instruction received",
        },
        ...(status !== "pending"
          ? [
              {
                status,
                at: timestamp.toISOString(),
                note:
                  status === "completed"
                    ? "Settled through banking partner"
                    : status === "review"
                      ? "Held for treasury review"
                      : status === "failed"
                        ? "Correspondent bank rejected instruction"
                        : "Sent to banking partner",
              },
            ]
          : []),
      ],
    };
  },
);

export const seedAccounts: Account[] = [
  {
    currency: "CHF",
    balance: 12_482_390,
    available: 11_904_220,
    deltaPercent: 1.8,
    ibanSuffix: "4817",
  },
  {
    currency: "EUR",
    balance: 6_874_210,
    available: 6_218_940,
    deltaPercent: -0.4,
    ibanSuffix: "2631",
  },
  {
    currency: "USD",
    balance: 4_156_880,
    available: 3_904_160,
    deltaPercent: 0.9,
    ibanSuffix: "7924",
  },
  {
    currency: "GBP",
    balance: 1_284_560,
    available: 1_106_320,
    deltaPercent: 0.2,
    ibanSuffix: "1088",
  },
];

export const seedCashFlow = Array.from({ length: 30 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 6, 9 + index, 12));
  const inflow = 420_000 + ((index * 138_371) % 780_000);
  const outflow = 360_000 + ((index * 91_729) % 690_000);
  return {
    date: date.toISOString(),
    inflow,
    outflow,
    balance: 21_600_000 + index * 112_000 + inflow - outflow,
  };
});

export const seedApprovals: Approval[] = [
  {
    id: "APR-2411",
    transactionId: "TX-84289",
    beneficiary: "Nordhavn Energy A/S",
    amount: 1_240_000,
    currency: "EUR",
    requestedBy: "Maya Schmid",
    requestedAt: "2026-08-07T08:14:00.000Z",
    reason: "Quarterly energy procurement settlement",
    riskFlags: ["Amount above CHF 1m mandate"],
    status: "pending",
  },
  {
    id: "APR-2409",
    transactionId: "TX-84280",
    beneficiary: "Northstar Systems Inc.",
    amount: 680_000,
    currency: "USD",
    requestedBy: "Leon Fischer",
    requestedAt: "2026-08-07T07:26:00.000Z",
    reason: "Cloud infrastructure annual commitment",
    riskFlags: ["New beneficiary", "Non-EEA destination"],
    status: "pending",
  },
  {
    id: "APR-2407",
    transactionId: "TX-84271",
    beneficiary: "Rheinwerk Logistics GmbH",
    amount: 415_800,
    currency: "EUR",
    requestedBy: "Sofia Meier",
    requestedAt: "2026-08-07T06:41:00.000Z",
    reason: "Cross-border logistics settlement",
    riskFlags: ["Banking partner latency"],
    status: "pending",
  },
];

export const seedAudit: AuditEvent[] = [
  {
    id: "AUD-0917",
    approvalId: "APR-2398",
    action: "Approved transfer to Alpine Grid AG",
    actor: "Elena Rossi",
    at: "2026-08-07T06:18:00.000Z",
  },
  {
    id: "AUD-0916",
    approvalId: "APR-2395",
    action: "Rejected transfer — documentation incomplete",
    actor: "Jonas Keller",
    at: "2026-08-06T15:52:00.000Z",
  },
  {
    id: "AUD-0915",
    approvalId: "APR-2391",
    action: "Approved transfer to Atelier Lumière SAS",
    actor: "Elena Rossi",
    at: "2026-08-06T13:11:00.000Z",
  },
];

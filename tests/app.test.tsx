import { QueryClient } from "@tanstack/react-query";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { createAppRouter } from "@/app/AppRouter";
import { HelvetiaApp } from "@/app/HelvetiaApp";

afterEach(cleanup);

function renderRoute(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const router = createAppRouter([path]);
  return render(<HelvetiaApp router={router} queryClient={queryClient} />);
}

describe("Helvetia Flow", () => {
  it("filters transactions and preserves the query in URL state", async () => {
    const user = userEvent.setup();
    renderRoute("/transactions");

    const search = await screen.findByRole("searchbox", {
      name: /search transactions/i,
    });
    await user.type(search, "Rheinwerk");

    expect(
      await screen.findAllByText("Rheinwerk Logistics GmbH"),
    ).not.toHaveLength(0);
    await waitFor(() =>
      expect(screen.queryByText("Alpine Grid AG")).not.toBeInTheDocument(),
    );
    expect(search).toHaveValue("Rheinwerk");
  });

  it("opens a transaction detail drawer", async () => {
    const user = userEvent.setup();
    renderRoute("/transactions");

    const row = await screen.findByRole("row", {
      name: /open TX-084291 with Alpine Grid AG/i,
    });
    await user.click(row);

    const drawer = await screen.findByRole("dialog", { name: "TX-084291" });
    expect(
      await within(drawer).findByText("CH44 0900 0000 3152 4817 9"),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByRole("heading", { name: /status history/i }),
    ).toBeInTheDocument();
  });

  it("approves a transfer and records the decision", async () => {
    const user = userEvent.setup();
    renderRoute("/approvals");

    const cardTitle = await screen.findByRole("heading", {
      name: "Nordhavn Energy A/S",
    });
    const card = cardTitle.closest("article");
    expect(card).not.toBeNull();
    await user.click(
      within(card as HTMLElement).getByRole("button", {
        name: "Approve transfer",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Confirm approve" }));

    expect(await screen.findByText(/Submitting decision/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/Nordhavn Energy A\/S was approved/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Nordhavn Energy A/S" }),
    ).not.toBeInTheDocument();
  });

  it("rolls back a failed optimistic approval", async () => {
    const user = userEvent.setup();
    renderRoute("/approvals");

    const cardTitle = await screen.findByRole("heading", {
      name: "Rheinwerk Logistics GmbH",
    });
    const card = cardTitle.closest("article");
    await user.click(
      within(card as HTMLElement).getByRole("button", {
        name: "Approve transfer",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Confirm approve" }));

    expect(
      await screen.findByText(
        /Approving transfer to Rheinwerk Logistics GmbH/i,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(/timed out/i);
    expect(
      screen.getByRole("heading", { name: "Rheinwerk Logistics GmbH" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Approving transfer to Rheinwerk Logistics GmbH/i),
    ).not.toBeInTheDocument();
  });

  it("closes the accessible confirmation dialog with Escape", async () => {
    const user = userEvent.setup();
    renderRoute("/approvals");

    const cardTitle = await screen.findByRole("heading", {
      name: "Northstar Systems Inc.",
    });
    const card = cardTitle.closest("article");
    await user.click(
      within(card as HTMLElement).getByRole("button", { name: "Reject" }),
    );

    const dialog = screen.getByRole("alertdialog", {
      name: /reject this transfer/i,
    });
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Close dialog" }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});

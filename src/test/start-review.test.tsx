import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LetterSessionProvider } from "@/components/letter-session";
import { ownConsent } from "@/config/consent";
import { Route } from "@/routes/index";

const { analyze } = vi.hoisted(() => ({ analyze: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => analyze }));
vi.mock("@/lib/analyze-letter.functions", () => ({ analyzeLetter: {}, getAccessMode: async () => ({ mode: "offen" }) }));
vi.mock("@/lib/prepare-letter", () => ({ prepareLetter: async () => [] }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Einstellungen erst in der lokalen Briefprüfung", () => {
  it("sendet erst nach Prüfung und Zustimmung mit korrigiertem Ankunftsdatum und standardmäßig ohne Übersetzung", async () => {
    analyze.mockResolvedValue({ ok: true, letter: {} });
    const root = createRootRoute({ component: Outlet });
    const index = createRoute({ getParentRoute: () => root, path: "/", component: Route.options.component as never });
    const result = createRoute({ getParentRoute: () => root, path: "/ergebnis", component: () => null });
    const router = createRouter({ routeTree: root.addChildren([index, result]), history: createMemoryHistory({ initialEntries: ["/"] }) });
    render(<LetterSessionProvider><RouterProvider router={router as never}/></LetterSessionProvider>);
    fireEvent.click(await screen.findByRole("button", { name: "Lieber Text einfügen" }));
    fireEvent.change(screen.getByLabelText("Text aus dem Brief"), { target: { value: "Bitte Unterlagen bringen." } });
    fireEvent.click(screen.getByRole("button", { name: "Brief prüfen und schwärzen" }));
    const arrival = await screen.findByLabelText("Wann kam der Brief an?");
    fireEvent.change(arrival, { target: { value: "2026-11-27" } });
    fireEvent.click(screen.getByRole("button", { name: "Text geprüft" }));
    fireEvent.click(screen.getByRole("radio", { name: "Mein eigener Brief" }));
    expect(analyze).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: ownConsent }));
    fireEvent.click(screen.getByRole("button", { name: "An die KI senden" }));
    await waitFor(() => expect(analyze).toHaveBeenCalledWith({ data: expect.objectContaining({ arrivalDate: "2026-11-27", text: "Bitte Unterlagen bringen." }) }));
    await waitFor(() => expect(router.state.location.href).toBe("/ergebnis?sprache=de"));
    expect(analyze).toHaveBeenCalledTimes(1);
  });
});
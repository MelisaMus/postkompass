import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OcrTextReview } from "@/components/ocr-text-review";
import { ownConsent } from "@/config/consent";

afterEach(cleanup);
describe("Geprüfter OCR-Text", () => {
  it("sendet erst nach Prüfung aller Texte und Zustimmung ausschließlich bearbeiteten Text", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    render(<OcrTextReview pages={[{ image: "data:image/jpeg;base64,ORIGINAL", text: "Frau Erika Beispiel\nBitte antworten.", confidence: 65, words: [{ text: "antworten", confidence: 50 }] }, { image: "data:image/jpeg;base64,SECOND", text: "Zweite Seite.", confidence: 90, words: [] }]} extraText="" language="ro" onBack={vi.fn()} onCancel={vi.fn()} onSend={send}/>);
    const button = screen.getByRole("button", { name: "An die KI senden" });
    expect(button).toBeDisabled();
    expect(send).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Alle Vorschläge ersetzen" }));
    fireEvent.click(screen.getByRole("button", { name: "Text von Seite 1 geprüft" }));
    expect(screen.queryByRole("radio", { name: "Mein eigener Brief" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Text von Seite 2 geprüft" }));
    fireEvent.click(screen.getByRole("radio", { name: "Mein eigener Brief" }));
    expect(button).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: ownConsent }));
    expect(button).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Erkannter Text – Seite 1"), { target: { value: "Bitte antworten." } });
    expect(button).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Text von Seite 1 geprüft" }));
    expect(screen.getByRole("checkbox", { name: ownConsent })).not.toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: ownConsent }));
    fireEvent.click(button);
    await waitFor(() => expect(send).toHaveBeenCalledWith([], "--- Seite 1 ---\nBitte antworten.\n\n--- Seite 2 ---\nZweite Seite."));
    expect(send).toHaveBeenCalledOnce();
  });
  it("sendet beim Abbrechen nichts", () => {
    const send = vi.fn(); const cancel = vi.fn();
    render(<OcrTextReview pages={[{ image: "", text: "Brief", confidence: 100, words: [] }]} extraText="" language="de" onBack={vi.fn()} onCancel={cancel} onSend={send}/>);
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(send).not.toHaveBeenCalled(); expect(cancel).toHaveBeenCalledOnce();
  });
});
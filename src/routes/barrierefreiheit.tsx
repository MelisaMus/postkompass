import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BriefShell } from "@/components/brief-shell";
import { legal } from "@/config/legal";
import { languages } from "@/config/languages";

export const Route = createFileRoute("/barrierefreiheit")({
  head: () => ({ meta: [
    { title: "Barrierefreiheit | Postkompass" },
    { name: "description", content: "Erklärung zur Barrierefreiheit von Postkompass: Stand, bekannte Einschränkungen, Selbstbewertung und Kontakt für Barrieren." },
    { property: "og:title", content: "Barrierefreiheit | Postkompass" },
    { property: "og:description", content: "Stand der Barrierefreiheit, bekannte Einschränkungen und Kontakt für Rückmeldungen zu Postkompass." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <BriefShell steps={false}><main id="hauptinhalt" className="page-main legal-page">
    <Link to="/" className="legal-back"><ArrowLeft size={18}/> Zur Startseite</Link>
    <h1>Erklärung zur Barrierefreiheit</h1>
    <p>Diese Erklärung gilt für die Web-App Postkompass.</p>
    <p className="mt-4">Postkompass ist ein privates, nicht kommerzielles Projekt. Wir sind gesetzlich nicht verpflichtet, eine solche Erklärung zu veröffentlichen. Wir orientieren uns trotzdem an der BITV 2.0 und den WCAG 2.1 (Stufe AA), weil die App für alle gut nutzbar sein soll.</p>
    <section aria-labelledby="accessibility-status">
      <h2 id="accessibility-status">Stand der Barrierefreiheit</h2>
      <p>Postkompass ist teilweise barrierefrei.</p>
    </section>
    <section aria-labelledby="accessibility-strengths">
      <h2 id="accessibility-strengths">Was schon gut funktioniert</h2>
      <ul className="list-disc pl-6 space-y-2">
        <li>Gut lesbare Schrift (Atkinson Hyperlegible), starke Kontraste, große Schaltflächen</li>
        <li>Ergebnisse in Leichtem Deutsch und in {languages.length} Sprachen</li>
        <li>Bedienung mit der Tastatur auf den wichtigsten Seiten</li>
      </ul>
    </section>
    <section aria-labelledby="accessibility-limitations">
      <h2 id="accessibility-limitations">Bekannte Einschränkungen</h2>
      <ul className="list-disc pl-6 space-y-2">
        <li>Das Schwärzen im Bild ist mit Tastatur und Screenreader nur eingeschränkt möglich.</li>
        <li>Übersetzungen werden mit KI erstellt und sind nicht immer vollständig in einfacher Sprache.</li>
        <li>Hochgeladene Briefe sind Bilder. Ihr Inhalt ist für Screenreader erst nach der Auswertung lesbar.</li>
      </ul>
      <p className="mt-4">Wir arbeiten daran, diese Punkte zu verbessern.</p>
    </section>
    <section aria-labelledby="accessibility-assessment">
      <h2 id="accessibility-assessment">Wie wurde geprüft?</h2>
      <p>Die Erklärung beruht auf einer Selbstbewertung mit Tastatur, Screenreader NVDA/VoiceOver und automatischen Prüfwerkzeugen.</p>
      <p>Erstellt am: <time dateTime="2026-11-30">30.11.2026</time> · Zuletzt geprüft am: <time dateTime="2026-11-30">30.11.2026</time></p>
    </section>
    <section aria-labelledby="accessibility-contact">
      <h2 id="accessibility-contact">Barriere gefunden?</h2>
      <p>Schreiben Sie uns bitte, wenn etwas für Sie nicht funktioniert:</p>
      <address>{legal.anbieterName} · <a href={`mailto:${legal.email}`}>{legal.email}</a></address>
      <p>Wir antworten in der Regel innerhalb von zwei Tagen.</p>
    </section>
  </main></BriefShell>,
});
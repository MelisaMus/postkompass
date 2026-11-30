import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BriefShell } from "@/components/brief-shell";

export const Route = createFileRoute("/barrierefreiheit")({
  head: () => ({ meta: [
    { title: "Barrierefreiheit | Postkompass" },
    { name: "description", content: "Informationen zur Erklärung zur Barrierefreiheit von Postkompass." },
    { property: "og:title", content: "Barrierefreiheit | Postkompass" },
    { property: "og:description", content: "Die Erklärung zur Barrierefreiheit von Postkompass wird vorbereitet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <BriefShell steps={false}><main id="hauptinhalt" className="page-main legal-page">
    <Link to="/" className="legal-back"><ArrowLeft size={18}/> Zur Startseite</Link>
    <h1>Barrierefreiheit</h1>
    <p>Erklärung zur Barrierefreiheit folgt.</p>
  </main></BriefShell>,
});
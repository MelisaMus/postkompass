import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BriefShell } from "@/components/brief-shell";

export const Route = createFileRoute("/ueber-uns")({
  head: () => ({ meta: [
    { title: "Über uns | Postkompass" },
    { name: "description", content: "Die persönliche Geschichte hinter Postkompass und der Idee, Behördenbriefe gemeinsam zu verstehen." },
    { property: "og:title", content: "Über uns | Postkompass" },
    { property: "og:description", content: "Warum Melisa Mustafovic-Brüstle Postkompass ins Leben gerufen hat." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AboutPage,
});

function AboutPage() {
  return <BriefShell steps={false}><main id="hauptinhalt" className="page-main legal-page">
    <Link to="/" className="legal-back"><ArrowLeft size={18}/> Zur Startseite</Link>
    <h1>Warum es Postkompass gibt</h1>
    <p>Mit 15 Jahren kam ich als Kriegsflüchtling aus Bosnien nach Deutschland. Schon damals habe ich Behördenbriefe für meine Eltern und meine Familie übersetzt.</p>
    <p className="mt-4">Heute arbeite ich seit vielen Jahren nebenberuflich und oft ehrenamtlich als Dolmetscherin. Ich weiß, wie viel Sorge ein unverständlicher Brief auslöst. Postkompass soll helfen, ihn gemeinsam zu verstehen – und den nächsten Schritt zu kennen.</p>
    <p className="mt-4 font-bold">Melisa Mustafovic-Brüstle</p>
  </main></BriefShell>;
}
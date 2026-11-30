import { Link } from "@tanstack/react-router";
import { Compass, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { legal } from "@/config/legal";

/** Shared navigation and footer for all Postkompass pages. */
export function StartShell({ children }: { children: ReactNode }) {
  return <div className="home-shell">
    <a className="home-skip" href="#hauptinhalt">Zum Inhalt</a>
    <header className="home-header">
      <div className="home-header-inner">
        <Link to="/" className="home-brand" aria-label="Postkompass – Startseite">
          <Compass aria-hidden="true" strokeWidth={1.8}/>
          <span><strong>Postkompass<em className="home-beta">Testphase</em></strong><span>Orientierung bei Behördenpost</span></span>
        </Link>
        <nav aria-label="Hauptnavigation" className="home-navigation">
          <Link to="/" hash="so-funktionierts"><span className="home-mobile">So geht’s</span><span className="home-desktop">So funktioniert’s</span></Link>
          <Link to="/ueber-uns" className="home-desktop">Über uns</Link>
        </nav>
      </div>
    </header>
    {children}
    <footer className="home-footer">
      <div className="home-footer-inner">
        <nav aria-label="Rechtliches und Kontakt">
          <Link to="/impressum">Impressum</Link>
          <Link to="/datenschutz">Datenschutz</Link>
          <Link to="/barrierefreiheit">Barrierefreiheit</Link>
          <a href={`mailto:${legal.email}`}>Kontakt</a>
          <a href="https://github.com/MelisaMus/briefeverstehen" target="_blank" rel="noopener noreferrer">Offener Quellcode<ExternalLink size={14} aria-hidden="true"/></a>
        </nav>
        <span>© 2026 Postkompass</span>
      </div>
    </footer>
  </div>;
}
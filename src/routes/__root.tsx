import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { BriefShell } from "@/components/brief-shell";
import { Button } from "@/components/ui/button";
import { LetterSessionProvider } from "@/components/letter-session";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <BriefShell steps={false}><main id="hauptinhalt" className="page-main status-page">
      <h1>Seite nicht gefunden</h1>
      <p>Diese Seite gibt es nicht oder sie wurde verschoben.</p>
      <div className="status-actions"><Button asChild variant="action" size="touch"><Link to="/">Zur Startseite</Link></Button></div>
    </main></BriefShell>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <BriefShell steps={false}><main id="hauptinhalt" className="page-main status-page">
        <h1>Die Seite konnte nicht geladen werden.</h1>
        <p>Bitte versuche es erneut oder gehe zurück zur Startseite.</p>
        <div className="status-actions">
          <Button variant="action" size="touch"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Erneut versuchen
          </Button>
          <Button asChild variant="upload" size="touch"><a href="/">Zur Startseite</a></Button>
        </div>
    </main></BriefShell>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Postkompass – Orientierung bei Behördenpost" },
      { name: "description", content: "Deutsche Behördenbriefe gemeinsam in Leichtem Deutsch und deiner Sprache verstehen." },
      { property: "og:title", content: "Postkompass" },
      { property: "og:description", content: "Behördenbriefe verständlich machen. Eine Hilfe für Fachkräfte und Familien." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <LetterSessionProvider><Outlet /></LetterSessionProvider>
      <Toaster position="bottom-center" />
    </QueryClientProvider>
  );
}

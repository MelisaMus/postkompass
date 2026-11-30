import type { ReactNode } from "react";
import { StartShell } from "@/components/start-shell";
import { LetterProgress } from "@/components/letter-progress";

export function BriefShell({ children, result = false, steps = true }: { children: ReactNode; result?: boolean; steps?: boolean }) {
  return <StartShell>
    {steps && <LetterProgress current={result ? 4 : 1}/>}
    {children}
  </StartShell>;
}
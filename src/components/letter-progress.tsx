import { Check } from "lucide-react";

const stages = ["Brief hinzufügen", "Schwärzen und prüfen", "Einwilligen", "Verstehen"];

export function LetterProgress({ current }: { current: 1 | 2 | 3 | 4 }) {
  return <nav className="letter-progress" aria-label="Fortschritt">
    <ol>{stages.map((stage, index) => {
      const number = index + 1;
      return <li key={stage} className={number === current ? "current" : number < current ? "complete" : ""} aria-current={number === current ? "step" : undefined}>
        <span className="progress-number" aria-hidden="true">{number < current ? <Check size={18}/> : number}</span>
        <span>{stage}</span>
      </li>;
    })}</ol>
  </nav>;
}
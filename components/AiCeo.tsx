"use client";
import { useState } from "react";
import { FIELDS, Team } from "@/lib/sim";
import { competitorBrief } from "@/lib/store";
import { useIndustry } from "@/lib/useIndustry";
import Typewriter, { RobotWriting } from "./Typewriter";

const label = (id: string) => FIELDS.find((f) => f[0] === id)?.[1] ?? id.replace(/^p(\d)(\w+)Qty$/, "Units of P$1 to $2");

// AI CEO: proposes next quarter's plan for this company. Nothing changes until the team applies it.
export default function AiCeo({ teams, idx, t, apply }: { teams: Team[]; idx: number; t: Team; apply: (d: Record<string, string>, note: string) => void }) {
  const { t: w } = useIndustry();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<{ reasoning: string; decisions: Record<string, string> } | null>(null);

  const ask = async () => {
    setBusy(true); setError(""); setPlan(null);
    try {
      const res = await fetch("/api/competitor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(competitorBrief(teams.map((x, i) => (i === idx ? t : x)), idx)) });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Something went wrong.");
      else setPlan(data);
    } catch { setError("Could not reach the AI. Check your connection and try again."); }
    finally { setBusy(false); }
  };

  const changes = plan ? Object.entries(plan.decisions).filter(([id, v]) => String(t.d[id]) !== v) : [];
  return (
    <section className="card" aria-labelledby="ceo-h">
      <h2 id="ceo-h" className="font-semibold">AI CEO</h2>
      <p className="max-w-3xl text-sm text-mute">An AI chief executive reads your results, your rivals and the economy, then proposes next quarter&apos;s plan. You stay in charge: nothing changes until you apply it.</p>
      {!t.report ? <p className="mt-3 text-sm text-mute">Generate this quarter&apos;s report first, so the AI CEO has results to work from.</p> : (
        <button className="btn btn-primary mt-3" disabled={busy} onClick={ask}>{busy ? "Thinking…" : plan ? "Ask again" : "Ask the AI CEO for a plan"}</button>
      )}
      {busy && <div className="scan-line mt-3 rounded-md bg-stone-50 px-4 py-2"><RobotWriting label="AI CEO is reviewing the business" /></div>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {plan && (
        <div className="mt-4">
          <p className="text-sm"><span className="font-semibold">CEO&apos;s view: </span><Typewriter text={plan.reasoning} speed={12} /></p>
          {changes.length ? (
            <>
              <table className="tbl mt-3">
                <thead><tr><th className="!text-left">Decision</th><th>Now</th><th>Proposed</th></tr></thead>
                <tbody>{changes.map(([id, v]) => <tr key={id}><td className="!text-left">{w(label(id))}</td><td>{t.d[id] || "—"}</td><td className="font-semibold">{v}</td></tr>)}</tbody>
              </table>
              <div className="mt-3 flex gap-2">
                <button className="btn btn-primary" onClick={() => { apply(Object.fromEntries(changes), plan.reasoning); setPlan(null); }}>Apply plan</button>
                <button className="btn" onClick={() => setPlan(null)}>Dismiss</button>
              </div>
            </>
          ) : <p className="mt-2 text-sm text-mute">The CEO would keep your current decisions.</p>}
        </div>
      )}
    </section>
  );
}

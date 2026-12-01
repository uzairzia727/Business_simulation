import { POSITIONS, PositionId } from "@/lib/sim";

// Live interview: the AI plays the candidate. Answer quality follows the candidate's hidden skill,
// so a good interviewer can tell strong from weak candidates by talking to them.
const MODEL = process.env.COMPETITOR_MODEL || "openai/gpt-oss-20b";
type Msg = { role: "user" | "assistant"; content: string };
type Body = { position: PositionId; candidate: { name: string; years: number; education: string; lastRole: string; skill: number }; messages: Msg[] };

export async function POST(req: Request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return Response.json({ error: "Live interviews need GROQ_API_KEY in the environment." }, { status: 503 });
  const { position, candidate: c, messages } = (await req.json()) as Body;
  if (!(position in POSITIONS) || !c?.name || !Array.isArray(messages) || !messages.length) return Response.json({ error: "Bad interview request." }, { status: 400 });

  const level = c.skill >= 75 ? "excellent: specific, structured answers with real examples and numbers"
    : c.skill >= 55 ? "decent: reasonable answers, some examples, occasionally vague"
    : "weak: vague, generic answers, few real examples, sometimes misses the point of the question";
  const system = `You are ${c.name}, a job candidate in Pakistan interviewing for ${POSITIONS[position].name} (${POSITIONS[position].effect}).
Background: ${c.years} years' experience, ${c.education}, last role: ${c.lastRole}.
Your true ability is ${level}. Answer the interviewer's questions in character, in 2-4 sentences, plain English.
Never mention scores, skill numbers or that you are an AI. Stay in role even if asked about it.`;

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: MODEL, temperature: 0.7, max_tokens: 1200, reasoning_effort: "low",
      messages: [{ role: "system", content: system }, ...messages.slice(-12).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 600) }))],
    }),
  });
  if (res.status === 429) return Response.json({ error: "Free AI quota reached for this minute. Try again shortly." }, { status: 429 });
  if (!res.ok) { console.error("interview:", res.status, (await res.text()).slice(0, 300)); return Response.json({ error: `AI error (${res.status}).` }, { status: 502 }); }
  const reply: string = (await res.json()).choices?.[0]?.message?.content ?? "";
  return Response.json({ reply: reply.trim().slice(0, 1200) || "Sorry, could you repeat the question?" });
}

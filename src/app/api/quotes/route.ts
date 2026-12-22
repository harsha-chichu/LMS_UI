import { requireUser } from "@/lib/auth";
import { fetchZenQuotes } from "@/lib/zenquotes";

/** Quotes for the scoring screen. When ZenQuotes is down the client keeps its built-in list. */
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    return Response.json(await fetchZenQuotes(), { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (err) {
    console.warn("[quotes]", err instanceof Error ? err.message : err);
    return Response.json({ error: "quotes are unavailable" }, { status: 503 });
  }
}

export const runtime = "nodejs";

/** Process liveness only; dependency readiness is checked separately. */
export function GET() {
  const stackId = process.env.CONCUR_STACK_ID;
  return Response.json({ status: "ok" }, {
    headers: stackId ? { "X-Concur-Stack": stackId, "Cache-Control": "no-store" } : { "Cache-Control": "no-store" },
  });
}

export const runtime = "nodejs";

/** Process liveness only; dependency readiness is checked separately. */
export function GET() {
  return Response.json({ status: "ok" });
}

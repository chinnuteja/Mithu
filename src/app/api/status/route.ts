import { liveConfig } from "@/lib/live/config";

export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({ live: liveConfig().configured }, { headers: { "Cache-Control": "no-store" } });
}

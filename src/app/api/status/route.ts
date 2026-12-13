import { liveConfig, theatreCapabilities } from "@/lib/live/config";

export const dynamic = "force-dynamic";
export function GET() {
  const capabilities=theatreCapabilities(liveConfig());
  return Response.json({live:capabilities.transcription,...capabilities}, { headers: { "Cache-Control": "no-store" } });
}

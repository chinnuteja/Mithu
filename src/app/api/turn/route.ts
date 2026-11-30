import { handleReport, handleTurn } from "@/lib/live/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = handleTurn;
export const GET = handleReport;

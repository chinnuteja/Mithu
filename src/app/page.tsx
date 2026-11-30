import { connection } from "next/server";
import { MithuDemo } from "@/components/MithuDemo";
import { MithuLive } from "@/components/MithuLive";
import { availableTurnAudio } from "@/lib/demoMedia";
import { liveConfig } from "@/lib/live/config";

export default async function Home({ searchParams }: PageProps<"/">) {
  await connection();
  const { mode } = await searchParams;
  const config = liveConfig();
  const available = config.configured || config.mock;
  if (mode === "live" && available) return <MithuLive mock={config.mock} />;
  return <MithuDemo liveVoiceKeys={available} audioTurnIds={availableTurnAudio()} />;
}

import { connection } from "next/server";
import { MithuDemo } from "@/components/MithuDemo";
import { availableTurnAudio } from "@/lib/demoMedia";

export default async function Home() {
  // Read env at request time so adding keys to .env needs no rebuild.
  await connection();
  const liveVoiceKeys = Boolean(process.env.SARVAM_API_KEY && process.env.LLM_API_KEY);
  return <MithuDemo liveVoiceKeys={liveVoiceKeys} audioTurnIds={availableTurnAudio()} />;
}

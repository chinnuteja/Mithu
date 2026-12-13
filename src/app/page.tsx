import {connection} from "next/server";
import {PaperTheatre} from "@/components/PaperTheatre";
import {liveConfig,theatreCapabilities} from "@/lib/live/config";
export default async function Home({searchParams}:PageProps<"/">){
  await connection();
  const {mode,variant}=await searchParams;
  const seed=typeof variant==="string"&&/^\d{1,9}$/.test(variant)?Number(variant):undefined;
  const capabilities=theatreCapabilities(liveConfig()),available=capabilities.transcription;
  return <PaperTheatre key={mode==="live"&&available?"live":mode==="offline"?"offline":"demo"} capabilities={capabilities} offline={mode==="offline"} variantSeed={seed} live={mode==="live"&&available}/>;
}


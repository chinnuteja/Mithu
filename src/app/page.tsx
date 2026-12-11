import {connection} from "next/server";
import {PaperTheatre} from "@/components/PaperTheatre";
import {liveConfig} from "@/lib/live/config";
export default async function Home({searchParams}:PageProps<"/">){
  await connection();
  const {mode}=await searchParams;
  const cfg=liveConfig(), available=Boolean(cfg.provider&&cfg.configured)||cfg.mock;
  return <PaperTheatre key={mode==="live"&&available?"live":"demo"} available={available} live={mode==="live"&&available}/>;
}


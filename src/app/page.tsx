import {connection} from "next/server";
import {PaperTheatre} from "@/components/PaperTheatre";
import {liveConfig} from "@/lib/live/config";
export default async function Home({searchParams}:PageProps<"/">){
  await connection();
  const {mode,variant}=await searchParams;
  const seed=typeof variant==="string"&&/^\d{1,9}$/.test(variant)?Number(variant):undefined;
  const cfg=liveConfig(), available=Boolean(cfg.provider&&cfg.configured)||cfg.mock;
  return <PaperTheatre key={mode==="live"&&available?"live":mode==="offline"?"offline":"demo"} available={available} offline={mode==="offline"} variantSeed={seed} live={mode==="live"&&available}/>;
}


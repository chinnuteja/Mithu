import {ParentEvidence} from "@/components/ParentEvidence";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ParentDesk } from "@/components/ParentDesk";
import report from "@/data/parentNote.json";
import { hasDemoAudio } from "@/lib/demoMedia";

export const metadata: Metadata = { title: "Papa's voice note · Mithu" };

export default async function ParentPage({searchParams}:PageProps<"/parent">) {
  if ((await searchParams).sample !== "1") return <ParentEvidence/>;
  await connection();
  return <><p className="sample-class-label">Sample class · example parent note</p><ParentDesk audio={{
    hi: hasDemoAudio(report.hindiAudio) ? report.hindiAudio : undefined,
    kn: hasDemoAudio(report.kannadaAudio) ? report.kannadaAudio : undefined,
  }} /></>;
}

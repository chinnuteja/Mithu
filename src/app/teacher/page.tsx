import {TheatreReport} from "@/components/TheatreReport";
import type { Metadata } from "next";
import { TeacherDesk } from "@/components/TeacherDesk";

export const metadata: Metadata = { title: "The teacher's morning · Mithu" };

export default async function TeacherPage({searchParams}:PageProps<"/teacher">) {
  if ((await searchParams).sample !== "1") return <TheatreReport teacher/>;
  return <TeacherDesk />;
}

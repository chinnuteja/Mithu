import type { Metadata } from "next";
import { TeacherDesk } from "@/components/TeacherDesk";

export const metadata: Metadata = { title: "The teacher's morning · Mithu" };

export default function TeacherPage() {
  return <TeacherDesk />;
}

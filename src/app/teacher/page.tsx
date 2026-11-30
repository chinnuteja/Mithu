import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "The teacher's morning · Mithu" };

export default function TeacherPage() {
  return (
    <ComingSoon
      art="teacher"
      eyebrow="For teachers"
      title="The teacher's morning"
      description="Before class, the teacher sees which ideas each child truly explained last night, and who only recited the textbook."
      points={[
        "One glance: which idea the class is stuck on",
        "Rote answers flagged, never punished",
        "Pick tomorrow's chapter once; Mithu does the calls",
      ]}
    />
  );
}

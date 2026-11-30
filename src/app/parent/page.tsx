import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Papa's voice note · Mithu" };

export default function ParentPage() {
  return (
    <ComingSoon
      emoji="🎧"
      eyebrow="For parents"
      title="Papa's voice note"
      description="After every call, parents get a 30-second WhatsApp voice note in their own language: what their child explained, and one question to ask at dinner."
      points={[
        "In Hindi, Tamil, Telugu, Marathi, Bengali and more",
        "Plays the child's own best explanation",
        "No app to install, no dashboards to read",
      ]}
    />
  );
}

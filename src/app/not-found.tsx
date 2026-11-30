import Link from "next/link";
import { DoodleDefs, Tape } from "@/components/Doodles";
import { MithuFace } from "@/components/MithuDoodle";

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center px-6 py-12">
      <DoodleDefs boil={false} />
      <article className="nb-sheet nb-shadow w-full max-w-[480px] -rotate-1 px-9 py-10 text-ink sm:px-14">
        <Tape style={{ top: -10, left: "40%", width: 88, transform: "rotate(-6deg)" }} />
        <MithuFace className="w-24" mood="confused" />
        <h1 className="hand mt-4 text-[clamp(2rem,6vw,3.15rem)] leading-tight font-bold">Mithu lost this page</h1>
        <p className="hand mt-3 mb-6 text-xl">Come back to the homework desk. Mithu is still waiting for your call.</p>
        <Link href="/" className="follow-chit hand">Back to the desk →</Link>
      </article>
    </main>
  );
}

import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { demoCall } from "@/lib/content";
import { applyLiveTurn, emptyLiveEvents, liveScene } from "@/lib/live/liveScene";
import { reply, type LiveTurn } from "@/lib/live/protocol";
import { DRAW_TOTAL_MS, sceneAt, type SceneState } from "@/lib/scene";
import { buildTimeline } from "@/lib/timeline";
import { DiagramPage } from "./DiagramPage";
import { MithuPage } from "./MithuPage";

function notebook(scene: SceneState) {
  return renderToStaticMarkup(
    <>
      <MithuPage scene={scene} drawing={false} rating={null} />
      <DiagramPage scene={scene} labels={scene.labels} results={null} notes={scene.notes} now={scene.time} />
    </>,
  );
}

it("renders timeline and live event projections through the same notebook pages", () => {
  const now = 1000;
  const idea = { id: "sun", childLabel: "paani ko garam" } as const;
  const turn: LiveTurn = {
    id: "test", revision: 1, transcript: "Suraj paani ko garam karta hai.",
    reply: reply("Wah! Ab kya hoga?", "वाह! अब क्या होगा?", "Wow! What happens next?", { ideaUpdates: [idea] }),
    askedIdea: "vapour", eraseWhatIf: null,
    result: { explained: [idea], unheard: [], roteCount: 0, noisyCount: 0, whatIfSeen: [] },
  };
  const live = liveScene(applyLiveTurn(emptyLiveEvents(), turn, now), now + DRAW_TOTAL_MS + 100);
  const timeline = buildTimeline(demoCall.turns, demoCall.gapMs);
  const demo = sceneAt(timeline, timeline.total);
  for (const scene of [demo, live]) {
    const html = notebook(scene);
    expect(html).toContain("Notebook page: water cycle diagram");
    expect(html).toContain(scene.labels.sun.split(" ")[0]);
  }
  expect(notebook(live)).toContain("Own words ✓");
  expect(notebook(live)).toContain("Wah!");
});

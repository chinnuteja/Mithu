import { stripState, type SceneState } from "./scene";

export const ROTE_QUESTION = "Par iska matlab kya hai? Apne words mein batao!";
export const ROTE_TRANSLATION = "But what does it mean? Tell me in your own words!";

export function stripIsGone(scene: SceneState): boolean {
  return stripState(scene) === "gone";
}

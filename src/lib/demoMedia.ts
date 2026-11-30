import { existsSync } from "node:fs";
import { join } from "node:path";
import { demoCall } from "./content";

export function hasDemoAudio(source?: string): boolean {
  return Boolean(source && /^\/demo\/[\w-]+\.mp3$/.test(source) && existsSync(join(process.cwd(), "public", source)));
}

export function availableTurnAudio(): string[] {
  return demoCall.turns.filter((turn) => hasDemoAudio(turn.audioSrc)).map((turn) => turn.id);
}

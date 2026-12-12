export const recipeIds = ["shop", "experiment", "builder", "sorter", "clock", "journey", "story", "judge"] as const;
export type RecipeId = typeof recipeIds[number];
export const difficulties = ["intro", "practice", "challenge"] as const;
export type Difficulty = typeof difficulties[number];
export type Evidence = { ideaId: string; action: string };
export type Applied<State> = { ok: true; state: State; evidence: Evidence[] };
export type Blocked<State> = { ok: false; state: State; reason: string };
export type Result<State> = Applied<State> | Blocked<State>;

export interface Recipe<State, Action, Params> {
  id: RecipeId;
  difficulties: readonly Difficulty[];
  start(params: Params): State;
  apply(state: State, action: Action): Result<State>;
  goal(state: State): boolean;
  variants(params: Params, seed: number, difficulty: Difficulty): Params;
  /** A reference route used by the validator and the simulated players. */
  solution(state: State): readonly Action[];
  invariant(state: State): boolean;
}

export function accepted<State>(state: State, action: string, ...ideaIds: string[]): Applied<State> {
  return { ok: true, state, evidence: ideaIds.map(ideaId => ({ ideaId, action })) };
}
export function blocked<State>(state: State, reason: string): Blocked<State> {
  return { ok: false, state, reason };
}
export function select<T>(items: readonly T[], seed: number): T {
  if (!items.length) throw new Error("A variant needs at least one option.");
  const mixed = (Math.imul(seed | 0, 0x9e3779b1) ^ (seed >>> 7)) >>> 0;
  return items[mixed % items.length];
}

import {expect,it} from "vitest";
import {chapters,compatibleStudioRecipe,ensureStudioAlignment,studioSeed,waveChapters} from "./studioPresets";
import {simulatePack,validatePack} from "./check";

it("requires a supported chapter and recipe pair before simulating a draft",()=>{
  const unrelated=chapters.find(chapter=>chapter.title==="Give and Take")!;
  expect(compatibleStudioRecipe(unrelated.key)).toBeUndefined();
  expect(()=>studioSeed(unrelated.key,"story")).toThrow("do not have an authoring preset");
  for(const wave of waveChapters){
    const source=chapters.find(chapter=>chapter.title===wave.title)!;
    const pack=studioSeed(source.key,wave.recipe);
    expect(compatibleStudioRecipe(source.key)).toBe(wave.recipe);
    expect(()=>ensureStudioAlignment(pack)).not.toThrow();
    expect(validatePack(pack,()=>true).issues).toEqual([]);
    expect(simulatePack(pack,2)).toMatchObject({runs:8,goals:8,deadEnds:0,violations:0});
    expect(()=>ensureStudioAlignment({...pack,chapter:{...pack.chapter,title:unrelated.title}})).toThrow("supported recipe");
  }
});

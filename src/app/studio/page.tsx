import {connection} from "next/server";
import {notFound} from "next/navigation";
import {studioEnabled} from "@/lib/studioAccess";
import {chapters,studioRecipes,waveChapters} from "@/packs/studioPresets";
import {Studio} from "@/components/Studio";

export default async function StudioPage(){
  await connection();
  if(!studioEnabled())notFound();
  return <Studio chapters={chapters} recipes={studioRecipes} wave={waveChapters}/>;
}

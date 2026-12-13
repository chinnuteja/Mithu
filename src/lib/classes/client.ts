import {z} from "zod";
import {membershipSchema,teacherAccessSchema,type Membership} from "./contract.ts";
import {classVisit,type LocalEvidenceVisit} from "../evidence.ts";
import {notebookStorage} from "../profiles.ts";

const membershipKey="class-membership.v1",teacherKey="mithu.teacher-access.v1",sentKey="class-sent.v1";
export function readMembership(db:Pick<Storage,"getItem">){
  try{return membershipSchema.parse(JSON.parse(db.getItem(membershipKey)??"null"));}
  catch{return undefined;}
}
export function saveMembership(db:Pick<Storage,"setItem"|"removeItem">,member:Membership){
  db.setItem(membershipKey,JSON.stringify(member));
  db.removeItem(sentKey);
}
export function readTeacher(){
  try{return z.array(teacherAccessSchema).parse(JSON.parse(localStorage.getItem(teacherKey)??"[]"));}
  catch{return [];}
}
export function saveTeacher(access:ReturnType<typeof readTeacher>[number]){
  localStorage.setItem(teacherKey,JSON.stringify([...readTeacher(),access]));
}
export async function classPost(body:object,keepalive=false){
  const response=await fetch("/api/classes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),keepalive});
  const parsed=await response.json();
  if(!response.ok)throw new Error(typeof parsed.error==="string"?parsed.error:"Couldn’t reach the register.");
  return parsed as unknown;
}

export async function syncEvidence(id:string,visits:LocalEvidenceVisit[]){
  const db=notebookStorage(localStorage,id);
  const membership=readMembership(db);
  if(!membership)return;
  const sent=new Set<string>();
  try{
    const cached:unknown=JSON.parse(db.getItem(sentKey)??"[]");
    if(Array.isArray(cached))for(const item of cached)if(typeof item==="string")sent.add(item);
  }catch{/* Server deduplication makes retries safe. */}
  const pending=visits.filter(visit=>!sent.has(visit.id));
  for(let n=0;n<pending.length;n+=16){
    const batch=pending.slice(n,n+16).map(classVisit);
    await classPost({action:"sync",membership,visits:batch},true);
    if(readMembership(db)?.id!==membership.id)return;
    for(const visit of batch)sent.add(visit.id);
    db.setItem(sentKey,JSON.stringify([...sent]));
  }
}

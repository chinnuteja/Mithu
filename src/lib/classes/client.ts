import {z} from "zod";
import {membershipSchema,teacherAccessSchema,type Membership} from "./contract.ts";
import {classVisit,type LocalEvidenceVisit} from "../evidence.ts";
import {notebookStorage} from "../profiles.ts";

const membershipKey="class-membership.v1",teacherKey="mithu.teacher-access.v1",sentKey="class-sent.v1";
const shareKey="class-share-exclusions.v1",pausedKey="class-sharing-paused.v1";
const uuidList=z.array(z.uuid());
export function readMembership(db:Pick<Storage,"getItem">){
  try{return membershipSchema.parse(JSON.parse(db.getItem(membershipKey)??"null"));}
  catch{return undefined;}
}
export function sharingPaused(db:Pick<Storage,"getItem">){
  return db.getItem(pausedKey)==="1";
}

export function saveMembership(db:Pick<Storage,"setItem"|"removeItem">,member:Membership,excludeIds:string[]=[]){
  db.setItem(shareKey,JSON.stringify(uuidList.parse(excludeIds)));
  db.removeItem(sentKey);
  db.removeItem(pausedKey);
  db.setItem(membershipKey,JSON.stringify(member));
}

export function pauseSharing(db:Pick<Storage,"setItem">){db.setItem(pausedKey,"1");}

export async function disconnectNotebook(id:string,member:Membership){
  const db=notebookStorage(localStorage,id);
  if(readMembership(db)?.id!==member.id)return false;
  pauseSharing(db);
  await classPost({action:"leave",membership:member});
  if(readMembership(db)?.id!==member.id)return false;
  for(const key of [membershipKey,shareKey,pausedKey,sentKey])db.removeItem(key);
  return true;
}
export function readTeacher(){
  try{return z.array(teacherAccessSchema).parse(JSON.parse(localStorage.getItem(teacherKey)??"[]"));}
  catch{return [];}
}
export function saveTeacher(access:ReturnType<typeof readTeacher>[number]){
  localStorage.setItem(teacherKey,JSON.stringify([...readTeacher(),access]));
}
class ClassRequestError extends Error{
  constructor(message:string,readonly status:number){super(message);}
}

export async function classPost(body:object,keepalive=false){
  const response=await fetch("/api/classes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),keepalive});
  const parsed=await response.json();
  if(!response.ok)throw new ClassRequestError(typeof parsed.error==="string"?parsed.error:"Couldn’t reach the register.",response.status);
  return parsed as unknown;
}

export async function syncEvidence(id:string,visits:LocalEvidenceVisit[]){
  const db=notebookStorage(localStorage,id);
  const membership=readMembership(db);
  if(!membership||sharingPaused(db))return;
  let exclusions:Set<string>;
  try{exclusions=new Set(uuidList.parse(JSON.parse(db.getItem(shareKey)??"[]")));}catch{return;}
  const sent=new Set<string>();
  try{
    const cached:unknown=JSON.parse(db.getItem(sentKey)??"[]");
    if(Array.isArray(cached))for(const item of cached)if(typeof item==="string")sent.add(item);
  }catch{/* Server deduplication makes retries safe. */}
  const pending=visits.filter(visit=>!sent.has(visit.id)&&!exclusions.has(visit.id));
  for(let n=0;n<pending.length;n+=16){
    if(sharingPaused(db)||readMembership(db)?.id!==membership.id)return;
    const batch=pending.slice(n,n+16).map(classVisit);
    try{await classPost({action:"sync",membership,visits:batch},true);}
    catch(error){
      if(error instanceof ClassRequestError&&error.status===403&&readMembership(db)?.id===membership.id)pauseSharing(db);
      throw error;
    }
    if(sharingPaused(db)||readMembership(db)?.id!==membership.id)return;
    for(const visit of batch)sent.add(visit.id);
    db.setItem(sentKey,JSON.stringify([...sent]));
  }
}

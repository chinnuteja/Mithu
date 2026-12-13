import {createHash,randomBytes,randomInt,randomUUID,timingSafeEqual} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {dirname} from "node:path";
import {mkdirSync} from "node:fs";
import {evidenceVisitSchema,type EvidenceVisit} from "../evidence.ts";
import type {Notebook} from "../profiles.ts";
import type {ClassRoster,Membership,TeacherAccess} from "./contract.ts";

const letters="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const hash=(secret:string)=>createHash("sha256").update(secret).digest("hex");
const matches=(stored:string|undefined,secret:string)=>Boolean(stored&&timingSafeEqual(Buffer.from(stored,"hex"),Buffer.from(hash(secret),"hex")));

export function openClasses(file:string) {
  if(file!==":memory:")mkdirSync(dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 2000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS classes (code TEXT PRIMARY KEY, secret_hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS pupils (
      id TEXT PRIMARY KEY, code TEXT NOT NULL REFERENCES classes(code) ON DELETE CASCADE,
      mark TEXT NOT NULL, nickname TEXT NOT NULL, secret_hash TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS pupils_by_class ON pupils(code);
    CREATE TABLE IF NOT EXISTS visits (
      pupil TEXT NOT NULL REFERENCES pupils(id) ON DELETE CASCADE,
      id TEXT NOT NULL, date TEXT NOT NULL, scene TEXT NOT NULL, PRIMARY KEY (pupil,id)
    );
    CREATE TABLE IF NOT EXISTS ideas (
      pupil TEXT NOT NULL, visit TEXT NOT NULL, idea TEXT NOT NULL,
      action TEXT, explanation TEXT, misconception TEXT,
      PRIMARY KEY (pupil,visit,idea),
      FOREIGN KEY (pupil,visit) REFERENCES visits(pupil,id) ON DELETE CASCADE
    );
  `);
  const addClass=db.prepare("INSERT OR IGNORE INTO classes VALUES (?,?)");
  const readClass=db.prepare("SELECT secret_hash FROM classes WHERE code=?");
  const addPupil=db.prepare("INSERT INTO pupils VALUES (?,?,?,?,?)");
  const readPupil=db.prepare("SELECT secret_hash FROM pupils WHERE id=? AND code=?");
  const addVisit=db.prepare("INSERT OR IGNORE INTO visits VALUES (?,?,?,?)");
  const deletePupil=db.prepare("DELETE FROM pupils WHERE id=? AND code=?");
  const addIdea=db.prepare("INSERT INTO ideas VALUES (?,?,?,?,?,?)");
  const readRoster=db.prepare(`
    SELECT p.id AS pupil, p.mark, p.nickname, v.id AS visit, v.date, v.scene, i.idea, i.action, i.explanation, i.misconception
    FROM pupils p LEFT JOIN visits v ON v.pupil=p.id
    LEFT JOIN ideas i ON i.pupil=v.pupil AND i.visit=v.id
    WHERE p.code=? ORDER BY p.nickname,p.id,v.date,v.id,i.idea
  `);
  return {
    create():TeacherAccess{
      const secret=randomBytes(24).toString("hex"),digest=hash(secret);
      for(let attempt=0;attempt<8;attempt++){
        const code=Array.from({length:6},()=>letters[randomInt(letters.length)]).join("");
        if(addClass.run(code,digest).changes)return {code,secret};
      }
      throw new Error("No class code available");
    },
    join(code:string,notebook:Notebook):Membership|undefined{
      if(!readClass.get(code))return;
      const id=randomUUID(),secret=randomBytes(24).toString("hex");
      addPupil.run(id,code,notebook.mark,notebook.nickname,hash(secret));
      return {id,code,secret};
    },
    sync(member:Membership,visits:EvidenceVisit[]){
      const pupil=readPupil.get(member.id,member.code);
      if(!matches(pupil?.secret_hash as string|undefined,member.secret))return false;
      const validated=visits.map(v=>evidenceVisitSchema.parse(v));
      db.exec("BEGIN IMMEDIATE");
      try{
        for(const visit of validated){
          if(!addVisit.run(member.id,visit.id,visit.date,visit.scene).changes)continue;
          for(const row of visit.rows)addIdea.run(member.id,visit.id,row.idea,row.action??null,row.explanation??null,row.misconception??null);
        }
        db.exec("COMMIT");return true;
      }catch(error){db.exec("ROLLBACK");throw error;}
    },
    leave(member:Membership){
      const pupil=readPupil.get(member.id,member.code);
      if(!pupil)return true;
      if(!matches(pupil.secret_hash as string,member.secret))return false;
      deletePupil.run(member.id,member.code);
      return true;
    },
    remove(access:TeacherAccess,pupil:string){
      const staff=readClass.get(access.code);
      if(!matches(staff?.secret_hash as string|undefined,access.secret))return false;
      deletePupil.run(pupil,access.code);
      return true;
    },
    roster(access:TeacherAccess):ClassRoster|undefined{
      const row=readClass.get(access.code);
      if(!matches(row?.secret_hash as string|undefined,access.secret))return;
      const roster=new Map<string,ClassRoster[number]>();
      for(const r of readRoster.iterate(access.code)){
        const id=r.pupil as string;
        let pupil=roster.get(id);
        if(!pupil){
          pupil={notebook:{id,mark:r.mark as Notebook["mark"],nickname:r.nickname as string},visits:[]};
          roster.set(id,pupil);
        }
        if(!r.visit)continue;
        let visit=pupil.visits.at(-1);
        if(visit?.id!==r.visit){
          visit={id:r.visit as string,date:r.date as string,scene:r.scene as EvidenceVisit["scene"],rows:[]};
          pupil.visits.push(visit);
        }
        if(r.idea)visit.rows.push({
          idea:r.idea as EvidenceVisit["rows"][number]["idea"],
          action:(r.action??undefined) as EvidenceVisit["rows"][number]["action"],
          explanation:(r.explanation??undefined) as EvidenceVisit["rows"][number]["explanation"],
          misconception:(r.misconception??undefined) as EvidenceVisit["rows"][number]["misconception"],
        });
      }
      return [...roster.values()];
    },
    close:()=>db.close(),
  };
}

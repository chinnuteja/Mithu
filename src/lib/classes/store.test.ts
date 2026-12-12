import {expect,it} from "vitest";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {openClasses} from "./store.ts";
import {classCodeSchema} from "./contract.ts";

it("protects rosters, deduplicates uploads, and keeps evidence after reopening SQLite",()=>{
  const dir=mkdtempSync(join(tmpdir(),"mithu-class-"));
  const filename=join(dir,"pilot.sqlite");
  const db=openClasses(filename);
  const teacher=db.create(),other=db.create();
  expect(classCodeSchema.safeParse(teacher.code).success).toBe(true);
  const pupil=db.join(teacher.code,{id:"5565605c-0830-4ea0-837e-4e27ee497241",mark:"boat",nickname:"Bun"})!;
  expect(db.roster({...teacher,secret:other.secret})).toBeUndefined();
  expect(db.sync({...pupil,secret:other.secret},[])).toBe(false);
  const visit={
    id:"3565605c-0830-4ea0-837e-4e27ee497241",scene:"stall",date:"2026-12-01T12:00:00.000Z",
    rows:[{idea:"exact-change",action:"alone",explanation:"said"}],
  } as const;
  db.sync(pupil,[{...visit,rows:[...visit.rows]}]);
  db.sync(pupil,[{...visit,rows:[...visit.rows]}]);
  db.close();
  const reopened=openClasses(filename);
  try{
    expect(reopened.roster(teacher)?.[0]?.visits).toEqual([visit]);
    expect(reopened.roster(other)).toEqual([]);
  }finally{reopened.close();rmSync(dir,{recursive:true,force:true});}
});

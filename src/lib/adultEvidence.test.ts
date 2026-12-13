import {expect,it} from "vitest";
import {classVisit,evidenceVisitSchema,localVisitSchema,type EvidenceVisit} from "./evidence";
import {chapterSummary,nextClassActivity} from "./classes/summary";
import type {ClassRoster} from "./classes/contract";

const id=(n:number)=>"3565605c-0830-4ea0-837e-4e27ee49724"+n;
const sale:EvidenceVisit={id:id(1),date:"2026-12-13T10:00:00.000Z",scene:"stall",rows:[{idea:"exact-change",action:"alone"}]};

it("stores balanced completed deals locally and strips the receipt when sharing to class",()=>{
  const local=localVisitSchema.parse({...sale,receipt:{kind:"shop",first:{paid:20,price:13,change:7,action:"alone"},
    second:{paid:20,price:15,change:5,action:"alone"}}});
  expect(local.receipt?.kind).toBe("shop");
  expect(classVisit(local)).toEqual(sale);
  expect(evidenceVisitSchema.safeParse(local).success).toBe(false);
  expect(localVisitSchema.safeParse({...sale,receipt:{kind:"shop",second:{paid:20,price:15,change:9,action:"alone"}}}).success).toBe(false);
  expect(localVisitSchema.safeParse({...sale,rows:[],receipt:local.receipt}).success).toBe(false);
});

it("separates participation from actions and explanations and uses the latest observed result",()=>{
  const roster:ClassRoster=[
    {notebook:{id:id(0),mark:"leaf",nickname:"A"},visits:[sale,{
      ...sale,id:id(2),date:"2026-12-13T08:00:00.000Z",
      rows:[{idea:"exact-change",action:"with help",explanation:"not yet",misconception:"add-price"}],
    }]},
    {notebook:{id:id(3),mark:"boat",nickname:"B"},visits:[{...sale,id:id(4),rows:[]}]},
    {notebook:{id:id(5),mark:"star",nickname:"C"},visits:[]},
  ];
  const summary=chapterSummary(roster,"stall");
  expect(summary.participated).toBe(2);
  expect(summary.enrolled).toBe(3);
  const counts=summary.rows.find(row=>row.idea==="exact-change")!.students;
  expect(counts.alone[0].name).toBe("A");
  expect(counts["not yet"][0].name).toBe("A");
  expect(counts["no action evidence"][0].name).toBe("B");
  expect(counts["not checked"][0].name).toBe("B");
  expect(counts["no visit"][0].name).toBe("C");
  expect(nextClassActivity(summary,"stall","sample tip").action).toContain("Put ₹15 aside");
  expect(nextClassActivity(chapterSummary([],"stall"),"stall","sample tip").reason).toContain("No visits");
});

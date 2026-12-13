import {expect,it} from "vitest";
import {applyShopInstruction} from "./evidence";
import {countLine} from "./stall";
import {amountGiven,planTransfer,startStall,type Move} from "../engine/shop";

const give=(amount:1|2|5):Move=>({action:"give",amount});
const take=(amount:1|2|5):Move=>({action:"take",amount});

it("credits only a completed instruction and keeps coin animation states separate",()=>{
  const start=startStall();
  const excess=applyShopInstruction(start,planTransfer(start,"give",9));
  if(!excess.ok)throw new Error("fixture");
  expect(excess.steps.map(step=>amountGiven(step.state))).toEqual([5,7,9]);
  expect(amountGiven(excess.state)).toBe(9);
  expect(excess.earned).toEqual(["move-coin"]);
  expect(applyShopInstruction(excess.state,[take(2)])).toMatchObject({ok:true,earned:["move-coin","exact-change","notice-excess"]});
});

it("applies legal alternatives and rejects an invalid batch without moving anything",()=>{
  const start=startStall();
  for(const moves of [[give(5),give(2)],[give(2),give(2),give(2),give(1)]])
    expect(applyShopInstruction(start,moves)).toMatchObject({ok:true,earned:["move-coin","exact-change"]});
  expect(applyShopInstruction(start,[give(5),take(1)])).toMatchObject({ok:false,blockedMove:take(1)});
  expect(amountGiven(start)).toBe(0);
  expect(applyShopInstruction(start,[{action:"swap"}])).toMatchObject({ok:true,earned:[]});
});

it("keeps the answer out of running totals unless help has been disclosed",()=>{
  const attempt=applyShopInstruction(startStall(),[give(5)]);
  if(!attempt.ok)throw new Error("fixture");
  expect(Object.values(countLine(attempt.state)).every(line=>!line.includes("₹7"))).toBe(true);
  expect(countLine(attempt.state,true).en).toContain("₹7");
});

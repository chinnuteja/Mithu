import {expect,it} from "vitest";
import {afterAction,afterMiss,afterRepairOffer,emptyRepairPanel,showsRepairPanel} from "./repairPanel";

it("shows tap choices after two missed turns, or at once after a timeout",()=>{
  const once=afterMiss(emptyRepairPanel);
  expect(showsRepairPanel(once)).toBe(false);
  expect(showsRepairPanel(afterMiss(once))).toBe(true);
  expect(showsRepairPanel(afterMiss(emptyRepairPanel,true))).toBe(true);
});

it("clears the panel when the child taps the props after two misses, so Teach Mithu can show",()=>{
  const stuck=afterMiss(afterMiss(emptyRepairPanel));
  expect(showsRepairPanel(stuck)).toBe(true);
  expect(showsRepairPanel(afterAction())).toBe(false);
  expect(afterAction()).toEqual({misses:0,repair:null});
});

it("drops a pending two-way choice on any completed action, and a new miss starts counting again",()=>{
  const offered=afterRepairOffer(emptyRepairPanel,{choices:[{action:"give",amount:2},{action:"give",amount:5}]} as never);
  expect(showsRepairPanel(offered)).toBe(true);
  expect(afterAction().repair).toBeNull();
  expect(showsRepairPanel(afterMiss(afterAction()))).toBe(false);
});

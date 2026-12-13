import type {Repair} from "./router.ts";

/**
 * The voice-help slot under the stage: a two-way choice after unclear speech, or tap choices after
 * two missed turns. Any action the child completes, by voice or by touch, clears it.
 */
export type RepairPanel={misses:number;repair:Repair|null};
export const emptyRepairPanel:RepairPanel={misses:0,repair:null};
/** A missed or timed-out turn. A timeout counts as two misses, so tap choices appear at once. */
export const afterMiss=(panel:RepairPanel,timedOut=false):RepairPanel=>({repair:null,misses:timedOut?2:panel.misses+1});
export const afterRepairOffer=(panel:RepairPanel,repair:Repair):RepairPanel=>({...panel,repair});
/** A heard direction or a tap on a prop. */
export const afterAction=():RepairPanel=>emptyRepairPanel;
export const showsRepairPanel=(panel:RepairPanel)=>Boolean(panel.repair)||panel.misses>=2;

import {z} from "zod";
import {evidenceVisitSchema} from "../evidence.ts";
import {notebookSchema} from "../profiles.ts";

export const classCodeSchema=z.string().regex(/^[A-HJ-NP-Z2-9]{6}$/u);
const secret=z.string().regex(/^[0-9a-f]{48}$/u);
export const teacherAccessSchema=z.strictObject({code:classCodeSchema,secret});
export const membershipSchema=z.strictObject({code:classCodeSchema,id:z.uuid(),secret});
export const classRequest=z.discriminatedUnion("action",[
  z.strictObject({action:z.literal("create")}),
  z.strictObject({action:z.literal("join"),code:classCodeSchema,notebook:notebookSchema}),
  z.strictObject({action:z.literal("sync"),membership:membershipSchema,visits:z.array(evidenceVisitSchema).max(20)}),
  z.strictObject({action:z.literal("read"),access:teacherAccessSchema}),
  z.strictObject({action:z.literal("leave"),membership:membershipSchema}),
  z.strictObject({action:z.literal("remove"),access:teacherAccessSchema,pupil:z.uuid()}),
]);
export const classRosterSchema=z.array(z.strictObject({notebook:notebookSchema,visits:z.array(evidenceVisitSchema)}));
export type TeacherAccess=z.infer<typeof teacherAccessSchema>;
export type Membership=z.infer<typeof membershipSchema>;
export type ClassRoster=z.infer<typeof classRosterSchema>;

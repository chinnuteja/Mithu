export const chapterIds=["talking-toys","taking-charge-of-waste","maps-and-locations","decision-of-the-panchayat"] as const;
export type ChapterId=typeof chapterIds[number];
export const showIds=["stall","water",...chapterIds] as const;
export type ShowId=typeof showIds[number];

export function isChapterId(value:unknown):value is ChapterId {
  return chapterIds.some(id=>id===value);
}
export function isShowId(value:unknown):value is ShowId {
  return value==="stall"||value==="water"||isChapterId(value);
}

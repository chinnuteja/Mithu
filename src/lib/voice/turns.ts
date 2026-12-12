/** New speech, a tap or cleanup invalidates the previous result and any scheduled move. */
export function createMoveIds() {
  let current=0;
  return {
    next(){const id=++current;return {id,valid:()=>id===current};},
    invalidate(){current++;},
  };
}

/** Three visits to the same logical position prompt help once until the position changes. */
export function createLoopBreaker() {
  const recent:string[]=[];
  let offered:string|undefined;
  return {
    record(position:string){
      recent.push(position);
      if(recent.length>8)recent.shift();
      if(recent.filter(value=>value===position).length<3||offered===position)return false;
      offered=position;
      return true;
    },
    reset(){recent.length=0;offered=undefined;},
  };
}

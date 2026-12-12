export function studioEnabled(){
  return process.env.NODE_ENV!=="production"||process.env.STUDIO_ENABLED==="1";
}

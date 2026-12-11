// Bakes the one paper-grain tile used across the theatre (never animated).
// Grey+alpha PNG with sparse fibres and specks; run: node scripts/make-grain.mjs
import {deflateSync} from "node:zlib";
import {writeFileSync} from "node:fs";
const W=96,H=96;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const alpha=new Uint8Array(W*H);
for(let i=0;i<W*H;i++){const r=rnd();alpha[i]=r<0.55?0:r<0.85?10:r<0.97?20:34;}
// a few short fibres
for(let f=0;f<26;f++){let x=rnd()*W,y=rnd()*H;const a=rnd()*Math.PI,len=4+rnd()*9;for(let s=0;s<len;s++){const xi=((Math.round(x)%W)+W)%W,yi=((Math.round(y)%H)+H)%H;alpha[yi*W+xi]=26;x+=Math.cos(a);y+=Math.sin(a);}}
const raw=Buffer.alloc((W*2+1)*H);
for(let y=0;y<H;y++){raw[y*(W*2+1)]=0;for(let x=0;x<W;x++){const o=y*(W*2+1)+1+x*2;raw[o]=48;raw[o+1]=alpha[y*W+x];}}
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc=b=>{let c=~0;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (~c)>>>0;};
const chunk=(t,d)=>{const len=Buffer.alloc(4);len.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([len,td,c]);};
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(W,0);ihdr.writeUInt32BE(H,4);ihdr[8]=8;ihdr[9]=4;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]);
writeFileSync("public/theatre/grain.png",png);console.log("grain.png",png.length,"bytes");

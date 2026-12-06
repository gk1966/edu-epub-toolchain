import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// sfnt Unicode cmap formats 4 and 12; glyph 0 (.notdef) never counts as coverage.
export function unicodeCmap(buffer) {
  const b = Buffer.from(buffer); let cmap;
  for (let i=0;i<b.readUInt16BE(4);i++) {
    const p=12+i*16;
    if(b.toString('ascii',p,p+4)==='cmap')cmap=b.readUInt32BE(p+8);
  }
  if(cmap===undefined)throw new Error('No cmap table');
  const points=new Set();
  for(let i=0;i<b.readUInt16BE(cmap+2);i++) {
    const p=cmap+4+i*8, platform=b.readUInt16BE(p), encoding=b.readUInt16BE(p+2);
    if(platform!==0 && !(platform===3 && [1,10].includes(encoding)))continue;
    const offset=cmap+b.readUInt32BE(p+4), format=b.readUInt16BE(offset);
    if(format===12) {
      for(let j=0;j<b.readUInt32BE(offset+12);j++) {
        const q=offset+16+j*12,start=b.readUInt32BE(q),end=b.readUInt32BE(q+4),glyph=b.readUInt32BE(q+8);
        for(let cp=start;cp<=Math.min(end,0x10ffff);cp++)if(glyph+cp-start)points.add(cp);
      }
    } else if(format===4) {
      const count=b.readUInt16BE(offset+6)/2,ends=offset+14,starts=ends+count*2+2,deltas=starts+count*2,ranges=deltas+count*2;
      for(let j=0;j<count;j++) {
        const start=b.readUInt16BE(starts+j*2),end=b.readUInt16BE(ends+j*2),delta=b.readInt16BE(deltas+j*2),range=b.readUInt16BE(ranges+j*2);
        for(let cp=start;cp<=end && cp!==0xffff;cp++) {
          let glyph;
          if(!range)glyph=(cp+delta)&0xffff;
          else {const raw=b.readUInt16BE(ranges+j*2+range+2*(cp-start));glyph=raw?(raw+delta)&0xffff:0;}
          if(glyph)points.add(cp);
        }
      }
    }
  }
  return points;
}
export const latinPoints=Array.from({length:95},(_,i)=>0x20+i);
// U+038B, U+038D and U+03A2 are unassigned, not Greek characters.
export const greekPoints=Array.from({length:0x03ce-0x0386+1},(_,i)=>0x0386+i).filter(cp=>![0x038b,0x038d,0x03a2].includes(cp));
export const greekTypographyPoints=[0x00ab,0x00bb,0x037e,0x0384,0x0385,0x2019,0x2013,0x2014,0x2026];
export async function checkFont(file) {
  const points=unicodeCmap(await fs.readFile(file));
  return {file,greek:greekPoints.filter(cp=>points.has(cp)).length,greekRequired:greekPoints.length,latin:latinPoints.filter(cp=>points.has(cp)).length,latinRequired:latinPoints.length,greekTypography:greekTypographyPoints.filter(cp=>points.has(cp)).length,greekTypographyRequired:greekTypographyPoints.length,missing:[...greekPoints,...latinPoints,...greekTypographyPoints].filter(cp=>!points.has(cp)).map(cp=>'U+'+cp.toString(16).toUpperCase().padStart(4,'0'))};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const result=await checkFont(process.argv[2]||'shared/fonts/OpenDyslexic-Regular.otf');
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.missing.length?1:0;
}

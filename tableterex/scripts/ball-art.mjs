// Combat ball material atlas. Run node scripts/ball-art.mjs from tableterex.
// Each 24-unit engraving is drawn in the order of the game's recipe table.
import sharp from 'sharp';
import { elements } from '../src/app/play/combat.mjs';
import { bases, recipes } from '../src/app/play/fusion.mjs';
import { ballIds, columns, tile } from '../src/app/play/ballSkins.mjs';

const marks = [
  // Inferno, Frostbite, Shock, Acid, Void, Crosswind, Renewal, Overtone
  'M13 1Q14 6 9 11L7 7Q0 15 10 22Q7 18 12 14Q16 17 14 22Q25 17 13 1Z',
  'M12 1V23M8 4L12 7L16 4M8 20L12 17L16 20M2 6L22 18M2 18L22 6M2 10L7 9L6 4M18 4L17 9L22 10M2 14L7 15L6 20M18 20L17 15L22 14',
  'M14 1L4 14H11L9 23L21 9H13Z',
  'M12 1Q20 10 20 15A8 8 0 0 1 4 15Q4 10 12 1ZM8 13L10 15M16 13L14 15M11 19H13',
  'M22 8C16-6-3 4 3 16S24 21 20 11S5 6 8 14S19 14 13 11',
  'M2 8H15A3 3 0 1 0 12 5M1 12H20Q24 12 22 9M4 16H14A3 3 0 1 1 11 19',
  'M12 21Q2 21 2 9Q10 10 12 19Q14 10 22 9Q22 21 12 21ZM7 10Q8 6 12 2Q16 6 17 10',
  'M2 10V14M6 6V18M10 1V23M14 7V17M18 4V20M22 10V14',
  // Fire
  'M17 12A5 5 0 1 0 7 12A5 5 0 1 0 17 12M12 1L14 4M23 12L20 14M12 23L10 20M1 12L4 10M4 4L8 4M20 4V8M20 20H16M4 20V16',
  'M5 17Q1 14 5 10T5 3M12 17Q8 14 12 10T12 2M19 17Q15 14 19 10T19 4M3 20Q12 24 21 20',
  'M2 14L8 5L10 10L16 1L14 11L22 9L14 20L14 15L7 23L10 12Z',
  'M1 10L8 5L7 1L17 6L21 3L19 11L23 16L16 15L14 21L10 16L3 15L9 12ZM11 8L14 10',
  'M4 14Q1 18 6 21Q10 24 14 18L22 3L13 12L16 3L8 11L9 6ZM7 16L9 17',
  'M3 8Q10 1 20 5L11 9L21 10L9 15L17 16L8 22L10 17L4 15L9 12L1 11',
  'M12 21L9 15L4 13L1 5L8 11L7 6L12 13L17 6L16 11L23 5L20 13L15 15ZM11 8L12 4L15 5',
  'M2 6L11 12L2 18L6 12ZM10 4L22 12L10 20L15 12Z',
  // Ice
  'M9 3L4 6V18L10 21M15 3L20 6V18L14 21M14 2L8 14H14L11 22L17 10H11',
  'M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9ZM4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
  'M14 1L7 13H12L10 23L18 10H13ZM2 5L6 8M2 9L6 8L5 4M22 19L18 16M19 20L18 16L22 15',
  'M12 1L21 9L12 23L3 9ZM3 9H21M12 1L9 9L12 23L15 9Z',
  'M1 20L6 8L8 11L13 2L17 12L20 9L23 20ZM8 11L11 14L14 9L17 12M13 16L11 20',
  'M3 5H13L9 9H22L17 13H8L11 17H1M19 17V23M16 20H22',
  'M5 20Q7 1 15 4Q20 5 18 10M12 9L21 11L22 19L18 16L15 20L13 16L9 17Z',
  'M9 2H3V9M15 2H21V9M3 15V22H9M15 22H21V15M12 5L8 13H13L12 19L17 10H12Z',
  // Volt
  'M11 2Q1 10 7 18Q16 26 21 14Q15 17 16 9L12 13Z M2 6L5 4M19 4L22 7',
  'M12 1V11M7 5A9 9 0 1 0 17 5M3 18L6 16M18 16L21 18',
  'M9 2L2 13H7L5 20L13 9H8ZM18 4L11 15H16L14 22L22 11H17Z',
  'M2 6H8L11 17L14 7L17 18H22M3 3V9M21 15V21',
  'M2 15L15 2M9 22L22 9M2 22L15 9L13 6L21 3L18 11L15 9',
  'M4 17A9 9 0 0 1 14 3M20 7A9 9 0 0 1 10 21M16 4L7 13H12L8 20L18 10H13Z',
  'M4 5H20V22H4ZM9 2H15M8 11H16M12 7V15M8 19H16',
  'M2 3L12 10L22 3V9L12 16L2 9ZM3 15L12 21L21 15',
  // Venom
  'M5 3Q17 2 20 11L15 10L19 17L13 22L8 17L4 19L6 12L2 9L9 10ZM11 12L13 14',
  'M4 22L17 5M8 16Q0 11 5 6L10 13M10 19Q18 21 20 13L12 15M12 10Q11 2 21 2Q22 12 12 10',
  'M9 3Q3 2 4 8Q0 12 5 15Q4 21 10 20L10 14L7 11M15 3Q21 2 20 8Q24 12 19 15Q20 21 14 20V14L17 11M12 3V8',
  'M5 15Q0 4 12 3Q24 4 19 15L16 16V21H8V16ZM7 10L10 12M17 10L14 12M12 19V21',
  'M2 8Q12 3 22 8V13L18 12V18Q16 22 14 18V12H10V15Q8 18 6 15V11L2 12Z',
  'M3 14Q1 9 8 8Q12-2 17 8Q25 9 21 14ZM7 18V20M12 17V22M17 18V20',
  'M18 2Q7 12 21 16Q10 26 4 15Q0 2 18 2ZM17 8L19 10L21 8',
  'M2 5Q12 0 22 5L18 20L15 10L12 13L9 10L6 20ZM9 6L10 7M15 6L14 7',
  // Gravity
  'M1 14L6 17L11 23L17 17L23 14M3 10L9 12L6 5L12 9L17 3L15 11L22 9M12 13V17',
  'M4 10A8 8 0 0 1 20 10M5 16A8 8 0 0 0 19 16M1 13L9 10L16 10L23 13Z',
  'M2 13H6L9 7L12 21L16 3L18 13H22M3 8L6 4M18 20L21 16',
  'M2 4H22M5 4Q5 10 12 12Q19 10 19 4M12 12V20M4 15H8M16 15H20M2 20Q6 18 12 21Q17 18 22 20',
  'M17 12A5 5 0 1 0 7 12A5 5 0 1 0 17 12M2 12C4-1 20 0 20 9M22 12C20 25 4 24 4 15',
  'M4 22Q6 13 2 7L5 3L12 11L20 3L22 7Q15 12 12 16L11 22M12 4V1',
  'M12 2L21 6Q22 17 12 22Q2 17 3 6ZM7 12L11 16L17 9',
  'M4 2H20L17 8L13 12L17 16L20 22H4L7 16L11 12L7 8ZM8 6H16M8 19H16',
  // Gale
  'M1 10Q12 7 23 10M3 14H18Q22 14 21 18M3 18H13Q16 18 15 21M6 7Q11-2 18 7',
  'M2 7H11L8 11H22M3 15H12L9 19H19M17 2V8M14 5H20',
  'M3 12Q0 7 7 7Q12-2 17 7Q24 7 21 12H17M13 9L6 16H11L8 22L18 13H12Z',
  'M2 6Q6 2 12 6T22 6M2 11Q6 7 12 11T22 11M7 17H17M11 21H13',
  'M4 2L12 8L20 2M4 9L12 15L20 9M4 16L12 22L20 16',
  'M2 6Q14-1 22 5L5 10L20 10L7 15H16L9 21',
  'M2 17L9 16L6 20L15 15L22 3L13 8L2 9L8 12Z',
  'M2 10Q10 1 21 4Q21 17 8 21L10 16L3 15L9 11ZM12 10L16 8',
  // Bloom
  'M12 1L15 6L21 4L19 10L23 13L18 16L18 22L12 19L6 22L6 16L1 13L5 10L3 4L9 6ZM16 12A4 4 0 1 0 8 12A4 4 0 1 0 16 12',
  'M12 22L3 15L2 6L8 8L12 2L16 8L22 6L21 15ZM8 8L16 8L11 14L8 11M12 22V15L18 12',
  'M6 16Q-2 7 5 4Q9 2 12 7Q15 2 19 4Q26 8 16 18L12 22L9 19M2 12H8L11 9L13 16L16 12H22',
  'M8 2H16M10 2V8L3 18L5 22H19L21 18L14 8V2M9 16H15M12 13V19',
  'M12 22L6 18L2 11L8 13L5 5L12 10L19 5L16 13L22 11L18 18ZM12 10V22',
  'M12 11Q3 10 7 2Q14 2 12 11Q16 3 22 8Q22 14 13 12Q21 16 16 22Q9 22 11 13Q7 21 2 16Q2 10 12 11',
  'M4 9A9 9 0 0 1 20 8L21 3M20 8H15M20 15A9 9 0 0 1 4 16L3 21M4 16H9M9 12H15M12 9V15',
  'M12 22V12Q2 14 2 4Q12 2 12 12Q12 2 22 4Q22 14 12 12M5 20Q12 16 19 20',
  // Echo
  'M9 2L2 10L9 16V11Q20 9 19 21Q26 5 9 6Z',
  'M12 1V23M8 4L2 12L8 20ZM16 4L22 12L16 20Z',
  'M4 4Q-1 12 4 20M8 7Q5 12 8 17M12 4V20M16 7Q19 12 16 17M20 4Q25 12 20 20',
  'M4 21V10A8 8 0 1 1 20 10V21L16 18L12 22L8 18ZM9 9V12M15 9V12',
  'M12 5L2 12L12 19ZM22 5L12 12L22 19Z',
  'M1 12Q12-3 23 12Q12 27 1 12ZM16 12A4 4 0 1 0 8 12A4 4 0 0 0 16 12',
  'M3 7H19L15 3M21 17H5L9 21M6 11V14M10 9V15M14 11V14M18 10V14',
  'M12 1L15 8L23 9L17 15L19 23L12 18L5 23L7 15L1 9L9 8Z'
];

const { sin, cos, abs, floor, exp, hypot, atan2, PI } = Math;
const palettes = [
  [0x490715,0xf53605,0xffdf48], [0x061653,0x248afa,0xafffff],
  [0x432304,0xffab00,0xfffb76], [0x102922,0x51af0e,0xecff30],
  [0x1f064c,0x6829dc,0xeb8aff], [0x013951,0x04baa7,0xa4ffff],
  [0x620938,0xf33171,0xffccc2], [0x170c6e,0x8d57ff,0xff9bea],
].map(row => row.map(rgb));
function rgb(hex) { return [hex >> 16, hex >> 8 & 255, hex & 255]; }
const clamp = n => Math.min(1, Math.max(0,n));
const mix = (a,b,t) => a+(b-a)*clamp(t);
const line = (v,width) => exp(-abs(v)/width);
const fract = n => n-floor(n);
function noise(x,y) {
  const i=floor(x), j=floor(y);
  const h=(a,b)=>fract(sin(127.1*a+311.7*b)*43758.5453);
  return mix(mix(h(i,j),h(i+1,j),fract(x)),mix(h(i,j+1),h(i+1,j+1),fract(x)),fract(y));
}
function pattern(core,accent,x,y,z,seed) {
  const a=atan2(y,x), r=hypot(x,y), v=seed*.84;
  const w=noise(x*6+v,y*6)+.5*noise(15*x,15*y+v)+.2*noise(x*40,y*40);
  const u=sin(v+x*6+y*5+3*w), swirl=sin(a*4+z*11+v);
  let body,glow;
  switch(core) {
    case 0: { // molten channels
      const heat=sin(x*9+2*y+4*w+v)+.48*cos(y*5+x*3+2*w);
      body=.64-.4*abs(heat); glow=line(heat,.18); break;
    }
    case 1: { // glacier facets
      const fx=x*5+v+y*2.5, fy=y*4.33+v;
      const side=fract(fx)>fract(fy);
      body=.31+.52*noise(floor(fx),floor(fy)+(side ? .5 : 0))+(side ? .09 : -.09);
      glow=line(Math.min(...[fx,fy,fx-fy].map(t=>abs(fract(t+.5)-.5))),.034);break;
    }
    case 2: { // electric filaments
      const bolt=sin(a*3+z*6+2.5*w+v);
      body=.24+.29*w+.15*u;glow=line(bolt,.21)+.6*line(bolt+.43,.08);break;
    }
    case 3: { // fluid cells
      const acid=sin(x*12+w*3)+sin(y*10-w*2+v)+u;
      body=.52+.28*acid;glow=line(acid-.37,.2)+line(acid-1.7,.2);break;
    }
    case 4: // orbital dust
      body=.55+.26*swirl+.26*u;glow=line(sin(z*12+2*a+w+v),.2)+.54*line(swirl,.28);break;
    case 5: { // wind ribbons
      const wave=sin(a*3+11*z+v+u*.4);
      body=.53+.4*wave;glow=line(wave-.6,.16)+.7*line(wave-.92,.06);break;
    }
    case 6: { // petals
      const petal=cos(7*a+z*3+v);
      body=.52+.35*petal+.13*sin(z*24);
      glow=line(sin(9*z+petal*1.8),.24);break;
    }
    case 7: { // sound waves
      const pulse=sin(z*22+cos(5*a+v)*1.35);
      body=.48+.34*pulse;glow=line(pulse-.67,.11)+.6*line(pulse+.4,.09);break;
    }
  }
  let band=0;
  switch(accent) {
    case 0: band=line(sin(5*a+6*z+3*w),.28);break;
    case 1: band=line(z-.43-.2*abs(sin(6*a)),.064)+line(z-.25,.024);break;
    case 2: band=line(z-.5-.19*(fract(a*4/PI)-.5)-.07*sin(8*a),.045);break;
    case 3: band=line(sin(14*z+cos(a*8+v)+2*w),.22);break;
    case 4: band=line(z-.53+.23*sin(a+v),.069)+line(z-.21+.13*cos(a),.027);break;
    case 5: band=line(sin(z*7+2*a+v),.29);break;
    case 6: band=line(z-.3-.38*cos(4*a+v)**2,.095);break;
    case 7: band=line(sin(z*23),.33)*(.35+.65*abs(cos(a*10)));break;
  }
  const badge=clamp((.52-r)*6);
  return [body*(1-.84*badge),glow*(1-badge),band*(1-badge)];
}

if (marks.length!==ballIds.length || new Set(marks).size!==marks.length) throw Error('Missing ball emblem');
const width=columns*tile, height=tile*ballIds.length/columns;
const image=Buffer.alloc(width*height*3);
for (const [i,key] of ballIds.entries()) {
  const [a,b]=recipes[key] || [key,null];
  const core=bases.indexOf(a),accent=bases.indexOf(b);
  const [dark,mid,hot]=palettes[core];
  const second=accent===core ? [255,241,192] : palettes[accent]?.[1] || hot;
  const tint=rgb(parseInt(elements[key][0].slice(1),16));
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-17 -17 58 58" width="'+tile+'" height="'+tile+'"><path fill="none" stroke="#fff" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" d="'+marks[i]+'"/></svg>';
  const mask=await sharp(Buffer.from(svg)).ensureAlpha().extractChannel(3).raw().toBuffer();
  const halo=await sharp(mask,{raw:{width:tile,height:tile,channels:1}}).blur(5).greyscale().raw().toBuffer();
  const phase=1.41*i;
  for(let j=0;j<tile*tile;j++) {
    const x=(j%tile+.5)*2/tile-1,y=1-(floor(j/tile)+.5)*2/tile;
    const r=hypot(x,y),z=Math.sqrt(Math.max(0,1-r*r));
    const [body,glow,band]=pattern(core,accent,x*cos(phase)-y*sin(phase),x*sin(phase)+y*cos(phase),z,i);
    const edge=line(r-.512,.012);
    const haloRing=accent<0 ? 0 : line(r-.575,.009)*(sin(atan2(y,x)*(accent+3))>-.37?1:0);
    const dst=((floor(i/columns)*tile+floor(j/tile))*width+(i%columns)*tile+j%tile)*3;
    const grain=noise(x*80,y*80);
    for(let c=0;c<3;c++) {
      let base=mix(dark[c],mid[c],body);
      base=mix(base,tint[c],.14);
      base=mix(base,hot[c],glow);
      base=mix(base,second[c],band*1.8);
      base+=grain*10+hot[c]*(halo[j]/320+edge*.66)+second[c]*haloRing;
      if(grain>.92 && r>.58) base+=143;
      base=mix(base,255,mask[j]/255);
      image[dst+c]=Math.round(Math.min(255,base));
    }
  }
}
const file=await sharp(image,{raw:{width,height,channels:3}}).webp({quality:90,smartSubsample:true,effort:5}).toFile('public/rally/combat-orbs.webp');
console.log(ballIds.length+' balls · '+file.size+' bytes');

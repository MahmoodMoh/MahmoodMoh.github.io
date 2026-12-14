'use strict';
// The profile photos are displayed directly from the supplied WebPs. These
// windows and light effects belong to the page and leave both files intact.
const headOutline='M112 1350L85 1228L84 1115Q119 927 221 848Q233 840 265 834L311 811Q315 791 302 746Q279 687 274 601L268 571L256 558L261 555Q217 510 214 440L211 449Q204 353 267 310L248 320Q301 266 352 259L395 253L372 252Q451 240 521 269L532 271Q631 292 659 355Q699 402 673 473L670 499Q655 531 659 552Q683 518 683 585Q680 676 649 681L642 712L637 789L668 803Q696 809 721 838Q766 841 790 861Q821 852 854 870Q937 904 950 1102L973 1346Z';
function framedPortrait(slot,name){
 const id='picture-'+slot+'-';
 const portraitStyle=design.portrait;
 const natural=portraitStyle==='natural',signal=portraitStyle==='signal';
 const selected=safeUrl(design.id==='nexus'?portfolio.nexusAsciiPhoto:portfolio.auroraAsciiPhoto);
 if(selected)return `<span class="face-frame ${signal?'ascii-face':'natural'} selected-ascii"><img class="selected-ascii-image" width="256" height="256" src="${esc(selected)}" alt="${name}" fetchpriority="high"></span>`;

 if(signal)return `<span class="face-frame ascii-face"><img class="ascii-fallback" src="assets/ascii-portrait.svg" alt="${name}"><canvas class="ascii-render" width="660" height="660" role="img" aria-label="${name}" hidden></canvas></span>`;
 if(natural)return `<span class="face-frame natural"><img width="864" height="1536" src="${esc(portfolio.photo)}" alt="${name}" fetchpriority="high"></span>`;

 // Keep the frame aligned with the photograph at all viewport sizes. The
 // curved upper window lets the hair extend just above the illuminated disc.
 return `<span class="face-frame ${portraitStyle}">
 <svg role="img" aria-label="${name}" viewBox="-110 165 1100 1100" xmlns="http://www.w3.org/2000/svg">
  <defs>
   <clipPath id="${id}edge"><circle cx="440" cy="749" r="486"/><ellipse cx="437" cy="413" rx="283" ry="229"/></clipPath>
   <clipPath id="${id}subject"><path d="${headOutline}"/></clipPath>
   <linearGradient id="${id}atmosphere" x1="0" y1="0.05" x2="0.85" y2="1">
    <stop stop-color="#7362ff"/><stop offset=".34" stop-color="#bca7ff"/><stop offset=".59" stop-color="#ffb6bf"/><stop offset=".76" stop-color="#ffb17a"/><stop offset="1" stop-color="#9a526e"/>
   </linearGradient>
   <linearGradient id="${id}rim" x1="0" y1=".48" x2="1" y2=".25">
    <stop stop-color="#9471ff" stop-opacity=".85"/><stop offset=".34" stop-color="#7c5ed5" stop-opacity=".14"/>
    <stop offset=".65" stop-color="#ffbc91" stop-opacity=".03"/><stop offset="1" stop-color="#ffac84" stop-opacity=".85"/>
   </linearGradient>
   <linearGradient id="${id}ink" x1="0" y1="0" x2=".95" y2=".65">
    <stop stop-color="#a48dff"/><stop offset=".42" stop-color="#fbe8f9"/><stop offset=".8" stop-color="#ffb585"/><stop offset="1" stop-color="#ff8d8e"/>
   </linearGradient>
   ${signal?signalPattern(id):''}
  </defs>
  <g clip-path="url(#${id}edge)">
   <circle cx="440" cy="749" r="486" fill="${signal?'#15132d':'url(#'+id+'atmosphere)'}"/>
   ${signal?signalTrace():''}
   <g clip-path="url(#${id}subject)">
    <rect width="980" height="1346" fill="#12101a"/>
    <image class="front-photo" href="${esc(portfolio.nexusPhoto||portfolio.photo)}" width="864" height="1536"/>
    <rect width="928" height="1320" fill="url(#${id}ink)" style="mix-blend-mode:multiply" opacity="${signal?1:.56}"/>
    <rect width="928" height="1320" fill="url(#${id}rim)" style="mix-blend-mode:screen" opacity="${signal?.88:.75}"/>
    ${signal?`<rect class="glyph-field" x="0" y="220" width="924" height="1080" fill="url(#${id}type)" mask="url(#${id}dissolve)"/>`:''}
   </g>
  </g>
  <circle cx="440" cy="749" r="486" stroke="#ffe0ff" opacity=".42" stroke-width="2.6" fill="none" stroke-dasharray="2145 465 450" transform="rotate(21 440 749)"/>
 </svg></span>`;
}
function signalPattern(id){
 return `<pattern id="${id}type" width="180" height="100" patternUnits="userSpaceOnUse">
 <rect width="180" height="100" fill="#0c0a23"/>
 <g font-family="monospace" font-size="21" font-weight="bold" fill="#f3e0ff">
 ${[':+=-1+#*.--:0+','0.*-+@=01.*+-=','+-10*#.=++@010','-=+%10*:.-=0.1'].map((s,i)=>`<text x="0" y="${21+25*i}" textLength="180" lengthAdjust="spacingAndGlyphs">${s}</text>`).join('')}
 </g></pattern>
 <linearGradient id="${id}fade" x1="0" y1=".8" x2=".99" y2=".54">
 <stop offset=".18" stop-color="#fff" stop-opacity=".03"/><stop offset=".57" stop-color="#fff" stop-opacity=".16"/>
 <stop offset=".72" stop-color="#fff" stop-opacity=".89"/><stop offset=".88" stop-color="#fff"/>
 </linearGradient>
 <mask id="${id}dissolve"><rect width="1020" height="1400" fill="url(#${id}fade)"/></mask>`;
}
function signalTrace(){
 const points=Array.from({length:481},(_,i)=>{
  const x=i*2-40;
  const y=715+Math.sin(i*.142)*(85+58*Math.cos(i*.05));
  return x+','+Math.round(y);
 }).join(' ');
 return `<g fill="none" stroke="#c1a8ff">${[-2,-1,0,1,2].map(n=>`<polyline transform="translate(0 ${n*30})" stroke-width="${n?2:6}" opacity="${n?.28:.9}" points="${points}"/>`).join('')}</g>`;
}

/* Convert the actual Nexus portrait into luminance-mapped ASCII glyphs. */
let asciiPhotoCache;
function asciiPhoto(){
 const src=portfolio.nexusPhoto||portfolio.photo;
 if(asciiPhotoCache?.src===src)return asciiPhotoCache.promise;
 const promise=new Promise((resolve,reject)=>{
  const photo=new Image();
  photo.onload=()=>resolve(photo);
  photo.onerror=reject;
  photo.src=src;
 });
 asciiPhotoCache={src,promise};
 return promise;
}
function mountAsciiPortraits(root=document){
 const nodes=[...root.querySelectorAll('.ascii-render')].filter(c=>!c.dataset.pending);
 if(!nodes.length)return;
 nodes.forEach(c=>c.dataset.pending='true');
 asciiPhoto().then(photo=>{
  const cols=66,rows=44;
  const sample=document.createElement('canvas');
  sample.width=cols;sample.height=rows;
  const s=sample.getContext('2d',{willReadFrequently:true});
  if(!s)return;
  s.fillStyle='#000';s.fillRect(0,0,cols,rows);
  // Match the existing circular portrait's original source-coordinate crop.
  s.save();s.scale(cols/972,rows/972);s.translate(46,-263);
  if(typeof Path2D==='function')s.clip(new Path2D(headOutline));
  s.drawImage(photo,0,0,864,1536);
  s.restore();
  const data=s.getImageData(0,0,cols,rows).data;
  const ramp=' .:-=+*#%@';
  for(const canvas of nodes){
   if(!canvas.isConnected)continue;
   const ctx=canvas.getContext('2d');if(!ctx)continue;
   const lighting=document.body.dataset.theme;
   const rgb=lighting==='midnight'?[108,235,255]:lighting==='light'?[180,241,163]:[179,255,194];
   ctx.fillStyle='#07121b';ctx.fillRect(0,0,660,660);
   ctx.font='15px ui-monospace, Consolas, monospace';ctx.textAlign='center';ctx.textBaseline='middle';
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const i=4*(y*cols+x);
    const lum=(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])/255;
    const value=Math.pow(Math.min(1,Math.max(0,(lum-.025)*1.3)),.78);
    const glyph=ramp[Math.min(ramp.length-1,Math.round(value*(ramp.length-1)))];
    if(glyph===' ')continue;
    ctx.fillStyle='rgba('+rgb.join(',')+','+(.32+.68*value)+')';
    ctx.fillText(glyph,(x+.5)*10,(y+.5)*15);
   }
   canvas.hidden=false;
   canvas.previousElementSibling.hidden=true;
  }
 }).catch(()=>{/* Keep the existing ASCII SVG as a fallback. */});
}

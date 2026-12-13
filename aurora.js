'use strict';
const app=document.querySelector('#app'),panel=document.querySelector('#panel');
const readPref=key=>{try{return localStorage.getItem('electronics-lab-'+key)}catch{return null}};
const savePref=(key,val)=>{try{localStorage.setItem('electronics-lab-'+key,val)}catch{}};
const initialLang=new URLSearchParams(location.search).get('lang')||readPref('lang');
let lang=initialLang==='fi'?'fi':'en';
let search='',stack=[],focusBefore=null,viewer=null;
let portfolio,translations={},albums=new Map(),albumIds=[];
const tr=(a,b)=>lang==='en'?a:b;
const word=x=>typeof x==='string'?x:(x?.[lang]??x?.en??'');
const safeUrl=url=>{
 if(!url||typeof url!=='string'||!url.trim())return '';
 try{
  const parsed=new URL(url,location.href);
  if(['https:','http:'].includes(parsed.protocol))return parsed.href;
 }catch{}
 return '';
};
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const getProject=id=>portfolio.projects.find(p=>p.id===id);
const short=id=>({
 __proto__:null,
 agc:tr('Wideband AGC','Laajakaistainen AGC'),pcb:tr('Four-layer PCB','Nelikerroslevy'),
 pt100:tr('Pt100 sensor','Pt100-anturi'),ntc:tr('NTC sensor','NTC-anturi'),
}[id]||word(getProject(id)?.title));
const translated=text=>esc(lang==='fi'?translations[text]??text:text);
const icons={
 pulse:'<path d="M1 17h7l3 4L17 3l7 27 6-20 4 7h8"/>',
 wave:'<path d="M1 17C7 17 7 3 14 3S21 29 28 29 35 15 42 15"/>',
 sine:'<path d="M1 20C6 20 7 6 13 6S21 29 27 29 34 9 42 9"/>',
 mark:'<path d="M3 30V6l12 12 16-16M9 29V17l6 6 17-16v22"/><circle cx="3" cy="31" r="1.6"/><circle cx="31" cy="2" r="1.6"/><circle cx="32" cy="30" r="1.6"/>',
 board:'<rect x="3" y="3" width="31" height="31" rx="4"/><path d="M13 3v7L9 14m16-11v7L10 25v9m24-15h-9l-6 7v8m5-18 4-4h6"/><circle cx="9" cy="15" r="2"/><circle cx="24" cy="16" r="2"/><circle cx="28" cy="27" r="3"/>',
 thermo:'<path d="M14 21V7a5 5 0 0 1 10 0v14a8 8 0 1 1-10 0Z"/><path d="M19 11v16"/><circle cx="19" cy="27" r="3"/>',
 probe:'<path d="m8 29 4-5m-2-2 4 4L33 7l-4-4-19 19ZM5 34l4-4m6-11 3 3m2-8 3 3m2-8 3 3"/>',
 resistor:'<path d="M1 18h6l4-10 6 20 6-20 6 20 4-10h5"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 photos:'<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="m3 17 6-6 4 4 2-2 6 6"/><circle cx="15.5" cy="8" r="1.5"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 prev:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 zoom:'<circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5 5M7 10.5h7M10.5 7v7"/>',
 shrink:'<circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5 5M7 10.5h7"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',
 copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1"/>'
};
function icon(k){
 const wide=['pulse','wave','sine'].includes(k);
 const sz=wide?'43 32':['mark','board','thermo','probe','resistor'].includes(k)?'38 38':'24 24';
 return `<svg class="icon ${k}" viewBox="0 0 ${sz}" fill="none" stroke="currentColor" stroke-width="${wide?2.45:1.75}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
}
function btn(action,content,cls='',label='',attrs=''){
 return `<button type="button" class="${cls}" data-action="${action}"${label?` aria-label="${esc(label)}"`:''} ${attrs}>${content}</button>`;
}
const ext=(url,label,cls='')=>safeUrl(url)?`<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer" class="${cls}">${label}</a>`:'';

// Preserve captions for the original lab files. New uploads use their filenames.
const labFiles={
  "assets/gallery/pt100/Schematic Circuit Multisim.png": {
    "en": "Pt100 circuit",
    "fi": "Pt100-kytkentä",
    "order": 0
  },
  "assets/gallery/pt100/Screenshot 2026-12-13 133127.png": {
    "en": "Temperature sweep",
    "fi": "Lämpötilapyyhkäisy",
    "order": 1
  },
  "assets/gallery/pt100/Screenshot 2026-11-30 140008.png": {
    "en": "LabVIEW response",
    "fi": "LabVIEW-vaste",
    "order": 2
  },
  "assets/gallery/pt100/Screenshot 2026-11-30 140741.png": {
    "en": "High-temperature measurement",
    "fi": "Mittaus korkeassa lämpötilassa",
    "order": 3
  },
  "assets/gallery/pt100/Screenshot 2026-11-30 141205.png": {
    "en": "LabVIEW block diagram",
    "fi": "LabVIEW-lohkokaavio",
    "order": 4
  },
  "assets/gallery/ntc/NTC_ Complete Design.png": {
    "en": "Complete NTC circuit",
    "fi": "NTC-kytkentä",
    "order": 5
  },
  "assets/gallery/ntc/Temperature Sweep.png": {
    "en": "Temperature sweep",
    "fi": "Lämpötilapyyhkäisy",
    "order": 6
  },
  "assets/gallery/ntc/Piecewise Linearization Technique.png": {
    "en": "Piecewise linearization",
    "fi": "Paloittainen linearisointi",
    "order": 7
  },
  "assets/gallery/ntc/Excel_Polynomial_Linearization.png": {
    "en": "Polynomial fit in Excel",
    "fi": "Polynomisovitus Excelissä",
    "order": 8
  },
  "assets/gallery/ntc/Piecewise_Linearization method used.png": {
    "en": "Linearization stages",
    "fi": "Linearisoinnin vaiheet",
    "order": 9
  },
  "assets/gallery/ntc/Schematic Multisim.png": {
    "en": "Multisim schematic",
    "fi": "Multisim-kytkentäkaavio",
    "order": 10
  }
};
const illustration=(name,en,fi)=>({url:'assets/aurora/'+name+'.webp',title:{en,fi},illustration:true});
const conceptArt=[illustration('board','AGC board','AGC-levy'),illustration('scope','Oscilloscope','Oskilloskooppi'),illustration('pcb','PCB layer concept','Piirilevyn kerrokset'),illustration('bench','Test bench','Mittauspöytä')];

async function readJson(path){
 const response=await fetch(path,{cache:'no-cache',signal:globalThis.AbortSignal?.timeout?.(9000)});
 if(!response.ok)throw Error('Could not load '+path);
 return response.json();
}
async function galleryFiles(){
 // GitHub Pages builds the manifest from the public gallery folders.
 try{
  const paths=await readJson('gallery-images.json');
  if(Array.isArray(paths))return paths;
 }catch{}
 try{
  const repo=await readJson('https://api.github.com/repos/MahmoodMoh/MahmoodMoh.github.io/git/trees/main?recursive=1');
  return repo.tree.filter(x=>x.type==='blob').map(x=>x.path);
 }catch{return Object.keys(labFiles)}
}
function makeAlbums(paths){
 const gallery=new Map(portfolio.projects.map(p=>[p.id,[]]));
 const seen=new Set();
 for(const path of paths){
  if(typeof path!=='string')continue;
  const file=path.replace(/^\/+/,'');
  const match=file.match(/^assets\/gallery\/([a-z0-9-]+)\/(.+\.(?:png|jpe?g|webp|gif|avif|svg))$/i);
  if(!match||!gallery.has(match[1])||/[\\\x00-\x1f]/.test(file)||file.split('/').some(s=>!s||s.startsWith('.'))||seen.has(file))continue;
  seen.add(file);
  const name=match[2].split('/').pop().replace(/\.[^.]+$/,'');
  const clean=name.replace(/^\d+[-_. ]+/,'').replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim();
  const url=file.split('/').map(encodeURIComponent).join('/');
  gallery.get(match[1]).push({url,title:labFiles[file]||clean||name,sort:name});
 }
 const compare=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
 albums.clear();
 for(const p of projectOrder()){
  const items=gallery.get(p.id);
  items.sort((a,b)=>{
   const rank=x=>/^\d+[-_. ]/.test(x.sort)?-1:(x.title.order??100);
   return rank(a)-rank(b)||compare.compare(a.sort,b.sort);
  });
  // An uploaded AGC image replaces the entire set of concept illustrations.
  if(!items.length&&p.id==='agc')items.push(...conceptArt);
  if(!items.length&&p.image)items.push({url:p.image,title:p.title});
  if(items.length)albums.set(p.id,items.map(x=>({...x,id:p.id})));
 }
 albumIds=[...albums.keys()];
}
function projectOrder(){
 const featured=['agc','pt100','ntc'];
 return [...featured.map(getProject).filter(Boolean),...portfolio.projects.filter(p=>!featured.includes(p.id))];
}
const album=id=>albums.get(id)||[];
const galleryItems=group=>group==='all'?albumIds.flatMap(album):album(group);
const labelPic=x=>`${short(x.id)} · ${word(x.title)}${x.illustration?tr(' · Illustration',' · Havainnekuva'):''}`;
const pic=(x,lazy=false)=>`<img class="photo" src="${esc(x.url)}" alt="${esc(labelPic(x))}" ${lazy?'loading="lazy"':''} decoding="async">`;
const navKey=(group,i)=>`photo:${group}:${i}`;
const photoBtn=(x,i,group)=>btn(navKey(group,i),pic(x),'thumb',labelPic(x));
const navProjects=()=>tr('All projects','Kaikki projektit');
const navAlbum=()=>tr('View album','Avaa albumi');
const heroTag=()=>translated('Electronics engineering / Finland');
const language=()=>`<div class="langs" aria-label="Language"><button type="button" lang="en" aria-label="English" aria-pressed="${lang==='en'}" data-action="lang:en">EN</button><span>/</span><button type="button" lang="fi" aria-label="Suomi" aria-pressed="${lang==='fi'}" data-action="lang:fi">FI</button></div>`;

const domains=[
 [
  "Analog electronics",
  "Amplifiers · feedback · conditioning",
  "Analog"
 ],
 [
  "Digital electronics",
  "Logic · memory · timing",
  "Digital"
 ],
 [
  "RF & microwave",
  "Receiver design · laboratory work",
  "RF"
 ],
 [
  "Power electronics",
  "Power conversion · area of interest",
  ""
 ],
 [
  "PCB design",
  "Schematic · multilayer routing",
  "PCB"
 ],
 [
  "Sensors & instrumentation",
  "RTD · NTC · strain gauge",
  "Sensors"
 ],
 [
  "Embedded systems",
  "MCUs · firmware · interfaces",
  "Embedded"
 ],
 [
  "Signal processing",
  "FFT · spectral analysis",
  "DSP"
 ],
 [
  "Software engineering",
  "C++ · system integration",
  "Software"
 ]
];
const toolkit=[
 [
  "Hardware & circuit design",
  [
   "KiCad",
   "LTspice",
   "Multisim",
   "PCB layout",
   "Analog circuits",
   "Digital logic",
   "RF fundamentals"
  ]
 ],
 [
  "Software & measurement",
  [
   "MATLAB",
   "C/C++",
   "AVR",
   "Arduino",
   "SPI / I²C",
   "Oscilloscopes",
   "Signal analysis"
  ]
 ]
];

const brand=()=>`<a class="brand" href="#home">${icon('wave')}electronics.lab</a>`;
const moreLinks=()=>btn('domains',translated('Domains'))+btn('toolkit',translated('Toolkit'));
const profiles=()=>ext(portfolio.github,'GitHub')+ext(portfolio.linkedin,'LinkedIn');
function header(){
 return `<header class="wrap"><nav>${brand()}<div class="navlinks">${studioLinks()}</div>${language()}${btn('contact',tr('Contact','Yhteys'),'contact')}${btn('menu',icon('menu'),'hamburger',tr('Menu','Valikko'))}</nav></header>`;
}
function footer(){
 const themes=['Aurora','Dark','Light','Midnight'];
 return `<footer class="wrap">
 <div class="foot">${btn('about','© '+esc(portfolio.name))}${profiles()}${btn('contact',tr('Contact','Yhteys'))}</div>
 <div class="foot">${moreLinks()}<label class="theme">${translated('Theme')}<select id="theme" aria-label="${translated('Theme')}">${themes.map(t=>`<option value="${t.toLowerCase()}"${theme===t.toLowerCase()?' selected':''}>${translated(t)}</option>`).join('')}</select></label></div>
 </footer>`;
}
function portrait(){
 const ascii=portfolio.photo.endsWith('ascii-portrait.svg');
 if(!portfolio.photo)return `<span class="initials">${esc(portfolio.name.split(/\s+/).map(s=>s[0]).join(''))}</span>`;
 return `<img class="${ascii?'ascii-portrait':'full-portrait'}" src="${esc(portfolio.photo)}" alt="${esc(portfolio.name)}" width="600" height="924">`;
}
function aboutPage(){
 return `<div class="about-top"><div class="about-portrait">${portrait()}</div><div><h2 id="modal-heading">${esc(portfolio.name)}</h2><p>${esc(word(portfolio.role))}</p><small>${esc(word(portfolio.subtitle))}</small></div></div>
 <p>${esc(word(portfolio.about))}</p><p>${esc(word(portfolio.lead))}</p>
 <div class="education"><strong>${esc(word(portfolio.education))}</strong><small>${esc(word(portfolio.educationDetails))}</small></div>
 <div class="actions">${btn('projects',navProjects(),'primary')}${moreLinks()}${btn('contact',tr('Contact','Yhteys'),'text-link')}${ext(portfolio.cv,translated('Download CV'),'text-link')}</div>`;
}
function contactPage(){
 const email=esc(portfolio.email||'');
 return `<div class="meta">${esc(portfolio.name)}</div><h2 id="modal-heading">${tr('Get in touch','Ota yhteyttä')}</h2>
 ${email?`<div class="email"><a href="mailto:${email}">${email}</a>${btn('copy',icon('copy'),'sq',tr('Copy email','Kopioi sähköpostiosoite'))}</div>`:''}
 <div class="actions">${ext(portfolio.linkedin,'LinkedIn','contact')}${ext(portfolio.github,repoIcon('git')+'GitHub','contact')}${ext(portfolio.cv,translated('Download CV'),'contact')}${ext(portfolio.otherUrl,esc(word(portfolio.otherLabel)),'text-link')}</div>`;
}
function domainPage(){
 return `<h2 id="modal-heading">${tr('Engineering domains','Osaamisalueet')}</h2>`+domains.map(([name,desc,key])=>{
  const label=`<span><b>${translated(name)}</b><small>${translated(desc)}</small></span>`;
  return key&&portfolio.projects.some(p=>p.fields.includes(key))?btn('domain:'+key,label+repoIcon('box'),'list-row'):`<div class="list-row">${label}</div>`;
 }).join('');
}
function toolkitPage(){
 return `<h2 id="modal-heading">${tr('Technical toolkit','Työkalut')}</h2>${toolkit.map(([group,tags])=>`<div class="tool-group"><strong>${translated(group)}</strong><div class="tags">${tags.map(t=>`<span>${translated(t)}</span>`).join('')}</div></div>`).join('')}
 <div class="actions">${btn('domains',translated('Domains'),'contact')}${btn('projects',navProjects(),'text-link')}</div>`;
}
function gallery(group){
 const items=galleryItems(group);
 const head=group==='all'?tr('Lab gallery','Laboratoriokuvat'):short(group);
 const labels={__proto__:null,agc:'AGC',pt100:'Pt100',ntc:'NTC'};
 return `<h2 id="modal-heading">${esc(head)}</h2>
 <div class="filters">${['all',...albumIds].map(k=>btn('filter:'+k,k==='all'?tr('All','Kaikki'):esc(labels[k]||short(k)),'filter','',`aria-pressed="${group===k}"`)).join('')}</div>
 <div class="photo-grid">${items.map((x,i)=>btn(navKey(group,i),`<div class="grid-photo">${pic(x,true)}</div><span>${esc(word(x.title))}</span><small>${esc(short(x.id))}${x.illustration?tr(' · Illustration',' · Havainnekuva'):''}</small>`,'photo-link')).join('')}</div>
 ${!items.length?`<p>${tr('No project images yet.','Ei vielä projektikuvia.')}</p>`:''}
 ${group!=='all'?`<div class="actions">${btn('detail:'+group,tr('Project details','Projektin tiedot'),'text-link')}</div>`:''}`;
}
function page(kind,arg){
 switch(kind){
 case 'menu':return `<h2 id="modal-heading">${tr('Menu','Valikko')}</h2><div class="menulist">${studioLinks()}${moreLinks()}${btn('contact',tr('Contact','Yhteys'))}</div>`;
 case 'projects':return projectBrowser();
 case 'detail':return projectDetail(arg);
 case 'gallery':return gallery(arg);
 case 'about':return aboutPage();
 case 'contact':return contactPage();
 case 'domains':return domainPage();
 case 'toolkit':return toolkitPage();
 case 'signal':return signalPage();
 }
}

let domainFilter='',projectFilter='all', studioFilter='all',studioSearch='',allShown=false;
const expandedRows=new Set();
const repoIcons={
 git:'<path fill="currentColor" stroke="none" d="M12 .8a11.5 11.5 0 0 0-3.63 22.42c.58.1.79-.25.79-.56v-2.15c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.57-.29-5.26-1.29-5.26-5.72 0-1.27.45-2.3 1.19-3.11-.12-.29-.52-1.47.11-3.07 0 0 .98-.31 3.17 1.19A11.15 11.15 0 0 1 12 6.25c.98 0 1.96.13 2.88.39 2.19-1.5 3.16-1.19 3.16-1.19.64 1.6.24 2.78.12 3.07.74.81 1.18 1.84 1.18 3.11 0 4.45-2.7 5.42-5.27 5.71.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.18 0 .31.2.67.8.56A11.5 11.5 0 0 0 12 .8Z"/>',
 public:'<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c-5.2 5.5-5.2 13.5 0 19 5.2-5.5 5.2-13.5 0-19Z"/>',
 private:'<rect x="4.3" y="10" width="15.4" height="11" rx="2.2"/><path d="M7.4 10V7.2a4.6 4.6 0 1 1 9.2 0V10M12 14.5v2.2"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 box:'<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H20v18H5.5A2.5 2.5 0 0 1 3 18.5V5.5ZM3 18.5A2.5 2.5 0 0 1 5.5 16H20M8 3v7l2-1.5 2 1.5V3"/>',
 code:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
 antenna:'<path d="m8 21 4-11 4 11m-7-3h6M8 5a5 5 0 0 0 0 7m8-7a5 5 0 0 1 0 7M5 2a9 9 0 0 0 0 13M19 2a9 9 0 0 1 0 13"/><circle cx="12" cy="8" r="1.25"/>'
};
function repoIcon(k){
 return `<svg class="icon ${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${repoIcons[k]}</svg>`;
}
function visibilityName(v){
 return v==='public'?tr('Public repository','Julkinen tietovarasto'):tr('Private repository','Yksityinen tietovarasto');
}
function visibility(p){
 return `<span class="repo-label ${p.visibility}">${repoIcon(p.visibility)}${visibilityName(p.visibility)}</span>`;
}
function repoLink(p,cls=''){
 if(!p.url)return '';
 const label=tr('View on GitHub','Avaa GitHubissa');
 const permission=p.visibility==='private'?tr('Access required','Käyttöoikeus vaaditaan'):visibilityName(p.visibility);
 return `<a class="repo-link ${cls}" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" title="${permission}" aria-label="${label} · ${esc(word(p.title))} · ${visibilityName(p.visibility)}">${repoIcon('git')}<span>${label}</span></a>`;
}
function allChoices(scope,active){
 const labels={all:tr('All','Kaikki'),public:tr('Public','Julkiset'),private:tr('Private','Yksityiset')};
 return `<div class="repo-choices" role="group" aria-label="${tr('Repository visibility','Tietovaraston näkyvyys')}">${Object.entries(labels).map(([v,label])=>{
  const count=portfolio.projects.filter(p=>(scope!=='visibility'||!domainFilter||p.fields.includes(domainFilter))&&(v==='all'||p.visibility===v)).length;
  return btn(scope+':'+v,`${label} <span>${count}</span>`,'choice-btn','',`aria-pressed="${active===v}"`);
 }).join('')}</div>`;
}
function matchProjects(data,filter,query){
 const q=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
 return data.filter(p=>{
  if(filter!=='all'&&p.visibility!==filter)return false;
  const text=[p.title.en,p.title.fi,p.id,...p.tags,...p.fields,word(p.category),word(p.description),p.visibility].join(' ').toLocaleLowerCase();
  return q.every(term=>text.includes(term));
 });
}
function emptyResults(scope){
 return `<div class="empty-results"><p>${tr('No projects match your search and filter.','Hakua ja suodatinta vastaavia projekteja ei löytynyt.')}</p>${btn(scope+':clear',tr('Clear search and filters','Tyhjennä haku ja suodattimet'),'text-link')}</div>`;
}
function projectBrowser(){
 return `<h2 id="modal-heading">${navProjects()}</h2>
 <label class="search">${icon('search')}<input id="query" type="search" value="${esc(search)}" aria-label="${tr('Search projects','Hae projekteja')}" placeholder="${tr('Search projects, tools or topics','Hae projekteja, työkaluja tai aiheita')}"></label>
 ${domainFilter?btn('domain-clear',translated(domains.find(d=>d[2]===domainFilter)[0])+' ×','filter active-domain'):''}
 ${allChoices('visibility',projectFilter)}
 <div id="results" aria-live="polite">${projectRows(search)}</div>`;
}
function projectRows(query=''){
 const list=matchProjects(portfolio.projects,projectFilter,query).filter(p=>!domainFilter||p.fields.includes(domainFilter));
 return list.map(p=>btn('detail:'+p.id,`<div class="result-name"><b>${esc(word(p.title))}</b><small>${esc(word(p.category))}</small></div>${visibility(p)}${icon('plus')}`,'list-row')).join('')||emptyResults('visibility');
}
function overviewLabel(){return tr('Technical overview','Tekninen yleiskatsaus')}
function overviewText(p){
 const note=p.visibility==='private'?`<p class="private-note">${repoIcon('private')}${tr('Only people with access can open this repository on GitHub.','Vain käyttöoikeuden saaneet voivat avata tämän tietovaraston GitHubissa.')}</p>`:'';
 return `<p>${esc(word(p.overview))}</p>${note}`;
}
function projectDetail(id){

 const p=getProject(id);
 return `<div class="meta">${esc(word(p.category))}</div><h2 id="modal-heading">${esc(word(p.title))}</h2>
 ${visibility(p)}<p>${esc(word(p.description))}</p>
 <div class="tags">${p.tags.map(tag=>`<span>${translated(tag)}</span>`).join('')}</div>
 <details class="overview" ${stack.at(-1)?.opened?'open':''}><summary>${overviewLabel()}${repoIcon('down')}</summary>${overviewText(p)}</details>
 ${albumIds.includes(id)?`<div class="sample-strip">${album(id).slice(0,3).map((x,i)=>photoBtn(x,i,id)).join('')}</div>`:''}
 ${album(id)[0]?.illustration?`<p class="hint">${tr('The AGC images are concept illustrations.','AGC-kuvat ovat havainnekuvia.')}</p>`:''}
 <div class="actions">${albumIds.includes(id)?btn('gallery:'+id,icon('photos')+navAlbum(),'primary'):''}${id==='agc'?signalLink():''}${p.demoUrl?ext(p.demoUrl,tr('Open beta','Avaa beta'),'primary'):''}${repoLink(p,'contact')}${btn('projects',navProjects(),'text-link')}</div>`;
}
function studioLinks(){
 return btn('projects',tr('Projects','Projektit'))+btn('gallery:all',tr('Gallery','Galleria'))+btn('about',tr('About','Minusta'))+ext(portfolio.github,repoIcon('git')+'GitHub','git-nav');
}

function studioHero(){
 const [first,...rest]=portfolio.name.split(/\s+/);
 return `<section class="studio-hero">
 <div class="aurora-sky" aria-hidden="true"><img class="art" src="assets/aurora/lake.webp" alt=""><div class="shimmer"></div></div>
 <div class="wrap studio-intro">
 <div class="hero-type">
 <p class="eyebrow">${heroTag()}</p>
 <h1>${esc(first)}<br><span>${esc(rest.join(' '))}</span></h1>
 <p class="focus-line">${tr('Analog circuits, RF receivers and instrumentation.','Analogiset piirit, RF-vastaanottimet ja mittaustekniikka.')}</p>
 </div>
 ${btn('about',`<span class="orbit o1"></span><span class="orbit o2"></span><span class="photo-halo ${portfolio.photo.endsWith('ascii-portrait.svg')?'ascii':'custom'}">${portrait()}</span>`,'studio-profile',tr('About','Tietoja')+' · '+portfolio.name)}
 </div></section>`;
}
function studioTitle(p){
 if(p.id==='agc'&&word(p.title).endsWith('(AGC)'))return short('agc');
 if(p.id==='pt100'||p.id==='ntc')return word(p.title).replace('Temperature Sensor','temperature sensor');
 return word(p.title).split(' — ')[0];
}
function projectIcon(id){
 const marks={__proto__:null,agc:'sine',pcb:'board',pt100:'probe',ntc:'resistor',ttl:'board',fft:'wave',analog:'sine',strain:'resistor',greenhouse:'thermo'};
 return marks[id]?icon(marks[id]):repoIcon(id==='rf'?'antenna':id==='edge'?'box':'code');
}
function studioAlbum(id){
 if(!albumIds.includes(id))return '';
 const list=album(id);
 const pair=list[0].illustration?[list[1],list[0]]:id==='pt100'&&list[2]?.title.order===2?[list[0],list[2]]:list.slice(0,2);
 const alt=`${navAlbum()} · ${short(id)} · ${list.length} ${list[0].illustration?tr('illustrations','havainnekuvaa'):tr(list.length===1?'image':'images','kuvaa')}`;
 return btn('gallery:'+id,`<span class="prints">${pair.map(x=>`<span>${pic(x)}</span>`).join('')}</span><span class="album-count">${icon('photos')}${list.length}</span>`,'studio-album',alt,`title="${esc(alt)}"`);
}
function studioRow(p){
 const id=p.id,open=expandedRows.has(id),title=studioTitle(p);
 return `<article class="project-line" id="project-${id}">
 <div class="studio-row">
 <div class="project-name">${projectIcon(p.icon||id)}<div><h3>${btn('detail:'+id,esc(title),'open-details')}</h3>${visibility(p)}</div></div>
 ${btn('expand:'+id,`<span>${overviewLabel()}</span>${repoIcon('down')}`,'expand-info','',`aria-expanded="${open}" aria-controls="overview-${id}"`)}
 ${studioAlbum(id)}
 ${repoLink(p,'line-link')}
 </div>
 <div class="line-overview" id="overview-${id}" ${open?'':'hidden'}>
 <div class="line-info"><p>${esc(word(p.description))}</p>${overviewText(p)}</div>
 <div class="line-tools"><div class="tags">${p.tags.map(tag=>`<span>${translated(tag)}</span>`).join('')}</div>${id==='agc'?signalLink():''}${p.demoUrl?ext(p.demoUrl,tr('Open beta','Avaa beta'),'text-link'):''}${albumIds.includes(id)?btn('gallery:'+id,icon('photos')+navAlbum(),'text-link'):''}</div></div>
 </article>`;
}
function studioList(){
 const ordered=projectOrder();
 const list=matchProjects(ordered,studioFilter,studioSearch);
 const auto=!!studioSearch.trim()||studioFilter!=='all';
 const shown=allShown||auto?list:list.slice(0,3);
 if(!list.length)return emptyResults('repos');
 return shown.map(studioRow).join('')+(!auto&&list.length>3?`<div class="reveal-more">${btn('reveal',`${allShown?tr('Show fewer projects','Näytä vähemmän'):tr('Show all '+list.length+' projects','Näytä kaikki '+list.length+' projektia')}${repoIcon('down')}`,'text-link','',`aria-expanded="${allShown}"`)}</div>`:'');
}
function studio(){
 return `<main>${studioHero()}<section class="studio-projects wrap" id="projects">
 <div class="studio-head"><h2>${tr('Projects','Projektit')}</h2>
 ${allChoices('repos',studioFilter)}
 <label class="studio-search">${icon('search')}<input type="search" autocomplete="off" id="project-query" value="${esc(studioSearch)}" placeholder="${tr('Search projects','Hae projekteja')}" aria-label="${tr('Search projects','Hae projekteja')}"></label></div>
 <div class="studio-list" id="studio-list" aria-live="polite">${studioList()}</div>
 </section></main>`;
}
function renderCollection(section,value){
 const isModal=section==='visibility';
 if(value==='clear'){
  value='all';
  if(isModal){search='';domainFilter='';projectFilter='all';drawPanel();return}
  else{studioSearch='';document.querySelector('#project-query').value=''}
 }
 if(isModal)projectFilter=value;
 else{studioFilter=value;allShown=false}
 const list=document.querySelector(isModal?'#results':'#studio-list');
 list.parentElement.querySelectorAll('.repo-choices button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.action===section+':'+value));
 list.innerHTML=isModal?projectRows(search):studioList();
}
function toggleOverview(id,element){
 const overview=document.getElementById('overview-'+id);
 const open=overview.hidden;
 element.setAttribute('aria-expanded',String(open));
 overview.hidden=!open;
 if(open){
  expandedRows.add(id);
  const region=document.querySelector('#project-'+id);
  if(region.getBoundingClientRect().bottom>window.innerHeight)region.scrollIntoView({block:'nearest'});
 }else expandedRows.delete(id);
}
function toggleMore(){
 allShown=!allShown;
 const list=document.getElementById('studio-list');
 list.innerHTML=studioList();
 if(allShown){
  const first=list.querySelectorAll('article')[3];
  first?.querySelector('.open-details')?.focus({preventScroll:true});
  if(first?.getBoundingClientRect().bottom>window.innerHeight)first.scrollIntoView({block:'center'});
 }else{
  list.querySelector('.reveal-more button')?.focus({preventScroll:true});
  document.querySelector('#projects').scrollIntoView({block:'start'});
 }
}
document.addEventListener('input',event=>{
 if(event.target.id==='project-query'){
  studioSearch=event.target.value;
  document.querySelector('#studio-list').innerHTML=studioList();
 }
});

// The original adjustable AGC illustration runs only while its dialog is visible.
const signalLink=()=>btn('signal',icon('sine')+tr('Explore AGC waveforms','Tutki AGC-aaltomuotoja'),'text-link');
function signalPage(){
 return `<h2 id="modal-heading">${tr('Automatic gain control','Automaattinen vahvistuksensäätö')}</h2>
 <p>${tr('Change the input amplitude to see how an ideal feedback loop keeps the output level steady.','Muuta tuloamplitudia ja katso, miten ideaalinen takaisinkytkentä pitää lähtötason vakaana.')}</p>
 <canvas id="scope" role="img" aria-label="${tr('Varying input above a constant output waveform','Muuttuva tulo ja vakioamplitudinen lähtö')}"></canvas>
 <div class="scope-controls"><label for="amplitude">${translated('Input amplitude')}</label>
 <input id="amplitude" type="range" min="10" max="100" value="65"><output id="ampout" for="amplitude">65%</output>
 <button type="button" class="filter" id="pause"></button></div>
 <small>${tr('Idealized AGC response. The waveforms are simulated.','Ideaalinen AGC-vaste. Aaltomuodot on simuloitu.')}</small>`;
}
let stopScope;
function startScope(){
 const canvas=document.querySelector('#scope'),ctx=canvas.getContext('2d');
 const amp=panel.querySelector('#amplitude'),out=panel.querySelector('#ampout'),pause=panel.querySelector('#pause');
 const color=getComputedStyle(document.body);
 let stopped=matchMedia('(prefers-reduced-motion: reduce)').matches,raf=0,last=0;
 function draw(t){
  last=t;
  const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio||1;
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  ctx.setTransform(d,0,0,d,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle=color.getPropertyValue('--line');
  ctx.lineWidth=1;
  ctx.beginPath();
  for(let i=0;i<=16;i++){ctx.moveTo(i*w/16,0);ctx.lineTo(i*w/16,h)}
  for(let i=0;i<=8;i++){ctx.moveTo(0,i*h/8);ctx.lineTo(w,i*h/8)}
  ctx.stroke();
  function trace(y,a,stroke,variable){
   ctx.strokeStyle=stroke;ctx.lineWidth=2.3;ctx.beginPath();
   for(let x=0;x<=w;x++){
    const envelope=variable?(.4+.6*x/w):1;
    const v=y-a*envelope*Math.sin(x/w*Math.PI*8+t/900);
    x?ctx.lineTo(x,v):ctx.moveTo(x,v);
   }
   ctx.stroke();
  }
  trace(h*.28,h*.18*(+amp.value/100),color.getPropertyValue('--scope-in'),true);
  trace(h*.79,h*.15,color.getPropertyValue('--accent'),false);
  ctx.font='12px ui-monospace, monospace';
  ctx.fillStyle=color.getPropertyValue('--scope-in');
  ctx.fillText(tr('CH1 / INPUT','CH1 / TULO'),9,17);
  ctx.fillStyle=color.getPropertyValue('--accent');
  ctx.fillText(tr('CH2 / REGULATED OUTPUT','CH2 / SÄÄDETTY LÄHTÖ'),9,h*.5+17);
 }
 function loop(t){draw(t);if(!stopped)raf=requestAnimationFrame(loop)}
 function update(){pause.textContent=stopped?tr('Play','Jatka'):tr('Pause','Tauko')}
 pause.onclick=()=>{stopped=!stopped;update();if(stopped)cancelAnimationFrame(raf);else raf=requestAnimationFrame(loop)};
 amp.oninput=()=>{out.value=amp.value+'%';if(stopped)draw(last)};
 const observer=new ResizeObserver(()=>draw(last));
 observer.observe(canvas);
 update();loop(0);
 stopScope=()=>{observer.disconnect();cancelAnimationFrame(raf);stopScope=null};
}

function lightbox(){
 const [g,i]=viewer;
 const set=galleryItems(g),x=set[i];
 const caption=x.illustration?tr('Concept illustration','Havainnekuva'):tr('Project image','Projektikuva');
 return `<div class="viewhead"><div><h2 id="modal-heading">${esc(word(x.title))}</h2><small>${esc(short(x.id))} · ${caption}</small></div>
 ${btn('zoom',icon('zoom'),'sq zoomer',tr('Zoom in','Suurenna'))}</div>
 <div class="viewarea">${pic(x)}</div>
 <div class="viewctrl">${btn('prev',icon('prev'),'sq',tr('Previous image','Edellinen kuva'))}<span aria-live="polite">${i+1} / ${set.length}</span>${btn('next',icon('next'),'sq',tr('Next image','Seuraava kuva'))}</div>`;
}
function drawPanel(keep=false){
 stopScope?.();
 const entry=stack[stack.length-1],kind=entry.kind;
 const isPhoto=kind==='photo';
 const active=panel.contains(document.activeElement)?document.activeElement.dataset.action:null;
 panel.className='modal-'+kind;
 panel.innerHTML=`<div class="inside"><div class="toolrow">${stack.length>1?btn('back',icon('prev')+tr('Back','Takaisin'),'back'):''}${btn('close',icon('close'),'sq dismiss',tr('Close','Sulje'))}</div>${isPhoto?lightbox():page(kind,entry.arg)}</div>`;
 if(!panel.open){panel.showModal();document.body.classList.add('overlay')}
 const focus=keep&&active?panel.querySelector(`[data-action="${active}"]`):entry.focus?panel.querySelector(`[data-action="${entry.focus}"]`):null;
 (focus||panel.querySelector('.dismiss')).focus({preventScroll:true});
 panel.scrollTop=entry.top||0;
 if(kind==='signal')startScope();
}
function showPage(kind,arg,index){
 if(!panel.open){focusBefore=document.activeElement;stack=[];search='';projectFilter='all';domainFilter=''}
 if(stack.length){
  const prev=stack[stack.length-1];
  prev.top=panel.scrollTop;
  prev.opened=!!panel.querySelector('details.overview[open]');
  prev.focus=document.activeElement.dataset.action;
 }
 if(kind==='photo')viewer=[arg,Number(index)];else viewer=null;
 const already=stack.findIndex(s=>s.kind===kind&&s.arg===arg);
 if(already!==-1)stack.length=already;
 stack.push({kind,arg});
 drawPanel();
}
function closeModal(){
 if(!panel.open)return;
 stopScope?.();
 if(['#contact','#about','#domains','#toolkit','#gallery'].includes(location.hash))history.replaceState({},'',location.pathname+location.search);
 panel.close();document.body.classList.remove('overlay');stack=[];viewer=null;
 if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
 panel.replaceChildren();
}
function back(){
 if(stack.length<2){closeModal();return}
 stack.pop();viewer=null;drawPanel();
}
function step(n){
 if(!viewer)return;
 const count=galleryItems(viewer[0]).length;
 viewer[1]=(viewer[1]+n+count)%count;
 drawPanel(true);
}
function zoom(event){
 const area=panel.querySelector('.viewarea');if(!area)return;
 const button=panel.querySelector('.zoomer');
 const box=area.getBoundingClientRect();
 const fx=event.target.closest('.viewarea')?(event.clientX-box.left)/box.width:0.5;
 const fy=event.target.closest('.viewarea')?(event.clientY-box.top)/box.height:0.5;
 const on=area.classList.toggle('zoomed');
 button.innerHTML=icon(on?'shrink':'zoom');button.setAttribute('aria-label',on?tr('Zoom out','Pienennä'):tr('Zoom in','Suurenna'));
 if(on){area.scrollLeft=fx*area.scrollWidth-box.width/2;area.scrollTop=fy*area.scrollHeight-box.height/2}
}
panel.addEventListener('cancel',e=>{e.preventDefault();back()});
panel.addEventListener('input',e=>{if(e.target.id==='query'){search=e.target.value;document.querySelector('#results').innerHTML=projectRows(search)}});
let start,lastSwipe=0;
document.addEventListener('touchstart',e=>{
 start=null;
 if(e.touches.length!==1||!e.target.closest('.viewarea:not(.zoomed)')||panel.open&&!viewer)return;
 start=[e.touches[0].clientX,e.touches[0].clientY];
},{passive:true});
document.addEventListener('touchend',e=>{
 if(!start)return;
 const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];
 start=null;
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){lastSwipe=Date.now();step(dx<0?1:-1)}
});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select')||panel.querySelector('.zoomed'))return;
 if(viewer&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
});
document.addEventListener('click',async e=>{
 const target=e.target;
 if(Date.now()-lastSwipe<320&&target.closest('.viewarea')){e.preventDefault();return}
 if(target===panel){
  let r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
  return;
 }
 if(target.closest('.viewarea')){zoom(e);return}
 const button=target.closest('button[data-action]');
 if(!button)return;
 const [action,arg,index]=button.dataset.action.split(':');
 switch(action){
 case 'lang':{
  if(lang===arg)return;
  lang=arg;savePref('lang',lang);
  const url=new URL(location.href);url.searchParams.set('lang',lang);
  history.replaceState({},'',url);render();
  document.querySelector(`[data-action="lang:${lang}"]`)?.focus({preventScroll:true});break
 }
 case 'visibility':case 'repos':renderCollection(action,arg);break;
 case 'expand':toggleOverview(arg,button);break;
 case 'reveal':toggleMore();break;
 case 'prev':step(-1);break;
 case 'next':step(1);break;
 case 'zoom':zoom(e);break;
 case 'close':closeModal();break;
 case 'back':back();break;
 case 'domain':domainFilter=arg;search='';projectFilter='all';showPage('projects');break;
 case 'domain-clear':domainFilter='';drawPanel();break;
 case 'copy':
  try{await navigator.clipboard.writeText(portfolio.email);button.textContent=tr('Copied','Kopioitu');button.classList.add('copied')}
  catch{const range=document.createRange();range.selectNodeContents(panel.querySelector('.email a'));window.getSelection().removeAllRanges();window.getSelection().addRange(range)}
  break;
 case 'filter':stack[stack.length-1]={kind:'gallery',arg};drawPanel(true);break;
 case 'projects':domainFilter='';showPage(action,arg,index);break;
 default:showPage(action,arg,index)
 }
});

// Use the new default for the redesign. Theme choices are still available in the footer.
const themes=['aurora','dark','light','midnight'];
let theme=readPref('appearance');
if(!themes.includes(theme))theme='aurora';
function applyTheme(){
 document.body.dataset.theme=theme;
 document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.body).getPropertyValue('--bg').trim();
}
document.addEventListener('change',e=>{
 if(e.target.id!=='theme'||!themes.includes(e.target.value))return;
 theme=e.target.value;savePref('appearance',theme);applyTheme();
});
function render(){
 document.documentElement.lang=lang;
 document.title=portfolio.name+' · '+tr('Electronics engineering','Elektroniikkatekniikka');
 applyTheme();
 app.innerHTML=`<div id="top">${header()}${studio()}${footer()}</div>`;
}
function followHash(){
 if(!portfolio)return;
 const key=location.hash.slice(1);
 if(['about','domains','toolkit','contact'].includes(key))showPage(key);
 else if(key==='gallery')showPage('gallery','all');
 else if(key.startsWith('project-')&&getProject(key.slice(8))){
  closeModal();showPage('detail',key.slice(8));
 }else{
  closeModal();
  if(['home','top','projects'].includes(key))document.getElementById(key)?.scrollIntoView();
 }
}
window.addEventListener('hashchange',followHash);
async function boot(){
 try{
  const [profile,projects,labels,paths]=await Promise.all([
   readJson('profile.json'),readJson('projects.json'),readJson('translations.json').catch(()=>({})),galleryFiles()
  ]);
  if(!profile.name||!Array.isArray(projects))throw Error('Missing profile or projects');
  const ids=new Set();
  const valid=projects.filter(p=>{
   if(!p||!p.title||typeof p.id!=='string'||!/^[a-z0-9][a-z0-9-]*$/i.test(p.id)||ids.has(p.id)||p.id==='all')return false;
   ids.add(p.id);return true;
  });
  translations=labels||{};
  portfolio={...profile,photo:safeUrl(profile.photo),projects:valid.map(p=>({
   ...p, visibility:p.visibility==='public'?'public':'private',
   image:safeUrl(p.image),url:safeUrl(p.url),demoUrl:safeUrl(p.demoUrl),
   tags:Array.isArray(p.tags)?p.tags:[],fields:Array.isArray(p.fields)?p.fields:[]
  }))};
  makeAlbums(paths);
  render();followHash();
 }catch(error){
  console.error(error);
  app.innerHTML=`<div class="wrap boot"><h1>Mahmood Mohammadi</h1>
   <p>${tr('The portfolio could not load. Please refresh the page.','Portfolion lataaminen epäonnistui. Päivitä sivu.')}</p>
   <a href="https://github.com/MahmoodMoh">GitHub ↗</a></div>`;
 }
}
boot();

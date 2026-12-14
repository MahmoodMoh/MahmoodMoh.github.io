'use strict';
const designs=[
 {id:'aurora',name:'Aurora',logo:'wave',portrait:'natural'},
 {id:'nexus',name:'Nexus',logo:'board',portrait:'signal'}
];
const designQuery=new URLSearchParams(location.search);
function initialDesign(){
 const requested=designs.find(d=>d.id===designQuery.get('design'));
 if(requested)return requested;
 try{
  const saved=localStorage.getItem('electronics-lab-design');
  return designs.find(d=>d.id===saved)||designs[0];
 }catch{return designs[0]}
}
let design=initialDesign();
document.body.dataset.design=design.id;
function designHero(){
 const [first,...rest]=portfolio.name.split(/\s+/);
 const name=`<h1>${esc(first)} <span>${esc(rest.join(' '))}</span></h1>`;
 const about=tr('My story','Tarinani')+' · '+portfolio.name;
 const face=btn('about',portrait('hero'),'study-face',about);
 const tag=`<p class="discipline">${heroTag()}</p>`;
 const description=`<p class="study-description">${esc(word(portfolio.intro))}</p>`;
 const identity=`<div class="identity">${face}${tag}</div>`;
 const stage=content=>`<section class="study-hero"><div class="study-inner wrap">${content}</div></section>`;
 const artwork=design.id==='nexus'?`<div class="board-art" aria-hidden="true"><img src="${boardImage()}" alt="" width="1536" height="1024" fetchpriority="high"></div>`:'';
 return stage(`<div class="study-copy">${identity}${name}${description}<a href="#contact-details" class="hero-contact">${tr('Contact','Yhteystiedot')}</a></div>${artwork}`);
}

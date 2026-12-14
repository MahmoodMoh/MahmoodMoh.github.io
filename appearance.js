'use strict';
// Stable URL names keep shared links independent of the interface language.
const lightingModes=[
 {id:'day', theme:'light', en:'Day', fi:'Päivä', symbol:'<circle cx="12" cy="12" r="4.3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.2 2.2m11.2 11.2 2.2 2.2m-15.6 0 2.2-2.2M17.6 6.4l2.2-2.2"/>'},
 {id:'night', theme:'aurora', en:'Night', fi:'Yö', symbol:'<path d="M20.9 14.2A9.2 9.2 0 0 1 9.8 3.1a9.2 9.2 0 1 0 11.1 11.1Z"/>'},
 {id:'midnight', theme:'midnight', en:'Midnight', fi:'Keskiyö', symbol:'<path d="M10 4c.8 6.2 2.2 8.1 8 9-5.8.8-7.2 2.7-8 9-.9-6.3-2.3-8.2-8-9 5.7-.9 7.1-2.8 8-9ZM19 1v6m-3-3h6M19 18v4m-2-2h4"/>'}
];
function initialLighting(){
 const requested=designQuery.get('mode');
 const stored=readPref('lighting');
 return (lightingModes.find(m=>m.id===requested)||lightingModes.find(m=>m.id===stored)||lightingModes[1]).theme;
}
function currentLight(){return lightingModes.find(m=>m.theme===theme)||lightingModes[1]}
function lightIcon(mode){
 return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${mode.symbol}</svg>`;
}
function boardImage(){return theme==='light'?'assets/designs/nexus-day.webp':'assets/designs/nexus.webp'}
function appearanceName(){return tr('Appearance','Ulkoasu')}
function appearanceTitle(){return [appearanceName(),design.name,word(currentLight())].join(' · ')}
function appearanceMenu(){
 const designText=tr('Design','Tyyli'),modeText=tr('Lighting','Valaistus');
 return `<details class="look-menu">
  <summary title="${appearanceTitle()}" aria-label="${appearanceTitle()}"><span class="look-glyph">${lightIcon(currentLight())}</span><span class="look-label">${appearanceName()}</span>${repoIcon('down')}</summary>
  <div class="look-options">
   <div class="look-heading">${designText}</div>
   <div class="scene-choices" role="group" aria-label="${designText}">
    ${designs.map(d=>btn('scene:'+d.id,`<span aria-hidden="true" class="scene-art ${d.id}"></span><span>${d.name}</span>`,'scene-choice','',`aria-pressed="${d.id===design.id}"`)).join('')}
   </div>
   <div class="look-heading">${modeText}</div>
   <div class="light-choices" role="group" aria-label="${modeText}">
    ${lightingModes.map(m=>btn('lighting:'+m.id,lightIcon(m)+word(m),'light-choice','',`aria-pressed="${m.theme===theme}"`)).join('')}
   </div>
  </div>
 </details>`;
}
function appearanceFooter(){
 return `<div class="look-selectors">
 <label class="theme">${tr('Design','Tyyli')}<select data-preference="scene">${designs.map(d=>`<option value="${d.id}" ${d.id===design.id?'selected':''}>${d.name}</option>`).join('')}</select></label>
 <label class="theme">${tr('Lighting','Valaistus')}<select data-preference="lighting">${lightingModes.map(m=>`<option value="${m.id}" ${m.theme===theme?'selected':''}>${word(m)}</option>`).join('')}</select></label>
 </div>`;
}
function closeAppearance(focus=false){
 const details=document.querySelector('.look-menu[open]');
 if(!details)return;
 details.open=false;
 if(focus)details.querySelector('summary').focus({preventScroll:true});
}
function pickAppearance(which,key){
 const nextScene=which==='scene'?designs.find(d=>d.id===key):design;
 const nextLight=which==='lighting'?lightingModes.find(m=>m.id===key):currentLight();
 if(!nextScene||!nextLight)return;
 const replaceScene=design!==nextScene;
 design=nextScene;theme=nextLight.theme;
 savePref('design',design.id);
 savePref('lighting',nextLight.id);
 const addr=new URL(location.href);
 addr.searchParams.set('design',design.id);
 addr.searchParams.set('mode',nextLight.id);
 history.replaceState(history.state,'',addr);
 document.body.dataset.design=design.id;
 applyTheme();
 if(replaceScene){
  document.title=portfolio.name+' · '+design.name;
  app.querySelector('.brand').innerHTML=icon(design.logo)+'electronics.lab';
  app.querySelector('.study-hero').outerHTML=designHero();
 }else if(design.id==='nexus'){
  const img=app.querySelector('.board-art img');
  if(img.getAttribute('src')!==boardImage())img.src=boardImage();
 }
 const menu=document.querySelector('.look-menu');
 const summary=menu.querySelector('summary');
 summary.title=appearanceTitle();
 summary.setAttribute('aria-label',appearanceTitle());
 summary.querySelector('.look-glyph').innerHTML=lightIcon(nextLight);
 for(const button of menu.querySelectorAll('button')){
  button.setAttribute('aria-pressed',String(['scene:'+design.id,'lighting:'+nextLight.id].includes(button.dataset.action)));
 }
 document.querySelectorAll('[data-preference]').forEach(control=>{
  control.value=control.dataset.preference==='scene'?design.id:nextLight.id;
 });
 // This keeps any live input sweep, expanded overviews and filter state.
 labInstance?.repaint();
 closeAppearance(true);
}
 document.addEventListener('change',e=>{
  if(e.target.matches('select[data-preference]'))pickAppearance(e.target.dataset.preference,e.target.value);
 });
 document.addEventListener('click',e=>{
  if(!e.target.closest('.look-menu'))closeAppearance();
 });
 document.addEventListener('focusin',e=>{
  if(!e.target.closest('.look-menu'))closeAppearance();
 });
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.querySelector('.look-menu[open]')){
   e.preventDefault();closeAppearance(true);
  }
 });

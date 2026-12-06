"use strict";
(() => {
  const section=document.getElementById("gallery");
  if(!section)return;
  const byId=id=>document.getElementById(id);
  const grid=byId("gallery-grid"), filter=byId("gallery-filter"), count=byId("gallery-count");
  const viewer=byId("gallery-viewer"), full=byId("gallery-full-image"), prev=byId("gallery-prev"), next=byId("gallery-next");
  const words={
    en:{nav:"Gallery",heading:"project gallery",intro:"Explore circuit schematics, simulation plots, PCB layouts and laboratory photographs by project. Select a picture to enlarge it.",filter:"Project",all:"All projects",close:"Close ×",prev:"← Previous",next:"Next →",empty:"Project images have not been added yet.",loading:"Loading gallery…",error:"Gallery images could not be loaded. Please refresh the page.",image:"image",images:"images",project:"project",projects:"projects",unavailable:"Image unavailable",album:"Project album"},
    fi:{nav:"Galleria",heading:"projektigalleria",intro:"Tutustu kytkentäkaavioihin, simulaatiokuvaajiin, piirilevyihin ja laboratoriokuviin projekteittain. Avaa kuva suurempana napsauttamalla sitä.",filter:"Projekti",all:"Kaikki projektit",close:"Sulje ×",prev:"← Edellinen",next:"Seuraava →",empty:"Projektikuvia ei ole vielä lisätty.",loading:"Ladataan galleriaa…",error:"Galleriakuvien lataaminen epäonnistui. Päivitä sivu.",image:"kuva",images:"kuvaa",project:"projekti",projects:"projektia",unavailable:"Kuva ei ole saatavilla",album:"Projektialbumi"}
  };
  const locale=()=>document.documentElement.lang==="fi"?"fi":"en";
  const t=k=>words[locale()][k];
  const local=v=>typeof v==="string"?v:(v?.[locale()]||v?.en||"");
  const countText=(n,s,p)=>n+" "+t(n===1?s:p);
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
  const imagePattern=/^assets\/gallery\/([a-z0-9-]+)\/(.+\.(?:png|jpe?g|webp|gif|avif|svg))$/i;
  let projects=[], paths=[], loaded=false, failed=false, activeAlbum=null, activeIndex=0, focusBefore=null;
  function normalize(p){if(typeof p!=="string")return null;const clean=p.replace(/^\//,"");if(!imagePattern.test(clean)||clean.split("/").some(part=>part===".."||part==="."))return null;return clean}
  const imageUrl=p=>p.split("/").map(encodeURIComponent).join("/");
  function caption(p){return p.split("/").pop().replace(/\.[^.]+$/,"").replace(/^\d+[-_ ]+/,"").replace(/[_-]+/g," ").replace(/\s+/g," ").trim()}
  async function json(url){const r=await fetch(url,{cache:"no-cache"});if(!r.ok)throw Error(url+" "+r.status);return r.json()}
  async function getImagePaths(){
    // GitHub Pages normally generates this manifest at deployment. The public GitHub
    // tree is a fallback for deployments that serve static files without Jekyll.
    try{const items=await json("gallery-images.json");if(!Array.isArray(items))throw Error("Invalid image manifest");return items}
    catch{
      const data=await json("https://api.github.com/repos/MahmoodMoh/MahmoodMoh.github.io/git/trees/main?recursive=1");
      if(!Array.isArray(data.tree)||data.truncated)throw Error("Gallery tree unavailable");
      return data.tree.filter(x=>x.type==="blob").map(x=>x.path);
    }
  }
  function albums(){return projects.map(p=>({p,images:paths.filter(path=>path.split("/")[2]===p.id)}))}
  function staticLabels(){document.querySelectorAll("[data-gallery-text]").forEach(n=>{n.textContent=t(n.dataset.galleryText)})}
  function updateFilter(){const chosen=filter.value||"all";filter.replaceChildren(new Option(t("all"),"all"));for(const a of albums())filter.append(new Option(local(a.p.title)+" ("+a.images.length+")",a.p.id));filter.value=projects.some(p=>p.id===chosen)?chosen:"all"}
  function emptyTile(p){const wrapper=el("div","gallery-empty");const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 88 88");svg.setAttribute("aria-hidden","true");const use=document.createElementNS("http://www.w3.org/2000/svg","use");use.setAttribute("href","assets/project-icons.svg#"+(/^[a-z0-9-]+$/.test(p.icon||"")?p.icon:"analog"));svg.append(use);wrapper.append(svg,el("p","",t("empty")));return wrapper}
  function render(){
    staticLabels();
    if(!loaded){count.textContent=t(failed?"error":"loading");return}
    const selected=filter.value||"all";const list=albums().filter(a=>selected==="all"||a.p.id===selected).sort((a,b)=>Number(b.images.length>0)-Number(a.images.length>0));
    grid.replaceChildren();
    count.textContent=countText(list.length,"project","projects")+" · "+countText(list.reduce((sum,a)=>sum+a.images.length,0),"image","images")+(failed?" · "+t("error"):"");
    for(const a of list){
      const album=el("article","gallery-album");album.id="album-"+a.p.id;
      const head=el("div","gallery-album-head"), title=el("div");title.append(el("div","kicker",local(a.p.category)),el("h3","",local(a.p.title)));head.append(title,el("span","gallery-album-count",countText(a.images.length,"image","images")));album.append(head);
      if(!a.images.length){album.append(emptyTile(a.p))}
      else{
        const thumbs=el("div","gallery-thumbs");
        a.images.forEach((path,i)=>{const button=el("button","gallery-tile");button.type="button";const label=caption(path)||local(a.p.title);button.setAttribute("aria-label",local(a.p.title)+": "+label);const img=el("img");img.src=imageUrl(path);img.alt=label;img.loading="lazy";img.decoding="async";img.addEventListener("error",()=>{img.hidden=true;button.disabled=true;button.append(el("span","",t("unavailable")))},{once:true});button.append(img,el("span","",label));button.addEventListener("click",()=>open(a,i,button));thumbs.append(button)});
        album.append(thumbs)
      }
      grid.append(album)
    }
  }
  function showImage(){
    if(!activeAlbum)return;
    const path=activeAlbum.images[activeIndex],label=caption(path)||local(activeAlbum.p.title);
    byId("gallery-viewer-title").textContent=local(activeAlbum.p.title);
    byId("gallery-caption").textContent=label;
    byId("gallery-position").textContent=(activeIndex+1)+" / "+activeAlbum.images.length;
    full.alt=label;full.src=imageUrl(path);
    prev.disabled=activeIndex===0;next.disabled=activeIndex===activeAlbum.images.length-1;
  }
  function open(a,i,button){activeAlbum=a;activeIndex=i;focusBefore=button;showImage();if(!viewer.open)viewer.showModal();byId("gallery-close").focus()}
  function step(n){if(!activeAlbum)return;activeIndex=Math.max(0,Math.min(activeAlbum.images.length-1,activeIndex+n));showImage()}
  byId("gallery-close").addEventListener("click",()=>viewer.close());
  prev.addEventListener("click",()=>step(-1));next.addEventListener("click",()=>step(1));
  viewer.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}if(e.key==="ArrowRight"){e.preventDefault();step(1)}});
  viewer.addEventListener("click",e=>{if(e.target===viewer)viewer.close()});
  viewer.addEventListener("close",()=>{full.removeAttribute("src");activeAlbum=null;focusBefore?.focus()});
  filter.addEventListener("change",render);
  new MutationObserver(()=>{staticLabels();if(loaded){updateFilter();render()}if(viewer.open)showImage()}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  staticLabels();
  (async()=>{try{projects=await json("projects.json");if(!Array.isArray(projects))throw Error("Invalid projects");try{paths=[...new Set((await getImagePaths()).map(normalize).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))}catch(e){failed=true;console.warn(e)}loaded=true;updateFilter();render()}catch(e){failed=true;console.error(e);render()}})();
})();

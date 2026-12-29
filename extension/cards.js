(()=>{
"use strict";
const query=":is(#related,#secondary #items,ytd-watch-next-secondary-results-renderer) :is(ytd-compact-video-renderer,yt-lockup-view-model)";
const cards=new Map(), visible=new Set(), moving=new Map();
let enabled=false, frame=0, pending=0;
const covers=new Map();
const near=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const state=covers.get(entry.target);
    if(!state)continue;
    state.near=entry.isIntersecting;
    if(state.near)loadCover(state);
  }
},{rootMargin:"350px"});
function clearCover(card){
  const state=covers.get(card);
  if(!state)return;
  covers.delete(card);
  near.unobserve(card);
  const {img,original,priority,applied}=state;
  if(applied&&img.style.content===applied){
    img.style.setProperty("content",original,priority);
    if(!state.attr&&!img.style.cssText)img.removeAttribute("style");
  }
}
function loadCover(state){
  if(state.started)return;
  state.started=true;
  const {card,img,id}=state;
  const choices=["maxresdefault","sddefault","hqdefault"];
  function next(){
    if(!choices.length||covers.get(card)!==state)return;
    const url="https://i.ytimg.com/vi/"+id+"/"+choices.shift()+".jpg";
    const probe=new Image();
    probe.referrerPolicy="no-referrer";
    probe.onerror=next;
    probe.onload=()=>{
      if(covers.get(card)!==state||!card.contains(img)||videoId(card)!==id)return;
      if(probe.naturalWidth<480||probe.naturalWidth<=img.naturalWidth){
        if(probe.naturalWidth<480)next();
        return;
      }
      // Preserve YouTube's lazy-loaded src/srcset and duration overlays.
      state.original=img.style.content;
      state.priority=img.style.getPropertyPriority("content");
      state.attr=img.hasAttribute("style");
      img.style.setProperty("content",'url("'+url+'")',"important");
      state.applied=img.style.content;
    };
    probe.src=url;
  }
  next();
}
function videoId(card){
  const a=card.querySelector('a[href*="/watch?"],a[href*="/live/"]');
  if(!a)return;
  const u=new URL(a.href,location.href);
  const id=u.searchParams.get("v")||u.pathname.split("/live/")[1];
  return /^[\w-]{11}$/.test(id)?id:null;
}
function cover(card){
  const id=videoId(card);
  const img=card.querySelector('img[src*="ytimg.com/vi"],ytd-thumbnail img#img,yt-thumbnail-view-model yt-image img,.ytLockupViewModelContentImage img,.yt-lockup-view-model__content-image img,.yt-lockup-view-model-wiz__content-image img');
  const prev=covers.get(card);
  if(prev&&prev.img===img&&prev.id===id)return;
  clearCover(card);
  if(!img||!id)return;
  covers.set(card,{card,img,id});
  near.observe(card);
}
function fullTitle(card,t){
  const norm=s=>(s||"").replace(/\s+/g," ").trim();
  const raw=norm(t.textContent);
  const prefix=raw.replace(/(?:\.{2,}|…)+$/,"").trim();
  let best=raw;
  const truncated=prefix!==raw;
  const nodes=[t,t.closest("h3"),t.closest("a"),t.querySelector("a"),card.querySelector("a#thumbnail"),card.querySelector("img[alt]")];
  for(const node of nodes){
    if(!node)continue;
    for(const attr of ["title","alt","aria-label"]){
      if(attr==="aria-label"&&!truncated&&raw)continue;
      let s=norm(node.getAttribute(attr));
      if(attr==="aria-label")s=s.replace(/\s+(?:by |Автор: |\d+ (?:minutes?|hours?|seconds?|минут\S*|час\S*|секунд\S*)\b|\d+:\d\d(?: |$)).*$/i,"").trim();
      if(s.startsWith(prefix)&&s.length>prefix.length&&(best===raw&&truncated||s.length>best.length)&&!/(?:\.{2,}|…)$/.test(s)){
        best=s;
        if(attr!=="aria-label")return best;
      }
    }
  }
  return best;
}

const homeCards=new Map();
let homeEnabled=false,homeTimer=0;
// Measure the normal line before expanding its text, including menus that
// YouTube positions over the metadata instead of in a separate flex column.
function fitTitle(card,t){
  const r=t.getBoundingClientRect();
  if(!r.width)return;
  const rtl=getComputedStyle(t).direction==="rtl";
  let width=r.width;
  for(const menu of card.querySelectorAll("button,[role=button],ytd-menu-renderer,yt-icon-button,.ytLockupMetadataViewModelMenuButton")){
    if(menu.contains(t)||t.contains(menu))continue;
    const m=menu.getBoundingClientRect();
    if(!m.width||m.bottom<=r.top||m.top>=r.bottom)continue;
    const space=rtl?r.right-m.right:m.left-r.left;
    if(space>40)width=Math.min(width,space-4);
  }
  const cap=width+"px";
  if(t.style.getPropertyValue("--cc-line-width")!==cap)t.style.setProperty("--cc-line-width",cap);
}
const homeSize=new ResizeObserver(entries=>{
  for(const {target:card} of entries){
    const t=homeCards.get(card);
    if(!t)continue;
    stopHome(card);
    t.style.removeProperty("--cc-line-width");
    fitTitle(card,t);
    if(card.matches(":hover"))startHome(card);
  }
});
function startHome(event){
  const card=event.currentTarget||event;
  const title=homeCards.get(card);
  if(!title||!card.matches(":hover"))return;
  fitTitle(card,title);
  title.toggleAttribute("data-cc-pan",true);
  const distance=title.scrollWidth-title.clientWidth;
  if(distance<=1){stopHome(card);return}
  const dx=(getComputedStyle(title).direction==="rtl"?distance:-distance)+"px";
  if(title.style.getPropertyValue("--cc-shift")===dx)return;
  title.style.setProperty("--cc-shift",dx);
  title.style.setProperty("--cc-time",Math.max(1.6,distance/38)+"s");
}
function stopHome(event){
  const t=homeCards.get(event.currentTarget||event);
  t?.removeAttribute("data-cc-pan");
  t?.style.removeProperty("--cc-shift");
  t?.style.removeProperty("--cc-time");
  if(t?.getAttribute("style")==="")t.removeAttribute("style");
}
function scanHome(){
  homeTimer=0;
  const current=new Map();
  if(homeEnabled&&location.pathname==="/"){
    for(const card of document.querySelectorAll('ytd-browse[page-subtype="home"] ytd-rich-item-renderer')){
      if(card.closest("ytd-rich-shelf-renderer[is-shorts],ytd-reel-shelf-renderer")||card.querySelector('a[href^="/shorts/"],ytd-ad-slot-renderer'))continue;
      const t=card.querySelector('#video-title,h3 a[href*="/watch?"],h3 a[href*="/live/"],a.yt-lockup-metadata-view-model__title,a.ytLockupMetadataViewModelTitle')||
        card.querySelector("yt-lockup-metadata-view-model h3");
      if(t)current.set(card,t);
    }
  }
  for(const [card,t] of homeCards)if(current.get(card)!==t){
    stopHome(card);
    homeSize.unobserve(card);
    t.style.removeProperty("--cc-line-width");
    if(t.getAttribute("style")==="")t.removeAttribute("style");
    t.removeAttribute("data-cc-home-title");
    card.removeEventListener("mouseenter",startHome);
    card.removeEventListener("mouseleave",stopHome);
    homeCards.delete(card);
  }
  for(const [card,t] of current){
    const text=fullTitle(card,t);
    if(!text)continue;
    if(t.getAttribute("data-cc-home-title")!==text)t.setAttribute("data-cc-home-title",text);
    if(!homeCards.has(card)){
      homeCards.set(card,t);
      homeSize.observe(card);
      card.addEventListener("mouseenter",startHome);
      card.addEventListener("mouseleave",stopHome);
    }
    if(card.matches(":hover"))startHome(card);
  }
}
function queueHome(){
  if(homeEnabled&&!homeTimer)homeTimer=setTimeout(scanHome,90);
}
const homeObserver=new MutationObserver(records=>{
  if(location.pathname!=="/"&&!homeCards.size)return;
  if(records.some(r=>r.type==="childList"||r.target.parentElement?.closest("ytd-rich-item-renderer")))queueHome();
});
function homeMode(value){
  homeEnabled=!!value;
  homeObserver.disconnect();clearTimeout(homeTimer);
  if(homeEnabled)homeObserver.observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["href","title","page-subtype"]});
  scanHome();
}
window.addEventListener("resize",queueHome);
window.addEventListener("yt-navigate-finish",queueHome);
window.navigation?.addEventListener("currententrychange",queueHome);
window.addEventListener("popstate",queueHome);
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==="local"&&changes.oneLineHome)homeMode(changes.oneLineHome.newValue);
});
chrome.storage.local.get("oneLineHome").then(data=>homeMode(data.oneLineHome));

function stopScroll(title){
  moving.delete(title);
  title.scrollLeft=0;
}
function enterTitle(event){measure(event.currentTarget)}
function leaveTitle(event){stopScroll(event.currentTarget)}
function measure(title){
  if(!visible.has(title)||!title.matches(":hover"))return stopScroll(title);
  const distance=title.scrollWidth-title.clientWidth;
  if(!title.clientWidth||distance<=1){
    moving.delete(title);
    title.scrollLeft=0;
    return;
  }
  const text=title.getAttribute('data-cc-title');
  const prev=moving.get(title);
  if(prev?.text===text&&prev.distance===distance)return;
  title.scrollLeft=0;
  moving.set(title,{text,distance,dir:getComputedStyle(title).direction==="rtl"?-1:1,elapsed:0,last:0});
  if(!frame)frame=requestAnimationFrame(tick);
}
function tick(time){
  frame=0;
  for(const [title,state] of moving){
    const delta=state.last?Math.min(time-state.last,100):0;
    state.last=time;
    if(!title.matches(":hover")){stopScroll(title);continue}
    const duration=Math.max(1500,state.distance/0.034);
    state.elapsed=(state.elapsed+delta)%(duration*2+1400);
    const progress=Math.max(0,Math.min(1,(state.elapsed-300)/duration,(duration*2+1400-state.elapsed)/duration));
    const offset=Math.round(state.dir*state.distance*progress);
    if(title.scrollLeft!==offset)title.scrollLeft=offset;
  }
  if(moving.size)frame=requestAnimationFrame(tick);
}
const resize=new ResizeObserver(entries=>entries.forEach(e=>measure(e.target)));
const view=new IntersectionObserver(entries=>{
  for(const {target:t,isIntersecting} of entries){
    if(isIntersecting&&t.hasAttribute("data-cc-title")){
      visible.add(t);measure(t);
    }else{
      visible.delete(t);moving.delete(t);t.scrollLeft=0;
    }
  }
});
function unmark(card,t){
  clearCover(card);
  t.removeEventListener("mouseenter",enterTitle);
  t.removeEventListener("mouseleave",leaveTitle);
  resize.unobserve(t);view.unobserve(t);
  visible.delete(t);moving.delete(t);cards.delete(card);
  t.scrollLeft=0;t.removeAttribute("data-cc-title");card.removeAttribute("data-cc-video");
}
const metadata=new Map();
const rowSelector=".ytContentMetadataViewModelMetadataRow,.yt-content-metadata-view-model__metadata-row,.yt-content-metadata-view-model-wiz__metadata-row,[class*='MetadataRow']:not([class*='MetadataRowSeparator'])";
const fieldSelector=".ytContentMetadataViewModelMetadataText,.yt-content-metadata-view-model__metadata-text,.yt-content-metadata-view-model-wiz__metadata-text";
const cleanText=s=>(s||"").replace(/\s+/g," ").trim();
function clearMeta(card){
  const old=metadata.get(card);
  if(!old)return;
  old.line.remove();
  for(const node of old.sources)node.removeAttribute("data-cc-original-meta");
  metadata.delete(card);
}
function details(card){
  const modern=card.querySelector("yt-content-metadata-view-model,.ytContentMetadataViewModelHost,.yt-content-metadata-view-model,.yt-content-metadata-view-model-wiz");
  const rows=modern?[...modern.querySelectorAll(rowSelector)]:[];
  const legacy=card.querySelector("#channel-name,ytd-channel-name");
  const channel=legacy||rows[0]||modern?.querySelector(fieldSelector);
  const stats=card.querySelector("#metadata-line,ytd-video-meta-block #metadata-line")||rows[1];
  if(!channel)return;
  const anchor=channel.querySelector("a[href]")||channel.closest("a[href]");
  const name=cleanText((anchor||channel.querySelector(fieldSelector)||channel).textContent);
  if(!name)return;
  let fields=[];
  if(stats){
    let parts=[...stats.querySelectorAll(fieldSelector)];
    if(!parts.length)parts=[...stats.querySelectorAll(":scope > span,:scope > yt-formatted-string")];
    fields=(parts.length?parts:[stats]).map(n=>n.textContent);
  }else if(modern){
    fields=[...modern.querySelectorAll(fieldSelector)].filter(el=>!channel.contains(el)).map(el=>el.textContent);
  }
  const values=fields.flatMap(v=>v.split(/[·•]/)).map(cleanText).filter(Boolean);
  if(!values.length)return;
  const compact=values.map(v=>v.replace(/\s+(?:views?|просмотр(?:ов|а|ы)?)$/iu,"")
    .replace(/(\d+)\s+час(?:а|ов)? назад/iu,"$1 ч назад")
    .replace(/(\d+)\s+минут(?:а|ы|у)? назад/iu,"$1 мин назад"));
  const sources=legacy?[legacy,stats].filter(Boolean):[modern];
  if(sources.some(n=>n.querySelector("[data-cc-title],h3")))return;
  return {name,anchor,values,compact,sources};
}
function syncMeta(card){
  if(!metadata.has(card)){
    card.querySelectorAll(".cc-video-info").forEach(n=>n.remove());
    card.querySelectorAll("[data-cc-original-meta]").forEach(n=>n.removeAttribute("data-cc-original-meta"));
  }
  const data=details(card);
  if(!data){clearMeta(card);return}
  const {name,anchor,values,compact,sources}=data;
  const href=anchor?.getAttribute("href")||"";
  const signature=JSON.stringify([name,href,values]);
  const old=metadata.get(card);
  if(old?.signature===signature&&old.line.isConnected&&old.sources.length===sources.length&&sources.every((n,i)=>n===old.sources[i]))return;
  clearMeta(card);
  const line=document.createElement("div");
  line.className="cc-video-info";
  line.title=[name,...values].join(" · ");
  const author=document.createElement(/^\/(?!\/)|^https:\/\/(?:www\.)?youtube\.com\//i.test(href)?"a":"span");
  if(author.localName==="a")author.href=href;
  author.textContent=name;
  author.dir="auto";
  line.append(author);
  for(const value of compact){
    const part=document.createElement("span");
    part.textContent="· "+value;
    line.append(part);
  }
  for(const node of sources)node.setAttribute("data-cc-original-meta","");
  sources[0].before(line);
  metadata.set(card,{line,sources,signature});
}

const columns=new Set(),tiles=new Set();
function layoutRelated(current){
  const next=new Set(),items=new Set();
  for(const card of current.keys()){
    let item=card;
    const container=card.closest("#items,#contents,#related,ytd-watch-next-secondary-results-renderer");
    if(!container)continue;
    while(item.parentElement&&item.parentElement!==container&&
      (item.parentElement.matches("ytd-rich-item-renderer,yt-lockup-view-model,ytd-compact-video-renderer,ytm-video-with-context-renderer")||
       item.parentElement.childElementCount===1))item=item.parentElement;
    const parent=item.parentElement;
    if(!parent||parent.matches("body,html,ytd-app"))continue;
    items.add(item);
    next.add(parent);
  }
  for(const [prev,after,attr] of [[columns,next,"data-cc-columns"],[tiles,items,"data-cc-tile"]]){
    for(const el of prev)if(!after.has(el)){el.removeAttribute(attr);prev.delete(el)}
    for(const el of after){
      if(!el.hasAttribute(attr))el.setAttribute(attr,"");
      prev.add(el);
    }
  }
}
function sync(){
  pending=0;
  const current=new Map();
  if(enabled&&location.pathname==="/watch"){
    for(const card of document.querySelectorAll(query)){
      if(card.closest("ytd-reel-shelf-renderer,ytd-rich-shelf-renderer,ytd-playlist-panel-renderer")||
         card.querySelector('a[href^="/shorts/"]'))continue;
      if(card.matches("yt-lockup-view-model")&&!card.querySelector('a[href*="/watch?"],a[href*="/live/"]'))continue;
      const title=card.querySelector("#video-title")||card.querySelector("h3,.ytLockupMetadataViewModelTitle,.yt-lockup-metadata-view-model__title,.yt-lockup-metadata-view-model-wiz__title");
      if(title)current.set(card,title.querySelector("a[href]")||title);
    }
  }
  layoutRelated(current);
  for(const card of metadata.keys())if(!current.has(card))clearMeta(card);
  for(const [card,t] of cards)if(current.get(card)!==t)unmark(card,t);
  for(const stale of document.querySelectorAll("[data-cc-video]")){
    if(current.has(stale))continue;
    stale.removeAttribute("data-cc-video");
    stale.querySelectorAll("[data-cc-title]").forEach(t=>t.removeAttribute("data-cc-title"));
  }
  for(const [card,t] of current){
    cover(card);
    syncMeta(card);
    const text=fullTitle(card,t);
    if(t.getAttribute("data-cc-title")!==text)t.setAttribute("data-cc-title",text);
    if(cards.has(card))continue;
    card.setAttribute("data-cc-video","");

    t.addEventListener("mouseenter",enterTitle);
    t.addEventListener("mouseleave",leaveTitle);
    cards.set(card,t);resize.observe(t);view.observe(t);
  }
  for(const t of visible)measure(t);
}
function schedule(){
  if(enabled&&!pending)pending=setTimeout(sync,80);
}
const mutations=new MutationObserver(records=>{
  for(const r of records){
    if((r.target.nodeType===1?r.target:r.target.parentElement)?.closest("#related,ytd-watch-next-secondary-results-renderer,#secondary")||
       r.target===document||Array.from(r.addedNodes).some(n=>n.nodeType===1&&
        (n.matches("#related,#secondary,ytd-watch-next-secondary-results-renderer")||n.querySelector("#related,#secondary,ytd-watch-next-secondary-results-renderer")))){
      schedule();break;
    }
  }
});
function setEnabled(value){
  enabled=!!value;
  mutations.disconnect();clearTimeout(pending);
  if(enabled)mutations.observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["href","title","aria-label","alt","src"]});
  sync();
}
window.addEventListener("yt-navigate-finish",schedule);
window.navigation?.addEventListener("currententrychange",schedule);
window.addEventListener("popstate",schedule);
document.fonts.ready.then(schedule);
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==="local"&&changes.largePreviews)setEnabled(changes.largePreviews.newValue);
});
chrome.storage.local.get("largePreviews").then(data=>setEnabled(data.largePreviews));
})();









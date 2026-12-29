(()=>{
"use strict";
const key="cc:"+location.origin;
const control='button,a[href],input,select,textarea,summary,[role="button"],[role="link"],[role="menuitem"],[role="tab"],[role="switch"],[onclick]';
const stopTags="html,body,head,main,header,footer,nav,form,table,tbody,tr,td,th,dialog,[role=main],[role=navigation]";
const attrs=["data-testid","data-test","data-qa","aria-label","title","alt","name","href","role","type"];
const norm=s=>s.trim().replace(/\s+/g," ").slice(0,100);
const caption=e=>norm(e.getAttribute("aria-label")||e.getAttribute("title")||e.getAttribute("alt")||e.textContent||"");
const parent=e=>e.parentElement||e.getRootNode().host;
const unique=(root,s,e)=>{const a=root.querySelectorAll(s);return a.length===1&&a[0]===e};
function iconKey(el){
  const icon=el.matches("svg,img")?el:el.querySelector("svg,img");
  if(!icon)return "";
  const data=Array.from(icon.querySelectorAll("path,use,polygon")).map(n=>
    n.getAttribute("d")||n.getAttribute("points")||n.getAttribute("href")||""
  ).join("|")||(icon.getAttribute("src")||"").split(/[?#]/)[0]||icon.getAttribute("class")||"";
  let hash=0;
  for(let i=0;i<data.length;i++)hash=(Math.imul(hash,31)+data.charCodeAt(i))|0;
  return data?String(hash):"";
}
function locator(el){
  const root=el.getRootNode(), chain=[];
  let strong=false;
  for(let e=el;e;e=e.parentElement){
    const tag=CSS.escape(e.localName);
    if(e.id&&!/(:r|^radix-|\d{6})/.test(e.id)){
      const id="#"+CSS.escape(e.id);
      if(unique(root,id,e)){chain.unshift(id);strong=e===el;break}
    }
    let part=tag;
    for(const a of attrs){
      const v=e.getAttribute(a);
      if(!v||v.length>125||a==="href"&&/[?#]/.test(v))continue;
      part+="["+a+'="'+CSS.escape(v)+'"]';
      if(unique(root,part,e))break;
    }
    if(!unique(root,part,e)){
      for(const c of Array.from(e.classList).filter(c=>/^[a-zA-Z_-][\w-]{1,45}$/.test(c)&&!/(active|hover|focus|selected|open|disabled|hidden)/i.test(c)).slice(0,3)){
        part+="."+CSS.escape(c);
        if(unique(root,part,e))break;
      }
    }
    if(unique(root,part,e)){chain.unshift(part);break}
    if(e.parentNode.querySelectorAll(":scope > "+part).length!==1){
      part+=":nth-of-type("+(Array.from(e.parentNode.children).filter(x=>x.localName===e.localName).indexOf(e)+1)+")";
    }
    chain.unshift(part);
  }
  const text=norm(el.textContent);
  const named=strong||attrs.slice(0,6).some(a=>el.getAttribute(a));
  return {css:chain.join(" > "),tag:el.localName,text:!strong&&text.length<80?text:"",
    icon:named?"":iconKey(el),local:!named&&!text};
}
const youtube=/(^|\.)youtube\.com$/i.test(location.hostname);
const shortLink='a[href*="/shorts/"]';
const shortItems="ytd-rich-item-renderer,ytd-reel-item-renderer,ytm-reel-item-renderer,ytm-shorts-lockup-view-model,yt-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,yt-lockup-view-model,.shortsLockupViewModelHost,.shortsLockupViewModelHostOutsideMetadata,article,li,[role=listitem],.short-card,.card";
const shelves="ytd-reel-shelf-renderer,ytd-rich-shelf-renderer,ytm-reel-shelf-renderer,ytd-rich-section-renderer,yt-horizontal-list-renderer";
function shortId(a){
  if(!youtube||!a||!/(^|\.)youtube\.com$/i.test(a.hostname))return;
  return /^\/shorts\/([\w-]+)\/?$/.exec(a.pathname)?.[1];
}
function findShortCard(a,id){
  let candidate=null;
  for(let n=a,i=0;n&&i<12;n=n.parentElement,i++){
    if(n.matches(shelves+","+stopTags+",section,ul,ol"))break;
    const known=n.matches(shortItems);
    const repeated=n!==a&&n.parentElement?.children.length>1&&
      [n.previousElementSibling,n.nextElementSibling].some(s=>s&&s.localName===n.localName&&s.querySelector(shortLink));
    if(!known&&!repeated)continue;
    if(Array.from(n.querySelectorAll(shortLink)).some(link=>shortId(link)!==id))break;
    if(known||repeated)candidate=n;
    if(repeated||n.matches("ytd-rich-item-renderer,ytd-reel-item-renderer,article,li"))return n;
  }
  return candidate;
}
function shortInfo(el){
  if(!youtube)return;
  const near=el.closest(shortLink)||el.closest(shortItems)?.querySelector(shortLink);
  let link=near;
  if(!link){
    for(let n=el,i=0;n&&i<6&&!n.matches(shelves+","+stopTags);n=n.parentElement,i++){
      link=n.querySelector(shortLink);
      if(link)break;
    }
  }
  const id=shortId(link);
  if(!id)return;
  const card=findShortCard(link,id);
  if(card?.contains(el))return {id,card};
}
function cardFor(el){
  return el.closest("article,li,[role=listitem],ytd-rich-item-renderer,ytd-video-renderer,yt-lockup-view-model,.card,[data-card]");
}

function describe(el){
  const id=crypto.getRandomValues(new Uint32Array(4)).join("-");
  const video=shortInfo(el);
  if(video?.card===el)return {id,short:video.id,label:"Shorts · "+(caption(el.querySelector("h3,[role=heading]")||el).slice(0,45)||video.id)};
  const path=[];
  for(let e=el;e;e=e.getRootNode().host)path.unshift(locator(e));
  return {page:path.at(-1).local?location.pathname:null,id,path,label:caption(el).slice(0,55)||el.id||el.localName};
}
let hideShorts=false;
const safeWrapper="ytd-rich-section-renderer,ytd-rich-item-renderer,ytd-rich-grid-row,ytd-item-section-renderer,ytd-horizontal-card-list-renderer,ytm-item-section-renderer,ytm-rich-item-renderer,ytm-rich-section-renderer,ytm-shelf-renderer";
const ytTiles="ytd-rich-item-renderer,ytd-video-renderer,ytd-grid-video-renderer,ytd-compact-video-renderer,ytd-playlist-video-renderer,ytd-reel-item-renderer,ytd-playlist-panel-video-renderer,ytm-video-with-context-renderer,ytm-compact-video-renderer,ytm-rich-item-renderer,ytm-reel-item-renderer";
const ytLocks="ytm-shorts-lockup-view-model,yt-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,.shortsLockupViewModelHost";
const ytShelves="ytd-rich-shelf-renderer,ytd-shelf-renderer,ytm-shelf-renderer,yt-horizontal-list-renderer,ytd-horizontal-card-list-renderer,grid-shelf-view-model,yt-grid-shelf-view-model";
const ytNav="ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer,yt-tab-shape,tp-yt-paper-tab,ytm-pivot-bar-item-renderer,ytm-tab-renderer,[role=tab],yt-chip-cloud-chip-renderer,ytm-chip-cloud-chip-renderer,yt-chip-view-model";
function filterShorts(wanted){
  const path=location.pathname;
  if(/^\/shorts(?:\/|$)/.test(path)){
    location.replace(location.origin+"/");
    return;
  }
  if(/^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)\/shorts\/?$/.test(path)){
    location.replace(location.origin+path.replace(/shorts\/?$/,"videos"));
    return;
  }
  for(const el of document.querySelectorAll("ytd-reel-shelf-renderer,ytm-reel-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],ytd-reel-item-renderer,ytm-reel-item-renderer,"+ytLocks+',[overlay-style="SHORTS"]')){
    const tile=el.closest(ytTiles);
    const lock=el.closest(ytLocks+",yt-lockup-view-model");
    wanted.add(tile||lock||el);
  }
  for(const a of document.querySelectorAll('a[href*="/shorts"]')){
    if(!/(^|\.)youtube\.com$/i.test(a.hostname)||!/(^|\/)shorts(?:\/|$)/.test(a.pathname))continue;
    if(a.closest("ytd-comment-thread-renderer,ytd-text-inline-expander,#description,[contenteditable=true]"))continue;
    const nav=a.closest(ytNav);
    if(nav){wanted.add(nav);continue}
    if(shortId(a)){
      const tile=a.closest(ytTiles+",yt-lockup-view-model,"+ytLocks);
      if(tile?.querySelector('a[href^="/watch"]')&&!a.matches('#thumbnail,.yt-lockup-view-model__content-image'))continue;
      const card=a.closest(ytTiles)||tile||findShortCard(a,shortId(a));
      if(card)wanted.add(card);
      else if(a.querySelector("img,video,yt-image"))wanted.add(a);
    }else if(a.pathname==="/shorts"||a.pathname==="/shorts/"||a.closest("nav,[role=tablist]"))wanted.add(a);
  }
  for(const n of document.querySelectorAll(ytNav)){
    if(/^shorts$/i.test(caption(n)))wanted.add(n);
  }
  for(const shelf of document.querySelectorAll(ytShelves)){
    if(shelf.querySelector('a[href^="/watch"],a[href^="/playlist"],a[href*="youtube.com/watch"]'))continue;
    if(shelf.querySelector(shortLink+","+ytLocks+",ytd-reel-item-renderer")||
       /^shorts$/i.test(norm(shelf.querySelector("h2,#title,[role=heading]")?.textContent||"")))wanted.add(shelf);
  }
}
const flowing=new Set();
function compact(wanted){
  // Revisit each ancestor when its last visible child is removed.
  const queue=[...wanted];
  const add=el=>{if(el&&!wanted.has(el)){wanted.add(el);queue.push(el)}};
  for(const el of queue){
    const box=el.parentElement;
    if(!box||wanted.has(box))continue;
    if(emptyBox(box,wanted)){add(box);continue}
    if(box.matches("nav,[role=toolbar],[role=menu],ul,ol,.toolbar")){
      const sep='hr,[role=separator],.divider,.separator';
      const next=el.nextElementSibling,prev=el.previousElementSibling;
      if(next?.matches(sep)&&!wanted.has(next))add(next);
      else if(prev?.matches(sep)&&!wanted.has(prev))add(prev);
    }
  }
  packGrids(wanted);
  const nextFlow=new Set();
  if(youtube)for(const el of wanted){
    const row=el.closest("ytd-rich-grid-row");
    const grid=row?.parentElement;
    if(grid?.matches("ytd-rich-grid-renderer > #contents")&&
       grid.querySelector(":scope > ytd-rich-grid-row > #contents > ytd-rich-item-renderer"))nextFlow.add(grid);
  }
  for(const grid of flowing)if(!nextFlow.has(grid)){
    grid.removeAttribute("data-spotless-flow");flowing.delete(grid);
  }
  for(const grid of nextFlow){
    if(!grid.hasAttribute("data-spotless-flow"))grid.setAttribute("data-spotless-flow","");
    flowing.add(grid);
  }
}
// Repack a single, evenly divided grid only when all slots were occupied.
// Leave named areas, explicit cell positions and mixed track sizes alone.
const packed=new Map();
function packGrids(wanted){
  const parents=new Set();
  for(const el of wanted)if(el.parentElement&&!wanted.has(el.parentElement))parents.add(el.parentElement);
  for(const [grid,old] of packed){
    if(grid.style.gridTemplateColumns!==old.applied){packed.delete(grid);continue}
    const remaining=Array.from(grid.children).filter(e=>!wanted.has(e));
    if(parents.has(grid)&&grid.children.length===old.count&&remaining.length===old.visible&&
       getComputedStyle(grid).display.endsWith("grid")){parents.delete(grid);continue}
    grid.style.setProperty("grid-template-columns",old.value,old.priority);
    if(!old.attr&&!grid.style.cssText)grid.removeAttribute("style");
    packed.delete(grid);
  }
  for(const grid of parents){
    if(grid.matches("[data-cc-feed] > #contents"))continue;
    const count=grid.children.length;
    if(count<2||count>16||grid.matches("html,body,main"))continue;
    const css=getComputedStyle(grid);
    if(!css.display.endsWith("grid")||css.gridTemplateAreas!=="none"||css.gridAutoFlow!=="row")continue;
    const tracks=css.gridTemplateColumns.split(" ");
    if(tracks.length!==count||!tracks.every(v=>v.endsWith("px")&&Math.abs(parseFloat(v)-parseFloat(tracks[0]))<1))continue;
    const declared=grid.computedStyleMap?.().get("grid-template-columns")?.toString()||"";
    if(!declared.includes("fr")||/auto-fit|auto-fill|minmax/.test(declared))continue;
    if(Array.from(grid.childNodes).some(n=>n.nodeType===3&&n.data.trim()))continue;
    const remaining=Array.from(grid.children).filter(e=>!wanted.has(e));
    if(!remaining.length||Array.from(grid.children).some(e=>{
      const c=getComputedStyle(e);
      return c.gridColumnStart!=="auto"||c.gridColumnEnd!=="auto"||c.gridRowStart!=="auto"||
        c.gridRowEnd!=="auto"||c.position==="absolute"||c.position==="fixed"||(!wanted.has(e)&&c.display==="none");
    }))continue;
    const old={count,visible:remaining.length,value:grid.style.gridTemplateColumns,
      priority:grid.style.getPropertyPriority("grid-template-columns"),attr:grid.hasAttribute("style")};
    grid.style.setProperty("grid-template-columns","repeat("+remaining.length+", 1fr)","important");
    old.applied=grid.style.gridTemplateColumns;
    packed.set(grid,old);
  }
}


let rules=[],hidden=new Map(), timer, panel, cancelPick;
const observer=new MutationObserver(records=>{
  if(records.some(r=>r.target!==panel&&(rules.length||r.attributeName!=="style"||hidden.has(r.target))))schedule();
});
const options={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["style","class","id","hidden","is-shorts","overlay-style","aria-selected",...attrs]};
function resolve(rule){
  if(rule.page&&location.pathname!==rule.page)return;
  let root=document,el;
  for(const p of rule.path){
    if(!root)return;
    if(root!==document)observer.observe(root,options);
    const matches=root.querySelectorAll(p.css);
    if(matches.length!==1)return;
    el=matches[0];
    if(p.icon&&iconKey(el)!==p.icon)return;
    if(el.localName!==p.tag||p.text&&norm(el.textContent)!==p.text)return;
    root=el.shadowRoot;
  }
  return el;
}
function emptyBox(box,wanted){
  if(box.matches(stopTags+",img,svg,video,canvas,iframe,input,textarea,select,object,embed,audio")||box.shadowRoot||(box.localName.includes("-")&&!box.matches(safeWrapper))||box.isContentEditable)return false;
  for(const n of box.childNodes){
    if(n.nodeType===3&&n.data.trim())return false;
    if(n.nodeType!==1||wanted.has(n)||n.matches("script,style,link,template,noscript"))continue;
    if(hidden.has(n)||getComputedStyle(n).display!=="none")return false;
  }
  const style=getComputedStyle(box);
  if(style.backgroundImage!=="none"||style.listStyleImage!=="none")return false;
  for(const pseudo of ["::before","::after"]){
    const s=getComputedStyle(box,pseudo);
    if(s.content!=="none"&&s.content!=="normal"&&s.display!=="none")return false;
  }
  return true;
}
function restore(e,old){
  if(e.style.display==="none"&&e.style.getPropertyPriority("display")==="important"){
    e.style.setProperty("display",old.value,old.priority);
    if(!old.attr&&!e.style.cssText)e.removeAttribute("style");
  }
}
function apply(){
  clearTimeout(timer);
  observer.disconnect();
  if(!chrome.runtime.id){rules=[];hideShorts=false}
  const wanted=new Set();
  if(hideShorts)filterShorts(wanted);
  const ids=new Set(rules.map(r=>r.short).filter(Boolean));
  if(ids.size){
    for(const a of document.querySelectorAll(shortLink)){
      const id=shortId(a);
      if(!ids.has(id))continue;
      const card=findShortCard(a,id);
      if(card)wanted.add(card);
    }
  }
  for(const rule of rules){
    if(rule.short)continue;
    const el=resolve(rule);
    if(el&&el.style&&!el.matches("html,body,head"))wanted.add(el);
  }
  compact(wanted);
  for(const [el,old] of hidden)if(!wanted.has(el)){
    restore(el,old);
    hidden.delete(el);
  }
  for(const el of wanted){
    const style=el.style;
    if(style.display!=="none"||style.getPropertyPriority("display")!=="important"){
      hidden.set(el,{value:style.display,priority:style.getPropertyPriority("display"),attr:el.hasAttribute("style")});
      style.setProperty("display","none","important");
    }
  }
  if(rules.length||hideShorts)observer.observe(document,options);
}
function schedule(){if(!timer)timer=setTimeout(()=>{timer=0;apply()},65)}
function update(next){rules=next||[];clearTimeout(timer);timer=0;apply()}
window.addEventListener("popstate",schedule);
window.navigation?.addEventListener("currententrychange",schedule);
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=="local")return;
  if(youtube&&changes.hideShorts)hideShorts=!!changes.hideShorts.newValue;
  if(changes[key])update(changes[key].newValue);
  else if(youtube&&changes.hideShorts)update(rules);
});
chrome.storage.local.get(youtube?[key,"hideShorts"]:key).then(data=>{
  hideShorts=youtube&&!!data.hideShorts;update(data[key]);
});
function pick(){
  const tr=ccLanguage.t;
  cancelPick?.();
  const host=panel=document.createElement("div");
  host.style.cssText="all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important";
  const shadow=host.attachShadow({mode:"closed"});
  shadow.innerHTML=`
    <style>
    div{position:fixed;box-sizing:border-box;pointer-events:none}
    .mark{border:2px solid #00c59f;background:#08e6b328;outline:1px solid #153654;border-radius:6px}
    .mark em{position:absolute;top:2px;left:2px;background:#212121;color:white;border-radius:6px;padding:2px 6px;font:700 13px "Segoe UI",sans-serif}
    #hover{background:#4886ff1f;border:2px dashed #478cff;outline-color:white}
    #bar{left:50%;transform:translateX(-50%);bottom:14px;background:#212121;color:white;padding:10px 14px;border:1px solid #484848;border-radius:14px;box-shadow:0 6px 26px #0004;font:14px/1.5 "Segoe UI",sans-serif;width:min(770px,96vw);pointer-events:auto;text-align:center}
    b{display:block;max-width:82vw;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;margin:auto}
    button{border:0;border-radius:20px;background:#383838;color:white;padding:7px 10px;margin:6px 2px 0;font:600 13px "Segoe UI",sans-serif;cursor:pointer}
    button:disabled{opacity:.45}button:enabled:hover{background:#505050}
    #dock{width:86px}#yes:enabled:hover{background:#ddd}button:focus-visible{outline:2px solid #9accff}#yes{width:116px;background:#fafafa;color:#171717}
    </style>
    <div class="mark" id="hover" hidden></div>
    <div id="bar"><b></b>
    <button id="down"></button><button id="up"></button><button id="card"></button>
    <button id="undo"></button><button id="yes"></button><button id="exit"></button><button id="dock"></button></div>`;
  document.documentElement.append(host);
  const $=s=>shadow.querySelector(s),box=$("#hover"),bar=$("#bar");
  const ac=new AbortController(),chosen=[];
  let frame,working=false,hovered=null;
  const target=item=>item.stack[item.at];
  function position(mark,e){
    const r=e.getBoundingClientRect();
    mark.hidden=!r.width||!r.height;
    const css="left:"+r.left+"px;top:"+r.top+"px;width:"+r.width+"px;height:"+r.height+"px";
    if(mark.getAttribute("style")!==css)mark.setAttribute("style",css);
  }
  function refresh(){
    hovered=null;box.hidden=true;
    const last=chosen.at(-1),e=last&&target(last);
    chosen.forEach((v,i)=>v.mark.firstChild.textContent=i+1);
    $("b").textContent=e?tr("selected")+" "+chosen.length+" · "+(last.card===e?tr("cardLabel")+" · ":"")+(caption(e).slice(0,40)||e.localName):tr("guide");
    $("#down").disabled=!last||last.at===0;
    $("#up").disabled=!last||last.at===last.stack.length-1;
    $("#card").disabled=!last?.card||last.card===e;
    $("#yes").disabled=$("#undo").disabled=!last;
    $("#yes").textContent=tr("yes")+" ("+chosen.length+")";
  }
  function remove(v){
    chosen.splice(chosen.indexOf(v),1);
    v.mark.remove();
  }
  function adjust(v,at){
    if(!v||!v.stack[at])return;
    v.at=at;
    const el=target(v);
    for(const other of chosen.slice()){
      if(other!==v&&(el.contains(target(other))||target(other).contains(el)))remove(other);
    }
    refresh();
  }
  function probe(ev){
    const stack=ev.composedPath().filter(e=>e instanceof Element&&e.style&&!e.matches("html,body,head,path,circle,rect,line,polygon,polyline,g,use,ellipse")&&e.getBoundingClientRect().width);
    if(!stack.length)return;
    const info=shortInfo(stack[0]);
    const card=info?.card||cardFor(stack[0]);
    const at=info&&stack.includes(card)?stack.indexOf(card):Math.max(0,stack.findIndex(e=>e.matches(control)));
    return {stack,at,card:stack.includes(card)?card:null,video:info?.id};
  }
  function toggle(item){
    if(!item)return;
    const hit=chosen.find(v=>item.stack.includes(target(v))||target(v)===target(item));
    if(hit){remove(hit);refresh();return}
    const mark=document.createElement("div");
    mark.className="mark";
    mark.append(document.createElement("em"));
    shadow.append(mark);
    item.mark=mark;
    chosen.push(item);
    adjust(item,item.at);
  }
  cancelPick=()=>{ac.abort();cancelAnimationFrame(frame);host.remove();panel=cancelPick=null};
  $("#exit").onclick=cancelPick;
  $("#dock").onclick=()=>{
    const top=bar.style.top!=="14px";
    bar.style.top=top?"14px":"auto";
    bar.style.bottom=top?"auto":"14px";
    $("#dock").textContent=top?tr("bottom"):tr("dock");
  };
  function move(delta){const v=chosen.at(-1);if(v)adjust(v,v.at+delta)}
  $("#up").onclick=()=>move(1);
  $("#down").onclick=()=>move(-1);
  $("#card").onclick=()=>{const v=chosen.at(-1);if(v)adjust(v,v.stack.indexOf(v.card))};
  $("#undo").onclick=()=>{if(chosen.length)remove(chosen.at(-1));refresh()};
  async function save(){
    if(working||!chosen.length)return;
    working=true;
    try{
      const additions=[];
      for(const item of chosen){
        const e=target(item);
        if(!e.isConnected)throw Error();
        const rule=describe(e);
        if(item.video&&e===item.card&&rule.short!==item.video)throw Error();
        if(!rule.short&&resolve(rule)!==e)throw Error();
        if(!rule.short||!additions.some(r=>r.short===rule.short))additions.push(rule);
      }
      await chrome.storage.local.set({[key]:[...rules,...additions]});
      if(panel===host)cancelPick();
    }catch{
      $("b").textContent=tr("selectionError");
    }finally{working=false}
  }
  $("#yes").onclick=save;
  let pressed=null;
  function handle(ev){
    if(ev.type==="keydown"){
      if(!["Escape","Enter","ArrowUp","ArrowDown"].includes(ev.key))return;
      ev.preventDefault();ev.stopImmediatePropagation();
      if(ev.key==="Escape")cancelPick();
      else if(ev.key==="Enter")save();
      else move(ev.key==="ArrowUp"?1:-1);
      return;
    }
    if(ev.composedPath().includes(host)){
      pressed=null;hovered=null;box.hidden=true;return;
    }
    if(ev.type==="pointermove"){
      const item=probe(ev);
      hovered=item&&target(item);
      box.hidden=!hovered;
      return;
    }
    ev.preventDefault();ev.stopImmediatePropagation();
    if(ev.type==="pointerdown"){
      pressed=ev.button===0?{el:ev.composedPath()[0],x:ev.clientX,y:ev.clientY}:null;
    }
    if(ev.type==="click"){
      if(pressed&&ev.composedPath()[0]===pressed.el&&Math.hypot(ev.clientX-pressed.x,ev.clientY-pressed.y)<7)toggle(probe(ev));
      pressed=null;
    }
  }
  for(const type of ["pointermove","pointerdown","pointerup","mousedown","mouseup","click","auxclick","dblclick","keydown"])
    window.addEventListener(type,handle,{capture:true,signal:ac.signal,passive:false});
  function tick(){
    if(hovered)position(box,hovered);
    for(const v of chosen)position(v.mark,target(v));
    frame=requestAnimationFrame(tick);
  }
  ccLanguage.listen(()=>{
    host.lang=ccLanguage.code;
    for(const name of ["down","up","card","undo","exit"])$("#"+name).textContent=tr(name);
    $("#dock").textContent=tr(bar.style.top==="14px"?"bottom":"dock");
    refresh();
  },ac.signal);
  tick();
}

chrome.runtime.onMessage.addListener((msg,_,respond)=>{
  if(msg==="pick")pick();
  respond(true);
});
})();

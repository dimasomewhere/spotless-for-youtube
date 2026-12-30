(()=>{
"use strict";
if(!/^(www\.)?youtube\.com$/.test(location.hostname))return;
if(location.pathname==="/"&&document.documentElement){
  document.documentElement.setAttribute("data-cc-reflow","");
  setTimeout(()=>document.documentElement?.removeAttribute("data-cc-reflow"),600);
}
const routes=[
  ["history","/feed/history","M3 5v5h5 M3.5 10a9 9 0 1 1 .8 6.7 M12 7v5l3 2"],
  ["later","/playlist?list=WL","M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6.5V12l4 2.5"],
  ["subs","/feed/subscriptions","M8 3h8 M5 6h14 M3 9h18v12H3z M10 12l5 3-5 3z"]
];
let hideTopics=false,prefs={},feed,nav,slot,frame=0,search,bar,chips,contents;
const isHome=()=>prefs.enabled&&location.pathname==="/";
function build(){
  slot=document.createElement("div");
  slot.id="cc-home-links-slot";
  slot.setAttribute("aria-hidden","true");
  slot.style.cssText="display:block;width:100%;height:0;flex:none;pointer-events:none;visibility:hidden";
  nav=document.createElement("nav");
  nav.id="cc-home-navigation";
  nav.lang=ccLanguage.code;
  nav.setAttribute("aria-label",ccLanguage.t("nav"));
  for(const [key,url,d] of routes){
    const text=ccLanguage.t(key);
    if(prefs.buttons?.length&&!prefs.buttons.includes(key))continue;
    const link=document.createElement("a");
    link.dataset.route=key;
    link.href=url;
    link.title=text;
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("aria-hidden","true");
    const path=document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d",d);
    svg.append(path);
    link.append(svg,text);
    nav.append(link);
  }
  // Only the spacer participates in YouTube's layout. Never reparent the
  // navigation when the chip bar changes or YouTube replaces its feed.
  document.body.append(nav);
}
function teardown(){
  resize.disconnect();
  nav?.remove();
  slot?.remove();
  feed?.removeAttribute("data-cc-feed");
  document.documentElement?.removeAttribute("data-cc-home");
  nav=feed=slot=contents=search=bar=chips=null;
}
const rect=el=>el?.getBoundingClientRect();
// The form can start at the typed text, inside the rounded search frame.
function searchFrame(){
  const form=rect(search);
  const host=search?.closest("yt-searchbox,ytd-searchbox,ytd-masthead")||search;
  const input=host?.querySelector('input[name="search_query"],input#search,input[role="combobox"],input[type="search"],input');
  const border=search?.closest(".ytSearchboxComponentInputBox")||host?.querySelector(".ytSearchboxComponentInputBox");
  const frameBounds=rect(border);
  let edge=frameBounds?.width>80?frameBounds:null;
  for(let el=input||search;el&&!edge;el=el.parentElement){
    const bounds=rect(el);
    if(bounds.width>80&&bounds.height>=26&&bounds.height<=60){
      const style=getComputedStyle(el);
      if(parseFloat(style.borderTopLeftRadius)>=8&&
         (parseFloat(style.borderLeftWidth)>0||style.boxShadow!=="none"||style.backgroundColor!=="rgba(0, 0, 0, 0)")){
        edge=bounds;
        break;
      }
    }
    if(el===host)break;
  }
  const box=edge||form;
  if(!box||box.width<=80||!box.height)return null;
  const button=rect(bar);
  const adjacent=button?.width>0&&button.left<=box.right+8&&button.right>=box.left-8&&button.top<box.bottom&&button.bottom>box.top;
  return {left:adjacent?Math.min(box.left,button.left):box.left,
    right:adjacent?Math.max(box.right,button.right):Math.max(box.right,form?.right||0),
    bottom:box.bottom};
}
function position(){
  if(!nav?.isConnected)return;
  const viewport=document.documentElement.clientWidth;
  const s=searchFrame();
  const hasSearch=!!s;
  const center=s?(s.left+s.right)/2:viewport/2;
  const width=s?s.right-s.left:Math.min(600,viewport-24);
  const chip=hideTopics?null:rect(chips);
  const top=chip?.height&&getComputedStyle(chips).visibility!=="hidden"?
    (getComputedStyle(chips).position==="fixed"?chip.bottom:chip.bottom+scrollY):
    (hasSearch?s.bottom:56);
  const natural=contents?.isConnected&&slot?.isConnected?
    rect(contents).top+scrollY-rect(slot).height+(parseFloat(getComputedStyle(contents).paddingTop)||0):top;
  const gap=Math.max(16,Math.round((natural-top-36)/2));
  const pad=Math.max(0,top+gap*2+36-natural);
  const set=(el,key,n)=>{const v=n+"px";if(el.style[key]!==v)el.style[key]=v};
  if(slot.isConnected)set(slot,"height",pad);
  if(hideTopics){
    set(nav,"width",width);
    set(nav,"left",center-width/2);
    set(nav,"top",top+gap);
    navBase=top+gap;
    syncScroll();
    return;
  }
  const parent=nav.offsetParent;
  const origin=parent&&getComputedStyle(parent).position!=="static"?rect(parent):null;
  set(nav,"width",width);
  set(nav,"left",center-width/2-(origin?.left||0));
  set(nav,"top",top+gap-(origin?origin.top+scrollY:0));
}
let navBase=64;
function syncScroll(){
  if(!nav||!hideTopics)return;
  const offset=Math.min(navBase+36,Math.max(0,scrollY));
  nav.style.transform="translateY(-"+offset+"px)";
  nav.style.clipPath="inset("+Math.min(36,Math.max(0,56-navBase+offset))+"px 0 0)";
}
window.addEventListener("scroll",syncScroll,{passive:true});
function sync(){
  frame=0;
  const root=document.documentElement;
  const compact=hideTopics&&location.pathname==="/";
  if(root&&root.hasAttribute("data-cc-no-topics")!==compact){
    if(scrollY===0){
      root.setAttribute("data-cc-reflow","");
      requestAnimationFrame(()=>requestAnimationFrame(()=>root.removeAttribute("data-cc-reflow")));
    }
    root.toggleAttribute("data-cc-no-topics",compact);
  }
  if(!isHome()){if(nav)teardown();return}
  if(!document.body)return;
  if(!nav)build();
  if(nav.parentElement!==document.body)document.body.append(nav);
  if(compact&&typeof nav.showPopover==="function"){
    if(!nav.hasAttribute("popover"))nav.setAttribute("popover","manual");
    if(!nav.matches(":popover-open"))nav.showPopover();
  }else{
    if(nav.hasAttribute("popover"))nav.removeAttribute("popover");
    nav.style.removeProperty("transform");
    nav.style.removeProperty("clip-path");
  }
  root.setAttribute("data-cc-home","");
  const grid=document.querySelector('ytd-browse[page-subtype="home"]:not([hidden]) ytd-rich-grid-renderer');
  const list=grid?.querySelector(":scope > #contents");
  if(grid!==feed)feed?.removeAttribute("data-cc-feed");
  feed=grid;
  contents=list;
  if(list){
    if(!grid.hasAttribute("data-cc-feed"))grid.setAttribute("data-cc-feed","");
    if(slot.nextElementSibling!==list)grid.insertBefore(slot,list);
  }else if(slot.isConnected)slot.remove();
  search=document.querySelector("ytd-masthead form#search-form,yt-searchbox form,ytd-searchbox form")||
    document.querySelector("ytd-masthead yt-searchbox,ytd-masthead ytd-searchbox,#masthead #search-form");
  bar=document.querySelector("ytd-masthead #search-icon-legacy,yt-searchbox .ytSearchboxComponentSearchButton,yt-searchbox button[type=submit],ytd-searchbox #search-icon-legacy");
  chips=feed?.querySelector("ytd-feed-filter-chip-bar-renderer #chips-wrapper")||feed?.querySelector("ytd-feed-filter-chip-bar-renderer");
  resize.disconnect();
  for(const el of [search,search?.parentElement,search?.closest(".ytSearchboxComponentInputBox"),search?.querySelector("input"),bar,chips,feed?.parentElement])if(el)resize.observe(el);
  position();
}
function request(){if(!frame)frame=requestAnimationFrame(sync)}
const resize=new ResizeObserver(position);
const observer=new MutationObserver(records=>{
  if(!isHome()){if(nav)request();return}
  if(!nav?.isConnected||!slot?.isConnected||!search?.isConnected||records.some(r=>
    r.type==="attributes"||r.target===feed||r.target.closest?.("ytd-masthead,#header")||
    !contents?.isConnected))request();
});
function configure(value){
  prefs=value||{};
  observer.disconnect();
  teardown();
  if(prefs.enabled){
    observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["page-subtype"]});
    request();
  }
}
window.addEventListener("resize",request);
window.addEventListener("yt-navigate-finish",request);
window.addEventListener("popstate",request);
window.navigation?.addEventListener("currententrychange",request);
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=="local")return;
  if(changes.hideHomeTopics){hideTopics=!!changes.hideHomeTopics.newValue;request()}
  if(changes.homeLayout)configure(changes.homeLayout.newValue);
});
chrome.storage.local.get(["homeLayout","hideHomeTopics"]).then(data=>{
  hideTopics=!!data.hideHomeTopics;
  configure(data.homeLayout);
  request();
});
ccLanguage.listen(()=>{
  if(!nav)return;
  nav.lang=ccLanguage.code;
  nav.setAttribute("aria-label",ccLanguage.t("nav"));
  for(const link of nav.children)link.lastChild.textContent=link.title=ccLanguage.t(link.dataset.route);
  request();
});
document.addEventListener("DOMContentLoaded",request,{once:true});
})();


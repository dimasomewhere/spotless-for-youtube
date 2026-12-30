(()=>{
"use strict";
if(!/^(www\.)?youtube\.com$/.test(location.hostname))return;
let enabled=false,root,frame=0;
const icons=[
  [/^(Home|Главная)$/i,"M3 10l9-7 9 7v11h-7v-7h-4v7H3z"],
  [/^(Videos|Видео)$/i,"M2 5h20v14H2z M10 9l5 3-5 3z"],
  [/^(Playlists|Плейлисты)$/i,"M3 5h16M3 10h10M3 15h8M15 13l6 4-6 4z"],
  [/^(Live|Трансляции)$/i,"M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0"],
  [/^(Posts|Записи|Сообщество|Community)$/i,"M3 4h18v13H9l-6 4zM7 9h10M7 13h6"],
  [/^Shorts$/i,"M6 6l9-4a4 4 0 0 1 4 7l-2 1a4 4 0 0 1 1 8l-9 4a4 4 0 0 1-4-7l2-1a4 4 0 0 1-1-8z M10 9l5 3-5 3z"]
];
function refresh(){
  frame=0;
  const next=enabled&&location.pathname!=="/"&&document.querySelector('ytd-browse[page-subtype="channels"]:not([hidden])');
  if(root&&root!==next){
    root.removeAttribute("data-spot-channel");
    root.querySelectorAll("[data-spot-icon]").forEach(n=>n.remove());
  }
  root=next||null;
  document.documentElement?.toggleAttribute("data-spot-wide",!!root);
  if(!root)return;
  root.setAttribute("data-spot-channel","");
  for(const tab of root.querySelectorAll('ytd-tabbed-page-header yt-tab-shape[tab-title] .ytTabShapeTab')){
    const name=tab.parentElement.getAttribute("tab-title");
    const path=icons.find(([re])=>re.test(name))?.[1];
    const existing=tab.querySelector("[data-spot-icon]");
    if(existing&&existing.dataset.spotIcon===name)continue;
    existing?.remove();
    if(!path)continue;
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("data-spot-icon",name);
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("aria-hidden","true");
    const shape=document.createElementNS(svg.namespaceURI,"path");
    shape.setAttribute("d",path);svg.append(shape);tab.prepend(svg);
  }
}
function schedule(){if(!frame)frame=requestAnimationFrame(refresh)}
const observer=new MutationObserver(records=>{
  if(records.some(r=>r.type==="attributes"||r.target.closest?.("ytd-tabbed-page-header")||
    Array.from([...r.addedNodes,...r.removedNodes]).some(n=>n.nodeType===1&&(n.matches('ytd-browse,ytd-tabbed-page-header')||n.querySelector('ytd-browse,ytd-tabbed-page-header')))))schedule();
});
function update(value){
  enabled=!!value;observer.disconnect();
  if(enabled)observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["page-subtype","tab-title"]});
  schedule();
}
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="local"&&changes.channelLayout)update(changes.channelLayout.newValue)});
chrome.storage.local.get("channelLayout").then(data=>update(data.channelLayout));
window.addEventListener("yt-navigate-finish",schedule);
window.navigation?.addEventListener("currententrychange",schedule);
})();

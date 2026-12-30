const $ = s => document.querySelector(s);
let tab, key, rules;
const tr=ccLanguage.t;
const language=$("#language");
ccLanguage.listen(()=>{
  language.value=document.documentElement.lang=ccLanguage.code;
  language.setAttribute("aria-label",tr("language"));
  document.querySelectorAll("[data-msg]").forEach(el=>el.textContent=tr(el.dataset.msg));
  for(const [id,msg] of Object.entries({home:"homeHint",topics:"topicsHint",homeTitles:"lineHint",large:"largeHint"})){
    $("#"+id).parentElement.title=tr(msg);
  }
  if(rules)draw();
});
language.onchange=async()=>{
  try{await chrome.storage.local.set({language:language.value})}
  catch{language.value=ccLanguage.code;hint("failed")}
};
function hint(name){
  $("#hint").dataset.msg=name;
  $("#hint").textContent=tr(name);
}
function unavailable(){
  $("#pick").disabled=true;
  hint("unavailable");
}
async function render(){
  rules=(await chrome.storage.local.get(key))[key] || [];
  draw();
}
function draw(){
  $("#count").removeAttribute("data-msg");
  $("#count").textContent=tr("rules")+" · "+rules.length;
  $("#reset").hidden=!rules.length;
  $("ul").replaceChildren();
  for(const rule of rules.slice().reverse()){
    const item=document.createElement("li"), label=document.createElement("span"), undo=document.createElement("button");
    label.textContent=label.title=rule.label+(rule.page?" · "+rule.page:"");
    undo.textContent=tr("undoRule");
    undo.onclick=()=>save(rules.filter(r=>r.id!==rule.id));
    item.append(label,undo);
    $("ul").append(item);
  }
}
async function save(next){
  try{await chrome.storage.local.set({[key]:next});await render()}
  catch{hint("failed")}
}
$("#reset").onclick=()=>{if(confirm(tr("confirm")))save([])};
$("#pick").onclick=async()=>{
  try{await chrome.tabs.sendMessage(tab.id,"pick");window.close()}catch{unavailable()}
};
(async()=>{
  [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!/^https?:/.test(tab.url))return unavailable();
  const url=new URL(tab.url);
  $("#site").textContent=url.host;
  key="cc:"+url.origin;
  if(/(^|\.)youtube\.com$/i.test(url.hostname)){
    const oneLine=$("#homeTitles");
    oneLine.checked=!!(await chrome.storage.local.get("oneLineHome")).oneLineHome;
    oneLine.onchange=async()=>{
      try{await chrome.storage.local.set({oneLineHome:oneLine.checked})}
      catch{oneLine.checked=!oneLine.checked;hint("failed")}
    };
    const channels=$("#channels");
    channels.checked=!!(await chrome.storage.local.get("channelLayout")).channelLayout;
    channels.onchange=async()=>{
      try{await chrome.storage.local.set({channelLayout:channels.checked})}
      catch{channels.checked=!channels.checked;hint("failed")}
    };
    const topics=$("#topics");
    topics.checked=!!(await chrome.storage.local.get("hideHomeTopics")).hideHomeTopics;
    topics.onchange=async()=>{
      try{await chrome.storage.local.set({hideHomeTopics:topics.checked})}
      catch{topics.checked=!topics.checked;hint("failed")}
    };
    const home=$("#home"), links=Array.from(document.querySelectorAll("#homeLinks input"));
    const preferences=(await chrome.storage.local.get("homeLayout")).homeLayout;
    home.checked=!!preferences?.enabled;
    for(const input of links)input.checked=preferences?.buttons?.includes(input.value)??true;
    function showLinks(){
      $("#homeLinks").hidden=!home.checked;
      const only=links.filter(el=>el.checked).length===1;
      for(const input of links)input.disabled=only&&input.checked;
    }
    showLinks();
    for(const input of [home,...links])input.onchange=async()=>{
      showLinks();
      try{
        await chrome.storage.local.set({homeLayout:{enabled:home.checked,buttons:links.filter(el=>el.checked).map(el=>el.value)}});
      }catch{
        input.checked=!input.checked;showLinks();hint("failed");
      }
    };
    const large=$("#large");
    large.checked=!!(await chrome.storage.local.get("largePreviews")).largePreviews;
    large.onchange=async()=>{
      try{await chrome.storage.local.set({largePreviews:large.checked})}
      catch{large.checked=!large.checked;hint("failed")}
    };
    const sw=$("#shorts");
    sw.checked=!!(await chrome.storage.local.get("hideShorts")).hideShorts;
    $("#youtube").hidden=false;
    sw.onchange=async()=>{
      try{await chrome.storage.local.set({hideShorts:sw.checked})}
      catch{sw.checked=!sw.checked;hint("failed")}
    };
  }
  await render();
  await chrome.tabs.sendMessage(tab.id,"ping");
  $("#pick").disabled=false;
})().catch(unavailable);


const ccLanguage=(()=>{
  const strings={
  "channels":["Wide channel pages","Широкие страницы каналов"],
  "home": [
    "4-column home feed",
    "Главная в 4 столбца"
  ],
  "homeHint": [
    "Hide the sidebar and show shortcuts below search.",
    "Скрыть боковое меню и разместить кнопки под поиском."
  ],
  "history": [
    "History",
    "История"
  ],
  "later": [
    "Watch later",
    "Посмотреть позже"
  ],
  "subs": [
    "Subscriptions",
    "Подписки"
  ],
  "topics": [
    "Hide topic bar",
    "Скрыть строку тем"
  ],
  "topicsHint": [
    "Hide the filters and keep your shortcuts.",
    "Скрывает только фильтры. Кнопки под поиском остаются."
  ],
  "oneLine": [
    "Single-line titles",
    "Заголовки в одну строку"
  ],
  "lineHint": [
    "Hover over a video card to read the full title.",
    "Наведите на карточку, чтобы прочитать длинное название."
  ],
  "shorts": [
    "Hide Shorts",
    "Скрывать Shorts"
  ],
  "shortsHint": [
    "Shorts links open the YouTube home page.",
    "Ссылки на Shorts откроют главную YouTube."
  ],
  "large": [
    "Two-column recommendations",
    "Рекомендации в два столбца"
  ],
  "largeHint": [
    "Show the channel, views and upload date on one line below the title.",
    "Под заголовком в одну строку идут канал, просмотры и дата публикации."
  ],
  "pick": [
    "Select elements",
    "Выбрать элементы"
  ],
  "count": [
    "Hidden elements",
    "Скрытые элементы"
  ],
  "reset": [
    "Restore all",
    "Вернуть всё"
  ],
  "hint": [
    "Click to select multiple elements. Click again to deselect. Press Enter to hide or Esc to cancel.",
    "Выберите несколько объектов щелчками. Повторный щелчок снимает выделение. Enter скрывает выбранное, Esc отменяет выбор."
  ],
  "unavailable": [
    "Open a website and refresh the tab. Chrome restricts extensions on internal pages.",
    "Откройте обычный сайт и обновите вкладку. На служебных страницах Chrome расширения недоступны."
  ],
  "rules": [
    "Hiding rules",
    "Скрыто по правилам"
  ],
  "undoRule": [
    "Restore",
    "Вернуть"
  ],
  "confirm": [
    "Restore all hidden elements on this site?",
    "Вернуть все элементы на этом сайте?"
  ],
  "failed": [
    "Could not save your changes.",
    "Не удалось сохранить изменения."
  ],
  "language": [
    "Language",
    "Язык"
  ],
  "nav": [
    "YouTube shortcuts",
    "Быстрые ссылки YouTube"
  ],
  "down": [
    "↓ Inner",
    "↓ Внутрь"
  ],
  "up": [
    "↑ Parent",
    "↑ Родитель"
  ],
  "card": [
    "Whole card",
    "Вся карточка"
  ],
  "undo": [
    "Undo last",
    "Убрать последний"
  ],
  "yes": [
    "Hide",
    "Скрыть"
  ],
  "exit": [
    "Cancel",
    "Отмена"
  ],
  "dock": [
    "↑ Top",
    "↑ Наверх"
  ],
  "bottom": [
    "↓ Bottom",
    "↓ Вниз"
  ],
  "selected": [
    "Selected",
    "Выбрано"
  ],
  "cardLabel": [
    "Card",
    "Карточка"
  ],
  "guide": [
    "Click to select · Enter to hide · Esc to cancel",
    "Выбирайте объекты щелчками · Enter — скрыть · Esc — отмена"
  ],
  "selectionError": [
    "Could not save the selection. Check the highlighted elements and try again.",
    "Не удалось сохранить выбор. Проверьте выделение или выберите элементы заново."
  ]
};
  const listeners=new Set();
  let current="en";
  function apply(value){
    const next=value==="ru"?"ru":"en";
    if(current===next)return;
    current=next;
    for(const cb of listeners)cb();
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==="local"&&changes.language)apply(changes.language.newValue);
  });
  const ready=chrome.storage.local.get("language").then(data=>apply(data.language));
  return {
    ready, get code(){return current},
    t:key=>strings[key][current==="ru"?1:0],
    listen(fn,signal){
      listeners.add(fn);
      signal?.addEventListener("abort",()=>listeners.delete(fn),{once:true});
      fn();
    }
  };
})();


const names=['Catch the Moments','Mystery Boxes','Our Story','Secret Word','Memory Cards','Our Timeline','Piece by Piece','Hidden Objects','Little Crossword','Find My Voice'];
const api=window.PLSettings;
let draft=null, owner=null, dirty=false, generation=0;
export function resetLetterSettings(){draft=null;owner=null;dirty=false;generation++;}
export function letterSettingsDirty(){return dirty;}
export function renderLetterSettings(root,state){
 const version=++generation,uid=state.user?.uid;
 if(owner!==uid){draft=null;dirty=false;owner=uid;}
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const card=el('section','','card pl-admin-settings');root.append(card);
 const status=el('p','Загрузка настроек…','pl-settings-status');card.append(status);
 const current=()=>generation===version&&state.user?.uid===uid&&card.isConnected;
 const ref=state.sdk.doc(state.db,'playableLetterSettings','public');
 function draw(){
  card.replaceChildren(el('h2','Настройки Playable Letter'),el('p','Настройки публикуются отдельно от CMS. Тестовые заказы доступны в отдельном разделе. Оплата и публичные заказы ещё закрыты; переключатель и лимит будут проверяться сервером при запуске продаж.'));
  const form=el('form','','pl-settings-form'), msg=el('p','','pl-settings-status');msg.setAttribute('role','status');
  const change=()=>{dirty=true;msg.textContent='Есть несохранённые изменения';};
  function check(parent,title,value,update){const l=el('label','','checkline pl-admin-toggle'),i=el('input');i.type='checkbox';i.checked=value;i.onchange=()=>{update(i.checked);change();};l.append(i,el('span',title));parent.append(l);}
  function num(parent,title,value,min,max,step,update){const l=el('label','','form-field'),i=el('input');i.type='number';i.min=min;i.max=max;i.step=step;i.required=true;i.value=value;i.oninput=()=>{update(i.value===''?NaN:Number(i.value));change();};l.append(el('span',title),i);parent.append(l);}
  function group(title){const f=el('fieldset','','pl-settings-group');f.append(el('legend',title));form.append(f);return f;}
  const general=group('Приём заказов');check(general,'Принимать заказы (настройка для будущего запуска)',draft.acceptingOrders,v=>draft.acceptingOrders=v);num(general,'Максимум активных заказов',draft.maxActiveOrders,1,100,1,v=>draft.maxActiveOrders=v);
  const packages=group('Пакеты и сроки');for(const p of api.packageIds){const row=el('div','','pl-settings-package');row.append(el('strong',p[0].toUpperCase()+p.slice(1)));num(row,'Цена, EUR',draft.packages[p].price/100,.01,10000,.01,v=>draft.packages[p].price=Math.round(v*100));num(row,'Срок, дней',draft.packages[p].days,1,365,1,v=>draft.packages[p].days=v);packages.append(row);}
  const extras=group('Дополнения');num(extras,'Пятая игра, EUR',draft.extras.game/100,0,10000,.01,v=>draft.extras.game=Math.round(v*100));num(extras,'Голосовое послание, EUR',draft.extras.voice/100,0,10000,.01,v=>draft.extras.voice=Math.round(v*100));
  const games=group('Доступность игр');api.gameIds.forEach((k,i)=>check(games,names[i]+(i<4?' · Basic':''),draft.games[k],v=>draft.games[k]=v));
  const styles=group('Доступность стилей');api.styleIds.forEach(k=>check(styles,k,draft.styles[k],v=>draft.styles[k]=v));
  form.append(el('p','Если отключить Cozy или одну из первых четырёх игр, Basic станет недоступен. Standard требует четыре доступные игры, Premium — не менее двух (остальные могут быть индивидуальными).','small-note'));
  const actions=el('div','','pl-settings-actions'),save=el('button','Сохранить публичные настройки','btn primary'),reload=el('button','Перечитать из Firebase','btn ghost');save.type='submit';reload.type='button';actions.append(save,reload);form.append(actions,msg);card.append(form);
  msg.textContent=dirty?'Есть несохранённые изменения':'Настройки загружены. Изменения вступают в силу после сохранения.';
  reload.onclick=()=>{if(dirty&&!confirm('Отменить несохранённые изменения?'))return;draft=null;dirty=false;root.replaceChildren();renderLetterSettings(root,state);};
  form.onsubmit=async e=>{e.preventDefault();if(!form.reportValidity()||!api.valid(draft)){msg.textContent='Проверь цены, сроки и лимит.';return;}const value=JSON.parse(JSON.stringify(draft));save.disabled=true;reload.disabled=true;const controls=[...form.querySelectorAll('input')];controls.forEach(i=>i.disabled=true);try{await state.sdk.setDoc(ref,value);if(state.user?.uid===uid&&owner===uid&&JSON.stringify(draft)===JSON.stringify(value))dirty=false;if(current())msg.textContent='Настройки сохранены и опубликованы.';}catch(error){if(current())msg.textContent='Не удалось сохранить: '+error.message;}finally{if(current()){save.disabled=false;reload.disabled=false;controls.forEach(i=>i.disabled=false);}}};
 }
 if(draft){draw();return;}
 (async()=>{try{const snap=await state.sdk.getDocFromServer(ref);if(!current())return;const raw=snap.exists()?snap.data():api.defaults();if(!api.valid(raw))throw Error('Некорректный документ настроек. Проверь его в Firebase Console.');draft=raw;draw();if(!snap.exists())card.querySelector('.pl-settings-status').textContent='Документ ещё не создан. Проверь значения и нажми «Сохранить публичные настройки».';}catch(error){if(current())status.textContent='Не удалось загрузить настройки. Проверь Firestore Rules и соединение. '+error.message;}})();
}

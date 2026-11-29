/* Shared public product schema. No order or payment data belongs here. */
(() => {
 const gameIds=Array.from({length:10},(_,i)=>`g${i+1}`), styleIds=['Cozy','Minimal','Pixel','Custom'], packageIds=['basic','standard','premium'];
 const defaults=()=>({schemaVersion:1,acceptingOrders:false,maxActiveOrders:3,packages:{basic:{price:3333,days:3},standard:{price:5555,days:5},premium:{price:11111,days:14}},extras:{game:1111,voice:1111},games:Object.fromEntries(gameIds.map(k=>[k,true])),styles:Object.fromEntries(styleIds.map(k=>[k,true]))});
 const exact=(v,keys)=>v && typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const boolMap=(v,keys)=>exact(v,keys)&&keys.every(k=>typeof v[k]==='boolean');
 function valid(v){return exact(v,['schemaVersion','acceptingOrders','maxActiveOrders','packages','extras','games','styles'])&&v.schemaVersion===1&&typeof v.acceptingOrders==='boolean'&&integer(v.maxActiveOrders,1,100)&&exact(v.packages,packageIds)&&packageIds.every(k=>exact(v.packages[k],['price','days'])&&integer(v.packages[k].price,1,1000000)&&integer(v.packages[k].days,1,365))&&exact(v.extras,['game','voice'])&&['game','voice'].every(k=>integer(v.extras[k],0,1000000))&&boolMap(v.games,gameIds)&&boolMap(v.styles,styleIds);}
 function packageAvailable(p,v){const n=gameIds.filter(k=>v.games[k]).length,standardStyle=styleIds.slice(0,3).some(k=>v.styles[k]);return p==='basic'?v.styles.Cozy&&gameIds.slice(0,4).every(k=>v.games[k]):p==='standard'?n>=4&&standardStyle:p==='premium'?(n>=2)&&(standardStyle||v.styles.Custom):false;}
 window.PLSettings={defaults,valid,packageAvailable,gameIds,styleIds,packageIds};
 if(window.MIFIL_LETTER_CONFIG)Object.assign(window.MIFIL_LETTER_CONFIG,defaults());
})();

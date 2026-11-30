import {NAMES} from '../test-order-model.mjs?v=3.4';
export const PORTALS='playableLetterTestPortals', ORDERS='playableLetterTestOrders', UPLOADS='playableLetterTestUploads';
export const SLOT_IDS=Array.from({length:10},(_,i)=>`u${String(i+1).padStart(3,'0')}`);
export const MAX_EXTRA=10*1024*1024;
export const normalizeEmail=v=>String(v||'').trim().toLowerCase();
export const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v.length<=254;
export const labelKey=k=>NAMES[k]||({style:'Визуальный стиль',letter:'Письмо',voice:'Голосовое послание',finalVoice:'Голосовое послание',qr:'QR-открытка',testing:'Финальная проверка',general:'Общие материалы'}[k]||k);
export function fileGroup(k){return k==='finalVoice'?'voice':k==='style-reference'?'style':/^character[0-2]$/.test(k)?'style':/^(g[0-9]+|custom[1-4])-/.test(k)?k.split('-')[0]:k;}
// Only counts, never private filenames, contents or Storage paths.
export function initialFileCounts(o,targets){const counts=Object.fromEntries(targets.map(k=>[k,0]));for(const file of o.files||[]){const k=fileGroup(file.key);if(Object.hasOwn(counts,k))counts[k]++;}return counts;}
export function portalProjection(o,settings,now){const targets=[...new Set(['general','style',...o.gameIds,'letter',...(o.data.finalVoice?['voice']:[])])];return {schemaVersion:1,mode:'test',email:settings.email,active:settings.active,expiresAt:settings.expiresAt,status:o.status,progress:o.progress.map(x=>({id:x.id,done:x.done})),missing:o.missing.map(x=>({id:x.id,resolved:x.resolved,...(Number.isInteger(x.count)?{count:x.count}:{})})),targets,initialFileCounts:initialFileCounts(o,targets),days:o.quote.days,materialsReadyAt:o.materialsReadyAt||null,message:settings.message||'',updatedAt:now};}
export function portalUrl(id,base){const url=new URL('../playable-letter/order/',base);url.searchParams.set('id',id);return url.href;}
export function nextSlot(docs){const used=new Set(docs.map(x=>x.id));return SLOT_IDS.find(id=>!used.has(id));}

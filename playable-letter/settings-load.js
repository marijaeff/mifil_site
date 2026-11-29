import {firebaseConfig,isFirebaseConfigured} from '../firebase/config.js';
const api=window.PLSettings,cfg=window.MIFIL_LETTER_CONFIG;
function report(source){window.PLSettingsSource=source;document.dispatchEvent(new CustomEvent('pl:settings-change',{detail:{source}}));}
(async()=>{
 if(!api||!cfg||!isFirebaseConfigured()){report('fallback');return;}
 try{
  const [a,f]=await Promise.all([import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js')]);
  const app=a.getApps().length?a.getApp():a.initializeApp(firebaseConfig),db=f.getFirestore(app);
  f.onSnapshot(f.doc(db,'playableLetterSettings','public'),{includeMetadataChanges:true},snap=>{
   if(snap.metadata.fromCache)return; // Do not treat stale cache as fresh availability.
   const raw=snap.exists()?snap.data():null;
   if(!api.valid(raw)){Object.assign(cfg,api.defaults());report('fallback');return;}
   const changed=JSON.stringify(Object.fromEntries(Object.keys(raw).map(k=>[k,cfg[k]])))!==JSON.stringify(raw);
   Object.assign(cfg,raw);if(changed||window.PLSettingsSource!=='server')report('server');
  },()=>{Object.assign(cfg,api.defaults());report('fallback');});
 }catch{report('fallback');}
})();

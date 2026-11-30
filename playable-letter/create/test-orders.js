// Stage 3.2: admin-only test checkout. Never used for real payments.
import {firebaseConfig,isFirebaseConfigured} from '../../firebase/config.js';
import {buildTestOrder, makeManifest, quote, sameQuote} from '../test-order-model.mjs?v=3.4';
const api={authorized:false,ready:false,reason:'',busy:false};
window.PLTestOrders=api;
const changed=()=>document.dispatchEvent(new CustomEvent('pl:test-auth'));
const test=new URLSearchParams(location.search).get('test')==='1';
api.requested=test;
let sdk,storageSDK,auth,db,app,attempt=null;
async function init(){
 if(!test||!isFirebaseConfigured())return;
 try{
  const [a,b,f]=await Promise.all(['app','auth','firestore'].map(x=>import(`https://www.gstatic.com/firebasejs/13.4.0/firebase-${x}.js`)));
  app=a.getApps().length?a.getApp():a.initializeApp(firebaseConfig);auth=b.getAuth(app);db=f.getFirestore(app);sdk=f;
  b.onAuthStateChanged(auth,async user=>{
   api.authorized=false;api.ready=false;changed();
   try{if(user){const snap=await f.getDocFromServer(f.doc(db,'cmsAdmins',user.uid));if(auth.currentUser?.uid===user.uid)api.authorized=snap.exists();}}
   catch{api.reason='permission';}finally{if(auth.currentUser?.uid===user?.uid){api.ready=true;changed();}}
  });
 }catch{api.ready=true;api.reason='connection';changed();}
}
api.submit=async ({data,gameIds,files,displayedQuote})=>{
 if(!api.authorized||!auth?.currentUser||api.busy)throw Error('Not authorized or already submitting.');
 api.busy=true;
 const uid=auth.currentUser.uid;
 try{
  const manifest=makeManifest(files);
  const fingerprint=JSON.stringify({data,gameIds,manifest,displayedQuote});
  if(new TextEncoder().encode(fingerprint).length>600000)throw Error("Order text is too large for a single document.");
  if(attempt&&attempt.fingerprint!==fingerprint)throw Error('A previous submission is pending. Check the test orders in Admin before starting a new attempt.');
  if(!attempt)attempt={id:sdk.doc(sdk.collection(db,'playableLetterTestOrders')).id,fingerprint};
  const id=attempt.id,ref=sdk.doc(db,'playableLetterTestOrders',id),settingsRef=sdk.doc(db,'playableLetterSettings','public');
  let initial;try{initial=await sdk.runTransaction(db,async tx=>{
   const existing=await tx.get(ref);
   if(existing.exists()){const d=existing.data();if(d.ownerUid!==uid||d.mode!=='test')throw Error('Order identity mismatch.');return d.status;}
   const snap=await tx.get(settingsRef);if(!snap.exists()||!window.PLSettings.valid(snap.data()))throw Error('Save product settings in Admin first.');
   const settings=snap.data(),current=quote(settings,data,gameIds);
   if(!sameQuote(current,displayedQuote))throw Error('Price or delivery time changed. Review the current settings and try again.');
   const d=buildTestOrder({data,gameIds,manifest,quote:current,uid,now:sdk.serverTimestamp()});tx.set(ref,d);return d.status;
  });}catch(e){try{const check=await sdk.getDocFromServer(ref);if(!check.exists())attempt=null;}catch{}throw e;}
  if(initial!=='uploading'&&initial!=='upload_failed'){attempt=null;return id;}
  try{
   if(manifest.length){storageSDK ||= await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js');const storage=storageSDK.getStorage(app);storage.maxUploadRetryTime=30000;for(let i=0;i<manifest.length;i++){if(auth.currentUser?.uid!==uid)throw Error('Session changed.');const item=manifest[i];await storageSDK.uploadBytes(storageSDK.ref(storage,`playableLetterTestOrders/${id}/${item.id}`),files[i].file,{contentType:item.type,contentDisposition:'attachment'});}}
   await sdk.runTransaction(db,async tx=>{const snap=await tx.get(ref);if(!snap.exists())throw Error('Order no longer exists.');const d=snap.data();if(!['uploading','upload_failed'].includes(d.status))return;const waiting=d.missing.some(x=>!x.resolved);tx.update(ref,{status:waiting?'waiting_materials':'new',materialsReadyAt:waiting?null:sdk.serverTimestamp(),updatedAt:sdk.serverTimestamp()});});
  }catch(error){try{await sdk.runTransaction(db,async tx=>{const snap=await tx.get(ref);if(snap.exists()&&['uploading','upload_failed'].includes(snap.data().status))tx.update(ref,{status:'upload_failed',updatedAt:sdk.serverTimestamp()});});}catch{}throw error;}
  attempt=null;return id;
 }finally{api.busy=false;}
};
init();

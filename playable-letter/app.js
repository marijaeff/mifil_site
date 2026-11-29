(() => {
 'use strict';
 const cfg=window.MIFIL_LETTER_CONFIG || {}, i18n=window.MiFiLLetterI18n;
 const t=k=>i18n.text(k), $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const url=value=>{try{if(!value)return '';const u=new URL(value,location.href);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}};
 const promo=$('#promo-video');
 // Select only one source, at initial load. No autoplay or preloading of video data.
 const mobile=matchMedia('(max-width: 760px)').matches;
 const promoSrc=url((mobile && cfg.promoMobile)||cfg.promoDesktop);
 if(promoSrc)promo.src=promoSrc;
 if(mobile && cfg.promoMobile){promo.classList.add('portrait-promo');promo.poster='assets/promo-mobile-poster.webp';}
 const demoUrl=url(cfg.demoUrl), orderUrl=url(cfg.orderUrl);
 if(demoUrl){const link=document.createElement('a');link.className='btn ghost';link.href=demoUrl;link.dataset.t='demo';link.textContent=t('demo');$('.hero .actions').append(link);}
 if(orderUrl)all('.external-order').forEach(a=>{a.href=orderUrl;a.hidden=false;});
 const track=$('#catalog-track'), slides=all('.catalog-slide'), prev=$('#catalog-prev'), next=$('#catalog-next');
 function visibleSlides(){const r=track.getBoundingClientRect();return slides.map((el,i)=>({i,r:el.getBoundingClientRect()})).filter(x=>Math.min(x.r.right,r.right)-Math.max(x.r.left,r.left)>x.r.width*.55).map(x=>x.i);}
 function updateCatalog(){const v=visibleSlides();if(!v.length)return;prev.disabled=v[0]===0;next.disabled=v[v.length-1]===slides.length-1;$('#catalog-position').textContent=`${v[0]+1}${v.length>1?'–'+(v[v.length-1]+1):''} / ${slides.length}`;}
 function moveCatalog(delta){const v=visibleSlides();const i=Math.max(0,Math.min(slides.length-1,(v[0]??0)+delta));const r=track.getBoundingClientRect(), target=slides[i].getBoundingClientRect(), rtl=getComputedStyle(track).direction==='rtl';track.scrollBy({left:rtl?target.right-r.right:target.left-r.left,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
 prev.addEventListener('click',()=>moveCatalog(-1));next.addEventListener('click',()=>moveCatalog(1));track.addEventListener('scroll',updateCatalog,{passive:true});window.addEventListener('resize',updateCatalog);requestAnimationFrame(updateCatalog);
 const packageNames={basic:'The Little Letter',standard:'Choose Your Adventure',premium:'Made Just for Them'};
 const statusText=()=>({ru:{off:'Сейчас новые заказы не принимаются. Конструктор доступен для черновиков.',unavailable:'Временно недоступно'},lv:{off:'Pašlaik jauni pasūtījumi netiek pieņemti. Vari sagatavot melnrakstu.',unavailable:'Pagaidām nav pieejams'}}[i18n.language]||{off:'New orders are currently closed. You can still prepare a draft.',unavailable:'Temporarily unavailable'});
 const money=n=>new Intl.NumberFormat(i18n.language,{style:'currency',currency:cfg.currency||'EUR'}).format(n/100);
 function availabilityNote(node,disabled){node.classList.toggle('pl-unavailable',disabled);let note=node.querySelector(':scope > .pl-unavailable-note');if(disabled){if(!note){note=document.createElement('small');note.className='pl-unavailable-note';node.append(note);}note.textContent=statusText().unavailable;}else note?.remove();}
 function updatePrices(){
   for(const [id,details] of Object.entries(cfg.packages||{})){if(!packageNames[id])continue;const card=$(`[data-package-card="${id}"]`);if(card){card.querySelector('.package-price').textContent=money(details.price);card.querySelector('.package-delivery').textContent=new Intl.NumberFormat(i18n.language,{style:'unit',unit:'day',unitDisplay:'long'}).format(details.days);const unavailable=!window.PLSettings.packageAvailable(id,cfg);card.querySelector('.package-pick').disabled=unavailable;availabilityNote(card,unavailable);}}
   const extra=all('.extra-strip b');if(extra[0])extra[0].textContent='+'+money(cfg.extras.game);if(extra[1])extra[1].textContent='+'+money(cfg.extras.voice);
   slides.forEach((slide,i)=>availabilityNote(slide,!cfg.games['g'+(i+1)]));
   all('.style-pick,.palette-pick').forEach(b=>{const available=cfg.styles[b.dataset.style];b.disabled=!available;b.title=available?'':statusText().unavailable;const holder=b.classList.contains('style-pick')?b.parentElement:b;if(holder!==b)availabilityNote(holder,!available);else b.classList.toggle('pl-unavailable',!available);});
   let msg=$('#pl-order-status');if(!msg){msg=document.createElement('p');msg.id='pl-order-status';msg.className='pl-status-note';$('#packages .wrap').append(msg);}msg.hidden=cfg.acceptingOrders;msg.textContent=statusText().off;
   const count=Object.values(cfg.games).filter(Boolean).length,choice=$('[data-t="fourChoice"]');if(choice&&count!==10){choice.textContent=({ru:`Выбор 4 из ${count} доступных мини-игр`,lv:`Izvēlies 4 no ${count} pieejamām spēlēm`}[i18n.language]||`Choose 4 of ${count} available mini-games`);}else if(choice)choice.textContent=t('fourChoice');
 }
 function openBuilder(params){location.href='create/?'+new URLSearchParams(params).toString();}
 all('.package-pick').forEach(b=>b.addEventListener('click',()=>openBuilder({package:b.dataset.package})));
 all('.style-pick,.palette-pick').forEach(b=>b.addEventListener('click',()=>openBuilder({package:b.dataset.style==='Cozy'&&window.PLSettings.packageAvailable('basic',cfg)?'basic':window.PLSettings.packageAvailable('standard',cfg)?'standard':'premium',style:b.dataset.style,...(b.dataset.palette?{palette:b.dataset.palette}:{})})));
 document.addEventListener('mifil:language-change',()=>{updateCatalog();updatePrices();});
 document.addEventListener('pl:settings-change',updatePrices);
 updatePrices();$('#year').textContent=new Date().getFullYear();
 // Stage 2.3: sticky section navigation with native, accessible hash links.
 const sectionNav=$('.section-nav'), navInner=$('.section-nav-inner');
 if(sectionNav && navInner){
   const links=[...navInner.querySelectorAll('a[href^="#"]')];
   const destinations=links.map(link=>({link,section:document.getElementById(link.hash.slice(1))})).filter(item=>item.section);
   let activeLink=null, queued=false;
   function updateSectionNav(){
     queued=false;
     const height=Math.ceil(sectionNav.getBoundingClientRect().height);
     document.documentElement.style.setProperty('--section-nav-height',`${height}px`);
     sectionNav.classList.toggle('is-visible',window.scrollY>100 || sectionNav.contains(document.activeElement));
     const line=Math.min(120,window.innerHeight*.18);
     let active=null;
     let nearest=-Infinity;
   for(const item of destinations){const top=item.section.getBoundingClientRect().top;if(top<=line && top>nearest){nearest=top;active=item.link;}}
     // The last section can be shorter than the viewport, especially with collapsed FAQ.
     if(window.scrollY>0 && window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-3)active=destinations.find(item=>item.section.id==='faq')?.link||active;
     if(active===activeLink)return;
     for(const {link} of destinations){if(link===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
     activeLink=active;
     if(active){const a=active.getBoundingClientRect(),b=navInner.getBoundingClientRect();if(a.left<b.left+8 || a.right>b.right-8){navInner.scrollBy({left:(a.left+a.right-b.left-b.right)/2,behavior:'instant'});}}
   }
   function queueSectionNav(){if(!queued){queued=true;requestAnimationFrame(updateSectionNav);}}
   window.addEventListener('scroll',queueSectionNav,{passive:true});
   window.addEventListener('resize',queueSectionNav);
   sectionNav.addEventListener('focusout',queueSectionNav);
   document.addEventListener('mifil:language-change',queueSectionNav);
   document.querySelectorAll('.faq details').forEach(d=>d.addEventListener('toggle',queueSectionNav));
   if('ResizeObserver' in window)new ResizeObserver(queueSectionNav).observe(sectionNav);
   queueSectionNav();
 }
})();

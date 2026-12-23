const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const preview=$('#preview'),screenBox=$('#screen'),wide=()=>document.body.classList.contains('wide')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const isSmall=()=>matchMedia('(max-width:600px)').matches
let timer,resetUntil=0,mode=false,active=0
function notice(s){clearTimeout(timer);$('#toast').dataset.key=s;$('#toast').textContent=t(s);timer=setTimeout(()=>$('#toast').textContent='',3500)}
function tell(msg){preview.contentWindow.postMessage({planner:true,...msg},'*')}
function sendTab(n){tell({tab:n})}
function paintTabs(n){active=n;all('.tabs button').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.tab===n))}
function size(){
 const width=screenBox.clientWidth
 if(!width)return
 const desktop=wide()?Math.max(506,width):(width>=780?width:1160)
 const k=width/desktop
 const height=wide()?screenBox.clientHeight:Math.round(Math.min(800,Math.max(740,desktop*.69))*k)
 if(!wide())screenBox.style.height=height+'px'
 else screenBox.style.height=''
 preview.style.width=desktop+'px';preview.style.height=Math.round(height/k)+'px'
 preview.style.transform='scale('+k+')'
 preview.tabIndex=isSmall()&&!wide()?-1:0
}
function enlarge(on){
 document.body.classList.toggle('wide',on)
 const btn=$('#expand')
 btn.innerHTML=on?'[close]':'[expand]'
 label(btn,on?'exit':'expand')
 document.querySelectorAll('header,.hero,.demoHint,#features,#faq,#get,footer,.skip').forEach(el=>el.inert=on)
 size();btn.focus({preventScroll:true})

 if(!on)$('#show').scrollIntoView()
}
function mount(){
 preview.srcdoc=new TextDecoder().decode(Uint8Array.from(atob($('#data').textContent),c=>c.charCodeAt(0)))
 paintTabs(0);endTour()
}
window.addEventListener('message',e=>{
 if(e.source!==preview.contentWindow||!e.data?.demo)return
 if(e.data.ready)tell({dark:mode})
 if(e.data.interact&&tourPlaying)playTour(false)
 if(e.data.limited)notice('limited')
 if(e.data.page>=0)paintTabs(e.data.page)
 if(e.data.exit&&wide())enlarge(false)
})
$('#theme').onclick=()=>{
 mode=!mode;document.documentElement.classList.toggle('dark',mode)
 $('#theme').innerHTML=mode?'[sun]':'[moon]'
 label($('#theme'),mode?'light':'dark')
 tell({dark:mode})
}
$('#expand').onclick=()=>enlarge(!wide())
screenBox.onclick=()=>{if(isSmall()&&!wide())enlarge(true)}
$('#reset').onclick=()=>{
 if(Date.now()>resetUntil){resetUntil=Date.now()+3500;notice('confirm');return}
 resetUntil=0;mount();notice('done')
}
all('[data-tab]').forEach(el=>el.onclick=()=>{endTour();sendTab(+el.dataset.tab)})
all('[data-view]').forEach(el=>el.onclick=()=>{endTour();sendTab(+el.dataset.view);$('#show').scrollIntoView()})
function menu(v){$('#links').classList.toggle('open',v);$('#menu').setAttribute('aria-expanded',v);$('#menu').innerHTML=v?'[close]':'[menu]'}
$('#menu').onclick=()=>menu(!$('#links').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.composedPath().includes($("#menu"))&&$('#links').classList.contains('open'))menu(false)})
window.addEventListener('keydown',e=>{if(e.key==='Escape'){menu(false);if(wide())enlarge(false)}})
new ResizeObserver(size).observe(screenBox)
const tourSlides=[0,1,2,3,4,8]
let lang='en'
const t=key=>copy[key][lang==='fa'?1:0]
function label(el,key){
 el.dataset.label=key
 el.setAttribute('aria-label',t(key))
 if(el.matches('button,iframe,a'))el.title=t(key)
}
function renderTour(){
 $('#tour').innerHTML=(tourPlaying?'[pause] ':'[play] ')+t(tourPlaying?'pause':$('.guide').hidden?'start':'resume')
 $('.guide p').textContent=t('tour'+tourSlides[tourIndex])
 const num=new Intl.NumberFormat(lang)
 $('#counter').textContent=num.format(tourIndex+1)+' '+t('of')+' '+num.format(tourSlides.length)
}
function language(next,remember=false){
 lang=next==='fa'?'fa':'en'
 const fa=lang==='fa'
 document.documentElement.lang=lang
 document.documentElement.dir=fa?'rtl':'ltr'
 document.title=t('title')
 $('meta[name=description]').content=t('description')
 all('[data-copy]').forEach(el=>el.textContent=t(el.dataset.copy))
 all('[data-label]').forEach(el=>label(el,el.dataset.label))
 const switcher=$('#language')
 switcher.lang=fa?'en':'fa'
 switcher.querySelector('span').textContent=fa?'English':'فارسی'
 switcher.setAttribute('aria-label',fa?'Switch to English':'تغییر زبان به فارسی')
 renderTour()
 if(remember){
   try{localStorage.setItem('barnameh.language',lang)}catch{}
   const url=new URL(location.href)
   url.searchParams.set('lang',lang)
   try{history.replaceState(null,'',url)}catch{}
   if($('#toast').textContent)notice($('#toast').dataset.key)
 }
}
$('#language').onclick=()=>language(lang==='fa'?'en':'fa',true)
let tourIndex=0,tourPlaying=false,tourTimer
function playTour(on){
 tourPlaying=on;clearTimeout(tourTimer)
 renderTour()
 $('#tour').setAttribute('aria-pressed',String(on))
 $('.guide i').getAnimations().forEach(a=>a.cancel())
 if(!on)return
 if(!reduced.matches)$('.guide i').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:7600,fill:'forwards'})
 tourTimer=setTimeout(()=>{if(tourIndex===tourSlides.length-1)endTour();else tourAt(tourIndex+1,true)},7600)
}
function endTour(){$('.guide').hidden=true;playTour(false);size()}
function tourAt(i,play){
 tourIndex=(i+tourSlides.length)%tourSlides.length
 const tab=tourSlides[tourIndex]
 $('.guide').hidden=false
 sendTab(tab);playTour(play);size()
}
$('#tour').onclick=()=>{
 if($('.guide').hidden){
   if(!wide())$('#show').scrollIntoView()
   tourAt(0,true)
 }else playTour(!tourPlaying)
}
$('#stop').onclick=endTour
$('#next').onclick=()=>tourAt(tourIndex+1,false)
$('#back').onclick=()=>tourAt(tourIndex-1,false)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tourPlaying)playTour(false)})
let initial=new URLSearchParams(location.search).get('lang')
if(!initial)try{initial=localStorage.getItem('barnameh.language')}catch{}
language(initial||navigator.language.split('-')[0])
size();mount()





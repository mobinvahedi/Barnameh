const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const preview=$('#preview'),screenBox=$('#screen'),wide=()=>document.body.classList.contains('wide')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const isSmall=()=>matchMedia('(max-width:600px)').matches
let timer,resetUntil=0,mode=false,active=0
function notice(s){clearTimeout(timer);$('#toast').textContent=s;timer=setTimeout(()=>$('#toast').textContent='',3500)}
function tell(msg){preview.contentWindow.postMessage({planner:true,...msg},'*')}
function sendTab(n){tell({tab:n})}
function paintTabs(n){active=n;all('.tabs button').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.tab===n))}
function size(){
 const width=screenBox.clientWidth
 if(!width)return
 const desktop=wide()?Math.max(506,width):(width>=780?width:1160)
 const k=wide()?width/desktop:width/desktop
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
 btn.title=on?'Exit full screen':'Expand';btn.setAttribute('aria-label',btn.title)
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
 if(e.data.limited)notice('This feature requires the Windows application.')
 if(e.data.page>=0)paintTabs(e.data.page)
 if(e.data.exit&&wide())enlarge(false)
})
$('#theme').onclick=()=>{
 mode=!mode;document.documentElement.classList.toggle('dark',mode)
 $('#theme').innerHTML=mode?'[sun]':'[moon]'
 $('#theme').setAttribute('aria-label',mode?'Light mode':'Dark mode')
 tell({dark:mode})
}
$('#expand').onclick=()=>enlarge(!wide())
screenBox.onclick=()=>{if(isSmall()&&!wide())enlarge(true)}
$('#reset').onclick=()=>{
 if(Date.now()>resetUntil){resetUntil=Date.now()+3500;notice('Select Reset again to discard demo changes.');return}
 resetUntil=0;mount();notice('Demo reset.')
}
all('[data-tab]').forEach(el=>el.onclick=()=>{endTour();sendTab(+el.dataset.tab)})
all('[data-view]').forEach(el=>el.onclick=()=>{endTour();sendTab(+el.dataset.view);$('#show').scrollIntoView()})
function menu(v){$('#links').classList.toggle('open',v);$('#menu').setAttribute('aria-expanded',v);$('#menu').innerHTML=v?'[close]':'[menu]'}
$('#menu').onclick=()=>menu(!$('#links').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.composedPath().includes($("#menu"))&&$('#links').classList.contains('open'))menu(false)})
window.addEventListener('keydown',e=>{if(e.key==='Escape'){menu(false);if(wide())enlarge(false)}})
window.addEventListener('scroll',()=>$('header').classList.toggle('scrolled',window.scrollY>5),{passive:true})
if(!reduced.matches&&matchMedia('(pointer:fine)').matches){
 const tilt=(x,y)=>all('.art').forEach((el,i)=>{const a=i?1:-1;el.style.setProperty('--dx',a*x*15+'px');el.style.setProperty('--dy',a*y*12+'px')})
 $('.hero').onpointermove=e=>tilt(e.clientX/innerWidth-.5,e.clientY/innerHeight-.4)
 $('.hero').onpointerleave=()=>tilt(0,0)
}
if('IntersectionObserver' in window){
 const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('entered');io.unobserve(e.target)}}),{threshold:.1})
 all('.feature,.habitStrip,.faq,.end').forEach(el=>{el.classList.add('reveal');io.observe(el)})
}
new ResizeObserver(size).observe(screenBox)
const tourSlides=[
 [0,'Start a focus session directly from a task in Today.'],
 [1,'Drag a card between columns to update its status.'],
 [2,'The week begins on Saturday. Select a time slot to reserve it.'],
 [3,'Use the Pomodoro timer or stopwatch with or without a task.'],
 [4,'Compare focus time with the previous period and review weekly results.'],
 [8,'Set daily targets and select a habit to review its calendar.']
]
let tourIndex=0,tourPlaying=false,tourTimer
function playTour(on){
 tourPlaying=on;clearTimeout(tourTimer)
 $('#tour').innerHTML=on?'[pause] Pause tour':$('.guide').hidden?'[play] Start tour':'[play] Resume tour'
 $('#tour').setAttribute('aria-pressed',String(on))
 $('.guide i').getAnimations().forEach(a=>a.cancel())
 if(!on)return
 if(!reduced.matches)$('.guide i').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:7600,fill:'forwards'})
 tourTimer=setTimeout(()=>{if(tourIndex===tourSlides.length-1)endTour();else tourAt(tourIndex+1,true)},7600)
}
function endTour(){$('.guide').hidden=true;playTour(false);size()}
function tourAt(i,play){
 tourIndex=(i+tourSlides.length)%tourSlides.length
 const [tab,caption]=tourSlides[tourIndex]
 $('.guide').hidden=false
 $('.guide p').textContent=caption
 $('#counter').textContent=(tourIndex+1).toLocaleString('en-US')+' of 6'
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
size();mount()





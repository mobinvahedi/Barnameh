import React,{useEffect,useRef,useState} from 'react'
import {send} from '../desktop/storage.js'

const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])
export function digits(seconds){
 const hh=Math.floor(seconds/3600),mm=Math.floor(seconds/60)%60
 return fa([...(hh?[hh]:[]),mm,seconds%60].map(n=>String(n).padStart(2,'0')).join(':'))
}
let sound
function play(){
 sound??=new Audio(CHIME)
 sound.currentTime=0
 sound.play().catch(()=>{})
}
export function preview(){if(DESKTOP)send('preview');else play()}

import {deadline,elapsed,restName,phase} from './cycles.js'
export function useFocus({initial,minutes,addLog,say,opts,configure,key,watch}){
 const [timer,setTimer]=useState(initial),[now,tick]=useState(()=>Date.now())
 const [floating,float]=useState(false)
 const notified=useRef(null)
 const due=deadline(timer)
 const extra=timer?.finished?Math.max(0,Math.floor((now-timer.finished)/1000)):0
 const remaining=timer?timer.watch?elapsed(timer,now):timer.total-elapsed(timer,now):watch?0:minutes*60
 const clock=timer?.finished?'+'+digits(extra):digits(remaining)
 function startTimer(session){
   tick(session.origin)
   notified.current=null
   setTimer({...session,sessionId:session.origin})
 }
 function continuePhase(t,rest){
   const n=Date.now()
   startTimer(phase({...t,workSeconds:minutes*60},rest,n,opts,key(new Date(n))))
 }
 function complete(t,n){
   const end=deadline(t)
   if(!end||notified.current===end)return
   notified.current=end
   const sessionId=t.sessionId||t.origin
   if(DESKTOP)send('ring:'+end)
   else play()
   tick(n)
   if(t.rest){
     send('alert:پایان '+restName(t))
     if(opts.autoWork&&n-end<60000)continuePhase(t,null)
     else setTimer({...t,origin:0,offset:t.total,ready:true})
     return
   }
   send('alert:پایان تمرکز · '+t.title)
   addLog(rows=>[{...t,sessionId,secs:t.total},...rows])
   const nextRest=opts.round+1>=opts.count?'long':'short'
   configure(o=>({...o,round:nextRest==='long'?0:o.round+1}))
   if(opts.autoBreak&&n-end<60000)continuePhase(t,nextRest)
   else setTimer({...t,sessionId,offset:t.total,origin:0,finished:end,previousRound:opts.round,nextRest})
   say('تمرکز ثبت شد.')
 }
 useEffect(()=>{
   send('sound:'+opts.volume+','+opts.tone)
 },[opts.volume,opts.tone])
 useEffect(()=>{
   send('alarm:'+due)
   if(!timer?.origin&&!timer?.finished)return
   function step(){
     const n=Date.now()
     if(document.hidden&&!floating&&(!due||n<due))return
     tick(n)
     if(due&&n>=due)complete(timer,n)
   }
   const id=setInterval(step,1000)
   window.addEventListener('planner-ring',step)
   document.addEventListener('visibilitychange',step)
   step()
   return ()=>{
     clearInterval(id)
     window.removeEventListener('planner-ring',step)
     document.removeEventListener('visibilitychange',step)
   }
 },[timer,opts,minutes,floating])
 function pause(){
   if(!timer||timer.finished||timer.ready)return
   const n=Date.now()
   if(due&&n>=due)return complete(timer,n)
   tick(n)
   setTimer({...timer,offset:elapsed(timer,n),origin:timer.origin?0:n})
 }
 function discard(){
   if(timer.finished){
     addLog(rows=>rows.filter(r=>r.sessionId!==timer.sessionId))
     configure(o=>({...o,round:timer.previousRound??((o.round+o.count-1)%o.count)}))
   }
   setTimer(null)
   say('جلسه بدون ثبت کنار گذاشته شد')
 }
 function finish(){
   if(timer.rest){setTimer(null);return}
   const n=Date.now(),secs=elapsed(timer,n)
   if(due&&n>=due)return complete(timer,n)
   if(secs>0)addLog(rows=>[{...timer,secs},...rows])
   setTimer(null)
   say(secs?'زمان تمرکز ثبت شد':'جلسه پایان یافت')
 }
 function settle(include,rest=false){
   const seconds=include?Math.max(0,Math.floor((Date.now()-timer.finished)/1000)):0
   if(seconds)addLog(rows=>rows.map(r=>r.sessionId===timer.sessionId?{...r,secs:timer.total+seconds,extra:seconds}:r))
   if(rest)continuePhase(timer,timer.nextRest||'short')
   else setTimer(null)
   say(seconds?digits(seconds)+' به همین جلسه اضافه شد':'فقط زمان اصلی ثبت شد')
 }
 useEffect(()=>{
   function control(e){
     if(e.detail==='pause')pause()
     if(e.detail==='close')float(false)
     if(e.detail.startsWith('sleep:')&&timer?.origin&&!timer.rest){
       const when=+e.detail.slice(6)
       if(when>=timer.origin&&(!due||when<due)){
         setTimer({...timer,origin:0,offset:elapsed(timer,when)})
         say('تمرکز هنگام خواب ویندوز مکث شد.')
       }
     }
   }
   window.addEventListener('mini-control',control)
   return ()=>window.removeEventListener('mini-control',control)
 },[timer])
 useEffect(()=>{if(!floating||!timer)send('mini:')},[floating,!!timer])
 useEffect(()=>{
   if(!timer&&floating)float(false)
   if(!floating||!timer)return
   const label=timer.rest?restName(timer):timer.finished?'زمان اضافه':timer.title
   send('mini:'+JSON.stringify([clock,label,timer.finished||timer.ready?'done':timer.origin?'run':'pause']))
 },[timer,floating,clock])
 return {timer,clock,startTimer,discard,finish,pause,settle,extra,remaining,floating,float,continuePhase}
}
export function Dial({timer,clock,remaining,minutes,extra,watch=false}){
 const mode=timer?.finished?'extra':timer?.origin?'running':timer?'paused':'idle'
 const progress=(timer?.watch||!timer&&watch)?remaining%60/60:mode==='extra'?(extra%60)/60:1-remaining/(timer?.total||minutes*60)
 const state=timer?.ready?'پایان استراحت':timer&&!timer.origin&&!timer.finished?"مکث":timer?.rest?restName(timer):timer?.watch||(!timer&&watch)?'کرنومتر':{extra:'زمان اضافه',running:'در حال تمرکز',paused:'مکث',idle:'پومودورو'}[mode]
 const ticks=Array.from({length:60},(_,i)=><line key={i} x1="120" x2="120" y1="25" y2={i%5===0?32:28} transform={'rotate('+6*i+' 120 120)'} opacity={i%5===0?.68:.27}/>)
 return <div className={'dial '+mode} role="timer" aria-label={state+' '+clock}>
  <div className="water" aria-hidden="true"><i/><i/><i/></div>
  <svg viewBox="0 0 240 240" aria-hidden="true">
   <defs><linearGradient id="orb" x1="0" x2="1" y1=".15" y2=".85">
    <stop stopColor="var(--aqua)"/><stop offset=".54" stopColor="var(--orb)"/><stop offset="1" stopColor="var(--violet)"/>
   </linearGradient></defs>
   <circle className="track" r="106" cx="120" cy="120"/>
   <circle className="sweep" r="106" cx="120" cy="120" stroke="url(#orb)" transform="rotate(-90 120 120)" pathLength="100" strokeDasharray="100" strokeDashoffset={mode==='extra'?(1-progress)*100:-progress*100}/>
   <g stroke="var(--orb)" strokeWidth="1.6" strokeLinecap="round">{ticks}</g>
   <g className="bead" style={{transform:'rotate('+(progress*360)+'deg)'}}><circle cx="120" cy="14" r="10" fill="var(--orb)" opacity=".18"/><circle cx="120" cy="14" r="5.6" stroke="var(--bg)" strokeWidth="2" fill="var(--orb)"/></g>
  </svg>
  <div className="face"><span className="meter" aria-hidden="true">{[5,10,16,9,13,7,4].map((h,i)=><i key={i} style={{height:h,animationDelay:-i*.18+'s'}}/>)}</span>
   <b dir="ltr" className={clock.length>6?'long':''}>{clock}</b><small>{state}</small>
  </div>
 </div>
}

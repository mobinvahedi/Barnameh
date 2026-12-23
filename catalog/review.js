import {complete,move,span,analyze,groups} from './analytics.js'
import {month,saturday,achieved} from './habits.js'
export function levelFor(xp){
 const level=Math.floor((1+Math.sqrt(1+xp/25))/2)
 const floor=100*level*(level-1),next=100*level*(level+1)
 return {level,next,progress:Math.floor(100*(xp-floor)/(next-floor))}
}
export function score(logs,tasks){
 const dates=new Set(),projects=new Set()
 let pomos=0,secs=0,done=0,planned=0
 for(const r of logs){
   secs+=r.secs
   if(complete(r))pomos++
   if(r.secs>0)dates.add(r.day)
   if(r.type&&r.project!=null)projects.add(r.project)
 }
 for(const t of tasks)if(t.status===3){done++;if(t.due&&t.completedAt&&t.completedAt<=+new Date(t.due+'T'+(t.dueTime?t.dueTime+':59':'23:59:59')))planned++}
 let best=0,current=0,last
 for(const d of [...dates].sort()){current=last&&move(last,1)===d?current+1:1;best=Math.max(current,best);last=d}
 const minutes=Math.floor(secs/60)
 const xp=minutes+5*pomos+10*done
 return {xp,...levelFor(xp),pomos,done,minutes,best,planned,days:dates.size,projects:projects.size}
}
export function review({anchor,logs,tasks,goal,boundary,book,values},monthly,offset){
 const start=monthly?month(anchor,offset)[0]:move(saturday(anchor),offset*7)
 const end=offset===0?anchor:monthly?month(start)[1]:move(start,6)
 const count=span(start,end)
 const interval={from:start,to:end,count,previous:move(start,-count),before:move(start,-1)}
 const {current,past}=analyze(logs,tasks,interval,0,'',boundary,goal)
 const best=current.daily.reduce((a,b)=>a.secs>=b.secs?a:b)
 const top=groups(current.items.filter(r=>r.type&&r.project!=null),r=>r.project).slice(0,3)
 const wins=book.enabled?book.items.filter(h=>!h.goal&&!h.archived).map(h=>({title:h.title,days:current.daily.filter(d=>achieved(h,values.get(h.id),d.id)).length})).filter(h=>h.days).sort((a,b)=>b.days-a.days):[]
 return {current,past,interval,best,top,wins}
}

import {toJalali,toGregorian,toISODate,jalaliMonthLength} from '@kashi-ui/persian'
import {move,complete} from './analytics.js'
import {asMinutes,reportDay} from './calendar.js'

export const emptyHabits={enabled:true,items:[]}
export const weekday=d=>(new Date(d+'T12:00').getDay()+1)%7
export const saturday=d=>move(d,-weekday(d))
export function month(d,offset=0){
 const {jy,jm}=toJalali(new Date(d+'T12:00'))
 const n=jm-1+offset,y=jy+Math.floor(n/12),m=(n%12+12)%12+1
 return [toISODate(toGregorian(y,m,1)),toISODate(toGregorian(y,m,jalaliMonthLength(y,m)))]
}
export function period(h,d){
 if(h.cycle==='month')return month(d)
 if(h.cycle==='week')return [saturday(d),move(saturday(d),6)]
 return [d,d]
}
export const scheduled=(h,d)=>d>=h.start&&(h.cycle!=='custom'||h.days.includes(weekday(d)))
export function dailyValues(items,logs,tasks,boundary){
 const data=new Map(),minutes={},pomos={},done={}
 const add=(map,d,n)=>map[d]=(map[d]||0)+n
 for(const h of items)data.set(h.id,{...h.entries})
 for(const r of logs){
   add(minutes,r.day,r.secs)
   if(complete(r))add(pomos,r.day,1)
   if(data.has(r.habitId)){
     const h=data.get(r.habitId)
     h[r.day]=(h[r.day]||0)+r.secs/60
   }
 }
 for(const t of tasks)if(t.status===3&&t.completedAt)add(done,reportDay(t.completedAt,boundary),1)
 for(const d in minutes)minutes[d]/=60
 for(const h of items){
   if(h.kind==='linked'){
     const original=items.find(a=>a.id===h.link&&!a.goal)
     const values={}
     if(original)for(const [d,n] of Object.entries(data.get(original.id))){
       if(scheduled(original,d)&&n+1e-8>=original.target)values[d]=1
     }
     data.set(h.id,values)
   }else if(['focus','pomos','tasks'].includes(h.kind))data.set(h.id,({focus:minutes,pomos, tasks:done})[h.kind])
 }
 return data
}
export const amount=(map,d)=>Math.floor(((map[d]||0)+1e-8)*100)/100
export const achieved=(h,map,d)=>scheduled(h,d)&&amount(map,d)>=h.target
export function progress(h,map,d){
 const [first,last]=period(h,d)
 let value=0
 if(h.goal||h.cycle==='week'){
   for(let day=first;day<=d;day=move(day,1)){
     if(h.goal)value+=map[day]||0
     else if(achieved(h,map,day))value++
   }
 }else value=amount(map,d)
 const target=h.goal||h.cycle!=='week'?h.target:h.quota
 value=Math.floor((value+1e-8)*100)/100
 return {first,last,value,target,hit:value>=target,percent:Math.floor(value*100/target)}
}
export function streak(h,map,today){
 let current=0,best=0,hits=0,trials=0
 for(let d=h.start;d<=today;){
   const {last,hit}=h.cycle==='daily'||h.cycle==='custom'?{last:d,hit:amount(map,d)>=h.target}:progress(h,map,minEnd(h,d,today))
   if(scheduled(h,d)){
     if(hit){current++;hits++;best=Math.max(best,current)}
     else if(last<today)current=0
     if(hit||last<today)trials++
   }
   d=move(last,1)
 }
 return {current,best,hits,trials}
}
function minEnd(h,d,today){
 const last=period(h,d)[1]
 return last<today?last:today
}
export function reminders(items,values,today,time,boundary){
 const clock=s=>(asMinutes(s)-asMinutes(boundary)+1440)%1440
 return items.filter(h=>!h.archived&&h.reminder&&h.notified!==today&&scheduled(h,today)&&clock(time)>=clock(h.reminder)
   &&!progress(h,values.get(h.id),today).hit&&(h.goal||!achieved(h,values.get(h.id),today)))
}


import {toJalali,toGregorian,toISODate} from '@kashi-ui/persian'
import {reportDay,dayAt,serial} from './calendar.js'
export const ranges=['۷ روز اخیر','۳۰ روز اخیر','امروز','این هفته','این ماه','امسال','دلخواه']
export const kinds=['عمومی','مستقیم روی پروژه','روی کار']
export const move=(d,n)=>dayAt(serial(d)+1440*n)
export const span=(a,b)=>1+(serial(b)-serial(a))/1440
export function interval(anchor,index,custom){
 const date=new Date(anchor+'T12:00')
 const {jy,jm}=toJalali(date)
 const starts=[move(anchor,-6),move(anchor,-29),anchor,move(anchor,-((date.getDay()+1)%7)),toISODate(toGregorian(jy,jm,1)),toISODate(toGregorian(jy,1,1))]
 const [from,to]=index===6?custom:[starts[index],anchor]
 const count=span(from,to)
 return {from,to,count,previous:move(from,-count),before:move(from,-1)}
}
export const total=rows=>rows.reduce((n,r)=>n+r.secs,0)
export const complete=r=>!r.watch&&!r.manual&&r.total>0&&r.secs>=r.total
export const hour=r=>r.sessionId?new Date(r.sessionId).getHours():null
export function groups(rows,key){
 const map=new Map()
 for(const row of rows){
   const id=key(row)
   if(!map.has(id))map.set(id,[])
   map.get(id).push(row)
 }
 return Array.from(map,([id,items])=>({id,items,secs:total(items)})).sort((a,b)=>b.secs-a.secs)
}
export function analyze(logs,tasks,window,type,project,boundary,goal){
 const {from,to,count,previous}=window
 const selected=p=>project===''||String(p)===project
 const rows=logs.filter(r=>r.day>=previous&&r.day<=to&&(!type||r.type===type-1)&&selected(r.project)).sort((a,b)=>b.day.localeCompare(a.day)||(b.sessionId||0)-(a.sessionId||0))
 const done=tasks.filter(t=>t.status===3&&t.completedAt&&selected(t.p)).map(t=>({...t,day:reportDay(t.completedAt,boundary)}))
 function summary(start){
   const end=move(start,count-1)
   const within=r=>r.day>=start&&r.day<=end
   const items=rows.filter(within),finished=done.filter(within)
   const days=new Map(groups(items,r=>r.day).map(g=>[g.id,g]))
   const daily=Array.from({length:count},(_,i)=>{
     const day=move(start,i)
     return days.get(day)||{id:day,secs:0,items:[]}
   })
   const step=Math.ceil(count/30),bars=[]
   for(let i=0;i<count;i+=step){
     const slice=daily.slice(i,i+step)
     bars.push({first:slice[0].id,last:slice.at(-1).id,secs:total(slice),items:slice.flatMap(d=>d.items)})
   }
   const secs=total(items)
   return {items,secs,finished,bars,daily,active:days.size,pomos:items.filter(complete).length,
     reached:daily.filter(d=>d.secs>=goal*60).length,progress:Math.floor(secs*100/(count*goal*60))}
 }
 const current=summary(from),past=summary(previous)
 const heat=new Map(groups(current.items.filter(r=>hour(r)!=null),r=>((new Date(r.day+'T12:00').getDay()+1)%7)*24+hour(r)).map(g=>[g.id,g]))
 return {current,past,heat}
}

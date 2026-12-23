import {toJalali,toGregorian,toISODate,jalaliMonthLength} from '@kashi-ui/persian'
const formatter=new Intl.DateTimeFormat('en-US-u-ca-persian',{day:'numeric'})
const monthDay=d=>Number(formatter.format(new Date(d+'T12:00:00')))
export function following(t,shift){
 const n=Math.min(365,Math.max(1,Math.trunc(t.every)||1))
 if(t.repeat==='interval')return shift(t.day,n)
 if(t.repeat==='after')return shift(toISODate(new Date()),n)
 if(t.repeat==='weekdays'){
   for(let i=1;i<=7;i++){
     const d=shift(t.day,i)
     if(t.weekdays?.includes(new Date(d+'T12:00').getDay()))return d
   }
 }
 if(t.repeat==='yearly'){
   const {jy,jm,jd}=toJalali(new Date(t.day+'T12:00'))
   return toISODate(toGregorian(jy+1,jm,Math.min(t.monthAnchor||jd,jalaliMonthLength(jy+1,jm))))
 }
 if(t.repeat==='daily')return shift(t.day,1)
 if(t.repeat==='weekly')return shift(t.day,7)
 if(t.repeat==='monthly'){
   const anchor=t.monthAnchor||monthDay(t.day)
   let d=shift(t.day,1)
   for(let n=0;n<32&&monthDay(d)!==1;n++)d=shift(d,1)
   for(let n=1;n<anchor&&monthDay(shift(d,1))!==1;n++)d=shift(d,1)
   return d
 }
}
export function branch(tasks,id){
 const ids=new Set([id])
 let before
 do{
   before=ids.size
   for(const t of tasks)if(t.parent&&ids.has(t.parent))ids.add(t.id)
 }while(ids.size>before)
 return ids
}
export function commit(tasks,input,mode,nextId,shift){
 const old=tasks.find(t=>t.id===input.id)
 const t={...input,id:input.id||nextId()}
 if(old?.day!==t.day||old?.repeat!==t.repeat)delete t.monthAnchor
 const finishing=t.status===3&&old?.status!==3
 const ids=branch(tasks,t.id)
 if(finishing&&!mode&&tasks.some(c=>ids.has(c.id)&&c.id!==t.id&&c.status!==3))return null
 const original=old?tasks.map(a=>a.id===t.id?t:a):[...tasks,t]
 const completed=new Set(finishing?[t.id]:[])
 const rows=original.map(a=>{
   if(a.id===t.id||!ids.has(a.id)||a.status===3)return a
   if(mode==='all'){
     completed.add(a.id)
     return {...a,prev:a.status,status:3}
   }
   if(mode==='detach'&&(a.parent===t.id||original.find(b=>b.id===a.parent)?.status===3))return {...a,parent:null}
   return a
 })
 const newRows=[]
 for(const item of rows){
   if(!completed.has(item.id)||!item.repeat||item.successor)continue
   const day=following(item,shift)
   if(!day||item.repeatUntil&&day>item.repeatUntil)continue
   const id=nextId()
   item.successor=id
   const parent=rows.find(p=>p.id===item.parent)
   const days=(Date.parse(day)-Date.parse(item.day))/86400000
   const next={...item,template:false,completedAt:null,snooze:0,waitingAlert:0,leadSent:{},history:[],starDay:null}
   for(const k of ['startDate','due'])if(item[k])next[k]=shift(item[k],days)
   if(item.slots)next.slots=item.slots.map(s=>({...s,day:shift(s.day,days),alerted:''}))
   newRows.push({...next,id,parent:parent?.status===3?null:item.parent,day,monthAnchor:item.monthAnchor||monthDay(item.day),status:0,prev:0,successor:null,alerted:'',checks:item.checks?.map(c=>({...c,done:false}))})
 }
 return [...rows,...newRows]
}

// Calendar coordinates are civil minutes. Do not mix them with elapsed timer seconds.
import {getIranHoliday} from '@kashi-ui/persian'
export const defaults={start:'09:00',end:'17:00',boundary:'00:00',days:[6,0,1,2,3],mode:'week',tab:0,holidays:true}
export const asMinutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5))
const pad=n=>String(n).padStart(2,'0')
export const at=m=>pad(Math.floor(m/60))+':'+pad(m%60)
export const serial=day=>Date.parse(day)/60000
export const dayAt=m=>new Date(m*60000).toISOString().slice(0,10)
export const fromStamp=m=>({day:dayAt(m),time:at(m-serial(dayAt(m)))})
export const stamp=b=>serial(b.day)+asMinutes(b.time)
export const localMinute=(now=new Date())=>Date.UTC(now.getFullYear(),now.getMonth(),now.getDate(),now.getHours(),now.getMinutes())/60000
export const reportDay=(ms,boundary)=>dayAt(localMinute(new Date(ms))-asMinutes(boundary))
export const dueEnd=t=>t?.due?serial(t.due)+(t.dueTime?asMinutes(t.dueTime):1440):Infinity
export const slots=t=>[t,...t.slots||[]]
export const onDay=(t,d)=>t.due===d||!t.inbox&&slots(t).some(s=>s.day===d||(s.time&&s.mins&&s.day<d&&stamp(s)+s.mins>serial(d)))
export const pastPlans=(t,d)=>slots(t).every(s=>s.day<d)&&!onDay(t,d)
const readyLeads=(t,now)=>(t.remind&&t.time?t.extraLeads||[]:[]).filter(n=>n!==t.lead&&t.leadSent?.[n]!==t.day+t.time&&new Date(t.day+'T'+t.time).getTime()-n*60000<=now)
export const upcoming=(tasks,now)=>tasks.filter(t=>t.status!==3&&!t.inbox&&(t.snooze>0&&t.snooze<=now||slots(t).some(s=>alertDue(s,now))||readyLeads(t,now).length))
const alertDue=(s,now)=>s.remind&&s.time&&s.alerted!==s.day+s.time&&new Date(s.day+'T'+s.time).getTime()-(s.lead||0)*60000<=now
export function alerted(t,now){
 const mark=s=>alertDue(s,now)?{...s,alerted:s.day+s.time}:s
 const next={...mark(t),waitingAlert:now,snooze:t.snooze>now?t.snooze:0}
 if(t.slots)next.slots=t.slots.map(mark)
 for(const n of readyLeads(t,now))next.leadSent={...next.leadSent,[n]:t.day+t.time}
 return next
}
export function blocks(tasks,reservations,includeDone=false){
 return [...tasks.filter(t=>includeDone||t.status!==3).flatMap(task=>slots(task).map((s,i)=>({
    key:'t'+task.id+'-'+i,task,index:i,title:task.title,day:s.day,time:s.time,mins:s.mins,locked:s.locked,remind:s.remind,lead:s.lead
 }))),...reservations.map(s=>({...s,key:'r'+s.id}))].filter(b=>b.time&&b.mins>0)
}
export function fragments(list,d){
 const from=serial(d)
 return list.flatMap(b=>{
   const begin=stamp(b)-from,end=begin+b.mins
   return begin<1440&&end>0?[{b,begin:Math.max(0,begin),end:Math.min(1440,end),continued:begin<0,continues:end>1440}]:[]
 }).sort((a,b)=>a.begin-b.begin)
}
export function conflicts(list,b){
 if(!b.time||!b.mins||b.free)return []
 const start=stamp(b)
 return list.flatMap(a=>{
   if(a.key===b.key||a.free)return []
   const n=Math.min(start+b.mins,stamp(a)+a.mins)-Math.max(start,stamp(a))
   return n>0?[{title:a.title,mins:n}]:[]
 })
}
export function workingDay(d,config){
 const date=new Date(d+'T12:00')
 return config.days.includes(date.getDay())&&!config.off?.includes(d)&&!(config.holidays&&getIranHoliday(date,{friday:false}))
}
export function gaps(list,d,config){
 if(!workingDay(d,config))return []
 const result=[],stop=asMinutes(config.end)
 let cursor=asMinutes(config.start)
 for(const {begin,end,b} of fragments(list,d)){
   if(b.free||end<=cursor)continue
   if(begin>=stop)break
   if(begin>cursor)result.push([cursor,begin])
   cursor=Math.max(cursor,end)
 }
 if(cursor<stop)result.push([cursor,stop])
 return result
}
export function suggest(list,b,config,now=localMinute()){
 const earliest=Math.max(now,serial(b.day),b.task?.startDate?serial(b.task.startDate):0)
 const busy=list.filter(a=>a.key!==b.key)
 for(let n=0;n<31;n++){
   const d=dayAt(earliest+n*1440)
   if(serial(d)>=dueEnd(b.task))break
   for(const [lo,hi] of gaps(busy,d,config)){
     const start=Math.max(serial(d)+lo,Math.ceil(earliest/15)*15)
     if(start+b.mins<=Math.min(serial(d)+hi,dueEnd(b.task)))return fromStamp(start)
   }
 }
}
export function patchSlot(t,b,remove=false){
 const extra=[...t.slots||[]]
 const s={day:b.day,time:b.time,mins:b.mins,locked:!!b.locked,remind:!!b.remind,lead:b.lead||0}
 const old=b.index>=0?slots(t)[b.index]:null
 if(old?.locked&&s.locked&&(remove||s.day!==old.day||s.time!==old.time||s.mins!==old.mins))throw Error('locked')
 if(old?.time===s.time&&old.day===s.day&&old.remind===s.remind&&(old.lead||0)===s.lead)s.alerted=old.alerted
 else s.alerted=''
 if(b.index===0)return {...t,...(remove?{time:'',mins:0,remind:false,locked:false,alerted:''}:s),monthAnchor:t.day===s.day?t.monthAnchor:undefined}
 if(b.index>0)extra.splice(b.index-1,1,...remove?[]:[s])
 else if(!remove)extra.push(s)
 return {...t,slots:extra}
}
const validDay=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(serial(v))&&dayAt(serial(v))===v
const validTime=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)
const validBlock=s=>validDay(s.day)&&validTime(s.time)&&Number.isInteger(s.mins)&&s.mins>=1&&s.mins<=1440
export function validCalendar(data){
 const c=data.calendar
 return c&&validTime(c.boundary)&&validTime(c.start)&&validTime(c.end)&&c.start<c.end&&
 Array.isArray(c.days)&&c.days.every(n=>Number.isInteger(n)&&n>=0&&n<=6)&&(!c.off||c.off.every(validDay))&&
 ['week','day'].includes(c.mode)&&[0,1,2].includes(c.tab)&&
 Array.isArray(data.reservations)&&data.reservations.every(s=>validBlock(s)&&typeof s.title==='string'&&Number.isSafeInteger(s.id))&&
 data.tasks.every(t=>(!t.slots||t.slots.every(validBlock))&&(!t.startDate||validDay(t.startDate))&&(!t.due||validDay(t.due))&&(!t.dueTime||validTime(t.dueTime)))
}

export function reminderQueue(tasks){
 const queue=[]
 for(const t of tasks){
   if(t.inbox||t.status===3)continue
   const add=at=>{if(Number.isFinite(at)&&at>0)queue.push({at,title:t.title})}
   add(t.snooze)
   for(const s of slots(t))if(s.remind&&s.time&&s.alerted!==s.day+s.time)
     add(new Date(s.day+'T'+s.time).getTime()-(s.lead||0)*60000)
   for(const n of readyLeads(t,Infinity))add(new Date(t.day+'T'+t.time).getTime()-n*60000)
 }
 return queue.sort((a,b)=>a.at-b.at)
}

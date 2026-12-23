import {onDay,localMinute,dueEnd,serial} from './calendar.js'
export const norm=s=>String(s??'').toLowerCase().replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)%16).replaceAll('ي','ی').replaceAll('ك','ک').replace(/[\s‌ـ#]/g,'')
export const unique=names=>[...new Map(names.filter(norm).map(n=>[norm(n),n])).values()]
export const tags=s=>unique(String(s||'').split(/[،,;؛\n]+/).map(x=>x.trim().replace(/^#/,'').trim()))
export function catalog(items,rows){
 const map=new Map(items.map(item=>[norm(item.name),{...item,count:0}]))
 for(const row of rows)for(const name of tags(row.tag)){
   const k=norm(name)
   if(!map.has(k))map.set(k,{name,color:'#5856d6',group:'',count:0})
   map.get(k).count++
 }
 return [...map.values()].sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)||a.name.localeCompare(b.name,'fa'))
}
export const emptyFilter={q:'',project:'',priority:'',status:'open',date:'',condition:'',tags:[],match:'any',order:'date',limit:'',mode:0}
export function matches(t,q,projects){
 if(!q.trim())return true
 const hay=[t.title,t.tag,t.note,t.attachment,t.filePath,projects[t.p],...t.checks?.map(c=>c.title)||[]].map(norm)
 return q.trim().split(/\s+/).every(word=>word.startsWith('#')?tags(t.tag).some(tag=>norm(tag).includes(norm(word))):hay.some(v=>v.includes(norm(word))))
}
export function filterRows(tasks,f,{projects,today,shift,graph}){
 const now=localMinute(),days=Array.from({length:7},(_,i)=>shift(today,i+1))
 const order={date:(a,b)=>(a.inbox?'9999':a.day).localeCompare(b.inbox?'9999':b.day)||(a.time||'99').localeCompare(b.time||'99'),
 priority:(a,b)=>(a.pr||4)-(b.pr||4),title:(a,b)=>a.title.localeCompare(b.title,'fa'),due:(a,b)=>dueEnd(a)-dueEnd(b),estimate:(a,b)=>(a.estimate||Infinity)-(b.estimate||Infinity)}
 return tasks.filter(t=>{
   if(f.q&&!matches(t,f.q,projects))return false
   if(f.project!==''&&+f.project!==t.p||f.priority!==''&&+f.priority!==t.pr)return false
   if(f.status==='open'?t.status===3:f.status!==''&&+f.status!==t.status)return false
   if(f.date==='today'&&!onDay(t,today)||f.date==='week'&&!days.some(d=>onDay(t,d))||f.date==='late'&&!(t.status!==3&&dueEnd(t)<=now)||f.date==='inbox'&&!t.inbox)return false
   if(f.limit&&(!t.estimate||t.estimate>+f.limit))return false
   if(f.condition==='blocked'&&!graph.blockers(t).length||f.condition==='ready'&&!ready(t,graph,today))return false
   const set=tags(t.tag).map(norm)
   if(f.match==='none')return !set.length
   if(!f.tags.length)return true
   const has=n=>set.includes(norm(n))
   return f.match==='all'?f.tags.every(has):f.match==='except'?!f.tags.some(has):f.tags.some(has)
 }).sort(order[f.order])
}
const ready=(t,g,d)=>t.status<2&&!g.blockers(t).length&&(!t.startDate||t.startDate<=d)&&!t.milestone
export function recommend(rows,graph,today,time,energy){
 const candidates=[]
 for(const t of rows){
   if(!ready(t,graph,today)||time&&t.estimate>+time||energy&&t.energy&&t.energy>+energy)continue
   let score=0
   const why=[]
   function add(points,reason){score+=points;why.push(reason)}
   if(t.starDay===today)add(10,'مهم امروز')
   if(dueEnd(t)<=serial(today)+1440)add(9,'موعد امروز یا گذشته')
   if(t.quadrant===1)add(7,'مهم و فوری')
   if(t.pr)add(8-2*t.pr,['','اولویت فوری','اولویت بالا','اولویت متوسط'][t.pr])
   if(t.status===1)add(4,'در حال انجام')
   if(onDay(t,today))add(4,'برنامهٔ امروز')
   if(time&&t.estimate)add(4,'متناسب با وقت')
   if(energy&&t.energy)add(3,'متناسب با انرژی')
   if(!t.inbox&&t.day>today)score-=6
   candidates.push({t,score,why})
 }
 return candidates.sort((a,b)=>b.score-a.score||dueEnd(a.t)-dueEnd(b.t))[0]
}

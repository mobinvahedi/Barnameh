import {toISODate,toGregorian,isValidJalaliDate} from '@kashi-ui/persian'
const digits=s=>s.replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)%16)
export function parseQuick(raw,today,shift){
 const parts=[]
 const normalized=digits(raw).replaceAll('ي','ی').replaceAll('ك','ک')
 function match(re,name,parse){
   for(const m of normalized.matchAll(re)){
     const value=parse(m)
     if(value==null)continue
     parts.push({name,value,begin:m.index,end:m.index+m[0].length})
     if(name!=='tag')break
   }
 }
 match(/(?<!\S)(امروز|پس[‌ ]?فردا|فردا|شنبه|یک[‌ ]?شنبه|دو[‌ ]?شنبه|سه[‌ ]?شنبه|چهار[‌ ]?شنبه|پنج[‌ ]?شنبه|جمعه|1[34]\d{2}\/\d{1,2}\/\d{1,2})(?=\s|$)/gu,'day',m=>{
   if(/[ِٔۀ]\s+$/.test(raw.slice(0,m.index)))return null
   const token=m[1].replace(/[‌ ]/g,'')
   if(token.includes('/')){
     const a=token.split('/').map(Number)
     return isValidJalaliDate(...a)?toISODate(toGregorian(...a)):null
   }
   const offset=['امروز','فردا','پسفردا'].indexOf(token)
   if(offset>=0)return shift(today,offset)
   const weekday=['یکشنبه','دوشنبه','سهشنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'].indexOf(token)
   return shift(today,(weekday-new Date(today+'T12:00').getDay()+7)%7)
 })
 match(/(?<!\S)(?:ساعت\s+([01]?\d|2[0-3])(?::([0-5]\d))?|([01]?\d|2[0-3]):([0-5]\d))(?=\s|$)/gu,'time',
   m=>(m[1]||m[3]).padStart(2,'0')+':'+(m[2]||m[4]||'00'))
 match(/(?<!\S)#[\p{L}\p{N}_‌-]+(?=\s|$)/gu,'tag',m=>raw.slice(m.index+1,m.index+m[0].length))
 return parts
}
export function capture(raw,parts){
 let title=raw
 const tags=[],out={}
 for(const p of [...parts].sort((a,b)=>b.begin-a.begin)){
   title=title.slice(0,p.begin)+title.slice(p.end)
   if(p.name==='tag')tags.unshift(p.value)
   else out[p.name]=p.value
 }
 title=title.trim().replace(/\s{2,}/g,' ')
 return title?{title,...out,tag:[...new Set(tags)].join('، ')}:{title:raw.trim()}
}
export function record(previous,next,action){
 const now=Date.now()
 const finished=next.status===3
 return {...next,completedAt:finished?previous?.completedAt||now:null,
    ...(finished?{snooze:0,waitingAlert:0}:{}),
    history:[{time:now,action},...previous?.history||[]]}
}
export function schedule(t,day){
 return {...t,inbox:false,day,alerted:t.day===day?t.alerted:'',monthAnchor:t.day===day?t.monthAnchor:undefined}
}

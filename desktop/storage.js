import {validCalendar,defaults} from '../catalog/calendar.js'
const host=DESKTOP?window.chrome?.webview:null
export const send=message=>{host?.postMessage(message);if(message.startsWith("alert:"))window.dispatchEvent(new CustomEvent("planner-notice",{detail:message.slice(6)}))}
let restoring=false
const desk=(type,value)=>window.dispatchEvent(new CustomEvent('planner-'+type,{detail:value}))
export function restore(){if(sending||pending||failed||quitting)return desk('preview',null);restoring=true;send('desk:apply')}
let sent=null,pending=null,sending=false,failed=false,quitting=false,backup=false,last=''
let status=()=>{},pulse=()=>{},onBackup=()=>{}
function flush(){
 if(sending)return
 if(failed){status('failed');if(quitting){quitting=false;send('blocked')}return}
 if(pending!==null){
   sending=true
   status('saving')
   sent=pending
   send('save:'+sent)
   return
 }
 status('saved')
 if(backup){backup=false;send('backup')}
 if(quitting)send('flushed')
}
export function queue(data){
 if(restoring)return
 const next=JSON.stringify(data)
 if(next===last)return
 last=next
 pending=next
 flush()
}
export function retry(){failed=false;flush()}
export function requestBackup(){backup=true;retry()}
export function bind(setStatus,onPulse,report){
 status=setStatus;pulse=onPulse;onBackup=report
}
export function load(render){
 if(!host)throw Error('Windows host unavailable')
 host.addEventListener('message',({data:m})=>{
   const preview=m.startsWith('preview-copy:'),restored=m.startsWith('restored:')
   if(m.startsWith('desk:'))return desk('desk',JSON.parse(m.slice(5)))
   if(m.startsWith('action:'))return desk('action',m.slice(7))
   if(m==='restore-error'){restoring=false;desk('preview',null);return}
   if(m.startsWith('data:')||preview||restored){
     let data
     try {
       const raw=m.slice(m.indexOf(":")+1);if((preview||restored)&&raw==="null")throw Error()
       data=JSON.parse(raw)
       if(data===null)data={version:10,notices:[],habits:{enabled:true,items:[]},org:{tags:[],views:[]},calendar:defaults,reservations:[],projectInfo:{},trash:[],tasks:[],logs:[],projects:['شخصی'],prefs:[0,2,0],minutes:25,timer:null,folders:[''],gregorian:false}
       if(![1,2,3,4,5,6,7,8,9,10,11,12].includes(data.version)|| (data.version>=2&&!Array.isArray(data.trash)) || !Array.isArray(data.tasks)|| !Array.isArray(data.logs)||
          !Array.isArray(data.projects)||!data.projects.length||!data.projects.every(p=>typeof p==='string')||
          !Array.isArray(data.folders)||data.folders.length!==data.projects.length||
          !Array.isArray(data.prefs)||data.prefs.length!==3||!data.prefs.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=[2,2,7][i])||
          !data.tasks.every(t=>typeof t.title==='string'&&data.projects[t.p]&&Number.isFinite(Date.parse(t.day))&&typeof t.time==='string')||
          !data.logs.every(t=>typeof t.title==='string'&&Number.isFinite(t.secs)&&Number.isFinite(Date.parse(t.day)))||
          !Number.isInteger(data.minutes)||data.minutes<1||data.minutes>180||
          (data.timer && !Number.isFinite(data.timer.total)))throw Error()
       if(data.version>=3&&(!data.projectInfo||typeof data.projectInfo!=='object'||
          Object.values(data.projectInfo).some(p=>!p||!Array.isArray(p.sections??[])||!Array.isArray(p.entries??[])||
          (p.grouping&&!['status','pr','section'].includes(p.grouping)))))throw Error()
       if(data.version>=9&&(typeof data.habits?.enabled!=='boolean'||!Array.isArray(data.habits.items)||!data.habits.items.every(h=>h&&Number.isSafeInteger(h.id)&&typeof h.title==='string'&&Number.isFinite(Date.parse(h.start))&&Array.isArray(h.days)&&h.entries&&h.target>0)))throw Error()
       if(data.version>=7&&(!Array.isArray(data.org?.tags)||!Array.isArray(data.org?.views)||data.org.views.some(v=>!Array.isArray(v.filter?.tags))))throw Error()
       if(data.version>=5&&!validCalendar(data))throw Error()
       if(data.version>=4&&data.tasks.some(t=>(t.needs!=null&&(!Array.isArray(t.needs)||!t.needs.every(Number.isSafeInteger)))||
         (t.planDays!=null&&(!Number.isInteger(t.planDays)||t.planDays<1||t.planDays>3650))))throw Error()
       if(data.version>=11&&data.app!=="Barnameh")throw Error()
       if(data.version>=12&&data.trash.some(b=>!b||!Array.isArray(b.items)||typeof b.title!=="string"||(b.kind==="habit"&&!b.habits?.length)||(b.kind&&!["project","habit"].includes(b.kind))))throw Error()
       if(data.version>=10&&(!Array.isArray(data.notices)||data.notices.some(n=>typeof n.text!=='string'||!Number.isFinite(n.time))))throw Error()
       if(preview){desk('preview',{tasks:data.tasks.length,logs:data.logs.length,habits:data.habits?.items.length||0});return}
       if(restored){restoring=false;data.timer=null;last=''}
       else last=JSON.stringify(data)
     }catch{if(preview){send('desk:cancel');desk('preview',null)}else send('invalid');return}
     if(!restored)send('ready')
     render(data)
   }else if(m==='saved'){sending=false;if(pending===null||pending===sent)pending=null;flush()}
   else if(m==='failed'){sending=false;failed=true;flush()}
   else if(m==='quit'){quitting=true;retry()}
   else if(m==='pulse')pulse()
   else if(m.startsWith('mini-control:'))window.dispatchEvent(new CustomEvent('mini-control',{detail:m.slice(13)}))
   else if(m.startsWith('file:'))window.dispatchEvent(new CustomEvent('planner-file',{detail:m.slice(5)}))
   else if(m==='ring')window.dispatchEvent(new Event('planner-ring'))
   else if(m.startsWith('backup-'))onBackup(m==='backup-ok')
 })
 send('load')
}

import {reminderQueue} from './calendar.js'
import {Batch} from './Review.jsx'
import {DesktopPrefs,Capture,useDesktop} from './Desktop.jsx'
import {Habits} from './Habits.jsx'
import {emptyHabits,dailyValues,reminders} from './habits.js'
import {Analytics as AnalyticsView} from './Analytics.jsx'
import {settings,restName} from './cycles.js'
import {Profiles,FocusJournal} from './FocusStudio.jsx'
import React,{useEffect,useRef,useState as state} from 'react'
import {createRoot} from 'react-dom/client'
import {Button,Calendar,Scheduler,Checkbox,SegmentedControl} from '@kashi-ui/react'
import names from './icons.json'
import * as storage from '../desktop/storage.js'
import {useFocus,Dial,preview,digits} from './Focus.jsx'
import {Sections,Finance} from './Projects.jsx'
import {Timeline,ProjectSummary,PlanningFields} from './Timeline.jsx'
import {recycle,recover,purge} from './recycle.js'
import {makeGraph,moveDates} from './planning.js'
import {branch,commit} from './tasks.js'
import {Dates,CalendarDesk} from './CalendarDesk.jsx'
import {defaults,localMinute,reportDay,upcoming,alerted,onDay,slots,blocks,dueEnd,pastPlans} from './calendar.js'
import {Hub,SmartQuick,AlertCenter,RepeatFields,MoreAlerts} from './TaskHub.jsx'
import {record} from './capture.js'
import {Organizer,Badges,Extras} from './Organizer.jsx'
import {catalog,norm,tags,unique,emptyFilter,matches} from './organize.js'
const Analytics=React.memo(AnalyticsView)
const icons=ICON_DATA
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])

const pad=n=>String(n).padStart(2,'0')
function key(d=new Date()){return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')}
function date(s){return new Date(s+'T12:00:00')}
const shift=(day,n)=>{let d=date(day);d.setDate(d.getDate()+n);return key(d)}
const fmt=(s,options={weekday:'long',day:'numeric',month:'long'})=>date(s).toLocaleDateString('fa-IR',options)
const withGregorian=(d,enabled)=> <>{fmt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}{enabled&&<> · <bdi dir="ltr">{d}</bdi></>}</>
const dayName=s=>fmt(s,{weekday:'long'}).replace('سهشنبه','سه‌شنبه')
const week=s=>Array.from({length:7},(_,i)=>shift(s,i-(date(s).getDay()+1)%7))
const duration=n=>n>=60?fa(Math.floor(n/60))+' ساعت'+(n%60?' و '+fa(n%60)+' دقیقه':''):fa(n)+' دقیقه'
const samplesProjects=['شخصی','فروشگاه آبان','استودیو موج','یادگیری']
const colors=['#d58432','#6e6ae6','#129c89','#4088ce']
const priority=['بدون اولویت','فوری','بالا','متوسط']
const statuses=['برای انجام','در حال انجام','در انتظار','انجام‌شده']
const pages=[['calendar-today','امروز'],['folder','پروژه‌ها'],['calendar','تقویم شمسی'],['timer','تمرکز'],['chart-column','گزارش‌ها'],['palette','رنگ و تایپوگرافی'],['layers','اجزای پایه'],['grid','شناسنامهٔ آیکن‌ها']]
if(DESKTOP)pages.splice(5,3,['list-checks','در حال انجام من'],['trash','سطل زباله'])
if(DESKTOP)pages.push(['inbox','کارها'],['filter','سازمان‌دهی'],['flame','عادت‌ها و اهداف'])
const accents=[['نیلی','#5856d6','#a29fff'],['آبی','#2067c5','#83b8ff'],['بنفش','#8042c7','#c59bff'],['سبز','#11754c','#71db9c'],['سبزآبی','#047770','#62d5ca'],['صورتی','#c43369','#ff98be'],['نارنجی','#ae480d','#ffa16e'],['آبی نفتی','#27617d','#83cada']]
let today=key()
const seed=[
 ['بازبینی مسیر خرید در موبایل',1,'09:30',1,1,'طراحی',0],
 ['آماده‌سازی نسخهٔ جدید افزونه',1,'11:00',2,0,'توسعه',0],
 ['جلسهٔ بررسی طرح صفحهٔ اصلی',2,'14:30',0,2,'جلسه',0],
 ['مرور یادداشت‌های دورهٔ React',3,'17:00',3,0,'آموزش',0],
 ['برنامه‌ریزی آخر هفته',0,'',0,0,'',0],
 ['پاسخ به پیام‌های مشتریان',2,'08:30',0,3,'',0],
 ['تحویل طرح اولیه به مشتری',2,'16:00',1,0,'طراحی',1],
 ['تست نهایی درگاه پرداخت',1,'10:00',2,0,'آزمون',2],
 ['ارسال گزارش عملکرد',1,'',2,0,'گزارش',-1],
 ['مطالعهٔ فصل جدید',3,'18:00',0,3,'',-1],
 ['مرور برنامهٔ هفتگی',0,'10:00',0,0,'',3]
].map(([title,p,time,pr,status,tag,off],i)=>({id:i+1,title,p,time,pr,status,tag,day:shift(today,off),note:'',mins:[60,90,60,45,0,30,60,90,0,30,60][i],prev:0}))
const clean=()=>({id:0,title:'',day:today,p:0,time:'',pr:0,status:0,note:'',tag:'',mins:0,prev:0})
const samples=[50,85,40,120,75,105,50,45,95,0,85,120,25,60,30,50,75,100,120,30,40,0,25,65,90,75,50,70,0,65]
const sessions=samples.flatMap((m,i)=>[0,1,2].map((type,j)=>({day:shift(today,-i),secs:Math.floor(m*[12,18,30][j]),type,project:j,title:['تمرکز عمومی','فروشگاه آبان','طراحی صفحهٔ اصلی'][j]}))).filter(r=>r.secs)
function I({n,s=20}){return <span aria-hidden="true" className="ico" style={{width:s,height:s}} dangerouslySetInnerHTML={{__html:icons[n]}}/>}
function Btn({n,txt,fn,cls='',size=19,disabled=false}){return <button type="button" className={'iconbtn '+cls} title={txt} aria-label={txt} onClick={fn} disabled={disabled}><I n={n} s={size}/></button>}
function Seg({opts,value,change,label}){return <SegmentedControl aria-label={label} size="sm" options={opts.map((label,i)=>({label,value:String(i)}))} value={String(value)} onChange={v=>change(+v)}/>}
function Dialog({close,title,children,drawer=false}){const ref=useRef()
 useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} aria-label={title} className={drawer?'drawer':''} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><section><header><h2>{title}</h2><Btn n="close" txt="بستن" fn={close}/></header>{children}</section></dialog>}
function Title({text,subtitle,children}){return <header className="title"><div><h1>{text}</h1><p>{subtitle}</p></div><div className="tools">{children}</div></header>}
function Box({title,extra,children,cls=''}){return <section className={'box '+cls}><header><h3>{title}</h3>{extra}</header>{children}</section>}
function SegmentDate({day,change}){return <div className="week"><Btn n="chevron-right" txt="هفتهٔ قبل" fn={()=>change(shift(day,-7))}/>{week(day).map(d=><button key={d} title={fmt(d)} aria-pressed={day===d} onClick={()=>change(d)} className={d===today?'now':''}><span>{dayName(d)}</span><b>{fmt(d,{day:'numeric'})}</b></button>)}<Btn n="chevron-left" txt="هفتهٔ بعد" fn={()=>change(shift(day,7))}/></div>}
function App({data}){
 const [offlineAlerts,schedule]=state(!!data?.offlineAlerts)
 const {desk,notices,history}=useDesktop(data?.notices)
 const [trash,setTrash]=state(data?.trash??[])
 const sequence=useRef(0)
 const nextId=()=>{sequence.current=Math.max(Date.now(),sequence.current+1);return sequence.current}
 const [projects,setProjects]=state(data?.projects??samplesProjects)
 const [folders,setFolders]=state(data?.folders??[])
 const [projectInfo,setInfo]=state(data?.projectInfo??{})
 const [panel,setPanel]=state(null)
 const [stored,setStored]=state('saved'),[backupNote,setBackupNote]=state('')
 const [calendarDay,rollDay]=state(today)
 const [gregorian,setGregorian]=state(data?.gregorian??false)


 const [calendar,setCalendar]=state(data?.calendar??defaults)
 const [reservations,setReservations]=state(data?.reservations??[])
 const [minute,setMinute]=state(localMinute)
 const helpers=React.useMemo(()=>({Title,Box,Seg,I,Btn,Dialog,week,shift,today,fa,fmt,date,key,duration,nextId,withGregorian,colors,clean}),[calendarDay])
 const [org,setOrg]=state(data?.org??{tags:[],views:[]})
 const [f,setF]=state(emptyFilter)
 const [hubTab,chooseTab]=state(0)
 const [calView,setCalView]=state(0)
 const [page,go]=state(0),[day,setDay]=state(today),[tasks,setTasks]=state(data?.tasks??seed),[modal,open]=state(null),[notice,notify]=state(null),[project,setProject]=state(-1),[board,setBoard]=state(1),[filter,setFilter]=state(0),[showDone,doneOpen]=state(false),[search,query]=state(''),[nav,toggleNav]=state(false)
 const [prefs,setPrefs]=state(()=>{if(DESKTOP)return data.prefs;try{return JSON.parse(localStorage.getItem('planner.design.1'))||[0,2,0]}catch{return [0,2,0]}})
 const info=projectInfo[project]||{},sections=info.sections||[]
 const financial=!!info.financial&&project>=0
 const items=React.useMemo(()=>catalog(org.tags,tasks),[org,tasks])
 function modify(a,action,target){
   const {original,count,...item}=a
   const dest=action==='save'?item.name.trim():action==='merge'?target:''
   const same=n=>original&&norm(n)===norm(original)
   const remap=names=>unique(names.map(n=>same(n)?dest:n))
   const rewrite=t=>tags(t.tag).some(same)?{...t,tag:remap(tags(t.tag)).join('، ')}:t
   const labels=org.tags.filter(x=>!same(x.name))
   if(action==='save')labels.push({...item,name:dest})
   const refresh=old=>({...old,tags:remap(old.tags)})
   setOrg({tags:labels,views:org.views.map(v=>({...v,filter:refresh(v.filter)}))})
   setTasks(tasks.map(rewrite));setTrash(trash.map(batch=>({...batch,items:batch.items.map(rewrite)})));setF(refresh(f))
   say(action==='merge'?'برچسب‌ها ادغام شدند':action==='delete'?'برچسب حذف شد':'برچسب ذخیره شد',()=>{setOrg(org);setTasks(tasks);setTrash(trash);setF(f)})
 }
 const graph=React.useMemo(()=>makeGraph(tasks),[tasks])
 const canPlan=DESKTOP&&project>=0&&info.timeline!==false
 const timeline=canPlan&&panel==='گانت',ledger=financial&&panel==='امور مالی'
 const views=['فهرست','برد',...(canPlan?['گانت']:[]),...(financial?['امور مالی']:[])]
 function statusNote(t){
   const unmet=graph.blockers(t)
   return <>{t.milestone&&<span className="taskMarker" title="نقطهٔ عطف"><I n="flag" s={14}/>نقطهٔ عطف</span>}
    {t.status!==3&&unmet.length>0&&<span className="taskWait" title={unmet.map(c=>c.title).join('، ')}><I n="link" s={14}/>در انتظار {fa(unmet.length)} پیش‌نیاز</span>}</>
 }
 function configure(p,changes){
   setInfo(previous=>({...previous,[p]:{...previous[p],...changes}}))
 }
 function chooseProject(index){setProject(index);setPanel(null)}
 const grouping=project<0?'status':info.grouping??'status'
 const groups=grouping==='section'?[...sections,{id:0,name:'بدون بخش'}]:(grouping==='pr'?priority:statuses).map((name,id)=>({name,id}))
 const groupOf=t=>grouping==='section'?(sections.some(s=>s.id===t.section)?t.section:0):t[grouping]
 function drop(t,id){
   if(groupOf(t)===id)return
   if(grouping==='status')move(t,id)
   else applyTask({...t,[grouping]:id},grouping==='section'?'بخش کار تغییر کرد':'اولویت تغییر کرد')
 }
 const [osDark,setDark]=state(matchMedia('(prefers-color-scheme: dark)').matches)
 const [theme,density,accent]=prefs, dark=theme===1||(theme===2&&osDark)
 function pref(i,v){const next=[...prefs];next[i]=v;setPrefs(next);if(DESKTOP)return;try{localStorage.setItem('planner.design.1',JSON.stringify(next))}catch{}}
 useEffect(()=>{const m=matchMedia('(prefers-color-scheme: dark)'),f=()=>setDark(m.matches);m.addEventListener('change',f);return ()=>m.removeEventListener('change',f)},[])
 const root=document.documentElement;root.dataset.theme=dark?'dark':'light';root.dataset.density=density;root.style.setProperty('--ac',accents[accent][dark?2:1]);root.style.setProperty('--solid',accents[accent][1])
 useEffect(()=>{if(DESKTOP)storage.send('desk:theme:'+(dark?'1':'0')+accents[accent][1])},[dark,accent])
 const [logs,addLog]=state(data?.logs??sessions),[minutes,length]=state(data?.minutes??25),[target,setTarget]=state('all'),[range,period]=state(0),[type,filterType]=state(0)
 const [book,updateBook]=state(data?.habits??emptyHabits)
 const [opts,setOpts]=state(()=>({...settings,...data?.focusPrefs})),[watch,setWatch]=state(false)
 useEffect(()=>{
   function handler(e){if(e.detail==='open'&&!document.querySelector('dialog[open]'))jump(3)}
   window.addEventListener('mini-control',handler)
   return ()=>window.removeEventListener('mini-control',handler)
 },[modal])
 const {timer,clock,startTimer,discard,finish,pause,settle,extra,remaining,floating,float,continuePhase}=useFocus({opts,configure:setOpts,key,watch,initial:data?.timer??null,minutes,addLog,say})
 const close=()=>open(null)
 React.useLayoutEffect(()=>{
   if(!DESKTOP)return
   storage.bind(setStored,()=>{
     const now=Date.now(),next=key()
     if(next!==today){const old=today;today=next;rollDay(next);setDay(d=>d===old?next:d)}
     setMinute(localMinute())
     const due=upcoming(tasks,now)
     if(!due.length)return
     storage.send('alert:'+due.map(t=>t.title).join('، '))
     say('یادآوری · '+due[0].title)
     setTasks(list=>list.map(t=>due.includes(t)?alerted(t,now):t))
   },ok=>setBackupNote(ok?'نسخهٔ پشتیبان در پوشهٔ Backups ذخیره شد.':'ذخیرهٔ پشتیبان انجام نشد.'))
   storage.queue({version:12,app:'Barnameh',offlineAlerts,reminders:offlineAlerts?reminderQueue(tasks):[],notices,habits:book,focusPrefs:opts,org,calendar,reservations,projectInfo,trash,tasks,logs,projects,prefs,minutes,timer,folders,gregorian})
 },[offlineAlerts,notices,book,opts,org,calendar,reservations,projectInfo,trash,tasks,logs,projects,prefs,minutes,timer,folders,gregorian])
 const overdue=tasks.filter(t=>!t.inbox&&t.status!==3&&dueEnd(t)<=minute&&!onDay(t,calendarDay)).sort((a,b)=>dueEnd(a)-dueEnd(b))
 const replan=tasks.filter(t=>t.status!==3&&!t.inbox&&pastPlans(t,calendarDay)&&dueEnd(t)>minute)
 const recentId=timer?.taskId??logs.find(r=>r.taskId&&graph.index.get(r.taskId)?.status!==3)?.taskId
 const activeMine=tasks.filter(t=>t.status===1).sort((a,b)=>Number(b.id===recentId)-Number(a.id===recentId)||a.day.localeCompare(b.day))
 const waitingMine=tasks.filter(t=>t.status===2)
 const stalled=tasks.filter(t=>t.status===0&&graph.blockers(t).length)
 const inFolder=React.useMemo(()=>{
   const grouped=new Map()
   projects.forEach((name,i)=>{const f=folders[i]||'';if(!grouped.has(f))grouped.set(f,[]);grouped.get(f).push({name,i})})
   return [...grouped].map(([f,list])=>[f,list.sort((a,b)=>Number(!!projectInfo[b.i]?.pinned)-Number(!!projectInfo[a.i]?.pinned))])
 },[projects,folders,projectInfo])
 function say(msg,undo){notify({msg,undo})}
 useEffect(()=>{if(notice){const id=setTimeout(()=>notify(null),5000);return ()=>clearTimeout(id)}},[notice])
 function jump(i){go(i);toggleNav(false);close();document.querySelector('main')?.scrollTo(0,0);if(i===0)setDay(today)}
 useEffect(()=>{function down(e){if(e.key==='Escape')toggleNav(false);if(modal||document.querySelector("dialog[open]"))return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open({search:true})}
 if(e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/input|textarea|select/i.test(e.target.tagName)){e.preventDefault();edit()}}
 document.addEventListener('keydown',down);return ()=>document.removeEventListener('keydown',down)})
 const stamp=()=>Date.now()
 const edit=t=>open({edit:t||{...clean(),inbox:page===1&&!timeline||page===7&&hubTab===0,day:page===7?shift(today,hubTab===1?1:0):page===1?today:day,p:page===1&&project>=0?project:0}})
 function update(rows,msg,bin=trash){
   const old=tasks
   const previous=new Map(tasks.map(t=>[t.id,t]))
   setTasks(rows.map(t=>previous.get(t.id)===t?t:record(previous.get(t.id),t,msg||'ویرایش کار')));setTrash(bin)
   if(msg)say(msg,()=>{setTasks(old);setTrash(trash)})
 }
 function remove(t){
   const ids=branch(tasks,t.id)
   const removed=tasks.filter(a=>ids.has(a.id))
   update(tasks.filter(a=>!ids.has(a.id)),'به سطل زباله منتقل شد',[{id:t.id,title:t.title,items:removed},...trash])
   setTarget('all');close()
 }
 const binState={tasks,projects,folders,projectInfo,book,org,logs,trash}
 function applyBin(next){
   setTasks(next.tasks);setTrash(next.trash);setFolders(next.folders);setProjects(next.projects)
   setInfo(next.projectInfo);updateBook(next.book);setOrg(next.org);addLog(next.logs)
   if(projects!==next.projects){chooseProject(-1);setTarget('all');setF(emptyFilter)}
   close();notify(null)
 }
 function askDelete(action){open({deleting:action})}
 function discardItem(action){
   applyBin(recycle(binState,action,'bin-'+nextId()))
   action.after?.()
   say('به سطل زباله منتقل شد')
 }
 function restore(batch){
   if(batch.kind){
     try{applyBin(recover(binState,batch));say('بازیابی شد')}
     catch(e){say(e.message==='invalid'?'اطلاعات مرتبط برای بازیابی معتبر نیست.':e.message)}
     return
   }
   if(batch.items.some(t=>t.deletedProject)){say('اول پروژهٔ حذف‌شده را بازیابی کن.');return}
   const all=[...tasks,...batch.items]
   const rows=all.map(t=>t.parent&&!all.some(p=>p.id===t.parent)?{...t,parent:null}:t)
   if(makeGraph(rows).hasCycle()){say('بازیابی این شاخه وابستگی چرخه‌ای می‌سازد. ابتدا پیوندها را بررسی کن.');return}
   update(rows,'کار بازیابی شد',trash.filter(b=>b!==batch))
 }
 function applyTask(t,msg,mode,confirmed=false){
   const rows=commit(tasks,t,mode,nextId,shift)
   if(!rows){open({complete:t,msg});return}
   if(makeGraph(rows).hasCycle()){open({edit:t,reason:'این ارتباط یک چرخه می‌سازد. کار اصلی یا پیش‌نیاز را تغییر بده.'});return}
   if(!confirmed){
     const result=makeGraph(rows)
     const blocked=rows.find(a=>[1,3].includes(a.status)&&graph.index.get(a.id)?.status!==a.status&&result.blockers(a).length)
     if(blocked){open({verify:t,msg,mode,blocked,waiting:result.blockers(blocked)});return}
   }
   if(!rows.some(a=>String(a.id)===target&&a.status!==3)&&!target.startsWith('p'))setTarget('all')
   update(rows,msg);close()
 }
 function save(t){if(!t.title.trim())return
 if(t.inbox&&(t.time||t.slots?.length||t.repeat||t.milestone))t={...t,inbox:false}
 t={...t,planDays:t.milestone?1:(t.planDays||1),title:t.title.trim(),remind:!!(t.time&&t.remind),mins:t.time?t.mins:0}
 if(!t.id&&t.status!==3&&t.day===day)setFilter(0)
 if(page===1&&project>=0&&t.p!==project)chooseProject(-1)
 if(page===2)setDay(t.day)
 if(t.status===3&&target===String(t.id))setTarget('all')
 applyTask(t,t.id?'تغییرات ذخیره شد':'کار اضافه شد')}
 function move(t,v){if(t.status===v)return
 if(v===3&&target===String(t.id))setTarget('all')
 const row={...t,status:v,prev:v===3?t.status:t.prev};applyTask(row,v===3?'کار انجام شد':'وضعیت تغییر کرد')}
 function start(value,asWatch=false){if(timer){jump(3);say('ابتدا جلسهٔ فعلی را تمام کن');return}
 let t=tasks.find(a=>String(a.id)===value),p=value.startsWith('p')?+value.slice(1):undefined
 let time=stamp();startTimer({watch:asWatch,taskId:t?.id,origin:time,total:minutes*60,offset:0,title:t?.title??projects[p]??'تمرکز عمومی',type:t?2:p!==undefined?1:0,project:t?.p??p,day:key()});setTarget('all')}






 const daySlot=(t,d)=>slots(t).filter(s=>s.day===d&&s.time).sort((a,b)=>a.time.localeCompare(b.time))[0]
 const forDay=d=>tasks.filter(t=>onDay(t,d)).sort((a,b)=>(daySlot(a,d)?.time||'99').localeCompare(daySlot(b,d)?.time||'99'))
 useEffect(()=>{
   function action(e){
     if(document.querySelector('dialog[open]')){say('اول پنجرهٔ فعلی را ببند');return}
     if(e.detail==='today')jump(0)
     else if(e.detail==='quick')open({capture:true})
     else if(e.detail.startsWith('task:')){
       const t=tasks.find(t=>String(t.id)===e.detail.slice(5))
       if(t)open({edit:t})
     }
   }
   window.addEventListener('planner-action',action)
   return ()=>window.removeEventListener('planner-action',action)
 },[tasks])
 useEffect(()=>{
   if(!desk.widget)return
   const rows=forDay(today).filter(t=>t.status!==3)
   storage.send('desk:rows:'+JSON.stringify([[fmt(today)+' · '+fa(rows.length)+' کار باز'],...rows.map(t=>[String(t.id),fa(daySlot(t,today)?.time||'')+'  '+t.title])]))
 },[desk.widget,tasks,calendarDay])
 const workDay=reportDay(Date.now(),calendar.boundary)
 const workLogs=React.useMemo(()=>logs.map(r=>r.sessionId?{...r,day:reportDay(r.sessionId,calendar.boundary)}:r),[logs,calendar.boundary])
 const habitValues=React.useMemo(()=>book.enabled&&book.items.length?dailyValues(book.items,workLogs,tasks,calendar.boundary):new Map(),[book.items,workLogs,tasks,calendar.boundary])
 useEffect(()=>{
   if(!DESKTOP||!book.enabled)return
   const list=reminders(book.items,habitValues,workDay,new Date().toTimeString().slice(0,5),calendar.boundary)
   if(!list.length)return
   const message='یادآوری · '+list.map(h=>h.title).join('، ')
   storage.send('alert:'+message)
   say(message)
   updateBook(b=>({...b,items:b.items.map(h=>list.includes(h)?{...h,notified:workDay}:h)}))
 },[book,habitValues,workDay,minute,calendar.boundary])
 function focusHabit(h){
   jump(3)
   if(timer){say('ابتدا جلسهٔ فعلی را تمام کن');return}
   startTimer({habitId:h.id,origin:stamp(),total:minutes*60,offset:0,title:h.title,type:0,day:key()})
 }
 function replaceCalendar(next,bookings,msg){
   const map=new Map(next.map(t=>[t.id,t]))
   setTasks(tasks.map(t=>!map.has(t.id)||map.get(t.id)===t?t:record(t,map.get(t.id),msg)));setReservations(bookings)
   say(msg,()=>{setTasks(tasks);setReservations(reservations)})
 }
 const ds=React.useMemo(()=>forDay(day),[tasks,day]),checked=ds.filter(t=>t.status===3),active=ds.filter(t=>t.status!==3), visible=active.filter(t=>filter===0||(filter===1?t.pr===1||t.pr===2:t.status===1))
 const starred=active.filter(t=>t.starDay===day)
 function star(t){
   if(t.starDay!==day&&starred.length>=3){say('سه کار مهم انتخاب شده. ابتدا یکی را از انتخاب خارج کن.');return}
   update(tasks.map(x=>x===t?{...x,starDay:x.starDay===day?null:day}:x),t.starDay===day?'از مهم‌های روز برداشته شد':'به مهم‌های روز اضافه شد')
 }
 const minutesOf=d=>Math.floor(workLogs.filter(l=>l.day===d).reduce((a,l)=>a+l.secs,0)/60)
 function row(t){const done=t.status===3
 const slot=page===0?daySlot(t,day):t
 return <div key={t.id} className={'task '+(done?'done':'')}>
 <button className="tick" aria-label={(done?'بازگشایی ':'تکمیل ')+t.title} aria-pressed={done} onClick={()=>move(t,done?t.prev:3)}>{done&&<I n="check" s={15}/>}</button>
 <button className="name" onClick={()=>edit(t)}><strong dir="auto">{t.title}</strong><small><span className="dot" style={{background:colors[t.p%colors.length]}}/>{statusNote(t)}{t.inbox?'صندوق ورودی':projects[t.p]}{t.due&&<span className={!done&&dueEnd(t)<=minute?'f1':'dueLabel'}>تحویل {fmt(t.due,{day:'numeric',month:'short'})} {fa(t.dueTime||'')}</span>}{!!t.slots?.length&&<span>{fa(slots(t).filter(s=>s.time).length)} نوبت</span>}{page===1&&t.section>0&&<span className="tag">{projectInfo[t.p]?.sections?.find(s=>s.id===t.section)?.name}</span>}{t.parent&&<span className="tag">{graph.index.get(t.parent)?.title}</span>}{!!t.checks?.length&&<span><I n="list-checks" s={14}/> {fa(t.checks.filter(c=>c.done).length)} از {fa(t.checks.length)}</span>}{t.repeat&&<I n="repeat" s={14}/>}{DESKTOP&&!t.inbox&&(page!==0||t.day!==day)&&<span> · {fmt(t.day,{month:'long',day:'numeric'})}</span>}{t.tag&&(DESKTOP?<Badges text={t.tag} items={items} fa={fa}/>:<span className="tag">{t.tag}</span>)}{t.status===2&&<em>در انتظار</em>}</small></button>
 {t.pr!==0&&<span className={'flag f'+t.pr} title={priority[t.pr]}><I n="flag" s={16}/><small>{['','۱','۲','۳'][t.pr]}</small></span>}
 <button className="when" onClick={()=>edit(t)} title="تغییر زمان">{slot?.time&&<><I n={slot.remind?"bell":"clock"} s={15}/><bdi>{fa(slot.time)}</bdi></>}{!DESKTOP&&!t.time&&'بدون ساعت'}</button>
 {DESKTOP&&page===0&&!done&&onDay(t,day)&&<Btn n="star" cls={t.starDay===day?'pickedStar':'dayStar'} size={17} txt={(t.starDay===day?'حذف از مهم‌ها ':'انتخاب برای مهم‌های روز ')+t.title} fn={()=>star(t)}/>}
 {DESKTOP&&!done&&<Btn n="plus" size={17} cls="addSub" txt={'افزودن زیرکار به '+t.title} fn={()=>edit({...clean(),parent:t.id,p:t.p,section:t.section,day:t.day})}/>}
 {!done&&<Btn n="play" cls="rowplay" size={17} txt={'تمرکز روی '+t.title} fn={()=>start(String(t.id))}/>}</div>}
 const cancelFocus=()=>{if(timer.origin)pause();open({discard:true})}
 const discardButton=DESKTOP&&timer&&!timer.rest&&<button className="discardFocus" onClick={cancelFocus}><I n="close" s={16}/>پایان بدون ثبت</button>
 const focus=(full=false)=><section className={'box focus '+(full?'large':'')}>
 <header><h3><I n="timer"/>تمرکز</h3><div className="tools">{full&&DESKTOP&&timer&&<Btn n="monitor" txt={floating?"بستن تایمر شناور":"تایمر شناور"} fn={()=>float(!floating)}/>}<Btn n="bell" txt="شنیدن زنگ پایان" fn={preview}/>{!full&&<Btn n="arrow-left" txt="نمای کامل تمرکز" fn={()=>jump(3)}/>}</div></header>
 {full&&DESKTOP&&!timer&&<Seg opts={['پومودورو','کرنومتر']} value={watch?1:0} change={n=>setWatch(!!n)} label="نوع تمرکز"/>}
 <Dial watch={full&&watch} {...{timer,clock:timer||full?clock:digits(minutes*60),remaining:timer||full?remaining:minutes*60,minutes,extra}}/>
 {full&&DESKTOP&&!(timer?timer.watch:watch)&&<small className="cycleNote">{timer?.rest?restName(timer)+' · ':''}{fa(opts.round)} از {fa(opts.count)} دوره تا استراحت بلند</small>}
 {timer?.ready?<div className="tools session"><Button variant="primary" onClick={()=>continuePhase(timer,null)}>شروع دورهٔ بعد</Button><Button onClick={finish}>پایان</Button></div>:timer?.finished?<div className="overtime">
 <b>{timer.title}</b><small>زمان اصلی {digits(timer.total)} ثبت شد.</small>
 <Button variant="primary" iconStart={<I n="plus" s={18}/>} disabled={!extra} onClick={()=>settle(true)}>افزودن زمان اضافه</Button>
 <Button onClick={()=>settle(false)}>فقط زمان اصلی</Button>{DESKTOP&&<Button onClick={()=>settle(!!extra,true)}>{extra?"ثبت اضافه و ":""}شروع {restName({rest:timer.nextRest})}</Button>}
 {discardButton}</div>:timer?<><b className="timername">{timer.title}</b><div className="tools session"><Button variant="primary" iconStart={<I n={timer.origin?'pause':'play'}/>} onClick={pause}>{timer.origin?'مکث':'ادامه'}</Button><Button onClick={finish}>{timer.rest?"پایان استراحت":"پایان و ثبت"}</Button></div>{discardButton}</>:<>
 {full&&!watch&&<label className="duration">مدت جلسه (دقیقه)<input type="number" min="1" max="180" key="minutes" defaultValue={minutes} onChange={e=>{if(e.target.value)length(Math.min(180,Math.max(1,Math.floor(+e.target.value))))}} onBlur={e=>{e.target.value=minutes}}/></label>}
 <select aria-label="موضوع تمرکز" value={target} onChange={e=>setTarget(e.target.value)}><option value="all">تمرکز عمومی</option><optgroup label="پروژه‌ها">{projects.map((p,i)=><option value={'p'+i} key={p}>{p}</option>)}</optgroup><optgroup label="کارهای باز">{tasks.filter(t=>t.status!==3).map(t=><option key={t.id} value={String(t.id)}>{t.title}</option>)}</optgroup></select>
 <Button variant="primary" block iconStart={<I n="play" s={18}/>} onClick={()=>start(target,full&&watch)}>{full&&watch?"شروع کرنومتر":"شروع تمرکز"}</Button></>}</section>
 const rail=<aside className={nav?'open':''}><div className="brand"><img className="logo" src={PLANNER_LOGO} width="44" height="44" alt=""/><div><b>برنامه‌ریز</b><small>{DESKTOP?'فضای شخصی':'کتابخانهٔ تعاملی'}</small></div></div>
 <button className="finder" onClick={()=>open({search:true})}><I n="search" s={18}/>جست‌وجو<kbd>Ctrl K</kbd></button>
 <nav>{pages.slice(0,DESKTOP?6:pages.length).map(([n,label],i)=><React.Fragment key={n}>{!DESKTOP&&(i===0||i===5)&&<small>{i?'سیستم طراحی':'نمونه‌های کاربردی'}</small>}<button aria-current={page===i?'page':undefined} onClick={()=>jump(i)}><I n={n}/>{label}{i===0&&<em>{fa(tasks.filter(t=>t.status!==3&&onDay(t,today)).length)}</em>}{i===3&&timer&&<em dir="ltr">{clock}</em>}</button></React.Fragment>)}{DESKTOP&&<button aria-current={page===7?'page':undefined} onClick={()=>{chooseTab(0);jump(7)}}><I n="inbox"/>صندوق ورودی<em>{fa(tasks.filter(t=>t.inbox&&t.status!==3).length)}</em></button>}{DESKTOP&&<button aria-current={page===8?'page':undefined} onClick={()=>jump(8)}><I n="filter"/>سازمان‌دهی</button>}{DESKTOP&&book.enabled&&<button aria-current={page===9?"page":undefined} onClick={()=>jump(9)}><I n="flame"/>عادت‌ها و اهداف</button>}</nav>
 {DESKTOP&&<div className="shortcuts"><header><small>پروژه‌ها</small><Btn n="plus" txt="ساخت پروژه" fn={()=>open({project:-1})}/></header>
 {inFolder.map(([f,items])=><div key={f}>{f&&<small><I n="folder" s={15}/>{f}</small>}{items.map(({name,i})=><button key={i} className={page===1&&project===i?'current':''} onClick={()=>{chooseProject(i);jump(1)}}><span className="dot" style={{background:colors[i%colors.length]}}/><span>{name}</span></button>)}</div>)}</div>}
 <div className="foot">{DESKTOP&&<button className="binLink" onClick={()=>jump(6)}><I n="trash"/>سطل زباله {trash.length>0&&<small>{fa(trash.length)}</small>}</button>}<button onClick={()=>open({settings:true})}><I n="settings"/>تنظیمات نمایش</button><small>{DESKTOP?'نسخهٔ ۱٫۰٫۰ ویندوز':'کاشی · نسخهٔ آزمایشی ۰٫۱'}</small></div></aside>
 const planned=page===1?tasks.filter(t=>project<0||t.p===project):[]
 const weekDays=Array.from({length:7},(_,i)=>shift(workDay,i-6))
 const addButton=<Button variant="primary" iconStart={<I n="plus" s={18}/>} onClick={()=>edit()}>افزودن کار</Button>
 return <>{rail}{nav&&<button className="veil" aria-label="بستن منو" onClick={()=>toggleNav(false)}/>}
 <main><div className="bar"><Btn n="menu" txt="صفحه‌ها" cls="hamb" fn={()=>toggleNav(true)}/><span className="crumb">{DESKTOP?'فضای شخصی':page<5?'نمونه‌های کاربردی':'سیستم طراحی'}</span><I n="chevron-left" s={15}/><b>{pages[page][1]}</b><span className="spacer"/>{DESKTOP&&<button className="alertHub" aria-label="مرکز یادآوری" title="مرکز یادآوری" onClick={()=>open({alerts:true})}><I n="bell" s={18}/>{tasks.some(t=>t.status!==3&&t.waitingAlert)&&<i/>}</button>}{DESKTOP?<button className={'sync '+stored} onClick={()=>stored==='failed'?storage.retry():open({data:true})}><I n={stored==='saved'?'check':'refresh'} s={15}/>{stored==='failed'?'ذخیره نشد، تلاش دوباره':stored==='saving'?'در حال ذخیره':'ذخیرهٔ محلی'}</button>:<button className="sample" onClick={()=>open({about:true})}>دادهٔ نمونه</button>}<Btn n={dark?'sun':'moon'} txt={dark?'تم روشن':'تم تاریک'} fn={()=>pref(0,dark?0:1)}/><Btn n="color-swatch" txt="رنگ و تراکم" fn={()=>open({settings:true})}/></div>
 <article key={page}>
 {page===0&&<><Title text={day===today?'امروز':dayName(day)} subtitle={withGregorian(day,gregorian)}>{day!==today&&<Button onClick={()=>setDay(today)}>امروز</Button>}{addButton}</Title>
 <div className="cols"><div><SegmentDate day={day} change={setDay}/>
 {DESKTOP&&day===today&&overdue.length>0&&<details className="overdue" open={overdue.length<4}><summary>عقب‌افتاده‌ها ({fa(overdue.length)})</summary>{<Batch items={overdue} render={row}/>}</details>}
 {DESKTOP&&day===today&&replan.length>0&&<details className="replan"><summary>نیاز به برنامه‌ریزی دوباره ({fa(replan.length)})</summary>{<Batch items={replan} render={row}/>}</details>}
 <header className="listhead"><h2>برنامهٔ روز <small>{fa(active.length)} کار باز</small></h2><div className="selectWrap"><I n="filter" s={16}/><select aria-label="فیلتر کارها" value={filter} onChange={e=>setFilter(+e.target.value)}><option value="0">همهٔ کارها</option><option value="1">اولویت بالا و فوری</option><option value="2">در حال انجام</option></select></div></header>
 <div className="progress"><div style={{width:(ds.length?checked.length/ds.length*100:0)+'%'}}/></div>
 {DESKTOP?<SmartQuick {...{day,save,helpers}}/>:<Quick day={day} save={save}/>}
 {DESKTOP&&visible.some(t=>t.starDay===day)&&<div className="importantToday"><h3>مهم‌های روز</h3>{visible.filter(t=>t.starDay===day).map(row)}</div>}
 <Batch key={day+filter} items={visible.filter(t=>t.starDay!==day)} render={row}/>{!visible.length&&<p className="empty">{filter?'کاری با این فیلتر پیدا نشد.':'کار بازی برای این روز نداری.'}</p>}
 {!!checked.length&&<><button className="disclose" aria-expanded={showDone} onClick={()=>doneOpen(!showDone)}><I n={showDone?'chevron-down':'chevron-left'} s={16}/>انجام‌شده‌ها ({fa(checked.length)})</button>{showDone&&<Batch items={checked} render={row}/>}</>}</div>
 <div className="stack">{focus()}{(!DESKTOP||!!logs.length)&&<Box title="تمرکز ۷ روز اخیر" extra={<Btn n="arrow-left" txt="مشاهدهٔ گزارش‌ها" fn={()=>jump(4)}/>}><b className="total">{duration(weekDays.reduce((s,d)=>s+minutesOf(d),0))}</b><Bars days={weekDays} values={weekDays.map(minutesOf)}/></Box>}</div></div></>}
 {page===1&&<><Title text={project<0?'پروژه‌ها':projects[project]} subtitle={timeline?'زمان‌بندی و وابستگی کارها':ledger?'امور مالی پروژه · تومان':!board?'فهرست کارهای پروژه':'برای جابه‌جایی، کارت را به ستون دیگر بکش.'}>
 {DESKTOP&&project<0&&<Button onClick={()=>open({project:-1})}>پروژهٔ جدید</Button>}
 {DESKTOP&&project>=0&&<Btn n="pin" cls={info.pinned?"pickedStar":""} txt={info.pinned?"برداشتن سنجاق پروژه":"سنجاق به ابتدای پوشه"} fn={()=>configure(project,{pinned:!info.pinned})}/>}
 {DESKTOP&&project>=0&&<Btn n="settings" txt="ویرایش پروژه" fn={()=>open({project})}/>}
 {!ledger&&addButton}</Title>
 <header className="subhead projectControls">
 <select value={project} aria-label="پروژه" onChange={e=>chooseProject(+e.target.value)}><option value="-1">همهٔ پروژه‌ها</option>{projects.map((p,i)=><option key={p} value={i}>{p}</option>)}</select>
 {DESKTOP&&project>=0&&!ledger&&!timeline&&<>
 <button className="sectionLink" onClick={()=>open({sections:true})}><I n="layers" s={17}/>بخش‌ها</button>
 <select aria-label="گروه‌بندی" value={grouping} onChange={e=>configure(project,{grouping:e.target.value})}><option value="status">بر اساس وضعیت</option>
 {sections.length>0&&<option value="section">بر اساس بخش</option>}<option value="pr">بر اساس اولویت</option></select>
 </>}
 <span className="spacer"/>
 <Seg opts={views} label="نمای پروژه" value={ledger||timeline?views.indexOf(panel):board} change={v=>{setPanel(v>1?views[v]:null);if(v<=1)setBoard(v)}}/>
 </header>
 {DESKTOP&&project>=0&&!ledger&&<ProjectSummary rows={planned} graph={graph} logs={logs.filter(r=>r.project===project)} fa={fa} I={I}/>}
 {timeline?<Timeline key={project} rows={planned.filter(t=>!t.inbox)} graph={graph} edit={edit} helpers={{fa,fmt,today,shift,I,Btn,Dialog}}
 create={fields=>edit({...clean(),p:project,...fields})} apply={moves=>moves.some(m=>m.task.locked)?say('ابتدا قفل نوبت اصلی را باز کن'):update(moveDates(tasks,moves),'زمان‌بندی به‌روزرسانی شد')}/>:ledger?<Finance key={project} info={info} update={patch=>configure(project,patch)} helpers={{Dialog,I,Btn,fmt,nextId,key,date}} seconds={logs.filter(r=>r.project===project).reduce((s,r)=>s+r.secs,0)}/>:
 board?<div className={'board'+(grouping==='section'?' bySection':'')}>{groups.map(({name,id,color})=>{
 const cards=planned.filter(t=>groupOf(t)===id)
 return <section key={id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const t=planned.find(t=>t.id===+e.dataTransfer.getData('text/plain'));if(t)drop(t,id)}}>
 <header><h3>{color!=null&&<span className="dot" style={{background:colors[color]}}/>}{name}</h3><small>{fa(cards.length)}</small></header>
 <Batch items={cards} render={t=><button draggable onDragStart={e=>e.dataTransfer.setData('text/plain',t.id)} className="card" onClick={()=>edit(t)} key={t.id}>
 <small><span className="dot" style={{background:colors[t.p%colors.length]}}/>{grouping==='status'?(sections.find(s=>s.id===t.section)?.name||projects[t.p]):statuses[t.status]}</small>{(t.milestone||(t.status!==3&&graph.blockers(t).length>0))&&<small className="cardStatus">{statusNote(t)}</small>}<b dir="auto">{t.title}</b><small><I n="calendar" s={15}/>{fmt(t.day,{month:'long',day:'numeric'})}</small></button>}/>
 <button className="addcard" onClick={()=>edit({...clean(),inbox:true,[grouping]:id,p:Math.max(project,0)})}><I n="plus" s={16}/>افزودن کار</button></section>
 })}</div>:project<0?<Batch items={planned} render={row}/>:groups.map(({name,id,color})=>{
 const cards=planned.filter(t=>groupOf(t)===id)
 return <details key={project+'-'+grouping+'-'+id} open className="sectionList"><summary>{color!=null&&<span className="dot" style={{background:colors[color]}}/>}{name}
 <small>{fa(cards.filter(t=>t.status!==3).length)} باز · {fa(cards.filter(t=>t.status===3).length)} انجام‌شده</small></summary>{<Batch items={cards} render={row}/>}
 <button className="addcard" onClick={()=>edit({...clean(),inbox:true,[grouping]:id,p:project})}><I n="plus" s={16}/>افزودن کار</button></details>
 })}</>}
 {DESKTOP&&page===2&&<CalendarDesk tasks={tasks.filter(t=>!t.inbox)} {...{projects,day,setDay,reservations,helpers,edit,start,logs,gregorian,row}} config={calendar} setConfig={setCalendar} replace={replaceCalendar} quick={<SmartQuick {...{day,save,helpers}}/>}/>}
 {!DESKTOP&&page===2&&<><Title text="تقویم شمسی" subtitle={calView?'برای دیدن کارها، روز مورد نظر را انتخاب کن.':'برای ثبت زمان روی خانهٔ خالی و برای ویرایش روی کار بزن.'}><Seg label="نمای تقویم" value={calView} opts={['زمان‌بندی','ماه']} change={setCalView}/>{addButton}</Title>{calView===0?<Schedule {...{projects,day,setDay,tasks,edit,row}}/>:<div className="calcols"><Box title="انتخاب روز" extra={<Button size="sm" onClick={()=>setDay(today)}>امروز</Button>}><Calendar key={day} value={date(day)} onChange={d=>setDay(key(d))} holidays/></Box>
 <div><h2>{gregorian?withGregorian(day,true):fmt(day)}</h2>{ds.map(row)}{!ds.length&&<p className="empty">برای این روز کاری ثبت نشده.</p>}<Quick day={day} save={save}/></div></div>}</>}
 {page===3&&DESKTOP&&<><Title text="تمرکز" subtitle="جلسهٔ مستقل یا تمرکز روی یک پروژه و کار مشخص"><Btn n="settings" txt="تنظیمات تمرکز" fn={()=>open({profiles:true})}/></Title><div className="studioGrid">{focus(true)}<FocusJournal {...{logs,workLogs,workDay,addLog,opts,helpers,projects,tasks,timer,say}}/></div></>}
 {page===3&&!DESKTOP&&<><Title text="تمرکز" subtitle="جلسهٔ مستقل یا تمرکز روی یک پروژه و کار مشخص"/><div className="calcols">{focus(true)}<Box title="جلسه‌های امروز" extra={<span>{duration(minutesOf(workDay))}</span>}><History rows={workLogs.filter(l=>l.day===workDay)}/></Box></div></>}
 {DESKTOP&&page===9&&book.enabled&&<Habits askDelete={askDelete} key={workDay} book={book} update={updateBook} values={habitValues} today={workDay} helpers={helpers} say={say} focus={focusHabit}/>}
 {page===4&&DESKTOP&&<Analytics book={book} values={habitValues} anchor={workDay} logs={workLogs} tasks={tasks} projects={projects} goal={opts.goal} boundary={calendar.boundary} helpers={helpers}/>}{page===4&&!DESKTOP&&<Reports anchor={workDay} logs={workLogs} range={range} period={period} type={type} filterType={filterType}/>}
 {DESKTOP&&page===5&&<><Title text="در حال انجام من" subtitle="کارهای در جریان از همهٔ پروژه‌ها"/>
 {activeMine.length?<Batch items={activeMine} render={row}/>:<p className="empty">فعلاً کاری در حال انجام نیست.</p>}
 {[[waitingMine,'در انتظار پیگیری'],[stalled,'منتظر پیش‌نیاز']].map(([list,label])=>list.length>0&&<details className="sectionList" key={label}><summary>{label} · {fa(list.length)}</summary>{<Batch items={list} render={row}/>}</details>)}</>}
 {!DESKTOP&&page===5&&<Foundations prefs={prefs} pref={pref}/>}
 {!DESKTOP&&page===6&&<Basics say={say} edit={edit}/>}
 {DESKTOP&&page===6&&<><Title text="سطل زباله" subtitle="موارد حذف‌شده را بازیابی یا برای همیشه پاک کن."/>
 {!trash.length&&<p className="empty">سطل زباله خالی است.</p>}
 {trash.map(batch=><div key={batch.id} className="history"><div><b>{batch.title}</b><small>{batch.kind==='project'?'پروژه · '+fa(batch.items.length)+' کار':batch.kind==='habit'?(batch.habits[0].goal?'هدف':'عادت')+' · '+fa(batch.habits.length)+' مورد':fa(batch.items.length)+' کار'}</small></div>
 <Button onClick={()=>restore(batch)}>بازیابی</Button><Btn n="trash" txt="حذف دائمی" cls="f1" fn={()=>open({purge:batch})}/></div>)}</>}
 {DESKTOP&&page===8&&<Organizer {...{tasks,projects,helpers,graph,items,org,setOrg,modify,update,row,edit,start,move,say,f,setF}}/>}
 {DESKTOP&&page===7&&<Hub {...{tasks,update,edit,helpers,save,row,say}} tab={hubTab} setTab={chooseTab}/>}
 {!DESKTOP&&page===7&&<Atlas query={query} search={search}/>}
 </article>{timer?.finished&&page!==0&&page!==3&&<button className="miniExtra" onClick={()=>jump(3)}><I n="timer"/>زمان اضافه <bdi dir="ltr">{clock}</bdi><I n="arrow-left"/></button>}</main>
 {modal?.alerts&&<AlertCenter {...{notices,history,tasks,setTasks,helpers,close,edit}}/>}
 {modal?.capture&&<Capture {...{helpers,save,close}}/>}
 {modal?.discard&&timer&&<Dialog title="پایان بدون ثبت" close={close}><div className="stack"><p>زمان این جلسه از گزارش و پیشرفت عادت کنار گذاشته شود؟</p><div className="tools"><Button onClick={close}>برگشت</Button><Button variant="primary" onClick={()=>{discard();close()}}>لغو جلسه بدون ثبت</Button></div></div></Dialog>}
 {modal?.data&&<Dialog close={close} title="داده‌ها و اجرای برنامه"><div className="stack">
 <DesktopPrefs {...{desk,timer,stored,helpers,open}}/>
 <p>اطلاعات فقط روی همین ویندوز ذخیره می‌شود. مسیر پوشه را می‌توانی در نوار آدرس ویندوز وارد کنی.</p><code dir="ltr">%LOCALAPPDATA%\Barnameh</code>
 <Button variant="primary" iconStart={<I n="archive" s={18}/>} onClick={()=>{setBackupNote('');storage.requestBackup()}}>ساخت نسخهٔ پشتیبان</Button>{backupNote&&<p role="status">{backupNote}</p>}
 <p>با بستن پنجره، برنامه کنار ساعت ویندوز فعال می‌ماند. خروج کامل یادآوری‌ها را تا اجرای بعدی متوقف می‌کند.</p>
 <Button className="leave" onClick={()=>{close();storage.send('quit')}}>خروج کامل از برنامه</Button></div></Dialog>}
 {modal?.sections&&<Sections {...{Dialog,Btn,I,close,colors,nextId}} items={sections} save={list=>{
 const clearRemoved=t=>!t.deletedProject&&t.p===project&&t.section&&!list.some(s=>s.id===t.section)?{...t,section:0}:t
 setTasks(rows=>rows.map(clearRemoved))
 setTrash(batches=>batches.map(b=>({...b,items:b.items.map(clearRemoved)})))
 configure(project,{sections:list,grouping:list.length?'section':'status'});close()
 }}/>}
 {modal?.project!=null&&<ProjectForm remove={()=>askDelete({kind:"project",index:modal.project,title:projects[modal.project]})} projects={projects} folders={folders} ganttEnabled={projectInfo[modal.project]?.timeline!==false} enabled={!!projectInfo[modal.project]?.financial} index={modal.project} close={close} save={(name,f,enabled,visible)=>{
 const i=modal.project<0?projects.length:modal.project
 const next=projects.slice(),groups=folders.slice();next[i]=name;groups[i]=f
 configure(i,{financial:enabled,timeline:visible});setProjects(next);setFolders(groups);chooseProject(i);jump(1)
 }}/>}
 {modal?.about&&<Dialog close={close} title="دربارهٔ این نمونه"><p>این کتابخانه برای بررسی تجربهٔ کاربری برنامهٔ ویندوز طراحی شده است. کارها و گزارش‌ها آزمایشی‌اند و با بارگذاری دوبارهٔ صفحه به حالت اولیه برمی‌گردند. فقط تنظیمات ظاهر در مرورگر باقی می‌ماند.</p><p className="mt">برای افزودن کار کلید N و برای جست‌وجو Ctrl + K را بزن. برای جابه‌جایی کارها در برد از کشیدن کارت یا ویرایش وضعیت استفاده کن.</p></Dialog>}
 {modal?.verify&&<Dialog close={close} title="پیش‌نیاز باز است"><div className="stack">
  <p>«{modal.blocked.title}» هنوز منتظر این کارهاست. می‌خواهی وضعیتش را تغییر بدهی؟</p>
  <div className="moveDates">{modal.waiting.map(t=><div key={t.id}>{t.title}</div>)}</div>
  <Button variant="primary" onClick={()=>applyTask(modal.verify,modal.msg,modal.mode,true)}>تغییر وضعیت با وجود پیش‌نیاز باز</Button>
  <Button onClick={close}>انصراف</Button></div></Dialog>}
 {modal?.edit&&<Editor items={items} helpers={helpers} list={blocks(tasks,reservations)} graph={graph} reason={modal.reason} projectInfo={projectInfo} tasks={tasks} projects={projects} initial={modal.edit} close={close} save={save} remove={()=>{
 const t=modal.edit
 if(branch(tasks,t.id).size>1)open({remove:t});else remove(t)
 }}/>}
 {modal?.complete&&<Dialog close={close} title="زیرکار باز داری"><div className="stack">
 <p>با زیرکارهای باز «{modal.complete.title}» چه کنیم؟</p>
 <Button variant="primary" onClick={()=>applyTask(modal.complete,modal.msg,'all')}>تکمیل همه</Button>
 <Button onClick={()=>applyTask(modal.complete,modal.msg,'detach')}>مستقل کردن زیرکارهای باز و تکمیل کار اصلی</Button>
 <Button onClick={()=>open({edit:modal.complete})}>بازگشت به جزئیات</Button></div></Dialog>}
 {modal?.remove&&<Dialog close={close} title="انتقال به سطل زباله"><div className="stack"><p>این کار و همهٔ زیرکارهای آن به سطل زباله منتقل شوند؟</p><Button variant="danger" onClick={()=>remove(modal.remove)}>انتقال با زیرکارها</Button><Button onClick={close}>انصراف</Button></div></Dialog>}
 {modal?.deleting&&<DeleteDialog action={modal.deleting} {...{tasks,projectInfo,projects,timer,book,close}} confirm={discardItem}/>}
 {modal?.purge&&<Dialog close={close} title="حذف دائمی"><div className="stack"><p>«{modal.purge.title}» و تمام موارد همراه آن برای همیشه حذف می‌شوند. این کار قابل بازگشت نیست.{modal.purge.kind==='project'&&' کارهایی که قبلاً جداگانه حذف کرده‌ای، هنگام بازیابی به اولین پروژهٔ فعال می‌روند.'}</p><Button variant="danger" onClick={()=>{applyBin(purge(binState,modal.purge))}}>حذف دائمی</Button><Button onClick={close}>انصراف</Button></div></Dialog>}
 {modal?.profiles&&<Profiles {...{opts,minutes,length,helpers,close}} configure={setOpts}/>}
 {modal?.settings&&<Dialog close={close} title="تنظیمات نمایش"><div className="appearance">{DESKTOP&&<label className="calCheck"><input type="checkbox" checked={offlineAlerts} onChange={e=>schedule(e.target.checked)}/>یادآوری کارها پس از خروج کامل با زمان‌بند ویندوز</label>}<Preferences prefs={prefs} pref={pref}/>
 {DESKTOP&&<label className="switchRow"><span>نمایش تاریخ میلادی کنار تاریخ شمسی</span><span className="gregorian"><input type="checkbox" role="switch" checked={gregorian} onChange={e=>setGregorian(e.target.checked)}/><i/></span></label>}
 {DESKTOP&&<label className="switchRow"><span>عادت‌ها، اهداف و یادآوری‌هایشان</span><span className="gregorian"><input type="checkbox" role="switch" checked={book.enabled} onChange={e=>{updateBook({...book,enabled:e.target.checked});if(page===9)jump(0)}}/><i/></span></label>}
 <div className="settingActions">
 {DESKTOP&&<button className="dataLink" onClick={()=>open({data:true})}><I n="archive"/>تنظیمات دسکتاپ، پشتیبان و خروج<I n="chevron-left" s={17}/></button>}
 <button className="resetLook" onClick={setPrefsAndSave}><I n="refresh" s={17}/>بازنشانی تنظیمات نمایش</button></div></div></Dialog>}
 {modal?.search&&<Find habitsEnabled={book.enabled} projects={projects} org={org} setF={setF} chooseProject={chooseProject} tasks={tasks} close={close} jump={jump} edit={edit}/>}
 {notice&&<div role="status" className="toast">{notice.msg}{notice.undo&&<button onClick={()=>{notice.undo();notify(null)}}>برگردان</button>}<Btn n="close" txt="بستن پیام" fn={()=>notify(null)}/></div>}</>
 function setPrefsAndSave(){setGregorian(false);setPrefs([0,2,0]);if(DESKTOP)return;try{localStorage.removeItem('planner.design.1')}catch{}}
}
function Quick({day,save}){
 const [val,set]=state('')
 return <form className="quick" onSubmit={e=>{e.preventDefault();if(!val.trim())return;save({...clean(),day,title:val.trim()});set('')}}><I n="plus" s={18}/><input aria-label="ثبت سریع" placeholder="یک کار جدید بنویس…" value={val} onChange={e=>set(e.target.value)}/><button type="submit" disabled={!val.trim()} title="ثبت سریع با Enter">{val.trim()?'ثبت':'Enter'}</button></form>
}
function DeleteDialog({action,tasks,projectInfo,projects,timer,book,close,confirm}){
 const {kind,title,index,habit}=action
 const blocked=kind==='project'&&timer?.project!=null&&timer.project>=index
 const linkedGoals=habit?book.items.filter(h=>h.kind==='linked'&&h.link===habit.id).length:0
 return <Dialog title="انتقال به سطل زباله" close={close}><div className="stack">
 <p>«<bdi>{title}</bdi>» به سطل زباله منتقل شود؟</p>
 {kind==='project'&&<p>{fa(tasks.filter(t=>t.p===index).length)} کار، بخش‌ها و {fa(projectInfo[index]?.entries?.length||0)} تراکنش همراه پروژه منتقل می‌شوند. سابقهٔ تمرکز حفظ می‌شود. {projects.length===1&&'برای ثبت کارهای جدید، یک پروژهٔ خالی جایگزین می‌شود.'}</p>}
 {habit&&<p>سابقهٔ ثبت‌ها {linkedGoals?'و '+fa(linkedGoals)+' هدف وابسته ':''}همراه این مورد قابل بازیابی است.</p>}
 {blocked&&<p role="alert">برای حفظ ارتباط جلسهٔ تمرکز با پروژه، ابتدا جلسهٔ فعلی را پایان بده.</p>}
 <Button onClick={close}>انصراف</Button>
 <Button variant="danger" disabled={blocked} onClick={()=>confirm(action)}>انتقال به سطل زباله</Button></div></Dialog>
}
function ProjectForm({remove,enabled,ganttEnabled,projects,folders,index,close,save}){
 const [finance,toggle]=state(enabled)
 const [visible,toggleGantt]=state(ganttEnabled)
 const [name,set]=state(projects[index]??''),[folder,group]=state(folders[index]??'')
 const duplicate=projects.some((p,i)=>i!==index&&p===name.trim())
 return <Dialog title={index<0?'پروژهٔ جدید':'ویرایش پروژه'} close={close}><form className="stack" onSubmit={e=>{e.preventDefault();if(!duplicate&&name.trim())save(name.trim(),folder.trim(),finance,visible)}}>
 <label>نام پروژه<input autoFocus required maxLength={70} value={name} onChange={e=>set(e.target.value)}/></label>
 <label>پوشهٔ مشتری یا حوزه (اختیاری)<input maxLength={50} placeholder="نام پوشه را وارد کن" value={folder} onChange={e=>group(e.target.value)}/></label>
 <div className="folderChoices">{[...new Set(folders)].filter(Boolean).map(f=><button type="button" aria-pressed={folder===f} onClick={()=>group(f)} key={f}><I n="folder" s={15}/>{f}</button>)}</div>
 <label className="switchRow projectSwitch"><span><I n="wallet" s={18}/>امور مالی این پروژه</span><span className="gregorian"><input type="checkbox" role="switch" checked={finance} onChange={e=>toggle(e.target.checked)}/><i/></span></label>
 {enabled&&!finance&&<small>سوابق مالی حفظ می‌شوند و با فعال‌سازی دوباره در دسترس خواهند بود.</small>}
 <label className="switchRow projectSwitch"><span><I n="calendar-range" s={18}/>نمای گانت</span><span className="gregorian"><input type="checkbox" role="switch" checked={visible} onChange={e=>toggleGantt(e.target.checked)}/><i/></span></label>
 {duplicate&&<p>قبلاً پروژه‌ای با این نام ساخته‌ای.</p>}
 <Button type="submit" variant="primary" disabled={!name.trim()||duplicate}>ذخیرهٔ پروژه</Button>{index>=0&&<Button type="button" className="deleteLink" iconStart={<I n="trash" s={17}/>} onClick={remove}>حذف پروژه</Button>}</form></Dialog>
}
function Checklist({items,change}){
 const ref=useRef()
 function add(){
   const value=ref.current.value.trim()
   if(!value)return
   change([...items,{title:value,done:false}]);ref.current.value='';ref.current.focus()
 }
 return <div className="checklist">{items.map((c,i)=><div key={i}>
 <input type="checkbox" aria-label={'تکمیل '+c.title} checked={c.done} onChange={()=>change(items.map((a,k)=>i===k?{...c,done:!c.done}:a))}/>
 <input aria-label="متن گام" value={c.title} onChange={e=>change(items.map((a,k)=>i===k?{...c,title:e.target.value}:a))}/>
 <Btn n="arrow-up" size={16} txt="بالا بردن" disabled={!i} fn={()=>{const copy=items.slice();copy.splice(i,1);copy.splice(i-1,0,c);change(copy)}}/>
 <Btn n="close" size={16} txt="حذف گام" fn={()=>change(items.filter((a,k)=>i!==k))}/></div>)}
 <div><input ref={ref} aria-label="گام جدید" placeholder="گام جدید و سپس Enter" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();add()}}}/><Btn n="plus" txt="افزودن گام" fn={add}/></div></div>
}
function Editor({items,helpers,list,graph,reason,projectInfo,tasks,projects,initial,close,save,remove}){
 const excluded=branch(tasks,initial.id)
 const parents=tasks.filter(a=>!excluded.has(a.id)&&(a.status!==3||a.id===initial.parent))
 const [t,set]=state(initial),[show,open]=state(false)
 const [issue,warn]=state('')
 useEffect(()=>{
   const chosen=e=>set(task=>({...task,filePath:e.detail}))
   window.addEventListener('planner-file',chosen)
   return ()=>window.removeEventListener('planner-file',chosen)
 },[])
 const change=(name,v)=>set({...t,[name]:v,...(['day','time'].includes(name)?{alerted:''}:{})})
 return <Dialog drawer title={t.id?'جزئیات کار':'کار جدید'} close={close}><form className="editor" onSubmit={e=>{e.preventDefault()
 if(t.repeat&&t.repeatUntil&&t.repeatUntil<t.day){warn('پایان تکرار زودتر از روز برنامه است.');return}
 if(t.startDate&&t.due&&t.startDate>t.due){warn('تاریخ شروع باید پیش از مهلت تحویل یا همان روز باشد.');return}
 if(t.slots?.some(s=>!s.time||!s.mins)){warn('ساعت و مدت نوبت‌ها را کامل کن.');return}
 save({...t,checks:t.checks?.filter(c=>c.title.trim())})}}>
 {reason&&<p role="alert" className="warning">{reason}</p>}
 <label>عنوان کار<input autoFocus required value={t.title} placeholder="عنوان کار را بنویس" onChange={e=>change('title',e.target.value)}/></label>
 <div className="pair"><label>پروژه<select value={t.p} onChange={e=>set({...t,p:+e.target.value,section:0})}>{projects.map((p,i)=><option key={i} value={i}>{p}</option>)}</select></label>
 <label>وضعیت<select value={t.status} onChange={e=>set({...t,status:+e.target.value,prev:+e.target.value===3?t.status:t.prev})}>{statuses.map((p,i)=><option key={i} value={i}>{p}</option>)}</select></label></div>
 {!!projectInfo[t.p]?.sections?.length&&<label>بخش پروژه<select value={t.section||0} onChange={e=>change('section',+e.target.value)}><option value={0}>بدون بخش</option>{projectInfo[t.p].sections.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
 {DESKTOP&&t.inbox&&<label className="calCheck"><input type="checkbox" checked onChange={()=>set({...t,inbox:false,day:helpers.today})}/>بدون برنامه در صندوق ورودی</label>}
 <div className="pair"><label>روز برنامه‌ریزی<button className="field" type="button" disabled={t.locked} aria-expanded={show} onClick={()=>open(!show)}><I n="calendar" s={18}/>{t.inbox?"انتخاب روز":fmt(t.day,{day:'numeric',month:'long',year:'numeric'})}</button></label>
 <label>ساعت اختیاری<input type="time" disabled={t.locked} value={t.time} onChange={e=>set({...t,time:e.target.value,inbox:false,alerted:'',leadSent:{}})}/></label></div>
 {show&&!t.locked&&<Calendar value={date(t.day)} onChange={d=>{set({...t,day:key(d),inbox:false,alerted:''});open(false)}}/>}
 {DESKTOP&&t.time&&<label className="reminder"><input type="checkbox" checked={!!t.remind} onChange={e=>set({...t,remind:e.target.checked,alerted:''})}/>یادآوری ویندوز</label>}
 {DESKTOP&&t.time&&t.remind&&<label>زمان یادآوری<select value={t.lead||0} onChange={e=>set({...t,lead:+e.target.value,extraLeads:t.extraLeads?.filter(n=>n!==+e.target.value),alerted:''})}>{[0,5,10,15,30,60,120,1440].map(n=><option key={n} value={n}>{n===1440?'یک روز قبل':n?duration(n)+' قبل':'هنگام شروع'}</option>)}</select></label>}
 {DESKTOP&&t.time&&t.remind&&<MoreAlerts {...{t,set,helpers}}/>}
 {t.time&&<label>مدت بازه (دقیقه)<input type="number" min="0" disabled={t.locked} max="1440" placeholder="بدون مدت" value={t.mins||''} onChange={e=>change('mins',+e.target.value)}/></label>}
 {DESKTOP&&<Dates {...{t,set,helpers,list}}/>}
 <div>اولویت<div className="choices">{priority.map((p,i)=><button type="button" key={p} aria-pressed={t.pr===i} onClick={()=>change('pr',i)}><span className={'f'+i}><I n="flag" s={15}/></span>{p}</button>)}</div></div>
 <label>برچسب‌ها<input value={t.tag} onChange={e=>change('tag',e.target.value)} placeholder="طراحی، موبایل"/></label>
 {DESKTOP&&<Extras {...{t,set,items}}/>}
 <label>یادداشت<textarea value={t.note} onChange={e=>change('note',e.target.value)} placeholder="توضیحات تکمیلی…" rows="3"/></label>
 {DESKTOP&&<><details className="moreTask" open={!!t.parent||!!t.repeat}><summary><I n="repeat" s={17}/>تکرار و ارتباط با کار اصلی</summary>
 <div className="pair"><label>تکرار<select value={t.repeat||''} onChange={e=>set({...t,repeat:e.target.value,every:t.every||2,weekdays:t.weekdays||[date(t.day).getDay()],repeatUntil:e.target.value?t.repeatUntil:''})}>
 <option value="">بدون تکرار</option><option value="daily">روزانه</option><option value="weekly">هفتگی</option><option value="monthly">ماهانهٔ شمسی</option><option value="yearly">سالانهٔ شمسی</option><option value="interval">هر چند روز</option><option value="weekdays">روزهای منتخب هفته</option><option value="after">پس از تکمیل</option></select></label>
 <label>کار اصلی<select value={t.parent||0} onChange={e=>{const parent=parents.find(a=>a.id===+e.target.value);set({...t,parent:parent?.id||null,p:parent?.p??t.p,section:parent&&parent.p!==t.p?parent.section:t.section})}}>
 <option value="0">کار مستقل</option>{parents.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label></div>
 {t.repeat&&<RepeatFields {...{t,set,helpers}}/>}</details>
 <PlanningFields t={t} set={set} graph={graph} tasks={tasks} helpers={{I,fa,fmt}}/>
 <details className="moreTask" open={!!t.checks?.length}><summary><I n="list-checks" s={17}/>چک‌لیست {t.checks?.length?fa(t.checks.length):''}</summary>
 <Checklist items={t.checks||[]} change={items=>change('checks',items)}/></details></>}
 {DESKTOP&&<details className="dateMore"><summary><I n="archive" s={17}/>قالب، پیوند و سابقه</summary>
 <div className="dateBody"><label className="calCheck"><input type="checkbox" checked={!!t.template} onChange={e=>change('template',e.target.checked)}/>استفاده به‌عنوان قالب</label>
 <small>در «صندوق ورودی ← قالب‌ها» از روی این کار نسخهٔ تازه بساز. حذف کار اصلی قالب را هم از فهرست خارج می‌کند.</small>
 <label>پیوند<input dir="ltr" value={t.attachment||''} placeholder="https://…" onChange={e=>change('attachment',e.target.value)}/></label>
 <Button type="button" iconStart={<I n="paperclip" s={16}/>} onClick={()=>storage.send('pick-file')}>{t.filePath?'تغییر فایل':'انتخاب فایل از ویندوز'}</Button>
 {t.filePath&&<div className="calFlex"><input readOnly dir="ltr" aria-label="مسیر فایل" value={t.filePath} onFocus={e=>e.target.select()}/><Btn n="close" txt="حذف مسیر" fn={()=>change('filePath','')}/></div>}
 <small>فقط مسیر فایل ذخیره می‌شود. فایل در محل اصلی می‌ماند.</small>
 {t.history?.map((h,i)=><div className="noticeItem" key={i}>{h.action}<small>{new Date(h.time).toLocaleString('fa-IR')}</small></div>)}</div></details>}
 {issue&&<p role="alert" className="calWarn">{issue}</p>}
 <footer>{!!t.id&&<Button type="button" className="deleteLink" iconStart={<I n="trash" s={17}/>} onClick={remove}>حذف کار</Button>}<span className="spacer"/><Button onClick={close}>انصراف</Button><Button disabled={!t.title.trim()} variant="primary" type="submit">{t.id?'ذخیرهٔ تغییرات':'ثبت کار'}</Button></footer>
 </form></Dialog>
}
function Bars({days,values,big=false,select,current}){
 const max=Math.max(1,...values)
 return <div className={'bars '+(big?'big':'')}>{days.map((d,i)=>{const label=fmt(d)+'، '+duration(values[i]),Tag=select?'button':'div'
 return <Tag key={d} title={label} aria-label={label} className={d===(current||today)?'on':''} onClick={select?()=>select(d):null}>
 {big&&days.length<=7&&<small>{fa(values[i])}</small>}<div><i style={{height:Math.max(1,100*values[i]/max)+'%'}}/></div><small>{days.length<8?(big?dayName(d):dayName(d)[0]):(i%5===0?fmt(d,{day:'numeric'}):'')}</small></Tag>})}</div>
}
function History({rows}){return <>{rows.length===0&&<p className="empty">هنوز جلسه‌ای در این بازه ثبت نشده.</p>}{rows.map((r,i)=><div className="history" key={i}><I n={['timer','folder','list-checks'][r.type]}/><div><b>{r.title}</b><small>{fmt(r.day)} · {['عمومی','پروژه','کار'][r.type]}{r.extra>0&&<> · شامل <bdi dir="ltr">{digits(r.extra)}</bdi> اضافه</>}</small></div><bdi>{r.secs<60?fa(r.secs)+' ثانیه':duration(Math.floor(r.secs/60))+(r.secs%60?' و '+fa(r.secs%60)+' ثانیه':'')}</bdi></div>)}</>}
function Reports({anchor,logs,range,period,type,filterType}){
 const [picked,pick]=state(null), days=Array.from({length:range?30:7},(_,i)=>shift(anchor,i-(range?29:6)))
 const rows=logs.filter(l=>days.includes(l.day)&&(!type||l.type===type-1))
 const complete=rows.filter(r=>!r.watch&&!r.manual&&r.total>0&&r.secs>=r.total).length
 const values=days.map(d=>Math.floor(rows.filter(r=>r.day===d).reduce((s,r)=>s+r.secs,0)/60))
 return <><Title text="گزارش تمرکز" subtitle="زمان خالص برحسب دقیقه، بدون زمان مکث"><Seg label="بازه" opts={['۷ روز','۳۰ روز']} value={range} change={n=>{period(n);pick(null)}}/></Title>
 <Box title={duration(Math.floor(rows.reduce((s,r)=>s+r.secs,0)/60))} extra={<Seg label="نوع تمرکز" opts={['همه','عمومی','پروژه','کار']} value={type} change={v=>{filterType(v);pick(null)}}/>}>
 {DESKTOP&&<small>{fa(complete)} پومودوروی کامل از {fa(rows.length)} جلسه</small>}
   <Bars days={days} values={values} big select={d=>pick(d===picked?null:d)} current={picked}/></Box>
 <Box cls="mt" title={picked?fmt(picked):'ریز زمان‌های ثبت‌شده'} extra={picked?<Button size="sm" onClick={()=>pick(null)}>کل بازه</Button>:<small>برای دیدن جزئیات روز روی ستون بزن</small>}><History rows={picked?rows.filter(l=>l.day===picked):rows}/></Box></>
}
function Preferences({prefs,pref}){return <div className="prefs">
 <div><h3>پوسته</h3><Seg label="پوسته" opts={['روشن','تاریک','سیستم']} value={prefs[0]} change={v=>pref(0,v)}/></div>
 <div><h3>تراکم ردیف‌ها</h3><Seg label="تراکم" opts={['فشرده','متعادل','راحت']} value={prefs[1]} change={v=>pref(1,v)}/></div>
 <div><h3>رنگ اصلی <small>{accents[prefs[2]][0]}</small></h3><div className="swatches">{accents.map(([title,col],i)=><button key={col} title={title} aria-label={title} aria-pressed={prefs[2]===i} onClick={()=>pref(2,i)} style={{background:col}}>{prefs[2]===i&&<I n="check" s={17}/>}</button>)}</div></div></div>}
function Foundations({prefs,pref}){return <><Title text="رنگ و تایپوگرافی" subtitle={FONT_LABEL+" متغیر و رنگ‌های رابط در هر دو پوسته"}/>
 <div className="gallery"><Box title="تنظیمات زنده"><Preferences prefs={prefs} pref={pref}/></Box>
 <Box title="مقیاس متن">{[[24,700,'برنامهٔ امروز'],[18,600,'کارهای در حال انجام'],[15,500,'بررسی نسخهٔ 2.4 در WordPress'],[14,400,'جلسهٔ طراحی ساعت ۱۱:۳۰'],[12,500,'۲۵ دقیقه تمرکز']].map(([size,w,txt])=><div key={size} className="spec"><span style={{fontSize:size,fontWeight:w}}>{txt}</span><small dir="ltr">{size}px / {w}</small></div>)}</Box>
 <Box title="نقش‌های رنگی">{[['ac','اصلی'],['bg','زمینه'],['sub','نوار کناری'],['text','متن اصلی'],['muted','متن فرعی'],['line','جداکننده']].map(([k,l])=><div className="spec" key={k}><span>{l}</span><i style={{background:'var(--'+k+')'}}/></div>)}</Box>
 <Box title="فاصله‌گذاری">{[4,8,12,16,24,32,48].map(n=><div className="spec" key={n}><small>{fa(n)} پیکسل</small><i style={{width:n,background:'var(--ac)',height:10}}/></div>)}</Box></div></>}
function Basics({say,edit}){
 const [v,set]=state(0),[chosen,choose]=state(today),[c,check]=state(false)
 return <><Title text="اجزای پایه" subtitle="کنترل‌های کاشی با متن فارسی و رفتار قابل آزمایش"/>
 <div className="gallery"><Box title="دکمه‌ها و بازخورد"><div className="wrap">
 <Button variant="primary" onClick={()=>edit()} iconStart={<I n="plus"/>}>کار جدید</Button>
 <Button onClick={()=>say('تغییرات نمونه ذخیره شد')}>ذخیره</Button><Button variant="danger-secondary" onClick={()=>say('مورد نمونه حذف شد',()=>say('مورد نمونه برگشت'))}>حذف</Button><Button disabled>غیرفعال</Button><Button loading variant="primary">در حال بارگذاری</Button></div></Box>
 <Box title="انتخاب و وضعیت"><Seg opts={statuses.slice(0,3)} label="وضعیت نمونه" value={v} change={set}/><div className="stack mt"><Checkbox label="نمایش کارهای انجام‌شده" checked={c} onChange={e=>check(e.target.checked)}/>{c&&<del>مرور گزارش ماهانه</del>}<Checkbox label="گزینهٔ غیرفعال" disabled/></div></Box>
 <Box title="تقویم شمسی" extra={<small>{fmt(chosen)}</small>}><Calendar value={date(chosen)} holidays onChange={d=>choose(key(d))}/></Box>
 <Box title="ورودی و نشان‌ها"><div className="stack"><label>عنوان کار<input defaultValue="بازبینی درگاه پرداخت" /></label><label>نام پروژه<input placeholder="مثلاً فروشگاه آبان"/></label>{priority.map((p,i)=><span className={'pill f'+i} key={p}><I n="flag" s={16}/>{p}</span>)}</div></Box></div></>}
function Atlas({query,search}){
 const [size,resize]=state(1),[picked,pick]=state('flag')
 const synonyms={flag:'پرچم',calendar:'تقویم',timer:'زمان‌سنج پومودورو',bell:'زنگ',link:'ارتباط پیوند',pin:'پین'}
 const list=Object.keys(names).filter(k=>(k+' '+names[k]+' '+(synonyms[k]||'')).includes(search.trim().toLowerCase()))
 return <><Title text="شناسنامهٔ آیکن‌ها" subtitle={fa(list.length)+' نماد خطی کاشی · ضخامت پایه ۱٫۵ واحد'}><Seg opts={['۱۶','۲۰','۲۴']} value={size} change={resize} label="اندازه آیکن"/></Title>
 <div className="lookup"><I n="search"/><input aria-label="جست‌وجوی آیکن" placeholder="نام فارسی یا انگلیسی آیکن…" value={search} onChange={e=>query(e.target.value)}/></div>
 <div className="inspector"><I n={picked} s={30}/><b>{names[picked]}</b><code dir="ltr">{picked}.svg</code><span className="spacer"/><small>{['arrow-left','arrow-right','chevron-left','chevron-right'].includes(picked)?'جهت متناسب با پیمایش فارسی':'جهت ثابت'} · {fa([16,20,24][size])} پیکسل</small></div>
 <div className="atlas">{list.map(k=><button title={k} key={k} aria-pressed={k===picked} onClick={()=>pick(k)}><I n={k} s={[16,20,24][size]}/><small>{names[k]}</small></button>)}</div>{!list.length&&<p className="empty">آیکنی پیدا نشد.</p>}</>
}
function Find({habitsEnabled,projects,org,setF,chooseProject,tasks,close,jump,edit}){const [q,set]=state('')
 const normalized=s=>fa(s).toLowerCase().replaceAll('ي','ی').replaceAll('ك','ک').replace(/[\s\u200c]/g,'')
 const match=s=>normalized(s).includes(normalized(q))
 const entries=[...pages.slice(0,habitsEnabled?pages.length:9).map(([n,s],i)=>[n,s,()=>jump(i)]),...DESKTOP?projects.map((p,i)=>['folder',p,()=>{chooseProject(i);jump(1)}]):[],...org.views.map(v=>['filter',v.name,()=>{setF(v.filter);jump(8)}])].filter(([,s])=>match(s)).concat(tasks.filter(t=>matches(t,q,projects)).map(t=>['list-checks',t.title,()=>edit(t)]))
 return <Dialog close={close} title="جست‌وجوی صفحه یا کار"><input type="search" autoFocus aria-label="جست‌وجو" placeholder="جست‌وجو…" value={q} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();entries[0]?.[2]()}}} onChange={e=>set(e.target.value)}/><div className="results"><Batch key={q} items={entries} render={([n,s,f],i)=><button key={i} onClick={f}><I n={n}/>{s}</button>}/>{!entries.length&&<p>نتیجه‌ای پیدا نشد.</p>}</div></Dialog>}
function Schedule({projects,day,setDay,tasks,edit,row}){
 const ref=useRef(),[view,switchView]=state('week')
 const inView=view==='week'?week(day):[day]
 const openTasks=tasks.filter(t=>t.status!==3)
 const markers=openTasks.filter(t=>inView.includes(t.day)&&t.time&&!t.mins)
 const events=openTasks.filter(t=>t.time&&t.mins).flatMap(t=>{
   const begin=new Date(t.day+'T'+t.time),end=new Date(+begin+(t.mins||1)*60000)
   const result=[]
   for(const d of inView){
     const from=new Date(d+'T00:00'),to=new Date(shift(d,1)+'T00:00')
     if(begin<to&&end>from)result.push({id:t.id+'_'+d,title:t.title,description:projects[t.p],color:colors[t.p%colors.length],start:new Date(Math.max(+begin,+from)),end:new Date(Math.min(+end,+to))})
   }
   return result
 })
 useEffect(()=>{const el=ref.current.querySelector('.k-sched__scroll');if(el)el.scrollTop=7.65*62},[view])
 return <div ref={ref}>{!!markers.length&&<div className="stack"><h3>ساعت مشخص، بدون مدت</h3>{markers.map(t=><div key={t.id}>{!DESKTOP&&<small>{fmt(t.day)}</small>}{row(t)}</div>)}</div>}<Scheduler hourHeight="62px" date={date(day)} view={view} onViewChange={switchView} onDateChange={d=>setDay(key(d))} startHour={0} endHour={24} step={30} events={events}
 onSlotClick={d=>edit({...clean(),day:key(d),time:pad(d.getHours())+':'+pad(d.getMinutes()),mins:30})}
 onEventClick={ev=>{const t=tasks.find(t=>t.id===+ev.id.split('_')[0]);if(t)edit(t)}}/>
 <div className="mt"><h3>کارهای بدون ساعت</h3>{openTasks.filter(t=>inView.includes(t.day)&&!t.time).map(t=><div key={t.id}>{!DESKTOP&&<small>{fmt(t.day)}</small>}{row(t)}</div>)}{!openTasks.some(t=>inView.includes(t.day)&&!t.time)&&<p>کاری بدون ساعت در این بازه ثبت نشده.</p>}</div></div>
}
const root=createRoot(document.getElementById('root'))
let generation=0
if(DESKTOP)storage.load(data=>root.render(<App key={++generation} data={data}/>))
else root.render(<App/>)



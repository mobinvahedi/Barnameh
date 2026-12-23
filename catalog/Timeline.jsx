import React,{useState,useRef,useMemo} from 'react'
import {Button} from '@kashi-ui/react'
import {daysBetween,previewShift,progress,span} from './planning.js'

export function ProjectSummary({rows,graph,logs,fa,I}){
 const {completed,total,percent}=progress(rows)
 const waiting=rows.filter(t=>t.status!==3&&graph.blockers(t).length)
 const checkpoints=rows.filter(t=>t.milestone)
 const secs=logs.reduce((sum,r)=>sum+r.secs,0)
 const hours=Math.floor(secs/3600),mins=Math.floor(secs/60)%60
 if(!rows.length&&!secs)return null
 return <div className="projectSummary">
  <div className="projectRatio" title="پیشرفت بر اساس کارهای بدون زیرکار، بدون احتساب نقاط عطف">
   <strong>{percent==null?'—':fa(percent)+'٪'}</strong>
   <div className="meterLine"><i style={{width:(percent||0)+'%'}}/></div>
   <span>{fa(completed)} از {fa(total)} کار اجرایی</span>
  </div>
  {checkpoints.length>0&&<span><I n="flag" s={16}/>{fa(checkpoints.filter(t=>t.status===3).length)} از {fa(checkpoints.length)} نقطهٔ عطف</span>}
  {waiting.length>0&&<span className="waiting"><I n="link" s={16}/>{fa(waiting.length)} در انتظار پیش‌نیاز</span>}
  {secs>0&&<span><I n="timer" s={16}/>{hours?fa(hours)+' ساعت و ':''}{secs<60?fa(secs)+' ثانیه':fa(mins)+' دقیقه'} تمرکز</span>}
 </div>
}

export function PlanningFields({t,set,graph,tasks,helpers}){
 const {I,fmt}=helpers
 const exclude=graph.forbidden(t.id)
 const needs=t.needs||[]
 const available=tasks.filter(a=>a.p===t.p&&!exclude.has(a.id)&&!needs.includes(a.id))
 return <details className="moreTask timing" open={!!t.milestone||!!needs.length||t.planDays>1}>
  <summary><I n="calendar-range" s={17}/>گانت و پیش‌نیازها</summary>
  <div className="timingFields">
   <label className="switchRow projectSwitch"><span><I n="flag" s={16}/>نقطهٔ عطف</span>
    <span className="gregorian"><input type="checkbox" role="switch" checked={!!t.milestone} onChange={e=>set({...t,milestone:e.target.checked})}/><i/></span>
   </label>
   {!t.milestone&&<label className="duration">طول کار در گانت (روز)
    <input type="number" min="1" max="3650" required value={t.planDays??1} onChange={e=>set({...t,planDays:e.target.value===''?'':Number(e.target.value)})}/></label>}
   <small>{t.milestone?'روز برنامه‌ریزی به‌صورت لوزی روی گانت مشخص می‌شود.':'از روز برنامه‌ریزی شروع می‌شود و ساعت کار و مدت تمرکز را تغییر نمی‌دهد.'}</small>
   <label>افزودن پیش‌نیاز<select value="" aria-label="افزودن پیش‌نیاز" onChange={e=>{if(e.target.value)set({...t,needs:[...needs,+e.target.value]})}}>
    <option value="">{available.length?'انتخاب کار از همین پروژه':'کار قابل انتخابی نیست'}</option>
    {available.map(a=><option key={a.id} value={a.id}>{a.title} · {fmt(a.day,{day:'numeric',month:'long'})}</option>)}
   </select></label>
   {needs.map(id=>{
    const a=graph.index.get(id)
    return <div className="requires" key={id}><I n={a?.status===3?'check':'link'} s={16}/>
     <span>{a?.title||'کار حذف‌شده'}<small>{a?(a.status===3?'تکمیل شده':'در انتظار تکمیل'):'این پیوند فعلاً غیرفعال است'}</small></span>
     <button type="button" className="iconbtn" aria-label="حذف پیش‌نیاز" onClick={()=>set({...t,needs:needs.filter(n=>n!==id)})}><I n="close" s={16}/></button>
    </div>
   })}
   {!!tasks.find(a=>a.p===t.p&&a.id!==t.id&&exclude.has(a.id))&&<small>برای جلوگیری از چرخه، کارهای وابسته به این کار در فهرست نیستند.</small>}
  </div>
 </details>
}

function ShiftDialog({changes,apply,cancel,helpers,graph}){
 const {Dialog,fmt,fa,shift}=helpers
 const first=changes[0]
 const conflict=graph.blockers(first.task).filter(t=>shift(t.day,span(t))>first.day)
 const dateText=d=>fmt(d,{day:'numeric',month:'long',year:'numeric'})
 return <Dialog title="پیش‌نمایش جابه‌جایی" close={cancel}>
  <div className="stack">
   <p>{changes.length>1?'برای جلوگیری از هم‌پوشانی، این تاریخ‌ها پیشنهاد می‌شوند.':'روز برنامه‌ریزی این کار تغییر می‌کند.'} ساعت و مدت کار حفظ می‌شوند.</p>
   <div className="moveDates ganttMoves">{changes.map(({task,day})=><div key={task.id}>
    <b>{task.title}</b><small>{dateText(task.day)} ← <strong>{dateText(day)}</strong></small>
   </div>)}</div>
   {!!conflict.length&&<p className="warning">این تاریخ با زمان پیش‌نیاز «{conflict[0].title}» هم‌پوشانی دارد.</p>}
   <Button variant="primary" onClick={()=>apply(changes)}>{changes.length>1?'اعمال هر '+fa(changes.length)+' تغییر':'تأیید جابه‌جایی'}</Button>
   {changes.length>1&&<Button onClick={()=>apply([first])}>فقط جابه‌جایی کار انتخاب‌شده</Button>}
   <Button onClick={cancel}>انصراف</Button>
  </div>
 </Dialog>
}

function Connectors({layouts,width}){
 const index=new Map(layouts.map(item=>[item.t.id,item]))
 const tracks=[]
 for(const item of layouts){
   if(!item.visible)continue
   for(const id of item.t.needs||[]){
     const dep=index.get(id)
     if(!dep?.visible)continue
     const x1=width-dep.end,x2=width-item.start
     const y1=dep.i*60+30,y2=item.i*60+30
     const sign=y2>y1?1:-1
     const bendY=y1+30*sign
     const conflict=x1<=x2
     const mid=(x1+x2)/2
     const path=conflict?
       'M'+(width-(dep.start+dep.end)/2)+' '+(y1+12*sign)+' V'+bendY+' H'+(x2+5)+' V'+y2+' H'+x2:
       'M'+x1+' '+y1+' H'+mid+' V'+y2+' H'+x2
     tracks.push(<g key={id+'-'+item.t.id} className={conflict&&dep.t.status!==3?'conflict':''}>
      <path d={path}/><path d={'M'+(x2+3.5)+' '+(y2-3)+' l-3.5 3 3.5 3'}/>
     </g>)
   }
 }
 return <svg className="connections" width={width} height={layouts.length*60} aria-hidden="true">{tracks}</svg>
}

export function Timeline({rows,graph,edit,helpers,apply,create}){
 const {fa,fmt,shift,today,Btn,I}=helpers
 const [start,view]=useState(()=>{
   const dates=rows.map(t=>t.day).sort()
   return shift(dates.length&&dates.at(-1)<today?dates.at(-1):dates.length&&daysBetween(today,dates[0])>12?dates[0]:today,-1)
 }),[count,zoom]=useState(14)
 const [milestones,only]=useState(false),[changes,preview]=useState(null)
 const [drag,setDrag]=useState(null),gesture=useRef(null),viewport=useRef(null)
 const [area,measure]=useState(0)
 React.useLayoutEffect(()=>{
   const el=viewport.current
   const resize=()=>measure(el.clientWidth-el.querySelector('.timeLabel').offsetWidth)
   const observer=new ResizeObserver(resize);observer.observe(el);resize()
   return ()=>observer.disconnect()
 },[])
 const cell=Math.max(count===7?66:count===14?42:36,area/count)
 const width=count*cell
 const days=Array.from({length:count},(_,i)=>shift(start,i))
 const list=useMemo(()=>rows.filter(t=>!milestones||t.milestone).sort((a,b)=>a.day.localeCompare(b.day)||a.id-b.id),[rows,milestones])
 const layouts=list.map((t,i)=>{
   const from=daysBetween(start,t.day),to=from+span(t)
   const left=Math.max(0,from)*cell,right=Math.min(count,to)*cell
   return {i,t,from,visible:to>0&&from<count,start:t.milestone?left+cell/2-9:left+6,end:t.milestone?left+cell/2+9:right-6}
 })
 function navigate(d){view(d);if(viewport.current)viewport.current.scrollLeft=0}
 function move(t,n){if(!n||t.status===3)return;preview(previewShift(rows,t,shift(t.day,n),shift))}
 function down(e,t){
   if(e.button!==0||t.status===3)return
   e.currentTarget.setPointerCapture(e.pointerId)
   gesture.current={x:e.clientX,id:t.id}
 }
 function track(e){
   if(!gesture.current)return
   const n=Math.round((gesture.current.x-e.clientX)/cell)
   setDrag({id:gesture.current.id,n})
 }
 function up(e,t){
   if(!gesture.current)return
   const n=Math.round((gesture.current.x-e.clientX)/cell)
   gesture.current=null;setDrag(null)
   if(n)move(t,n)
   else edit(t)
 }
 const label=d=>fmt(d,{day:'numeric',month:'long',year:'numeric'})
 const full=t=>t.title+' · '+label(t.day)+(span(t)>1?' تا '+label(shift(t.day,span(t)-1)):'')
 return <div className="timeline">
  <header className="timeNav">
   <div className="tools">
    <Btn n="chevron-right" txt="بازهٔ قبل" fn={()=>navigate(shift(start,-count))}/>
    <b>{fmt(start,{day:'numeric',month:'long'})} تا {label(days.at(-1))}</b>
    <Btn n="chevron-left" txt="بازهٔ بعد" fn={()=>navigate(shift(start,count))}/>
   </div>
   <div className="tools">
    <button className="sectionLink" onClick={()=>navigate(shift(today,-1))}>امروز</button>
    <select aria-label="طول بازهٔ گانت" value={count} onChange={e=>{zoom(+e.target.value);navigate(start)}}>{[7,14,28].map(n=><option key={n} value={n}>{fa(n)} روز</option>)}</select>
    <button className="sectionLink" aria-pressed={milestones} onClick={()=>only(!milestones)}><I n="flag" s={16}/>نقاط عطف</button>
   </div>
  </header>
  <div className="timeScroll" ref={viewport}>
   <div className="gantt" style={{'--grid':width+'px','--cell':cell+'px'}}>
    <div className="timeTop"><div className="timeLabel"><b>{milestones?'نقاط عطف':'کارها'}</b><small>{fa(list.length)}</small></div>
     <div className="dateTrack">{days.map(d=><div key={d} title={label(d)} className={d===today?'isToday':''}><small>{fmt(d,{weekday:'narrow'})}</small><b>{fmt(d,{day:'numeric'})}</b></div>)}</div>
    </div>
    <div className="timeBody">
     <div className="timeGrid">
      {days.map((d,i)=><div className={'timeCol'+(d===today?' isToday':'')} key={d} style={{insetInlineStart:i*cell}}/>)}
      <Connectors layouts={layouts} width={width}/>
     </div>
     {layouts.map(({t,i,visible,start:x,end,from})=>{
       const waiting=t.status!==3&&graph.blockers(t).length>0
       const delta=drag?.id===t.id?drag.n:0
       const status=t.status===3?'doneBar':waiting?'waitBar':'activeBar'
       return <div key={t.id} className={'timeRow '+status}>
        <button className="timeLabel" onClick={()=>edit(t)} title={full(t)}>
         <I n={t.status===3?'check':t.milestone?'flag':waiting?'link':'list-checks'} s={17}/>
         <span><b>{t.title}</b><small>{waiting?'در انتظار پیش‌نیاز':t.milestone?'نقطهٔ عطف':fa(span(t))+' روز'} · {fmt(t.day,{month:'long',day:'numeric'})}</small></span>
        </button>
        <div className="barTrack">
         {visible?<button className={'timeBar'+(t.milestone?' diamond':'')+(delta?' dragging':'')} style={{insetInlineStart:x,width:end-x,transform:'translateX('+(-delta*cell)+'px)'}}
          aria-label={full(t)} title={full(t)} onPointerDown={e=>down(e,t)} onPointerMove={track} onPointerUp={e=>up(e,t)}
          onPointerCancel={()=>{gesture.current=null;setDrag(null)}} onClick={e=>{if(!e.detail||t.status===3)edit(t)}}
          onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(t,e.key==='ArrowLeft'?1:-1)}}}>
           {delta!==0?<span className="whenMoving">{fmt(shift(t.day,delta),{month:'long',day:'numeric'})}</span>:!t.milestone&&end-x>88&&<span>{t.title}</span>}
         </button>:<button className={'offscreen '+(from<0?'before':'after')} onClick={()=>navigate(shift(t.day,-1))}><I n={from<0?'chevron-right':'chevron-left'} s={14}/>{fmt(t.day,{month:'long',day:'numeric'})}</button>}
        </div>
       </div>
     })}
    </div>
   </div>
  </div>
  {!list.length&&<p className="empty">{milestones?'نقطهٔ عطفی تعریف نشده.':'هنوز کاری در این پروژه ثبت نشده.'}</p>}
  <footer className="ganttFoot"><button className="sectionLink" onClick={()=>create({milestone:true,day:days.includes(today)?today:start})}><I n="plus" s={16}/>نقطهٔ عطف جدید</button>
   <small>برای تغییر روز، نوار را بکش یا پس از انتخاب آن از کلیدهای چپ و راست استفاده کن.</small></footer>
  {changes&&<ShiftDialog helpers={helpers} graph={graph} changes={changes} cancel={()=>preview(null)} apply={moves=>{apply(moves);preview(null)}}/>}
 </div>
}

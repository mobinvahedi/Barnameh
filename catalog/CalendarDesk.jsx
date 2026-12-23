import {Batch} from './Review.jsx'
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Button,Calendar,Scheduler} from '@kashi-ui/react'
import {at,asMinutes,stamp,fromStamp,dayAt,serial,dueEnd,slots,blocks,fragments,conflicts,gaps,suggest,patchSlot,workingDay} from './calendar.js'

export function DayField({value,label,change,helpers,optional=false,disabled=false}){
 const {I,Btn,date,key,fmt,today}=helpers
 const [shown,toggle]=useState(false)
 return <div className="dayField"><span>{label}</span><div className="calFlex">
  <button className="field" disabled={disabled} type="button" aria-label={label} aria-expanded={shown} onClick={()=>toggle(!shown)}>
  <I n="calendar" s={17}/>{value?fmt(value,{day:'numeric',month:'long',year:'numeric'}):'انتخاب روز'}</button>
  {optional&&value&&<Btn n="close" txt={'حذف '+label} fn={()=>{change('');toggle(false)}}/>}
 </div>{shown&&!disabled&&<Calendar key={value} value={date(value||today)} holidays onChange={d=>{change(key(d));toggle(false)}}/>}</div>
}
function rangeNote(b,t){
 if(t.startDate&&b.day<t.startDate)return 'این نوبت قبل از تاریخ شروع است.'
 if((b.time?stamp(b)+(b.mins||0):serial(b.day))>dueEnd(t))return 'این نوبت از مهلت تحویل می‌گذرد.'
}
function Warnings({b,t,list,fa}){
 const hits=conflicts(list,b),note=t&&rangeNote(b,t)
 return hits.length||note?<div className="calWarn" role="status">{note}
 {hits.map((h,i)=><div key={i}>{fa(h.mins)} دقیقه تداخل با «{h.title}»</div>)}
 </div>:null
}
function Check({label,value,change}){
 return <label className="calCheck"><input type="checkbox" checked={!!value} onChange={e=>change(e.target.checked)}/>{label}</label>
}
export function Dates({t,set,helpers,list}){
 const {I,fa,fmt,duration}=helpers
 const [expanded,expand]=useState(false)
 const total=slots(t).reduce((sum,s)=>sum+(s.time?s.mins||0:0),0)
 const change=patch=>set({...t,...patch})
 return <>
 <Warnings t={t} b={{...t,key:'t'+t.id+'-0'}} list={[...list.filter(x=>x.task?.id!==t.id),...blocks([t],[])]} fa={fa}/>
 <details className="dateMore" open={expanded} onToggle={e=>expand(e.currentTarget.open)}>
 <summary><I n="calendar-range" s={17}/>شروع، مهلت و نوبت‌ها {t.due&&<small>تا {fmt(t.due,{day:'numeric',month:'short'})}</small>}</summary>
 <div className="dateBody">
 <DayField helpers={helpers} label="تاریخ شروع" value={t.startDate} optional change={startDate=>change({startDate})}/>
 <DayField helpers={helpers} label="مهلت تحویل" value={t.due} optional change={due=>change({due,dueTime:due?t.dueTime:''})}/>
 {t.due&&<label>ساعت تحویل (اختیاری)<input type="time" value={t.dueTime||''} onChange={e=>change({dueTime:e.target.value})}/></label>}
 <label>تخمین کل کار (دقیقه)<input type="number" min="1" max="525600" value={t.estimate||''} placeholder="اختیاری" onChange={e=>change({estimate:+e.target.value})}/></label>
 <small>رزرو شده · {duration(total)}{t.estimate>0&&' · باقی‌مانده از تخمین '+duration(Math.max(0,t.estimate-total))}</small>
 {!!t.time&&!!t.mins&&<Check label="قفل نوبت اصلی" value={t.locked} change={locked=>change({locked})}/>}
 {t.slots?.map((s,i)=><div className="slotItem" key={i}><div className="calFlex"><b>نوبت {fa(i+2)}</b><span className="spacer"/>
 <button type="button" disabled={s.locked} onClick={()=>change({slots:t.slots.filter((_,k)=>k!==i)})}>حذف نوبت</button></div>
 <Extra {...{s,helpers}} change={obj=>change({slots:t.slots.map((x,k)=>k===i?{...x,...obj,alerted:''}:x)})}/>
 <Warnings t={t} b={{...s,key:'t'+t.id+'-'+(i+1)}} list={[...list.filter(x=>x.task?.id!==t.id),...blocks([t],[])]} fa={fa}/>
 </div>)}
 <Button type="button" iconStart={<I n="plus" s={16}/>} onClick={()=>change({slots:[...t.slots||[],{day:helpers.shift(t.slots?.at(-1)?.day||t.day,1),time:t.time||'09:00',mins:t.mins||30}]})}>افزودن نوبت</Button>
 </div></details></>
}
function Extra({s,change,helpers,independent=false}){
 return <>
 <DayField helpers={helpers} label="روز نوبت" value={s.day} disabled={s.locked} change={day=>change({day})}/>
 <div className="pair"><label>ساعت شروع<input type="time" required disabled={s.locked} value={s.time} onChange={e=>change({time:e.target.value})}/></label>
 <label>مدت (دقیقه)<input type="number" min="1" max="1440" required disabled={s.locked} value={s.mins||''} onChange={e=>change({mins:+e.target.value})}/></label></div>
 <div className="calFlex"><Check label="قفل زمان" value={s.locked} change={locked=>change({locked})}/>
 {independent?<Check label="زمان آزاد" value={s.free} change={free=>change({free})}/>:<Check label="یادآوری ویندوز" value={s.remind} change={remind=>change({remind})}/>}</div>
 {!independent&&s.remind&&<label>زمان یادآوری<select value={s.lead||0} onChange={e=>change({lead:+e.target.value})}>{[0,5,10,15,30,60,120,1440].map(n=><option key={n} value={n}>{n?helpers.duration(n)+' قبل':'هنگام شروع'}</option>)}</select></label>}
 </>
}
function Settings({config,setConfig,helpers,close,day}){
 const {Dialog,fmt}=helpers
 const [c,set]=useState(config)
 const field=(k,label)=><label>{label}<input type="time" required value={c[k]} onChange={e=>set({...c,[k]:e.target.value})}/></label>
 const off=c.off||[]
 return <Dialog title="ساعات کاری و ظرفیت" close={close}><form className="editor" onSubmit={e=>{e.preventDefault();setConfig(c);close()}}>
 <div className="pair">{field('start','شروع کار')}{field('end','پایان کار')}</div>
 {c.end<=c.start&&<p className="calWarn">پایان باید بعد از شروع و در همین روز باشد.</p>}
 <div>روزهای کاری<div className="calDays">{['ش','ی','د','س','چ','پ','ج'].map((name,i)=>{
 const n=(i+6)%7
 return <button key={i} type="button" aria-label={['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'][i]} aria-pressed={c.days.includes(n)} onClick={()=>set({...c,days:c.days.includes(n)?c.days.filter(x=>x!==n):[...c.days,n]})}>{name}</button>
 })}</div></div>
 <Check label="در تعطیلات ثابت شمسی زمان پیشنهاد نشود" value={c.holidays} change={holidays=>set({...c,holidays})}/>
 <Check label={'تعطیلی شخصی در '+fmt(day)} value={off.includes(day)} change={v=>set({...c,off:v?[...off,day]:off.filter(x=>x!==day)})}/>
 {field('boundary','مرز روز کاری برای گزارش تمرکز')}
 <small>جلسه‌هایی که پیش از این ساعت شروع می‌شوند، در گزارش روز قبل می‌آیند. تاریخ تقویم و یادآورها ثابت می‌مانند.</small>
 <Button variant="primary" type="submit" disabled={!c.days.length||c.start>=c.end}>ذخیرهٔ ساعات کاری</Button></form></Dialog>
}
function SlotDialog({original,helpers,close,apply,edit,start,tasks,list,config,projects}){
 const {Dialog,I,fa,fmt,Seg,clean}=helpers
 const [draft,set]=useState(original)
 const [mode,choose]=useState(original.task?1:original.key?2:0)
 const [picked,pick]=useState(original.task?.id||'')
 const [message,tell]=useState('')
 const [split,divide]=useState(false)
 const [cut,cutAt]=useState(Math.floor(original.mins/2))
 const task=mode===1?tasks.find(t=>t.id===+picked):null
 const editing=!!original.key
 const index=editing?original.index:task&&!task.time?0:-1
 const b={...draft,task,index,free:mode===2&&!!draft.free}
 const change=patch=>{set({...draft,...patch});tell('')}
 const warning=conflicts(list,b).length||(task&&rangeNote(b,task))
 const valid=b.time&&b.mins>0&&b.mins<=1440&&Number.isInteger(b.mins)
 function save(e){
   e.preventDefault()
   if(!valid)return
   if(mode===0){close();edit({...clean(),day:b.day,time:b.time,mins:b.mins,locked:b.locked,remind:b.remind,lead:b.lead});return}
   if(mode===1&&!task)return
   apply(b,false,split&&!b.locked&&b.mins>=2?cut:0)
 }
 return <Dialog title={editing?(task?'ویرایش نوبت':'ویرایش رزرو'):'برنامه‌ریزی زمان'} close={close}>
 <form className="editor blockForm" onSubmit={save}>
 {!editing&&<Seg opts={['کار جدید','کار موجود','رزرو مستقل']} label="نوع برنامه" value={mode} change={n=>{choose(n);tell('')}}/>}
 {mode===1&&!editing&&<label>انتخاب کار<select value={picked} required onChange={e=>{pick(e.target.value);tell('')}}>
 <option value="">انتخاب کن</option>{tasks.filter(t=>t.status!==3).map(t=><option key={t.id} value={t.id}>{t.title} · {projects[t.p]}</option>)}</select></label>}
 {task&&<div className="blockTask"><b dir="auto">{task.title}</b><small>{projects[task.p]} · {editing?index===0?'نوبت اصلی':'نوبت اضافه':index===0?'تنظیم نوبت اصلی و روز برنامه‌ریزی':'افزودن نوبت تازه'}{task.due&&' · تحویل '+fmt(task.due)}</small></div>}
 {mode===2&&<label>عنوان رزرو<input required value={b.title||''} placeholder="مثلاً جلسه یا استراحت" onChange={e=>change({title:e.target.value})}/></label>}
 <Extra s={b} {...{change,helpers}} independent={mode===2}/>
 {valid&&<div className="calFlex slotResult"><small>پایان · {fmt(dayAt(stamp(b)+b.mins),{day:'numeric',month:'short'})} <bdi dir="ltr">{fa(at((stamp(b)+b.mins)%1440))}</bdi></small>
 {!b.locked&&<button type="button" onClick={()=>{const s=suggest(list,b,config);if(s){change(s);tell('زمان آزاد پیشنهادی در فرم قرار گرفت.')}else tell('تا ۳۱ روز از تاریخ انتخابی و در محدودهٔ مهلت، زمانی پیدا نشد.')}}>پیشنهاد زمان آزاد</button>}</div>}
 {message&&<small role="status">{message}</small>}
 {valid&&<Warnings {...{b,list,fa}} t={task}/>}
 {editing&&!b.locked&&task&&b.mins>=2&&<><Check label="تقسیم به دو نوبت" value={split} change={v=>{divide(v);cutAt(Math.floor(b.mins/2))}}/>
 {split&&<label>مدت نوبت اول (دقیقه)<input type="number" required min="1" max={b.mins-1} value={cut||''} onChange={e=>cutAt(+e.target.value)}/><small>بخش دوم {fa(b.mins-cut)} دقیقه است و بلافاصله بعد از اولی قرار می‌گیرد. می‌توانی بعداً جابه‌جایش کنی.</small></label>}</>}
 {editing&&task&&<div className="calFlex"><Button type="button" size="sm" onClick={()=>{close();edit(task)}}>جزئیات کار</Button><Button type="button" size="sm" iconStart={<I n="play" s={15}/>} onClick={()=>{close();start(String(task.id))}}>شروع تمرکز</Button></div>}
 <footer>{editing&&<button className="delBlock" type="button" disabled={b.locked} onClick={()=>apply({...original,locked:false},true)}>{task?'حذف این نوبت':'حذف رزرو'}</button>}
 <span className="spacer"/><Button type="button" onClick={close}>انصراف</Button>
 <Button type="submit" variant="primary" disabled={!valid||(mode===1&&!task)||(mode===2&&!b.title?.trim())}>{mode===0?'ادامه':warning?'ثبت با وجود هشدار':editing?'ذخیرهٔ نوبت':'ثبت زمان'}</Button></footer>
 </form></Dialog>
}

function Grid({day,setDay,days,list,config,setConfig,helpers,show,projects,metrics,tasks,edit,gregorian}){
 const {date,key,I,colors,fa,fmt}=helpers
 const ref=useRef(null),gesture=useRef(null),suppress=useRef(false)
 const [heads,attach]=useState([]),[cols,setCols]=useState([]),[ghost,preview]=useState(null)
 const mode=config.mode
 const parts=days.flatMap(d=>fragments(list,d).map(part=>({...part,d})))
 const events=parts.map(({b,d,begin,end,continued,continues},i)=>{
   const start=date(d),finish=date(d)
   start.setHours(0,begin,0,0)
   // Kashi compares the end clock within the same day. Preserve midnight in the model.
   finish.setHours(0,Math.min(end,1439),0,0)
   const label=(continued?'ادامهٔ ':'')+b.title
   const range=fa(at(begin)+' – '+at(end))
   return {id:b.key+'_'+d,block:b,start,end:finish,color:b.task?colors[b.task.p%colors.length]:b.free?'#858899':'#128777',
     title:<span data-part={i} title={label+' · '+range} className={b.locked?'fixedTime':''}>
     {b.locked&&<I n="pin" s={12}/>}{label}{continues?' ←':''}
     {!b.locked&&<>{!continued&&<span className="edge top" data-edge="start"/>}{!continues&&<span className="edge bottom" data-edge="end"/>}</>}
     </span>,description:b.task?projects[b.task.p]:b.free?'آزاد':'رزرو مستقل'}
 })
 useLayoutEffect(()=>{
   const root=ref.current
   const scroll=root.querySelector('.k-sched__scroll')
   scroll.scrollTop=Math.max(0,asMinutes(config.start)-60)*1.3
   attach([...root.querySelectorAll('.k-sched__dayhead')])
   setCols([...root.querySelectorAll('.k-sched__col')])
 },[mode,days[0],config.start])
 function down(e){
   if(e.button!==0)return
   suppress.current=false
   const button=e.target.closest('.k-sched__event'),cell=e.target.closest('.k-sched__slot')
   if(!button&&!cell)return
   const part=button?parts[+button.querySelector('[data-part]').dataset.part]:null
   if(part?.b.locked)return
   const col=(button||cell).closest('.k-sched__col')
   const rect=col.getBoundingClientRect()
   const handle=e.target.dataset.edge
   gesture.current={part,col,handle,x:e.clientX,y:e.clientY,id:e.pointerId,
       start:Math.floor((e.clientY-rect.top)/rect.height*96)*15}
   ;(button||cell).setPointerCapture(e.pointerId)
 }
 function track(e){
   const g=gesture.current
   if(!g||g.id!==e.pointerId||Math.hypot(e.clientX-g.x,e.clientY-g.y)<5&&!g.active)return
   g.active=true
   const cols=[...ref.current.querySelectorAll('.k-sched__col')]
   const i=cols.findIndex(col=>{const r=col.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right})
   const box=ref.current.querySelector('.k-sched__scroll').getBoundingClientRect()
   if(i<0||e.clientY<heads[0].getBoundingClientRect().bottom||e.clientY>box.bottom){g.next=null;preview(null);return}
   const r=g.col.getBoundingClientRect()
   const b=g.part?.b
   const diff=Math.round((e.clientY-g.y)/r.height*96)*15
   const clamp=n=>Math.min(1440,Math.max(1,n))
   if(!b){
     const m=Math.max(0,Math.min(1440,g.start+diff))
     g.next={day:days[cols.indexOf(g.col)],time:at(Math.min(g.start,m)),mins:Math.max(15,Math.abs(m-g.start))}
   }else if(g.handle==='end')g.next={...b,mins:clamp(b.mins+diff)}
   else if(g.handle==='start'){
     const mins=clamp(b.mins-diff)
     g.next={...b,mins,...fromStamp(stamp(b)+b.mins-mins)}
   }else g.next={...b,...fromStamp(stamp(b)+diff+serial(days[i])-serial(g.part.d))}
   preview(g.next)
 }
 function stop(e){
   const g=gesture.current
   gesture.current=null;preview(null)
   if(!g?.active)return
   suppress.current=true
   if(e.type==='pointerup'&&g.next)show(g.next)
 }
 function drop(e){
   const t=tasks.find(t=>t.id===+e.dataTransfer.getData('application/x-planner-task'))
   const col=e.target.closest('.k-sched__col')
   if(!col||!t)return
   e.preventDefault()
   const r=col.getBoundingClientRect()
   const n=[...ref.current.querySelectorAll('.k-sched__col')].indexOf(col)
   show({task:t,day:days[n],time:at(Math.max(0,Math.min(1410,Math.floor((e.clientY-r.top)*48/r.height)*30))),mins:Math.min(1440,t.estimate||30)})
 }
 return <div ref={ref} className="bookingGrid" onPointerDown={down} onPointerMove={track} onPointerUp={stop} onPointerCancel={stop}
 onKeyDown={e=>{if(e.key==='Escape'){suppress.current=true;gesture.current=null;preview(null)}}}
 onClickCapture={e=>{if(suppress.current&&e.detail){e.stopPropagation();suppress.current=false}}}
 onDragOver={e=>{if(e.dataTransfer.types.includes('application/x-planner-task'))e.preventDefault()}} onDrop={drop}>
 <Scheduler hourHeight="78px" date={date(day)} view={mode} onViewChange={mode=>setConfig({...config,mode})}
 onDateChange={d=>setDay(key(d))} startHour={0} endHour={24} step={30} events={events}
 onSlotClick={d=>show({day:key(d),time:at(d.getHours()*60+d.getMinutes()),mins:30})}
 onEventClick={ev=>show(ev.block)}/>
 {days.map((d,i)=>heads[i]&&createPortal(<>
 <small className="capacity" title={'ظرفیت آزاد '+fmt(d)}>{metrics[i].label}</small>
 {gregorian&&<small dir="ltr">{d.slice(5)}</small>}
 {metrics[i].due.length>0&&<button className="dueChip" title={metrics[i].due.map(t=>t.title).join('، ')} onClick={()=>{
    if(metrics[i].due.length===1)edit(metrics[i].due[0])
    else {setDay(d);setConfig({...config,tab:1})}
 }}>{fa(metrics[i].due.length)} تحویل</button>}</>,heads[i],d))}
 {ghost&&days.map((d,i)=>cols[i]&&fragments([ghost],d).map(f=>createPortal(
 <div className="slotPreview" style={{top:f.begin/14.4+'%',height:(f.end-f.begin)/14.4+'%'}}/>,cols[i],d)))}
 {ghost&&<div className="dragHint" role="status">{fmt(ghost.day)} · <bdi dir="ltr">{fa(ghost.time)} – {fa(at((stamp(ghost)+ghost.mins)%1440))}</bdi> · {fa(ghost.mins)} دقیقه</div>}
 </div>
}

export function CalendarDesk({tasks,projects,day,setDay,config,setConfig,reservations,replace,helpers,edit,start,logs,gregorian,quick,row}){
 const {Title,Box,Seg,I,Btn,Dialog,week,shift,today,fa,fmt,date,key,duration,nextId,withGregorian}=helpers
 const [modal,show]=useState(null),[tray,toggle]=useState(false),[filter,select]=useState(-1)
 const [compare,compareTime]=useState(false)
 const close=()=>show(null)
 const {tab,mode}=config
 const days=tab===1||!tab&&mode==='day'?[day]:week(day)
 const list=React.useMemo(()=>blocks(tasks,reservations),[tasks,reservations])
 const included=t=>filter<0||t.p===filter
 const shown=list.filter(b=>!b.task||included(b.task))
 const history=React.useMemo(()=>compare?blocks(tasks.filter(included),[],true):[],[tasks,filter,compare])
 const open=tasks.filter(t=>included(t)&&t.status!==3)
 const metrics=days.map(d=>{
   const free=gaps(list,d,config).reduce((a,[lo,hi])=>a+hi-lo,0)
   const scheduled=fragments(history,d).reduce((sum,f)=>sum+f.end-f.begin,0)
   const actual=Math.floor(logs.filter(r=>r.day===d&&(filter<0||r.project===filter)).reduce((a,l)=>a+l.secs,0)/60)
   const working=workingDay(d,config)
   return {free,scheduled,actual,due:open.filter(t=>t.due===d),label:working?fa(at(free))+' آزاد':'تعطیل'}
 })
 function apply(b,remove,cut){
   if(b.task){
     let changed=patchSlot(b.task,cut?{...b,mins:cut}:b,remove)
     if(cut)changed=patchSlot(changed,{index:-1,...fromStamp(stamp(b)+cut),mins:b.mins-cut})
     replace(tasks.map(t=>t.id===changed.id?changed:t),reservations,remove?'نوبت حذف شد و کار باقی ماند':cut?'نوبت تقسیم شد':'زمان کار ثبت شد')
   }else{
     const s={id:b.id||nextId(),title:b.title.trim(),day:b.day,time:b.time,mins:b.mins,free:b.free,locked:!!b.locked}
     replace(tasks,remove?reservations.filter(x=>x.id!==b.id):b.id?reservations.map(x=>x.id===b.id?s:x):[...reservations,s],remove?'رزرو حذف شد':'رزرو ثبت شد')
   }
   if(!remove)setDay(b.day)
   close()
 }
 function agenda(d){
   const parts=fragments(shown,d),other=open.filter(t=>t.day===d&&(!t.time||!t.mins)),due=open.filter(t=>t.due===d)
   return <div className="dayAgenda">
    <Batch items={due} render={t=><button key={'d'+t.id} onClick={()=>edit(t)}><I n="calendar-check" s={17}/><span>تحویل {fa(t.dueTime||'')}</span><b>{t.title}</b></button>}/>
    <Batch items={other} render={t=><button key={t.id} onClick={()=>edit(t)}><I n="list" s={17}/><span>{fa(t.time||'بدون ساعت')}</span><b>{t.title}</b></button>}/>
    {parts.map(({b,begin,end,continued})=><button key={b.key} onClick={()=>show(b)}><I n={b.locked?'pin':'clock'} s={17}/><span dir="ltr">{fa(at(begin)+' – '+at(end))}</span><b>{continued&&'ادامهٔ '}{b.title}</b><small>{b.task?projects[b.task.p]:b.free?'آزاد':'رزرو'}</small></button>)}
    {!parts.length&&!other.length&&!due.length&&<small>برنامه‌ای ثبت نشده.</small>}
   </div>
 }
 const backlog=open.filter(t=>!t.time&&!t.slots?.length)
 const loose=open.filter(t=>days.includes(t.day)&&(!t.time||!t.mins)||days.includes(t.due))
 const sum=k=>metrics.reduce((v,m)=>v+m[k],0)
 const add=()=>show({day,time:config.start,mins:30})
 return <div className="calDesk">
 <Title text="تقویم شمسی" subtitle={tab===1?'یک روز را برای مرور برنامه انتخاب کن.':tab===2?'مرور برنامه و تحویل‌های هفته':'برای ساخت بازه روی جدول بکش یا روی یک ساعت بزن.'}>
 <Seg label="نمای تقویم" value={tab} opts={['زمان‌بندی','ماه','دستور کار']} change={tab=>setConfig({...config,tab})}/>
 <Button variant="primary" iconStart={<I n="plus" s={17}/>} onClick={add}>ثبت بازه</Button>
 </Title>
 <div className="calBar">
 <button className="calLink" aria-expanded={tray} onClick={()=>toggle(!tray)}><I n="inbox" s={17}/>قابل برنامه‌ریزی <b>{fa(backlog.length)}</b></button>
 <select aria-label="فیلتر پروژه‌های تقویم" value={filter} onChange={e=>select(+e.target.value)}><option value="-1">همهٔ پروژه‌ها</option>{projects.map((p,i)=><option key={i} value={i}>{p}</option>)}</select>
 <span className="spacer"/>
 <button className="calLink" aria-pressed={compare} onClick={()=>compareTime(!compare)}><I n="chart-column" s={17}/>برنامه و تمرکز</button>
 <Btn n="calendar-today" txt="پرش به تاریخ" fn={()=>show('date')}/><Btn n="settings" txt="ساعات کاری و ظرفیت" fn={()=>show('settings')}/>
 </div>
 {compare&&<div className="comparison">{[['زمان رزروشدهٔ کارها','scheduled'],['تمرکز ثبت‌شده','actual'],['زمان آزاد کاری','free']].map(([label,k])=><div key={k}><small>{label}</small><b>{duration(sum(k))}</b></div>)}</div>}
 {tray&&<div className="planTray"><small>{tab===0?'کار را روی تقویم بکش یا برای انتخاب زمان روی آن بزن.':'برای تعیین ساعت روی کار بزن.'}</small><div>
 <Batch items={backlog} render={t=><button key={t.id} draggable onDragStart={e=>e.dataTransfer.setData('application/x-planner-task',String(t.id))} onClick={()=>show({task:t,day:t.day<today?day:t.day,time:config.start,mins:Math.min(1440,t.estimate||30)})}>{t.title}<small>{projects[t.p]}</small></button>}/>
 {!backlog.length&&<span>کار بدون ساعت نداری.</span>}</div></div>}
 {tab===0&&<>
 <Grid {...{day,setDay,days,list:shown,config,setConfig,helpers,show,projects,metrics,tasks,edit,gregorian}}/>
 {loose.length>0&&<div className="mt"><h3>بدون بازه و سررسیدها</h3><Batch items={loose} render={row}/></div>}
 </>}
 {tab===1&&<div className="calcols"><Box title="انتخاب روز" extra={<Button size="sm" onClick={()=>setDay(today)}>امروز</Button>}><Calendar key={day} value={date(day)} onChange={d=>setDay(key(d))} holidays/></Box>
 <div><h2>{withGregorian(day,gregorian)}</h2><p>{metrics[0].label}</p>{agenda(day)}{quick}</div></div>}
 {tab===2&&<><div className="calFlex agendaNav"><Btn n="chevron-right" txt="هفتهٔ قبل" fn={()=>setDay(shift(day,-7))}/><Button size="sm" onClick={()=>setDay(today)}>امروز</Button><Btn n="chevron-left" txt="هفتهٔ بعد" fn={()=>setDay(shift(day,7))}/></div>
 {days.map((d,i)=><div className="agendaDay" key={d}><div><button onClick={()=>{setDay(d);setConfig({...config,tab:0,mode:'day'})}}>{withGregorian(d,gregorian)}</button><small>{metrics[i].label}</small></div>{agenda(d)}</div>)}</>}
 {modal==='date'?<Dialog title="پرش به تاریخ" close={close}><Calendar value={date(day)} onChange={d=>{setDay(key(d));close()}} holidays/></Dialog>:
 modal==='settings'?<Settings {...{day,config,setConfig,helpers,close}}/>:
 modal&&<SlotDialog original={modal} {...{projects,helpers,close,apply,edit,start,tasks,list,config}}/>}
 </div>
}


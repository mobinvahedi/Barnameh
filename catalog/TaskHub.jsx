import {Batch} from './Review.jsx'
import React,{useState} from 'react'
import {Button} from '@kashi-ui/react'
import {capture,parseQuick,record,schedule} from './capture.js'
import {onDay,dueEnd,localMinute} from './calendar.js'
import {DayField} from './CalendarDesk.jsx'
import {tags,norm,unique} from './organize.js'

export function SmartQuick({day,save,inbox=false,helpers}){
 const {today,shift,clean,fa,fmt,I}=helpers
 const [value,set]=useState(''),[skip,ignore]=useState([])
 const parts=parseQuick(value,today,shift).filter(p=>!skip.includes(p.begin))
 const draft=capture(value,parts)
 const clear=v=>{set(v);ignore([])}
 return <div><form className="quick" onSubmit={e=>{
    e.preventDefault()
    if(!value.trim())return
    const t={...clean(),day,...draft,inbox:inbox&&!draft.day&&!draft.time}
    save(t);clear('')
 }}>
 <I n="plus" s={18}/><input aria-label="ثبت سریع" placeholder={inbox?'مثلاً فردا ساعت ۱۰ بررسی طرح #طراحی':'یک کار جدید بنویس…'} value={value} onChange={e=>clear(e.target.value)}/>
 <button type="submit" disabled={!value.trim()} title="ثبت سریع با Enter">{value.trim()?'ثبت':'Enter'}</button>
 </form>{!!parts.length&&draft.title!==value.trim()&&<div className="smartParts">{parts.map(p=><button type="button" key={p.begin} onClick={()=>ignore([...skip,p.begin])} title="نگه داشتن عبارت در عنوان">
 <I n={p.name==='time'?'clock':p.name==='tag'?'tag':'calendar'} s={15}/>{p.name==='day'?fmt(p.value):fa(p.value)}<I n="close" s={14}/></button>)}</div>}</div>
}
export function RepeatFields({t,set,helpers}){
 const change=patch=>set({...t,...patch})
 return <>
 {['interval','after'].includes(t.repeat)&&<label>{t.repeat==='after'?'تعداد روز پس از تکمیل':'فاصلهٔ تکرار (روز)'}<input type="number" required min="1" max="365" value={t.every??2} onChange={e=>change({every:+e.target.value})}/></label>}
 {t.repeat==='weekdays'&&<div className="calDays">{['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'].map((name,i)=>{
 const n=(i+6)%7,days=t.weekdays||[],active=days.includes(n)
 return <button key={i} type="button" aria-label={name} title={name} aria-pressed={active} disabled={active&&days.length===1} onClick={()=>change({weekdays:active?days.filter(x=>x!==n):[...days,n]})}>{name[0]}</button>
 })}</div>}
 <DayField label="پایان تکرار (اختیاری)" optional helpers={helpers} value={t.repeatUntil} change={repeatUntil=>change({repeatUntil})}/>
 <small>{t.repeat==='after'?'فاصله از تاریخ تکمیل حساب می‌شود.':'نوبت بعد با تکمیل کار، از روی روز برنامه‌ریزی ساخته می‌شود.'}</small>
 </>
}
export function MoreAlerts({t,set,helpers}){
 const {duration}=helpers
 const others=t.extraLeads||[]
 return <details className="dateMore"><summary>یادآوری‌های بیشتر {others.length>0&&helpers.fa(others.length)}</summary>
 <div className="leadChoices">{[0,5,10,15,30,60,120,1440,2880,10080].filter(n=>n!==(t.lead||0)).map(n=>
 <label key={n} className="calCheck"><input type="checkbox" checked={others.includes(n)} onChange={e=>set({...t,extraLeads:e.target.checked?[...others,n]:others.filter(x=>x!==n)})}/>{n>=1440?helpers.fa(n/1440)+' روز قبل':n?duration(n)+' قبل':'هنگام شروع'}</label>)}</div></details>
}
export function AlertCenter({notices,history,tasks,setTasks,helpers,close,edit}){
 const {Dialog,fa}=helpers
 const [delay,choose]=useState(10)
 const pending=tasks.filter(t=>t.status!==3&&(t.waitingAlert||t.snooze)).sort((a,b)=>(b.waitingAlert||0)-(a.waitingAlert||0))
 function act(t,n){
   setTasks(rows=>rows.map(a=>a.id===t.id?{...a,waitingAlert:0,snooze:n?Date.now()+n*60000:0}:a))
 }
 function bulk(n){
   setTasks(rows=>rows.map(t=>t.status!==3&&t.waitingAlert?{...t,waitingAlert:0,snooze:n?Date.now()+n*60000:0}:t))
 }
 return <Dialog title="مرکز یادآوری" close={close}><div className="stack">
 {!pending.length?<p>یادآوری بررسی‌نشده‌ای نداری.</p>:<>
 <label>مدت تعویق<select value={delay} onChange={e=>choose(+e.target.value)}>{[5,10,15,30,60,180,1440].map(n=><option key={n} value={n}>{helpers.duration(n)}</option>)}</select></label>
 {pending.filter(t=>t.waitingAlert).length>1&&<div className="tools"><Button size="sm" onClick={()=>bulk(delay)}>تعویق همهٔ اعلام‌شده‌ها</Button><Button size="sm" onClick={()=>bulk(0)}>همه بررسی شدند</Button></div>}
 {pending.map(t=><div className="noticeItem" key={t.id}>
 <button onClick={()=>edit(t)}>{t.title}</button><small>{t.waitingAlert?'اعلام شده':'تعویق تا'} · {new Date(t.waitingAlert||t.snooze).toLocaleString('fa-IR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</small>
 <div className="tools"><Button size="sm" onClick={()=>act(t,delay)}>تعویق</Button><Button size="sm" onClick={()=>act(t,0)}>بررسی شد</Button></div></div>)}</>}
 {!!notices.length&&<details className="noticeHistory"><summary>اعلان‌های اخیر · {fa(notices.length)}</summary>{notices.map((n,i)=><p key={i}>{n.text}<small>{new Date(n.time).toLocaleString('fa-IR')}</small></p>)}<Button size="sm" onClick={()=>history([])}>پاک کردن سابقهٔ اعلان‌ها</Button></details>}
 </div></Dialog>
}
export function Hub({tasks,update,edit,helpers,save,row,tab,setTab,say}){
 const {Title,today,shift,fmt,fa,clean,I}=helpers
 const [batch,toggle]=useState(false),[selected,select]=useState([])
 const [label,setLabel]=useState('')
 function applyTags(remove){
   const names=tags(label)
   if(!names.length||!picked.length)return
   const keys=new Set(names.map(norm))
   update(tasks.map(t=>picked.includes(t)?{...t,tag:(remove?tags(t.tag).filter(x=>!keys.has(norm(x))):unique([...tags(t.tag),...names])).join('، ')}:t),'برچسب‌های انتخاب‌شده تغییر کردند')
   setLabel('');select([]);toggle(false)
 }
 const [to,setTo]=useState(today)
 const labels=['صندوق ورودی','فردا','۷ روز آینده','عقب‌افتاده','در انتظار','انجام‌شده','همهٔ کارها','قالب‌ها']
 const future=Array.from({length:7},(_,i)=>shift(today,i+1))
 const match=t=>future.find(d=>onDay(t,d))
 const list=tasks.filter(t=>tab===7?t.template:tab===5?t.status===3:t.status!==3&&[
  t.inbox,onDay(t,future[0]),match(t),dueEnd(t)<=localMinute(),t.status===2,false,true
 ][tab]).sort((a,b)=>tab===5?(b.completedAt||0)-(a.completedAt||0):tab===2?match(a).localeCompare(match(b)):tab===3?dueEnd(a)-dueEnd(b):a.day.localeCompare(b.day))
 const picked=list.filter(t=>selected.includes(t.id))
 function action(pr){
   if(pr==null&&picked.some(t=>t.locked)){say('ابتدا قفل نوبت‌های انتخابی را باز کن.');return}
   const msg=pr==null?'روز برنامه تغییر کرد':'اولویت تغییر کرد'
   update(tasks.map(t=>picked.includes(t)?record(t,pr==null?schedule(t,to):{...t,pr},msg):t),msg)
   select([]);toggle(false)
 }
 function create(t){
   const {title,note,pr,p,tag,estimate,section,checks,attachment}=t
   edit({...clean(),title,note,pr,p,tag,estimate,section,attachment,checks:checks?.map(c=>({...c,done:false}))})
 }
 const day=tab===1?future[0]:today
 return <div className="taskHub"><Title text={labels[tab]} subtitle={tab===0?'ایده‌ها و کارهای بدون برنامه را اینجا ثبت کن.':tab===2?fmt(future[0])+' تا '+fmt(future.at(-1)):fa(list.length)+' مورد'}>
 {tab!==7&&tab!==5&&!!list.length&&<Button onClick={()=>{toggle(!batch);select([])}}>{batch?'پایان انتخاب':'انتخاب گروهی'}</Button>}
 <Button variant="primary" iconStart={<I n="plus" s={17}/>} onClick={()=>edit({...clean(),day,inbox:tab===0,template:tab===7})}>{tab===7?'ساخت قالب از کار جدید':'افزودن کار'}</Button></Title>
 <div className="hubTabs">{labels.map((name,i)=><button key={name} aria-pressed={i===tab} onClick={()=>{setTab(i);select([]);toggle(false)}}>{name}</button>)}</div>
 {batch?<div className="bulkBox">
 <label className="calCheck"><input type="checkbox" checked={!!list.length&&list.length===picked.length} onChange={e=>select(e.target.checked?list.map(t=>t.id):[])}/>همه ({fa(picked.length)})</label>
 <DayField helpers={helpers} label="روز برنامهٔ اصلی" value={to} change={setTo}/>
 <Button size="sm" disabled={!picked.length} onClick={()=>action(null)}>انتقال به روز انتخابی</Button>
 <select aria-label="تغییر گروهی اولویت" disabled={!picked.length} value="" onChange={e=>action(+e.target.value)}><option value="" disabled>تغییر اولویت</option>{['بدون اولویت','فوری','بالا','متوسط'].map((p,i)=><option value={i} key={i}>{p}</option>)}</select>
 <div className="calFlex batchTags"><input aria-label="برچسب گروهی" value={label} onChange={e=>setLabel(e.target.value)} placeholder="برچسب‌ها با ویرگول"/>
 <Button size="sm" disabled={!picked.length||!tags(label).length} onClick={()=>applyTags(false)}>افزودن برچسب</Button>
 <Button size="sm" disabled={!picked.length||!tags(label).length} onClick={()=>applyTags(true)}>برداشتن برچسب</Button></div>
 </div>:tab<=1&&<SmartQuick {...{helpers,save,day}} inbox={!tab}/>}
 <Batch key={tab} items={list} render={(t,i)=><React.Fragment key={t.id}>
 {tab===2&&(!i||match(t)!==match(list[i-1]))&&<h3 className="mt">{fmt(match(t))}</h3>}
 <div className="hubRow">{batch&&<input type="checkbox" aria-label={'انتخاب '+t.title} checked={selected.includes(t.id)} onChange={e=>select(e.target.checked?[...selected,t.id]:selected.filter(id=>id!==t.id))}/>}
 {tab===7?<><button className="templateName" onClick={()=>edit(t)}>{t.title}</button><Button size="sm" onClick={()=>create(t)}>استفاده از قالب</Button></>:row(t)}
 {!!t.inbox&&tab!==7&&!batch&&t.status!==3&&<Button size="sm" onClick={()=>update(tasks.map(a=>a.id===t.id?record(t,schedule(t,today),'افزودن به امروز'):a),'به امروز اضافه شد')}>امروز</Button>}
 </div></React.Fragment>}/>
 {!list.length&&<p className="empty">{tab===7?'در جزئیات یک کار، گزینهٔ «استفاده به‌عنوان قالب» را فعال کن.':'در این نما کاری نداری.'}</p>}
 </div>
}

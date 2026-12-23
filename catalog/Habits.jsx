import React,{useState,useMemo} from 'react'
import {Button} from '@kashi-ui/react'
import {move} from './analytics.js'
import {month,weekday,scheduled,achieved,amount,progress,streak} from './habits.js'
import {DayField} from './CalendarDesk.jsx'

const days=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']
const units={check:'بار',time:'دقیقه',focus:'دقیقه',pomos:'پومودورو',tasks:'کار',linked:'روز'}
const unit=h=>units[h.kind]||h.unit||'بار'
const kinds={check:'تیک روزانه',number:'مقدار عددی',time:'زمان و پومودورو',focus:'دقایق تمرکز',pomos:'پومودوروی کامل',tasks:'کارهای تکمیل‌شده',linked:'روزهای موفق یک عادت'}
const cycles={daily:'هر روز',custom:'روزهای مشخص',week:'هفتگی',month:'ماهانه'}
const icons={check:'check',number:'hash',time:'clock',focus:'timer',pomos:'timer',tasks:'list-checks',linked:'flame'}
const manual=h=>['check','number','time'].includes(h.kind)
const format=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]).replace('.', '٫')
function Editor({initial,items,helpers,save,close,archive}){
 const {Dialog,fa}=helpers
 const [h,set]=useState(initial)
 const change=patch=>set({...h,...patch})
 const {goal,kind,cycle,id}=h
 const noun=goal?'هدف':'عادت'
 const habits=items.filter(a=>!a.goal&&(!a.archived||a.id===h.link))
 return <Dialog title={(id?'ویرایش ':'ساخت ')+noun} close={close}><form className="editor habitEditor" onSubmit={e=>{e.preventDefault();if(h.title.trim())save({...h,title:h.title.trim(),target:kind==='check'?1:h.target,notified:h.reminder===initial.reminder?h.notified:null})}}>
 <label>عنوان {noun}<input required maxLength={70} value={h.title} placeholder={goal?'مثلاً مطالعهٔ هفتگی':'مثلاً پیاده‌روی'} onChange={e=>change({title:e.target.value})}/></label>
 <label>{goal?'روش اندازه‌گیری':'نوع عادت'}<select disabled={!!id} value={kind} onChange={e=>change({kind:e.target.value,target:({focus:300,time:25,linked:3,pomos:8,tasks:10})[e.target.value]||1})}>
 {(goal?['number','linked','focus','pomos','tasks']:['check','number','time']).map(k=><option key={k} value={k}>{kinds[k]}</option>)}</select></label>
 {kind==='linked'&&<label>عادت مرتبط<select required value={h.link||''} onChange={e=>change({link:+e.target.value})}><option value="">انتخاب عادت</option>{habits.map(a=><option value={a.id} key={a.id}>{a.title}</option>)}</select></label>}
 {kind!=='check'&&<div className="pair"><label>{goal?'هدف دوره':'هدف روزانه'}{kind!=='number'?' ('+unit(h)+')':''}<input type="number" step={kind==='number'?0.01:1} min={kind==='number'?0.01:1} max="10000000" required value={h.target||''} onChange={e=>change({target:+e.target.value})}/></label>
 {kind==='number'&&<label>واحد<input maxLength={16} placeholder="صفحه، لیوان، کیلومتر" value={h.unit} onChange={e=>change({unit:e.target.value})}/></label>}</div>}
 <label>تکرار<select value={cycle} onChange={e=>change({cycle:e.target.value})}>{(goal?['week','month']:['daily','week','custom']).map(k=><option value={k} key={k}>{cycles[k]}</option>)}</select></label>
 {cycle==='custom'&&<div className="habitWeek">{days.map((s,i)=><button type="button" aria-pressed={h.days.includes(i)} key={i} onClick={()=>change({days:h.days.includes(i)?h.days.filter(x=>x!==i):[...h.days,i]})}>{s}</button>)}</div>}
 {!goal&&cycle==='week'&&<label>تعداد روز موفق در هفته<select value={h.quota} onChange={e=>change({quota:+e.target.value})}>{days.map((_,i)=><option key={i} value={i+1}>{fa(i+1)} روز</option>)}</select></label>}
 <DayField label="تاریخ شروع" value={h.start} change={start=>change({start})} helpers={helpers}/>
 <label className="calCheck"><input type="checkbox" checked={!!h.reminder} onChange={e=>change({reminder:e.target.checked?'09:00':''})}/>یادآوری تا رسیدن به هدف</label>
 {h.reminder&&<input type="time" aria-label="ساعت یادآوری" value={h.reminder} onChange={e=>change({reminder:e.target.value})}/>}
 {kind==='time'&&<small>تمرکزهایی که از این عادت شروع می‌کنی به زمان دستی اضافه می‌شوند.</small>}
 {goal&&<small>هدف در هر دوره تکرار می‌شود. حساب دوره از شنبه یا اول ماه شمسی شروع می‌شود.</small>}
 {id&&<small>تغییر برنامه یا مقدار هدف، محاسبهٔ سابقه را هم تغییر می‌دهد.</small>}
 <footer>{!!id&&<Button type="button" onClick={()=>archive(initial)}>بایگانی</Button>}<span className="spacer"/><Button type="button" onClick={close}>انصراف</Button><Button variant="primary" type="submit" disabled={!h.title.trim()||cycle==='custom'&&!h.days.length}>ذخیرهٔ {noun}</Button></footer>
 </form></Dialog>
}
function Entry({h,date,close,save,helpers,map}){
 const {Dialog,fmt}=helpers
 const [value,set]=useState(String(h.entries[date]??''))
 const extra=amount(map,date)-(h.entries[date]||0)
 return <Dialog title={h.title} close={close}><form className="editor" onSubmit={e=>{e.preventDefault();save(+value)}}>
 <small>{fmt(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</small>
 <label>مقدار ثبت دستی ({unit(h)})<input autoFocus type="number" min="0" max="10000000" step="0.01" required value={value} onChange={e=>set(e.target.value)}/></label>
 {extra>0&&<small>{format(+extra.toFixed(2))} دقیقه تمرکز جداگانه اضافه می‌شود.</small>}
 <footer><Button type="button" onClick={()=>save(0)}>پاک کردن ثبت</Button><span className="spacer"/><Button type="button" onClick={close}>انصراف</Button><Button type="submit" variant="primary">ثبت مقدار</Button></footer></form></Dialog>
}
function History({h,map,today,helpers,close,record}){
 const {Dialog,Btn,fa,fmt}=helpers
 const [offset,set]=useState(0)
 const [first,last]=month(today,offset)
 const stats=useMemo(()=>streak(h,map,today),[h,map,today])
 const [picked,select]=useState(null)
 const at=picked||(last>today?today:last)
 const summary=progress(h,map,at)
 const list=[]
 for(let d=first;d<=last;d=move(d,1))list.push(d)
 const label=h.cycle==='week'?'هفته':h.cycle==='month'?'ماه':'روز'
 return <Dialog title={h.title} close={close}><div className="habitHistory">
 <div className="habitFacts"><span>استمرار فعلی<b>{fa(stats.current)} {label}</b></span><span>بهترین رکورد<b>{fa(stats.best)} {label}</b></span><span>موفقیت<b>{stats.trials?fa(Math.round(stats.hits/stats.trials*100))+'٪':'—'}</b></span></div>
 <div className="habitMonth"><Btn n="chevron-right" txt="ماه قبل" fn={()=>set(offset-1)}/><b>{fmt(first,{month:'long',year:'numeric'})}</b><Btn n="chevron-left" txt="ماه بعد" disabled={!offset} fn={()=>set(offset+1)}/></div>
 <div className="habitCalendar">{days.map(d=><small key={d}>{d[0]}</small>)}
 {Array.from({length:weekday(first)},(_,i)=><i key={i}/>)}
 {list.map(d=>{
   const live=d<=today&&scheduled(h,d),n=amount(map,d)
   const hit=live&&(h.goal?n>0:achieved(h,map,d))
   return <button key={d} disabled={!live} aria-current={d===today?'date':undefined} className={!live?'off':hit?'hit':n?'some':''} title={fmt(d)+' · '+format(n)+' '+unit(h)} onClick={()=>manual(h)&&!h.archived?record(h,d):select(d)}>{fmt(d,{day:'numeric'})}</button>
 })}</div>
 {at>=h.start&&<p className="habitHistoryTotal">{h.goal||h.cycle==='week'?fmt(summary.first,{day:'numeric',month:'short'})+' تا '+fmt(at,{day:'numeric',month:'short'}):fmt(at)} · {format(summary.value)} از {format(summary.target)} {h.cycle==='week'&&!h.goal?'روز':unit(h)}</p>}
 <small>{h.goal?'خانهٔ رنگی یعنی در آن روز پیشرفت ثبت شده.':'خانهٔ پر یعنی هدف روزانه محقق شده. رنگ کم‌رنگ یعنی بخشی از هدف انجام شده.'} {manual(h)&&!h.archived?'برای اصلاح ثبت روی روز بزن.':'برای دیدن پیشرفت تا یک روز روی آن بزن.'}</small>
 </div></Dialog>
}

export function Habits({askDelete,book,update,values,today,helpers,say,focus}){
 const {Title,Box,Btn,I,Seg,fa,fmt,nextId}=helpers
 const [tab,mode]=useState(0),[day,choose]=useState(today),[modal,open]=useState(null)
 const items=book.items
 const close=()=>open(null)
 const habits=items.filter(h=>!h.goal&&!h.archived&&scheduled(h,day)&&
   (h.cycle!=='week'||!progress(h,values.get(h.id),day).hit||amount(values.get(h.id),day)>0))
 const hit=habits.filter(h=>achieved(h,values.get(h.id),day)).length
 const goals=items.filter(h=>h.goal&&!h.archived)
 const active=items.filter(h=>!h.goal&&!h.archived)
 const rows=[habits,active,goals,items.filter(h=>h.archived)][tab]
 const streaks=useMemo(()=>new Map(items.map(h=>[h.id,streak(h,values.get(h.id),today).current])),[items,values,today])
 function save(h){
   if(!h.id&&!h.goal){choose(today);mode(scheduled(h,today)?0:1)}
   update(b=>({...b,items:h.id?b.items.map(a=>a.id===h.id?h:a):[...b.items,{...h,id:nextId()}]}))
   close()
 }
 function archive(h){
   save({...h,archived:!h.archived})
   say(h.archived?'به فهرست برگشت':'بایگانی شد',()=>update(b=>({...b,items:b.items.map(a=>a.id===h.id?{...a,archived:h.archived}:a)})))
 }
 function create(goal){
   open({editor:{title:'',goal,start:today,kind:goal?'number':'check',target:1,cycle:goal?'week':'daily',days:[0,1,2,3,4],quota:3,unit:'',entries:{},reminder:''}})
 }
 function log(h,date,value){
   const entries={...h.entries}
   if(value)entries[date]=value
   else delete entries[date]
   const old=h.entries[date]
   update(b=>({...b,items:b.items.map(a=>a.id===h.id?{...a,entries}:a)}))
   close()
   say(value?'ثبت شد':'ثبت پاک شد',()=>update(b=>({...b,items:b.items.map(a=>a.id===h.id?{...a,entries:{...a.entries,[date]:old||0}}:a)})))
 }
 function record(h,date){
   if(h.kind==='check')log(h,date,h.entries[date]?0:1)
   else open({entry:h,date})
 }
 const d=tab===0?day:today
 const inspect=h=>open({history:h})
 const card=h=>{
   const map=values.get(h.id),p=progress(h,map,d),ok=h.goal?p.hit:achieved(h,map,d)
   const ready=scheduled(h,d)&&!h.archived
   const value=h.goal?p.value:amount(map,d)
   const info=h.goal?cycles[h.cycle]+' · '+(h.kind==='linked'?items.find(a=>a.id===h.link)?.title:kinds[h.kind]):h.cycle==='week'?fa(p.value)+' از '+fa(p.target)+' روز هفته':h.cycle==='custom'?h.days.slice().sort().map(i=>days[i]).join('، '):'هر روز'
   return <div className={'habitItem'+(ok?' successful':'')} key={h.id}>
    <button className="habitName" onClick={()=>inspect(h)}><span><I n={icons[h.kind]}/></span><div><b>{h.title}</b><small>{d<h.start?'شروع از '+fmt(h.start):info}{h.reminder?' · '+fa(h.reminder):''}</small></div></button>
    <div className="habitMeter"><small>{format(value)} از {format(h.target)} {unit(h)}</small><i><i style={{width:Math.min(100,value*100/h.target)+'%'}}/></i></div>
    <button className="habitRun" title="تقویم و رکوردها" onClick={()=>inspect(h)}><I n="flame" s={17}/>{fa(streaks.get(h.id))} {h.cycle==='week'?'هفته':h.cycle==='month'?'ماه':'روز'}</button>
    <div className="tools">{h.archived?<Button size="sm" onClick={()=>archive(h)}>بازگردانی</Button>:<>
    {h.kind==='time'&&ready&&d===today&&<Btn n="play-circle" txt={'تمرکز برای '+h.title} fn={()=>focus(h)}/>}
    <Btn n="edit" txt={'ویرایش '+h.title} fn={()=>open({editor:h})}/>
    {manual(h)&&<Btn n={h.kind==='check'?(ok?'check':'plus'):'plus'} cls="habitAdd" disabled={!ready} txt={(h.kind==='check'&&ok?'لغو ثبت ':'ثبت ')+h.title} fn={()=>record(h,d)}/>}
    </>}<Btn n="trash" cls="f1" txt={'حذف '+h.title} fn={()=>askDelete({kind:'habit',habit:h,title:h.title})}/></div>
   </div>
 }
 return <div className="habitDesk">
 <Title text="عادت‌ها و اهداف" subtitle={fmt(today,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}>
 <Button variant="primary" iconStart={<I n="plus" s={18}/>} onClick={()=>create(tab===2)}>{tab===2?'هدف جدید':'عادت جدید'}</Button></Title>
 <Seg label="نمای عادت‌ها" opts={['برنامهٔ روز','همهٔ عادت‌ها','اهداف شخصی','بایگانی']} value={tab} change={mode}/>
 {tab===0&&<div className="habitSummary"><div><strong>{fa(hit)} از {fa(habits.length)} عادت</strong><small>{habits.length&&hit===habits.length?'همهٔ عادت‌های روز انجام شد':!habits.length?'برای این روز عادتی برنامه‌ریزی نشده':'پیشرفت روزانه'}</small></div>
 <div className="habitDates">{Array.from({length:7},(_,i)=>move(today,i-6)).map(x=><button key={x} aria-pressed={x===day} onClick={()=>choose(x)}><small>{x===today?'امروز':days[weekday(x)]}</small><b>{fmt(x,{day:'numeric'})}</b></button>)}</div></div>}
 <Box title={tab===0?fmt(day):['','همهٔ عادت‌ها','اهداف شخصی','بایگانی'][tab]} extra={<small>{fa(rows.length)} مورد</small>}>
 {rows.map(card)}
 {!rows.length&&<div className="habitEmpty"><I n={tab===3?'archive':'flame'} s={30}/><b>{tab===3?'بایگانی خالی است':tab===2?'اولین هدف هفتگی یا ماهانه‌ات را بساز':active.length?'برای این روز موردی نیست':'با یک عادت کوچک شروع کن'}</b>
 {tab!==3&&<small>{tab===2?'مثلاً ۱۰ پومودورو در هفته یا ۳۰۰ صفحه مطالعه در ماه':'از عادت جدید، تیک روزانه، مقدار عددی یا زمان را انتخاب کن.'}</small>}</div>}
 </Box>
 {tab!==3&&<small>برای دیدن تقویم و رکوردها روی عنوان بزن. {tab===2?'هدف‌های خودکار از سابقهٔ همین دوره محاسبه می‌شوند.':'شعله تعداد دوره‌های موفق پیاپی تا امروز را نشان می‌دهد.'}</small>}
 {modal?.editor&&<Editor initial={modal.editor} {...{helpers,items,save,archive,close}}/>}
 {modal?.entry&&<Entry h={modal.entry} date={modal.date} map={values.get(modal.entry.id)} save={n=>log(modal.entry,modal.date,n)} {...{helpers,close}}/>}
 {modal?.history&&<History h={modal.history} map={values.get(modal.history.id)} {...{today,helpers,close,record}}/>}
 </div>
}


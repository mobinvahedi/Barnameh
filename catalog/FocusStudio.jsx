import {Batch} from './Review.jsx'
import React,{useState} from 'react'
import {Button,Calendar} from '@kashi-ui/react'
import {presetList} from './cycles.js'
import {digits} from './Focus.jsx'
import {send} from '../desktop/storage.js'

export function Profiles({opts,configure,minutes,length,helpers,close}){
 const {Dialog,fa,I}=helpers
 const [o,set]=useState({...opts,minutes}),[name,rename]=useState('')
 function number(k,title,max=180){
   return <label>{title}<input type="number" min="1" max={max} required value={o[k]||''} onChange={e=>set({...o,[k]:+e.target.value})}/></label>
 }
 function check(k,title){
   return <label className="calCheck"><input type="checkbox" checked={o[k]} onChange={e=>set({...o,[k]:e.target.checked})}/>{title}</label>
 }
 return <Dialog title="تنظیمات تمرکز" close={close}><form className="editor studioPrefs" onSubmit={e=>{
   e.preventDefault()
   const {minutes:m,...next}=o
   if(name.trim())next.profiles=[...o.profiles,{name:name.trim(),minutes:m,short:o.short,long:o.long,count:o.count}]
   length(m);configure(prev=>({...next,round:prev.round%next.count}));close()
 }}>
 <div className="profileList">{[...presetList,...o.profiles].map((p,i)=><div key={i}><button type="button" onClick={()=>set({...o,minutes:p.minutes,short:p.short,long:p.long,count:p.count})}>{p.name} · {fa(p.minutes)}</button>
 {i>=presetList.length&&<button type="button" aria-label={'حذف '+p.name} onClick={()=>set({...o,profiles:o.profiles.filter(x=>x!==p)})}><I n="close" s={14}/></button>}</div>)}</div>
 <div className="pair">{number('minutes','تمرکز (دقیقه)')}{number('count','دوره تا استراحت بلند',12)}
 {number('short','استراحت کوتاه (دقیقه)',90)}{number('long','استراحت بلند (دقیقه)',120)}</div>
 <label>ذخیرهٔ زمان‌ها با نام دلخواه<input maxLength={32} placeholder="اختیاری" value={name} onChange={e=>rename(e.target.value)}/></label>
 {check('autoBreak','شروع خودکار استراحت بعد از تمرکز')}
 {o.autoBreak&&<small>در حالت خودکار، زمان اصلی ثبت می‌شود و شمارش زمان اضافه غیرفعال است.</small>}
 {check('autoWork','شروع خودکار تمرکز بعد از استراحت')}
 {number('goal','هدف روزانهٔ تمرکز (دقیقه)',1440)}
 <div className="pair"><label>صدای پایان<select value={o.tone} onChange={e=>set({...o,tone:+e.target.value})}>{['شفاف','بم','زیر'].map((s,i)=><option key={i} value={i}>{s}</option>)}</select></label>
 <label>بلندی صدا · {fa(o.volume)}٪<input type="range" min="0" max="100" value={o.volume} onChange={e=>set({...o,volume:+e.target.value})}/></label></div>
 <Button type="button" iconStart={<I n="bell" s={17}/>} onClick={()=>send('sample:'+o.volume+','+o.tone)}>آزمایش صدا</Button>
 <small>زمان‌های تازه از دورهٔ بعد اعمال می‌شوند. در خواب ویندوز، تمرکز فعال مکث می‌شود.</small>
 <footer><Button type="button" onClick={close}>انصراف</Button><Button type="submit" variant="primary">ذخیرهٔ تنظیمات</Button></footer>
 </form></Dialog>
}
function LogEditor({item,projects,tasks,helpers,close,apply}){
 const {Dialog,I,Btn,fa,fmt,key,date,today}=helpers
 const [d,day]=useState(item?.day||today),[picker,pick]=useState(false)
 const [m,mins]=useState(item?Math.floor(item.secs/60):25),[s,seconds]=useState(item?item.secs%60:0)
 const [target,select]=useState(item?'keep':'g')
 const [label,title]=useState(item?.title||'')
 const [remove,ask]=useState(false)
 function submit(e){
   e.preventDefault()
   const task=tasks.find(t=>'t'+t.id===target)
   const p=task?.p??(target.startsWith('p')?+target.slice(1):undefined)
   const obj=target==='keep'?item:{project:p,taskId:task?.id,type:task?2:p!=null?1:0}
   const secs=m*60+s
   apply({...obj,title:label.trim()||task?.title||projects[p]||'تمرکز عمومی',day:d,secs,manual:true,
     sessionId:item?.day===d?item?.sessionId:undefined,extra:item?.total?Math.max(0,secs-item.total):0})
 }
 return <Dialog title={item?'ویرایش جلسه':'ثبت دستی تمرکز'} close={close}><form className="editor" onSubmit={submit}>
 <label>موضوع جلسه<select value={target} onChange={e=>{select(e.target.value);title(e.target.value==='keep'?item.title:'')}}>
 {item&&<option value="keep">حفظ ارتباط فعلی</option>}<option value="g">تمرکز عمومی</option>
 <optgroup label="پروژه‌ها">{projects.map((p,i)=><option key={i} value={'p'+i}>{p}</option>)}</optgroup>
 <optgroup label="کارها">{tasks.map(t=><option key={t.id} value={'t'+t.id}>{t.title}</option>)}</optgroup></select></label>
 <label>عنوان جلسه<input value={label} onChange={e=>title(e.target.value)} placeholder="اختیاری"/></label>
 <button type="button" className="field" onClick={()=>pick(!picker)}><I n="calendar" s={18}/>{fmt(d,{day:'numeric',month:'long',year:'numeric'})}</button>
 {picker&&<Calendar value={date(d)} onChange={v=>{day(key(v));pick(false)}}/>}
 <div className="pair"><label>دقیقه<input type="number" required min="0" max={Math.max(1440,Math.floor((item?.secs||0)/60))} value={m} onChange={e=>mins(+e.target.value)}/></label>
 <label>ثانیه<input type="number" required min="0" max="59" value={s} onChange={e=>seconds(+e.target.value)}/></label></div>
 {item&&<small>تغییر مدت روی گزارش تمرکز و زمان ثبت‌شدهٔ پروژه اثر می‌گذارد.</small>}
 <footer>{item&&<Btn n="trash" txt="حذف جلسه" fn={()=>ask(true)}/>}<span className="spacer"/>
 <Button type="button" onClick={()=>remove?ask(false):close()}>انصراف</Button>
 {remove?<Button type="button" variant="danger" onClick={()=>apply(null)}>تأیید حذف جلسه</Button>:<Button type="submit" variant="primary" disabled={!m&&!s||d>helpers.key()}>ثبت جلسه</Button>}</footer>
 </form></Dialog>
}
export function FocusJournal({logs,workLogs,workDay,addLog,opts,helpers,projects,tasks,timer,say}){
 const {Box,I,Btn,Seg,fa,fmt,duration}=helpers
 const [all,mode]=useState(0),[editor,show]=useState(null)
 const daily=workLogs.filter(r=>r.day===workDay)
 const secs=daily.reduce((a,r)=>a+r.secs,0)
 const percent=Math.floor(secs/opts.goal/60*100)
 function apply(value){
   const item=editor.item
   addLog(rows=>item?rows.flatMap(r=>r===item?(value?[value]:[]):[r]):[value,...rows])
   say(value?'جلسه ثبت شد':'جلسه حذف شد',()=>{
     addLog(rows=>item?value?rows.map(r=>r===value?item:r):[item,...rows]:rows.filter(r=>r!==value))
   })
   show(null)
 }
 return <div className="stack journal">
 <Box title="هدف امروز" extra={<span>{fa(percent)}٪</span>}>
 <b>{duration(Math.floor(secs/60))}</b> <small>از {duration(opts.goal)}</small>
 <div className="goalTrack"><i style={{width:Math.min(100,percent)+'%'}}/></div>
 <small>{fa(daily.length)} جلسه · {percent>=100?'به هدف امروز رسیدی':duration(Math.ceil((opts.goal*60-secs)/60))+' باقی مانده'}</small></Box>
 <Box title="جلسه‌ها" extra={<Btn n="plus" txt="ثبت دستی تمرکز" fn={()=>show({})}/>}>
 <Seg opts={['امروز','همه']} label="سابقهٔ تمرکز" value={all} change={mode}/>
 <div className="journalRows"><Batch key={all} items={logs.map((r,i)=>i).filter(i=>all||workLogs[i].day===workDay)} render={i=>{
 const r=logs[i]
 const locked=timer?.finished&&r.sessionId===timer.sessionId
 return <button key={i} disabled={locked} onClick={()=>show({item:r})}><span><b>{r.title}</b><small>{fmt(workLogs[i].day,{day:'numeric',month:'short'})} · {locked?'در انتظار زمان اضافه':r.manual?'دستی':r.watch?'کرنومتر':'پومودورو'}</small></span><bdi dir="ltr">{digits(r.secs)}</bdi></button>
 }}/></div>
 {!((all?logs:daily).length)&&<p className="empty">هنوز جلسه‌ای ثبت نشده.</p>}</Box>
 {editor&&<LogEditor {...{projects,tasks,helpers,apply}} item={editor.item} helpers={{...helpers,today:workDay}} close={()=>show(null)}/>}
 </div>
}

import {PersonalReview,Batch} from './Review.jsx'
import {Trends,Achievements} from './Trends.jsx'
import React,{useState,useMemo} from 'react'
import {Button} from '@kashi-ui/react'
import {DayField} from './CalendarDesk.jsx'
import {ranges,kinds,interval,analyze,groups,span,hour,complete} from './analytics.js'
import {digits} from './Focus.jsx'
import {norm,tags} from './organize.js'

const weekdays=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']
const palette=['var(--ac)','#109988','#df9134']
function PeriodEditor({helpers,bounds,anchor,choose,close}){
 const {Dialog}=helpers
 const [a,start]=useState(bounds.from),[b,end]=useState(bounds.to)
 const error=b<a?'پایان بازه قبل از شروع است.':b>anchor?'پایان بازه باید حداکثر امروز باشد.':span(a,b)>3660?'بازه را به ۳۶۶۰ روز یا کمتر محدود کن.':''
 return <Dialog title="بازهٔ دلخواه" close={close}><div className="editor">
 <DayField value={a} label="از تاریخ" change={start} helpers={helpers}/>
 <DayField value={b} label="تا تاریخ" change={end} helpers={helpers}/>
 {error&&<small role="alert">{error}</small>}
 <footer><Button onClick={close}>انصراف</Button><Button variant="primary" disabled={!!error} onClick={()=>choose([a,b])}>اعمال بازه</Button></footer></div></Dialog>
}
export function Analytics({book,values,anchor,logs,tasks,projects,goal,boundary,helpers}){
 const {Title,Box,Seg,I,Btn,Dialog,fmt,fa,duration}=helpers
 const [review,showReview]=useState(false)
 const [range,setRange]=useState(0),[dates,setDates]=useState(null),[picker,pick]=useState(false)
 const [type,filter]=useState(0),[project,scope]=useState(''),[compare,toggle]=useState(true)
 const [detail,show]=useState(null),[tab,rank]=useState(0),[expanded,expand]=useState(false)
 const bounds=useMemo(()=>interval(anchor,range,dates),[anchor,range,dates])
 const {current:c,past:p,heat}=useMemo(()=>analyze(logs,tasks,bounds,type,project,boundary,goal),[logs,tasks,bounds,type,project,boundary,goal])
 const {from,to,count,previous,before}=bounds
 const short=d=>fmt(d,{day:'numeric',month:'short'}),full=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'})
 const label=(a,b)=>a===b?full(a):full(a)+' تا '+full(b)
 const time=n=>n>0&&n<60?fa(n)+' ثانیه':duration(Math.floor(n/60))
 const inspect=(name,rows,done=false)=>show({name,rows,done})
 const byId=new Map(tasks.map(t=>[t.id,t]))
 const projectName=i=>projects[i]||'پروژهٔ نامشخص'
 const breakdown=groups(c.items,r=>r.type)
 const peak=Math.max(1,...c.bars.map(b=>b.secs),...compare?p.bars.map(b=>b.secs):[])
 const scale=peak<=60?60:Math.ceil(peak/240)*240
 const heatPeak=Math.max(1,...Array.from(heat.values(),g=>g.secs))
 const untimed=c.items.filter(r=>hour(r)==null)
 const best=c.daily.reduce((a,b)=>a.secs>=b.secs?a:b)
 const ranked=groups(c.items.filter(r=>tab?r.type===2:r.type!==0),r=>tab===0?r.project:tab===1?r.taskId??r.title:norm(tags(byId.get(r.taskId)?.tag)[0])||'')
 const rankName=g=>tab===0?projectName(g.id):tab===1?byId.get(g.id)?.title||g.items[0].title:tags(byId.get(g.items[0].taskId)?.tag)[0]||'بدون برچسب'
 const diff=(a,b)=>a===b?'بدون تغییر':!b?'بدون سابقه در دورهٔ قبل':fa(Math.max(0.1,Math.round(Math.abs(a-b)/b*1000)/10))+'٪ '+(a>b?'بیشتر':'کمتر')
 function metric(icon,name,value,a,b,rows,done=false){
   return <button className="statTile" onClick={()=>inspect(name,rows,done)}>
    <span><I n={icon} s={18}/>{name}</span><strong>{value}</strong>
    <small>{compare?diff(a,b):done?'بر اساس زمان تکمیل':'نمایش جزئیات'}</small>
   </button>
 }
 const legend=(text,color)=><span className="legendKey"><i style={{background:color}}/>{text}</span>
 let arc=0
 const ring=breakdown.map(g=>{const start=arc;arc+=100*g.secs/c.secs;return palette[g.id]+' '+start+'% '+arc+'%'}).join(',')
 return <div className="analytics">
 <Title text="تحلیل بهره‌وری" subtitle={label(from,to)}>
 <Button onClick={()=>showReview(true)} iconStart={<I n="chart-column" s={17}/>}>گزارش شخصی</Button>
 <select aria-label="بازهٔ گزارش" value={range} onChange={e=>+e.target.value===6?pick(true):setRange(+e.target.value)}>
 {ranges.map((s,i)=><option value={i} key={i}>{s}</option>)}</select>
 <Btn n="calendar-range" txt="انتخاب بازهٔ دلخواه" fn={()=>pick(true)}/></Title>
 <div className="reportControls">
 <Seg label="نوع تمرکز" opts={['همه',...kinds]} value={type} change={n=>{filter(n);if(n===1)scope('')}}/>
 <select aria-label="پروژهٔ گزارش" disabled={type===1} value={project} onChange={e=>scope(e.target.value)}><option value="">همهٔ پروژه‌ها</option>{projects.map((name,i)=><option value={i} key={i}>{name}</option>)}</select>
 <label><input type="checkbox" checked={compare} onChange={e=>toggle(e.target.checked)}/>مقایسه با دورهٔ قبل</label>
 </div>
 <div className="statGrid">
 {metric('clock','تمرکز خالص',time(c.secs),c.secs,p.secs,c.items)}
 {metric('timer','پومودوروی کامل',fa(c.pomos),c.pomos,p.pomos,c.items.filter(complete))}
 {metric('calendar-today','روزهای فعال',fa(c.active)+' از '+fa(count),c.active,p.active,c.items)}
 {metric('check','کارهای تکمیل‌شده',fa(c.finished.length),c.finished.length,p.finished.length,c.finished,true)}
 </div>
 <Trends {...{logs,anchor,type,project,helpers,inspect}}/>
 <Achievements {...{logs,tasks,helpers}}/>
 <div className="reportPair">
 <Box title="روند تمرکز" extra={<Btn n="list" txt="ریز جلسه‌ها" fn={()=>inspect('ریز جلسه‌ها',c.items)}/>}>
 <div className="plotLegend">{legend('بازهٔ انتخابی','var(--ac)')}{compare&&legend('قبلی · '+label(previous,before),'var(--past)')}</div>
 <div className="axisWrap"><div className="axisLabels"><small>{scale===60?"ثانیه":"دقیقه"}</small>{[4,3,2,1,0].map(n=><span key={n}>{fa(scale*n/4/(scale===60?1:60))}</span>)}</div><div className="plotScroll"><div className="reportPlot" style={{minWidth:c.bars.length*24}}>
 {c.bars.map((bar,i)=>{
   const other=p.bars[i],title=label(bar.first,bar.last)+' · '+time(bar.secs)
   const tip=title+(compare?' | '+label(other.first,other.last)+' · '+time(other.secs):'')
   return <button key={i} title={tip} aria-label={tip} onClick={()=>inspect(title,bar.items)}>
   <i style={{height:bar.secs?Math.max(2,bar.secs/scale*100)+'%':0}}/>
   {compare&&<i style={{height:other.secs?Math.max(2,other.secs/scale*100)+'%':0}}/>}
   {(c.bars.length<=7||i%Math.ceil(c.bars.length/6)===0)&&<small>{c.bars.length<=7?short(bar.first):fmt(bar.first,{month:'numeric',day:'numeric'})}</small>}
   </button>
 })}</div></div></div>
 <div className="reportNote">{c.secs?'بیشترین تمرکز · '+full(best.id)+'، '+time(best.secs):'در این بازه جلسه‌ای ثبت نشده است.'}
 {compare&&<button onClick={()=>inspect('دورهٔ قبل · '+label(previous,before),p.items)}>دورهٔ قبل · {time(p.secs)}</button>}</div>
 </Box>
 <Box title="هدف روزانه" extra={<small>{time(goal*60)}</small>}>
 <div className="goalCircle" style={{'--arc':Math.min(100,c.progress)+'%'}}><span><strong>{fa(c.progress)}٪</strong>از هدف بازه</span></div>
 <button className="goalCaption" onClick={()=>show({name:"عملکرد روزانه",daily:true,rows:[]})}>هدف در {fa(c.reached)} روز محقق شد<small>میانگین روزانه · {time(Math.floor(c.secs/count))}</small><span>عملکرد روزانه</span></button>
 </Box></div>
 <Box title="نقشهٔ تمرکز" extra={<small>زمان خالص بر اساس ساعت شروع</small>}>
 <div className="heatScroll"><div className="heatGrid"><span/>{Array.from({length:24},(_,h)=><small key={h}>{fa(String(h).padStart(2,'0'))}</small>)}
 {weekdays.map((name,d)=><React.Fragment key={d}><small>{name}</small>
 {Array.from({length:24},(_,h)=>{
   const cell=heat.get(d*24+h)
   if(!cell)return <i key={h}/>
   const nameHour=name+' ساعت '+fa(h)+' · '+time(cell.secs)
   return <button key={h} title={nameHour} aria-label={nameHour} onClick={()=>inspect(nameHour,cell.items)} style={{'--heat':Math.round(20+80*cell.secs/heatPeak)+'%'}}/>
 })}</React.Fragment>)}</div></div>
 <div className="reportNote"><span className="heatKey">کم{[0,25,50,75,100].map(n=><i key={n} style={{'--heat':n+'%'}}/>)}زیاد</span>
 {!!untimed.length&&<button onClick={()=>inspect('بدون ساعت شروع',untimed)}>{fa(untimed.length)} جلسه بدون ساعت شروع</button>}</div></Box>
 <div className="reportPair">
 <Box title="زمان صرف‌شده" extra={<Seg label="تفکیک" opts={['پروژه','کار','برچسب']} value={tab} change={n=>{rank(n);expand(false)}}/>}>
 {tab===2&&<small>بر اساس اولین برچسب فعلی هر کار</small>}
 {ranked.slice(0,expanded?undefined:5).map((g,i)=><button key={i} className="reportRank" onClick={()=>inspect(rankName(g),g.items)}>
 <span>{rankName(g)}{tab===1&&<small> · {projectName(g.items[0].project)}</small>}</span><b>{time(g.secs)}</b><i><i style={{width:100*g.secs/ranked[0].secs+'%'}}/></i></button>)}
 {!ranked.length&&<p className="empty">جلسهٔ مرتبطی در این بازه نیست.</p>}
 {ranked.length>5&&<Button size="sm" onClick={()=>expand(!expanded)}>{expanded?'نمایش کمتر':'نمایش همه'}</Button>}
 </Box>
 <Box title="سهم انواع تمرکز">
 <div className="goalCircle splitCircle" style={{background:c.secs?'conic-gradient('+ring+')':undefined}}><span><strong>{fa(c.items.length)}</strong>جلسه</span></div>
 {breakdown.map(g=><button className="splitRow" key={g.id} onClick={()=>inspect(kinds[g.id],g.items)}>{legend(kinds[g.id],palette[g.id])}<b>{time(g.secs)}</b></button>)}
 </Box></div>
 <details className="reportHelp"><summary>روش محاسبهٔ گزارش</summary>
 روز کاری از {fa(boundary)} شروع می‌شود. کل زمان جلسه به روز کاری شروع آن تعلق دارد. هدف فعلی برای همهٔ روزهای بازه اعمال می‌شود. دورهٔ قبل دقیقاً {fa(count)} روز است. هر ستون حداکثر {fa(Math.ceil(count/30))} روز را نشان می‌دهد. کارهای تکمیل‌شده بر اساس زمان ثبت تکمیل و پروژه شمارش می‌شوند و مستقل از نوع تمرکز هستند. جلسه‌های دستی، کرنومتر و دوره‌های ناقص در زمان خالص حساب می‌شوند و از شمار پومودوروهای کامل کنار گذاشته می‌شوند.</details>
 {review&&<PersonalReview data={{book,values,anchor,logs,tasks,projects,goal,boundary}} helpers={helpers} close={()=>showReview(false)}/>}
 {picker&&<PeriodEditor {...{helpers,bounds,anchor}} choose={v=>{setDates(v);setRange(6);pick(false)}} close={()=>pick(false)}/>}
 {detail&&<Dialog title={detail.name} close={()=>show(null)} drawer>{detail.daily?<div className="dailyStats"><small>هدف روزانه · {duration(goal)}</small>
 {c.daily.slice().reverse().map(d=><button key={d.id} onClick={()=>inspect(full(d.id),d.items)}><span>{full(d.id)}</span><b>{time(d.secs)}</b><small>{fa(d.items.length)} جلسه</small><span>{fa(Math.floor(100*d.secs/(60*goal)))}٪</span><i><i style={{width:Math.min(100,100*d.secs/(60*goal))+'%'}}/></i></button>)}</div>:<div className="reportDetails">
 {!detail.rows.length&&<p className="empty">موردی برای نمایش نیست.</p>}
 <Batch items={detail.rows} render={(r,i)=><div key={i}><b>{r.title}</b><small>{full(r.day)} · {detail.done?projectName(r.p):r.type?projectName(r.project):kinds[0]}
 {!detail.done&&<> · {r.manual?'دستی':r.watch?'کرنومتر':complete(r)?'پومودورو':'نیمه‌کاره'}</>}</small>
 {!detail.done&&<bdi dir="ltr">{digits(r.secs)}</bdi>}</div>}/></div>}</Dialog>}
 </div>
}

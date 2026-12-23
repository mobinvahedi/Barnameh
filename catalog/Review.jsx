import React,{useMemo,useState} from 'react'
import {review} from './review.js'
export function PersonalReview({data,helpers,close}){
 const {Dialog,Seg,Btn,fa,fmt,duration,I}=helpers
 const [mode,select]=useState(0),[offset,go]=useState(0)
 const {current:c,past:p,interval:w,best,top,wins}=useMemo(()=>review(data,mode,offset),[data,mode,offset])
 const date=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'})
 const time=n=>n>0&&n<60?fa(n)+' ثانیه':duration(Math.floor(n/60))
 const max=Math.max(60,best.secs)
 const delta=c.secs-p.secs
 return <Dialog title="گزارش شخصی" drawer close={close}><div className="personalReport">
 <Seg label="دورهٔ گزارش شخصی" opts={['هفتگی','ماهانه']} value={mode} change={i=>{select(i);go(0)}}/>
 <div className="reviewDates"><Btn n="chevron-right" txt="گزارش قبلی" fn={()=>go(offset-1)}/><b>{date(w.from)} تا {date(w.to)}</b><Btn n="chevron-left" txt="گزارش بعدی" disabled={!offset} fn={()=>go(offset+1)}/></div>
 <div className="reviewHero"><small>تمرکز خالص در {fa(w.count)} روز</small><strong>{time(c.secs)}</strong>
 <p>{delta?time(Math.abs(delta))+(delta>0?' بیشتر':' کمتر')+' از دورهٔ قبل':'برابر با دورهٔ قبل'}</p>
 <div className="reviewBars">{c.daily.map(d=><i key={d.id} title={date(d.id)+' · '+time(d.secs)} style={{height:Math.max(3,100*d.secs/max)+'%',opacity:d.secs?1:.18}}/>)}</div>
 <small>دورهٔ مقایسه · {date(w.previous)} تا {date(w.before)}</small></div>
 <div className="reviewGrid">{[['timer','پومودوروی کامل',c.pomos],['check','کار تکمیل‌شده',c.finished.length],['flame','روز فعال',c.active],['star','روز رسیدن به هدف',c.reached]].map(([icon,label,value])=><div key={icon}><I n={icon} s={18}/><b>{fa(value)}</b><small>{label}</small></div>)}</div>
 {best.secs>0?<p>بیشترین تمرکز در {date(best.id)} با {time(best.secs)} ثبت شده. میانگین روزانه‌ات {time(Math.floor(c.secs/w.count))} بوده.</p>:<p>در این دوره هنوز زمان تمرکزی ثبت نشده.</p>}
 {top.length>0&&<section><h3>پروژه‌های برتر از نظر زمان تمرکز</h3>{top.map(g=><div key={g.id}><span>{data.projects[g.id]||'پروژهٔ نامشخص'}</span><b>{time(g.secs)}</b></div>)}</section>}
 {wins.length>0&&<section><h3>روزهای موفق عادت‌های فعال</h3>{wins.map((h,i)=><div key={i}><span>{h.title}</span><b>{fa(h.days)} روز</b></div>)}</section>}
 <small>این گزارش همهٔ پروژه‌ها را پوشش می‌دهد. هفته از شنبه و ماه از روز اول شمسی شروع می‌شود. دورهٔ جاری تا امروز محاسبه شده است.</small>
 </div></Dialog>
}
export function Batch({items,render,size=70}){
 const [limit,more]=useState(size)
 return <>{items.slice(0,limit).map(render)}{items.length>limit&&<button type="button" className="loadRows" onClick={()=>more(limit+size)}>نمایش بیشتر · {(items.length-limit).toLocaleString('fa-IR')} مورد باقی‌مانده</button>}</>
}

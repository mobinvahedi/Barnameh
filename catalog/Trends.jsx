import {score} from './review.js'
import React,{useState,useMemo} from 'react'
import {toJalali,toGregorian,toISODate} from '@kashi-ui/persian'
import {move,span,complete,total} from './analytics.js'
import {saturday,month} from './habits.js'

export function Trends({logs,anchor,type,project,helpers,inspect}){
 const {Box,Btn,Seg,fmt,fa,duration}=helpers
 const [mode,set]=useState(1),[offset,go]=useState(0),[picked,pick]=useState(null)
 const {jy}=toJalali(new Date(anchor+'T12:00'))
 const start=mode===0?move(saturday(anchor),offset*7):mode===1?month(anchor,offset)[0]:toISODate(toGregorian(jy+offset,1,1))
 const end=mode===0?move(start,6):mode===1?month(start)[1]:move(toISODate(toGregorian(jy+offset+1,1,1)),-1)
 const until=end<anchor?end:anchor
 const rows=logs.filter(r=>r.day>=start&&r.day<=until&&(!type||r.type===type-1)&&(project===''||String(r.project)===project))
 const buckets=useMemo(()=>Array.from({length:mode===2?12:span(start,end)},(_,i)=>{
   const [day,last]=mode===2?month(start,i):[move(start,i),move(start,i)]
   return {day,last,label:mode===2?fmt(day,{month:'short'}):mode===1?fa(i+1):fmt(day,{weekday:'short'})}
 }),[start,end,mode])
 const points=buckets.filter(b=>b.day<=until).map(b=>{
   const items=rows.filter(r=>r.day>=b.day&&r.day<=b.last)
   return {...b,items,secs:total(items)}
 })
 const max=Math.max(60,...points.map(b=>b.secs))
 const time=n=>n&&n<60?fa(n)+' ثانیه':duration(Math.floor(n/60))
 const x=i=>1000*i/(buckets.length-1)
 const y=i=>200-185*points[i].secs/max
 const path=points.map((b,i)=>i?'C'+(x(i-1)+x(i))/2+' '+y(i-1)+' '+(x(i-1)+x(i))/2+' '+y(i)+' '+x(i)+' '+y(i):'M0 '+y(0)).join(' ')
 const title=mode===2?fa(jy+offset):mode===1?fmt(start,{month:'long',year:'numeric'}):[start,end].map(d=>fmt(d,{day:'numeric',month:'short',year:'numeric'})).join(' تا ')
 const name=b=>fmt(b.day,mode===2?{month:'long',year:'numeric'}:{day:'numeric',month:'long'})+' · '+time(b.secs)
 function change(n){go(n);pick(null)}
 return <Box cls="trendCard" title="روند زمانی" extra={<div className="tools"><Btn n="chevron-right" txt="دورهٔ قبلی نمودار" fn={()=>change(offset-1)}/><b>{title}</b><Btn n="chevron-left" txt="دورهٔ بعدی نمودار" disabled={!offset} fn={()=>change(offset+1)}/></div>}>
 <div className="trendMode"><Seg label="مقیاس روند" opts={['هفته','ماه','سال']} value={mode} change={n=>{set(n);change(0)}}/></div>
 <div className="trendCanvas" dir="ltr">
 <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="var(--ac)" stopOpacity=".4"/><stop offset="1" stopColor="var(--ac)" stopOpacity=".025"/></linearGradient></defs>
 <path d={path+'L'+x(points.length-1)+' 200 L0 200Z'} fill="url(#trendFill)"/>
 <path d={path} fill="none" stroke="var(--ac)" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round"/></svg>
 {buckets.map((b,i)=><React.Fragment key={b.day}>
 {(mode!==1||i%2===0)&&<small dir="rtl" style={{left:x(i)/10+'%'}}>{b.label}</small>}
 {points[i]&&<button style={{left:x(i)/10+'%',top:y(i)/2+'%'}} title={name(points[i])} aria-label={name(points[i])} onFocus={()=>pick(i)} onMouseEnter={()=>pick(i)} onClick={()=>inspect(name(points[i]),points[i].items)}/>}
 </React.Fragment>)}</div>
 <div className="trendFoot"><span>میانگین روزانه <b>{time(Math.floor(total(rows)/span(start,until)))}</b></span><small>{points[picked]?name(points[picked]):'برای دیدن جلسه‌ها روی نقطه بزن'}</small><span>جمع دوره <b>{time(total(rows))}</b></span></div>
 <small>دورهٔ این نمودار مستقل از بازهٔ بالاست. فیلتر پروژه و نوع تمرکز روی آن اعمال می‌شود.</small>
 </Box>
}

export function Achievements({logs,tasks,helpers}){
 const {I,fa}=helpers
 const {xp,level,next,progress,pomos,done,minutes,best,planned,days,projects}=useMemo(()=>score(logs,tasks),[logs,tasks])
 const badges=[
 ['timer','اولین قدم',pomos,1,'پومودوروی کامل','#5362dc'],
 ['flame','روی دور',best,3,'روز تمرکز پیاپی','#db6926'],
 ['check','کارتمام‌کن',done,10,'کار تکمیل‌شده','#078570'],
 ['star','تمرکز عمیق',Math.floor(minutes/60),10,'ساعت تمرکز','#9660d6'],
 ['calendar-today','هفتهٔ پیوسته',best,7,'روز تمرکز پیاپی','#247ec6'],
 ['chart-bar','صدتایی',pomos,100,'پومودوروی کامل','#bc7b17'],
 ['calendar-clock','خوش‌قول',planned,10,'تحویل به‌موقع','#287bb5'],
 ['folder','چندمسیره',projects,3,'پروژه با تمرکز','#ac4c79'],
 ['flame','یک ماه استمرار',best,30,'روز تمرکز پیاپی','#d75032'],
 ['chart-column','قدم‌های مداوم',days,50,'روز فعال','#168983'],
 ['list-checks','به خط پایان',done,100,'کار تکمیل‌شده','#7245be'],
 ['clock','صد ساعت',Math.floor(minutes/60),100,'ساعت تمرکز','#b37619']]
 const earned=badges.filter(([, ,n,t])=>n>=t).length
 return <details className="badgeCase box"><summary><I n="star"/>نشان‌های من <span className="levelChip">سطح {fa(level)}</span><small>{fa(earned)} از {fa(badges.length)} نشان</small><I n="chevron-down"/></summary>
 <header className="xpPanel"><strong>سطح {fa(level)} · <bdi dir="ltr">{fa(xp)} XP</bdi></strong><span>{fa(next-xp)} امتیاز تا سطح بعد</span><i role="progressbar" aria-label="پیشرفت سطح" aria-valuenow={progress}><i style={{width:progress+'%'}}/></i></header>
 <p>هر دقیقه تمرکز ۱ امتیاز، هر پومودوروی کامل ۵ امتیاز اضافه و هر کار تکمیل‌شده ۱۰ امتیاز دارد. سطح و نشان‌ها از کل سوابق فعلی محاسبه می‌شوند.</p>
 <div>{badges.map(([icon,name,n,t,unit,color])=><section key={name} style={{'--badge':color}} className={n>=t?'earned':''}>
 <div className="medal"><I n={icon} s={26}/></div><b>{name}</b>
 <small>{fa(Math.min(n,t))} از {fa(t)} {unit}</small><i><i style={{width:Math.min(100,n*100/t)+'%'}}/></i>
 </section>)}</div></details>
}

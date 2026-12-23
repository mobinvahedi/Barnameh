import React,{useState as state} from 'react'
import {Button,Calendar} from '@kashi-ui/react'

export function Sections({Dialog,Btn,I,close,items,save,colors,nextId}){
 const [rows,set]=state(items),[name,rename]=state('')
 const duplicate=s=>rows.filter(r=>r.name.trim()===s.trim()).length>1
 const invalid=rows.some(r=>!r.name.trim()||duplicate(r.name))
 function add(){
   if(!name.trim()||rows.some(r=>r.name.trim()===name.trim()))return
   set([...rows,{id:nextId(),name:name.trim(),color:rows.length%colors.length}])
   rename('')
 }
 function swap(i,j){
   const list=rows.slice()
   ;[list[i],list[j]]=[list[j],list[i]]
   set(list)
 }
 const edit=(i,patch)=>set(rows.map((r,j)=>i===j?{...r,...patch}:r))
 return <Dialog title="بخش‌های پروژه" close={close}><div className="stack">
  <form className="newSection" onSubmit={e=>{e.preventDefault();add()}}>
   <input autoFocus aria-label="نام بخش جدید" maxLength={54} value={name} onChange={e=>rename(e.target.value)} placeholder="مثلاً طراحی یا توسعه"/>
   <Button type="submit" iconStart={<I n="plus" s={16}/>} disabled={!name.trim()||rows.some(r=>r.name.trim()===name.trim())}>افزودن</Button>
  </form>
  <div className="sectionNames">{rows.map((r,i)=><div key={r.id}>
   <button className="sectionHue" aria-label="تغییر رنگ بخش" title="تغییر رنگ بخش" onClick={()=>edit(i,{color:(r.color+1)%colors.length})}><span style={{background:colors[r.color]}}/></button>
   <input aria-label="نام بخش" maxLength={54} value={r.name} onChange={e=>edit(i,{name:e.target.value})}/>
   <Btn n="arrow-up" txt="انتقال به بالا" disabled={!i} fn={()=>swap(i,i-1)}/>
   <Btn n="arrow-up" cls="down" txt="انتقال به پایین" disabled={i===rows.length-1} fn={()=>swap(i,i+1)}/>
   <Btn n="trash" txt="حذف بخش" fn={()=>set(rows.filter(a=>a!==r))}/>
  </div>)}</div>
  <small>{invalid?'نام بخش باید یکتا و غیرخالی باشد.':'با حذف بخش، کارهایش در «بدون بخش» می‌مانند.'}</small>
  <Button variant="primary" disabled={invalid||!!name.trim()} onClick={()=>save(rows.map(r=>({...r,name:r.name.trim()})))}>ذخیرهٔ بخش‌ها</Button>
 </div></Dialog>
}

const currency=new Intl.NumberFormat('fa-IR')
const digits=s=>s.replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)%16).replace(/[,،٬\s]/g,'')
const valid=s=>/^\d+$/.test(s)&&Number.isSafeInteger(Number(s))&&Number(s)>0&&Number(s)<=999999999999
const money=n=><bdi>{currency.format(n)} تومان</bdi>

function Transaction({initial,close,Dialog,save,remove,helpers}){
 const [entry,change]=state(initial),[show,pick]=state(false),[confirm,ask]=state(false)
 const {date,key,fmt,I}=helpers
 const amount=digits(String(entry.amount))
 const title=entry.type==='paid'?'دریافتی':'هزینه'
 const submit=e=>{
   e.preventDefault()
   if(valid(amount))save({...entry,title:entry.title.trim()||title,amount:Number(amount)})
 }
 return <Dialog title={(initial.id?'ویرایش ':'ثبت ')+title} close={close}>
 {confirm?<div className="stack"><p>ثبت «{initial.title}» به مبلغ {money(initial.amount)} حذف شود؟</p>
  <Button variant="danger" onClick={remove}>حذف تراکنش</Button><Button onClick={()=>ask(false)}>انصراف</Button></div>:
 <form className="stack" onSubmit={submit}>
  <label>شرح<input autoFocus maxLength={100} value={entry.title} onChange={e=>change({...entry,title:e.target.value})}/></label>
  <label>مبلغ به تومان<input required inputMode="numeric" value={entry.amount} onChange={e=>change({...entry,amount:e.target.value})}/></label>
  {amount&&<small>{valid(amount)?money(+amount):'مبلغ صحیح و مثبت تا ۱۲ رقم وارد کن.'}</small>}
  <label>تاریخ<button type="button" className="field" onClick={()=>pick(!show)} aria-expanded={show}><I n="calendar" s={17}/>{fmt(entry.day,{year:'numeric',month:'long',day:'numeric'})}</button></label>
  {show&&<Calendar value={date(entry.day)} onChange={d=>{change({...entry,day:key(d)});pick(false)}}/>}
  <Button type="submit" variant="primary" disabled={!valid(amount)}>ذخیرهٔ تراکنش</Button>
  {initial.id&&<Button type="button" onClick={()=>ask(true)}>حذف تراکنش</Button>}
 </form>}</Dialog>
}
export function Finance({info,update,helpers,seconds}){
 const {Dialog,I,Btn,fmt,nextId,key}=helpers
 const [draft,set]=state(null),[contract,setContract]=state(null)
 const rows=info.entries||[]
 const received=rows.reduce((n,r)=>n+(r.type==='paid'?r.amount:0),0)
 const spent=rows.reduce((n,r)=>n+(r.type==='spent'?r.amount:0),0)
 const balance=(info.contract||0)-received
 function change(entries){update({entries});set(null)}
 function save(r){change(r.id?rows.map(a=>a.id===r.id?r:a):[{...r,id:nextId()},...rows])}
 const total=digits(contract??'')
 return <div className="finance">
  <div className="figures">
   <div><small>مبلغ قرارداد<Btn n="edit" txt="ویرایش مبلغ قرارداد" size={16} fn={()=>setContract(String(info.contract||''))}/></small><b>{info.contract?money(info.contract):'تعیین نشده'}</b></div>
   <div><small>دریافتی</small><b>{money(received)}</b></div>
   <div><small>{balance<0&&info.contract?'مازاد دریافتی':'ماندهٔ قرارداد'}</small><b>{info.contract?money(Math.abs(balance)):'—'}</b></div>
   <div><small>هزینه‌ها</small><b>{money(spent)}</b></div>
  </div>
  <div className="net"><span>خالص دریافتی {money(received-spent)}</span>{seconds>=60&&<span>دریافتی به ازای ساعت تمرکز {money(Math.round(received*3600/seconds))}</span>}</div>
  <header className="ledgerHead"><h2>تراکنش‌ها</h2><div className="tools">
   <Button iconStart={<I n="plus" s={17}/>} onClick={()=>set({type:'spent',amount:'',title:'',day:key()})}>ثبت هزینه</Button>
   <Button variant="primary" iconStart={<I n="plus" s={17}/>} onClick={()=>set({type:'paid',amount:'',title:'',day:key()})}>ثبت دریافتی</Button></div>
  </header>
  {!rows.length&&<p className="empty">هنوز تراکنشی برای این پروژه ثبت نشده.</p>}
  {rows.slice().sort((a,b)=>b.day.localeCompare(a.day)).map(r=><button type="button" className="ledgerRow" key={r.id} onClick={()=>set(r)}>
   <span><b>{r.title}</b><small>{r.type==='paid'?'دریافتی':'هزینه'} · {fmt(r.day,{day:'numeric',month:'long',year:'numeric'})}</small></span>
   <strong className={r.type}>{money(r.amount)}</strong><I n="edit" s={17}/></button>)}
  {contract!==null&&<Dialog close={()=>setContract(null)} title="مبلغ قرارداد"><form className="stack" onSubmit={e=>{e.preventDefault();if(!total||valid(total)){update({contract:+total});setContract(null)}}}>
   <label>مبلغ قرارداد به تومان<input autoFocus inputMode="numeric" value={contract} onChange={e=>setContract(e.target.value)}/></label>
   <small>{!total?'برای برداشتن مبلغ قرارداد، فیلد را خالی بگذار.':valid(total)?money(+total):'مبلغ صحیح و مثبت تا ۱۲ رقم وارد کن.'}</small>
   <Button type="submit" variant="primary" disabled={!!total&&!valid(total)}>ذخیرهٔ مبلغ</Button>
  </form></Dialog>}
  {draft&&<Transaction {...{initial:draft,Dialog,save,helpers}} close={()=>set(null)} remove={()=>change(rows.filter(a=>a.id!==draft.id))}/>}
 </div>
}

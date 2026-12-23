import {Batch} from './Review.jsx'
import React,{useState} from 'react'
import {Button} from '@kashi-ui/react'
import {emptyFilter,filterRows,recommend,tags,unique,norm} from './organize.js'
const palette=['#5856d6','#1267c5','#128578','#aa4278','#bc6327','#a04545','#7749b5','#397841']
const zones=['دسته‌بندی نشده','مهم و فوری','مهم و غیرفوری','فوری و کم‌اهمیت','کم‌اهمیت و غیرفوری']
function Select({label,options,value,change}){
 return <label>{label}<select aria-label={label} value={value??''} onChange={e=>change(e.target.value)}>{options.map(([id,text])=><option value={id} key={id}>{text}</option>)}</select></label>
}
const choices=list=>list.map((name,i)=>[i,name])
const energies=[['','تعیین نشده'],[1,'کم'],[2,'متوسط'],[3,'زیاد']]
export function Extras({t,set,items}){
 const names=tags(t.tag),has=n=>names.some(x=>norm(x)===norm(n))
 return <>
 {!!items.length&&<details className="tagPicker"><summary>انتخاب از برچسب‌ها</summary><div className="chipList">{items.filter(a=>!a.archived).map(a=><button type="button" key={a.name} aria-pressed={has(a.name)} onClick={()=>set({...t,tag:(has(a.name)?names.filter(x=>norm(x)!==norm(a.name)):[...names,a.name]).join('، ')})}><i style={{background:a.color}}/>{a.name}</button>)}</div></details>}
 <details className="dateMore"><summary>اهمیت، فوریت و انرژی</summary><div className="dateBody">
 <Select label="ماتریس آیزنهاور" value={t.quadrant||0} options={choices(zones)} change={v=>set({...t,quadrant:+v})}/>
 <Select label="انرژی لازم" value={t.energy||''} options={energies} change={v=>set({...t,energy:+v})}/>
 </div></details></>
}
export function Badges({text,items,fa}){
 const names=tags(text)
 return <>{names.slice(0,2).map(name=>{
   const a=items.find(a=>norm(a.name)===norm(name))
   return <span key={name} className="tag orgTag"><i style={{background:a?.color||'var(--ac)'}}/>{a?.name||name}</span>
 })}{names.length>2&&<span title={names.join('، ')}>+{fa(names.length-2)}</span>}</>
}
function Manager({items,helpers,close,modify,filter}){
 const {Dialog,Btn,I,fa}=helpers
 const [a,pick]=useState(null),[merge,target]=useState(''),[deleting,del]=useState(false),[q,search]=useState('')
 function select(item){pick(item);target('');del(false)}
 const other=items.filter(x=>x.name!==a?.original)
 const valid=a&&norm(a.name)&&!/[#،,;؛]/.test(a.name)&&!other.some(x=>norm(x.name)===norm(a.name))
 const visible=items.filter(x=>norm(x.group+' '+x.name).includes(norm(q)))
 return <Dialog title="مدیریت برچسب‌ها" close={close}>{!a?<div className="stack">
 <div className="calFlex"><input type="search" aria-label="جست‌وجوی برچسب" value={q} placeholder="نام یا گروه" onChange={e=>search(e.target.value)}/><Button iconStart={<I n="plus" s={16}/>} onClick={()=>select({name:'',group:'',color:palette[0]})}>برچسب جدید</Button></div>
 <div>{visible.map(x=><div className="tagItem" key={x.name}><i style={{background:x.color}}/><button onClick={()=>filter(x.name)}>{x.name}<small>{x.group||'بدون گروه'} · {fa(x.count)} کار {x.archived?'· بایگانی':x.pin?'· سنجاق‌شده':''}</small></button><Btn n="edit" txt={'ویرایش '+x.name} fn={()=>select({...x,original:x.name})}/></div>)}{!visible.length&&<p className="empty">برچسبی پیدا نشد.</p>}</div>
 </div>:<form className="editor" onSubmit={e=>{e.preventDefault();if(valid&&!merge&&!deleting)modify(a,'save')}}>
 <label>نام برچسب<input required maxLength={54} value={a.name} onChange={e=>pick({...a,name:e.target.value})}/></label>
 {!!a.name&&!valid&&<small className="warning">نام تکراری یا دارای جداکننده است.</small>}
 <label>گروه<input maxLength={54} value={a.group||''} onChange={e=>pick({...a,group:e.target.value})}/></label>
 <div className="swatches">{palette.map((c,i)=><button type="button" aria-label={'رنگ '+fa(i+1)} key={c} style={{background:c}} aria-pressed={a.color===c} onClick={()=>pick({...a,color:c})}>{a.color===c&&<I n="check" s={16}/>}</button>)}</div>
 <div className="calFlex">{[['pin','سنجاق'],['archived','بایگانی']].map(([key,title])=><label key={key} className="calCheck"><input type="checkbox" checked={!!a[key]} onChange={e=>pick({...a,[key]:e.target.checked})}/>{title}</label>)}</div>
 {a.original&&!!other.length&&<Select label="ادغام در برچسب دیگر" options={[['','بدون ادغام'],...other.map(x=>[x.name,x.name])]} value={merge} change={v=>{target(v);del(false)}}/>}
 {(merge||deleting)&&<p className="calWarn">{deleting?'برچسب از کارها و فیلترها حذف می‌شود. کارها باقی می‌مانند.':'برچسب «'+a.original+'» در همهٔ کارها و فیلترها با «'+merge+'» جایگزین می‌شود.'}</p>}
 <footer>{a.original&&!merge&&!deleting&&<Btn n="trash" txt="حذف برچسب" fn={()=>del(true)}/>}<span className="spacer"/><Button type="button" onClick={()=>select(null)}>بازگشت</Button>
 {merge||deleting?<Button type="button" variant="danger" onClick={()=>modify(a,deleting?'delete':'merge',merge)}>{deleting?'تأیید حذف':'تأیید ادغام'}</Button>:<Button type="submit" disabled={!valid} variant="primary">ذخیرهٔ برچسب</Button>}</footer></form>}</Dialog>
}
export function Organizer({tasks,projects,helpers,graph,items,org,setOrg,modify,update,row,edit,start,move,say,f,setF}){
 const {Title,Dialog,Btn,I,fa,Seg,today,shift,nextId,fmt}=helpers
 const [modal,open]=useState(''),[name,rename]=useState(''),[expanded,expand]=useState(false)
 const time=f.time||'',energy=f.energy||''
 const budget=time=>change({time}),power=energy=>change({energy})
 const change=patch=>setF({...f,...patch})
 const close=()=>open('')
 const rows=filterRows(tasks,f,{projects,today,shift,graph})
 const best=recommend(rows,graph,today,time,energy)
 const pinned=[...org.views].sort((a,b)=>Number(!!b.pin)-Number(!!a.pin))
 const saveViews=views=>setOrg({...org,views})
 const select=(key,label,options)=><Select {...{options,label}} value={f[key]} change={v=>change({[key]:v})}/>
 const active=items.filter(x=>!x.archived||f.tags.includes(x.name)).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)||(a.group||'').localeCompare(b.group||'','fa'))
 const applyZone=(id,n)=>{
   if(!rows.some(t=>t.id===id)||tasks.find(t=>t.id===id)?.quadrant===n)return
   update(tasks.map(t=>t.id===id?{...t,quadrant:n}:t),'جای کار در ماتریس تغییر کرد')
 }
 return <div className="organizer">
 <Title text="سازمان‌دهی" subtitle="کارها را پیدا کن و برای قدم بعدی تصمیم بگیر.">
 <Button iconStart={<I n="tag" s={17}/>} onClick={()=>open('tags')}>برچسب‌ها</Button>
 <Button variant="primary" iconStart={<I n="archive" s={17}/>} onClick={()=>{rename('');open('save')}}>ذخیرهٔ نما</Button></Title>
 {!!pinned.length&&<div className="chipList viewsList">{pinned.map(v=><div className="savedChip" key={v.id}>
 <button onClick={()=>{setF(v.filter);expand(true)}}>{v.pin&&<I n="pin" s={14}/>}{v.name}</button>
 <Btn n="more" size={16} txt={'تنظیمات '+v.name} fn={()=>{rename(v.name);open(v)}}/></div>)}</div>}
 <div className="orgTools"><label className="lookup"><I n="search" s={17}/><input aria-label="جست‌وجوی کارها" type="search" value={f.q} placeholder="عنوان، توضیح، پروژه یا #برچسب" onChange={e=>change({q:e.target.value})}/></label>
 <button className="calLink" aria-expanded={expanded} onClick={()=>expand(!expanded)}><I n="filter" s={17}/>فیلترها</button>
 <Btn n="refresh" txt="پاک کردن فیلترها" fn={()=>setF({...emptyFilter,mode:f.mode})}/></div>
 {expanded&&<div className="orgFilter">
 <div className="orgInputs">
 {select('project','پروژه',[['','همهٔ پروژه‌ها'],...choices(projects)])}
 {select('status','وضعیت',[['open','کارهای باز'],['','همه'],...choices(['برای انجام','در حال انجام','در انتظار','انجام‌شده'])])}
 {select('priority','اولویت',[['','همه'],...choices(['بدون اولویت','فوری','بالا','متوسط'])])}
 {select('date','زمان',[['','همه'],['today','امروز'],['week','۷ روز آینده'],['late','عقب‌افتاده'],['inbox','صندوق ورودی']])}
 {select('condition','آمادگی',[['','همه'],['ready','آمادهٔ شروع'],['blocked','منتظر پیش‌نیاز']])}
 {select('limit','تخمین حداکثر',[['','بدون محدودیت'],...[15,30,60,90,120].map(n=>[n,fa(n)+' دقیقه'])])}
 {select('order','ترتیب',[['date','روز برنامه'],['priority','اولویت'],['due','مهلت تحویل'],['estimate','زمان تخمینی'],['title','عنوان']])}
 {select('match','برچسب‌ها',[['any','حداقل یکی'],['all','همهٔ انتخاب‌ها'],['except','به‌جز انتخاب‌ها'],['none','بدون برچسب']])}
 </div>
 {f.match!=='none'&&active.length>0&&<div className="chipList">{active.map(a=><button key={a.name} aria-pressed={f.tags.includes(a.name)} onClick={()=>change({tags:f.tags.includes(a.name)?f.tags.filter(x=>x!==a.name):[...f.tags,a.name]})}><i style={{background:a.color}}/>{a.group&&<small>{a.group} /</small>}{a.name}</button>)}</div>}
 </div>}
 <header className="orgHead"><h3>{fa(rows.length)} کار</h3><Seg label="نمای سازمان‌دهی" opts={['فهرست','ماتریس','کار بعدی']} value={f.mode} change={mode=>change({mode})}/></header>
 {f.mode===0?(rows.length?<Batch items={rows} render={row}/>:<p className="empty">کاری با این شرایط پیدا نشد.</p>):f.mode===1?<div className="quadrants">{[1,2,3,4,0].map(n=>{
 const group=rows.filter(t=>(t.quadrant||0)===n)
 return <section key={n} data-zone={n} className="quadrant" style={{'--zone':palette[[0,5,1,4,3][n]]}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();applyZone(+e.dataTransfer.getData('application/x-organizer'),n)}}>
 <header><i/><h3>{zones[n]}</h3><small>{fa(group.length)}</small></header>
 {!group.length&&<small>کار را اینجا بکش</small>}
 <Batch items={group} render={t=><div className="quadRow" draggable key={t.id} onDragStart={e=>e.dataTransfer.setData('application/x-organizer',String(t.id))}>
 <button className="tick" aria-label={'تغییر وضعیت '+t.title} onClick={()=>move(t,t.status===3?t.prev:3)}>{t.status===3&&<I n="check" s={14}/>}</button>
 <button className="quadName" onClick={()=>edit(t)}>{t.title}<small>{projects[t.p]}{t.due&&' · تحویل '+fmt(t.due)}</small></button>
 {t.status!==3&&<Btn n="play" size={16} txt={'تمرکز روی '+t.title} fn={()=>start(String(t.id))}/>}
 <Btn n="more" txt={'جابه‌جایی '+t.title} fn={()=>open({task:t})}/></div>}/></section>
 })}</div>:<div className="box nextBox"><div className="pair">
 <Select label="وقت آزاد" options={[['','نامحدود'],...[15,25,30,45,60,90,120].map(n=>[n,fa(n)+' دقیقه'])]} value={time} change={budget}/>
 <Select label="انرژی فعلی" options={energies} value={energy} change={power}/></div>
 {best?<><h2>{best.t.title}</h2><p>{projects[best.t.p]} · {best.t.estimate?fa(best.t.estimate)+' دقیقه':'بدون تخمین'}</p><div className="chipList">{(best.why.length?best.why:['آمادهٔ شروع']).map(s=><span key={s}>{s}</span>)}</div>
 <div className="tools"><Button variant="primary" iconStart={<I n="play" s={17}/>} onClick={()=>start(String(best.t.id))}>شروع تمرکز</Button><Button onClick={()=>edit(best.t)}>جزئیات کار</Button></div></>:<p className="empty">کاری آمادهٔ شروع با این شرایط پیدا نشد.</p>}</div>}
 {modal==='tags'?<Manager {...{helpers,items,close}} modify={(...args)=>{modify(...args);close()}} filter={name=>{setF({...emptyFilter,tags:[name],status:''});expand(true);close()}}/>:
 modal?.task?<Dialog title="جابه‌جایی در ماتریس" close={close}><div className="stack">{zones.map((label,n)=><Button key={n} onClick={()=>{applyZone(modal.task.id,n);close()}}>{label}</Button>)}</div></Dialog>:
 modal&&<Dialog title={modal==='save'?'ذخیرهٔ نما':'تنظیمات نما'} close={close}><form className="editor" onSubmit={e=>{
 e.preventDefault()
 if(!name.trim())return
 if(modal==='save')saveViews([...org.views,{name:name.trim(),filter:f,id:nextId()}])
 else saveViews(org.views.map(v=>v.id===modal.id?{...v,name:name.trim(),pin:modal.pin}:v))
 close();say('نما ذخیره شد')
 }}><label>نام نما<input required maxLength={48} value={name} onChange={e=>rename(e.target.value)}/></label>
 {modal!=='save'&&<><label className="calCheck"><input type="checkbox" checked={!!modal.pin} onChange={e=>open({...modal,pin:e.target.checked})}/>سنجاق به ابتدای نماها</label>
 <Button type="button" onClick={()=>{saveViews(org.views.map(v=>v.id===modal.id?{...v,filter:f}:v));close()}}>جایگزینی فیلتر با تنظیمات فعلی</Button>
 <Button type="button" onClick={()=>{saveViews(org.views.filter(v=>v.id!==modal.id));close();say('نما حذف شد',()=>saveViews(org.views))}}>حذف نما</Button></>}
 <Button variant="primary" type="submit" disabled={!name.trim()||org.views.some(v=>v.id!==modal.id&&norm(v.name)===norm(name))}>ذخیره</Button></form></Dialog>}
 </div>
}

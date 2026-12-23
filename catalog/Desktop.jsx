import React,{useState,useEffect} from 'react'
import {Button} from '@kashi-ui/react'
import * as storage from '../desktop/storage.js'
const request=s=>storage.send('desk:'+s)
export function useDesktop(initial){
 const [desk,set]=useState({})
 const [notices,history]=useState(initial||[])
 useEffect(()=>{
   function options(e){set(e.detail)}
   function notice(e){history(rows=>[{text:e.detail,time:Date.now()},...rows].slice(0,60))}
   window.addEventListener('planner-desk',options)
   window.addEventListener('planner-notice',notice)
   request('status')
   return ()=>{window.removeEventListener('planner-desk',options);window.removeEventListener('planner-notice',notice)}
 },[])
 return {desk,notices,history}
}
export function DesktopPrefs({desk,timer,stored,helpers,open}){
 const {fa,I}=helpers
 const [preview,set]=useState(undefined)
 useEffect(()=>{
   function view(e){set(e.detail)}
   window.addEventListener('planner-preview',view)
   return ()=>{window.removeEventListener('planner-preview',view);request('cancel')}
 },[])
 const control=(k,name)=><label className="switchRow"><span>{name}</span><span className="gregorian"><input role="switch" type="checkbox" checked={!!desk[k]} onChange={()=>request(k)}/><i/></span></label>
 return <div className="desktopPrefs">
 <h3>دسکتاپ ویندوز</h3>
 {control('startup','اجرا هنگام ورود به ویندوز')}
 {control('hot',<>ثبت سریع از همه‌جا · <bdi dir="ltr">Ctrl + Alt + Space</bdi></>)}
 {control('widget','ویجت شناور برنامهٔ امروز')}
 <div className="deskLinks"><Button size="sm" onClick={()=>open({settings:true})}>تنظیمات نمایش</Button><Button size="sm" onClick={()=>open({profiles:true})}>تمرکز و صدا</Button><Button size="sm" onClick={()=>open({alerts:true})}>مرکز یادآوری</Button></div>
 <h3>پشتیبان و بازیابی</h3>
 <label>پشتیبان خودکار<select value={desk.interval??0} onChange={e=>request(e.target.value)}><option value="0">خاموش</option><option value="1">هر روز</option><option value="7">هر هفته</option></select></label>
 {desk.last>0&&<small>آخرین پشتیبان خودکار · {new Date(desk.last).toLocaleString('fa-IR')}</small>}
 {desk.message&&<p role="status">{desk.message}</p>}
 <Button disabled={!!timer||stored!=='saved'} iconStart={<I n="archive" s={17}/>} onClick={()=>{set(undefined);request('restore')}}>بازیابی از فایل پشتیبان</Button>
 {timer&&<small>برای بازیابی، اول جلسهٔ فعال را ببند.</small>}
 {preview===null&&<p role="alert">بازیابی انجام نشد. سازگاری فایل و وضعیت ذخیره را بررسی کن و دوباره فایل را انتخاب کن.</p>}
 {preview&&<div className="restoreNote"><b>{fa(preview.tasks)} کار · {fa(preview.logs)} جلسه · {fa(preview.habits)} عادت و هدف</b>
 <p>اطلاعات فعلی با این نسخه جایگزین می‌شود. قبل از آن یک پشتیبان جدا می‌سازیم. تایمر در حال اجرای فایل قبلی برنمی‌گردد.</p>
 <div className="tools"><Button onClick={()=>{request('cancel');set(undefined)}}>انصراف</Button><Button variant="primary" disabled={!!timer||stored!=='saved'} onClick={()=>{set(undefined);storage.restore()}}>تأیید بازیابی</Button></div></div>}
 </div>
}
export function Capture({helpers,save,close}){
 const {Dialog,clean,key}=helpers
 const [value,set]=useState(''),[inbox,change]=useState(true)
 return <Dialog title="ثبت سریع کار" close={close}><form className="editor" onSubmit={e=>{e.preventDefault();if(value.trim())save({...clean(),title:value.trim(),day:key(),inbox})}}>
 <input aria-label="عنوان کار سریع" autoFocus required value={value} onChange={e=>set(e.target.value)} placeholder="چه کاری در ذهنته؟"/>
 <select aria-label="مقصد ثبت" value={inbox?'inbox':'today'} onChange={e=>change(e.target.value==='inbox')}><option value="inbox">صندوق ورودی</option><option value="today">امروز</option></select>
 <footer><Button type="button" onClick={close}>انصراف</Button><Button type="submit" variant="primary" disabled={!value.trim()}>ثبت کار</Button></footer></form></Dialog>
}

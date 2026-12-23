const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:940},reducedMotion:'reduce'})
 const issues=[]
 page.on('pageerror',e=>issues.push(e.message))
 page.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
 page.on('request',r=>{if(!/^(file|data):/.test(r.url()))issues.push(r.url())})
 page.setDefaultTimeout(4000)
 await page.addInitScript(()=>{
   let listener
   window.receive=data=>listener({data})
   window.alerts=[]
   window.chrome.webview={
     addEventListener:(name,f)=>listener=f,
     postMessage:m=>{
       if(m==='load')setTimeout(()=>receive('data:'+(localStorage.test||'null')),5)
       if(m.startsWith('save:')){
         setTimeout(()=>{if(window.fail)return receive('failed');localStorage.test=m.slice(5);receive('saved')},40)
       }
       if(m==='backup')receive('backup-ok')
       if(m.startsWith('alert:'))alerts.push(m)
       if(m==='flushed')window.flushed=true
     }
   }
 })
 const l=s=>page.locator(s),txt=s=>page.getByText(s,{exact:true})
 const jump=async i=>{if(!await l('aside').isVisible())await l('.hamb').click();await l('nav button').nth(i).click()}
 const saved=async()=>{await l('.sync.saved').waitFor()}
 const data=()=>page.evaluate(()=>JSON.parse(localStorage.test))
 const shot=async n=>page.screenshot({path:'.qa/'+n+'.png'})
 const day='2026-12-22'
 const dates=['2026-12-19','2026-12-20','2026-12-21',day,'2026-12-23','2026-12-24','2026-12-25']
 await page.clock.setFixedTime(new Date(day+'T11:24:00'))
 const rows=[['طرح اولیه',0,9,90,1],['بررسی سفارش‌ها',0,13,60,2],['تست موبایل',1,10,75,1],['جلسهٔ طراحی',1,14,60,3],['توسعهٔ پنل',2,9,120,1],['ویرایش محتوا',2,13,90,2],['طراحی سبد خرید',3,9,90,1],['مطالعه',3,12,60,3],['بررسی پرداخت',4,10,120,2],['مرور هفته',5,9,90,0],['ارسال گزارش',3,null,0,1]]
 const tasks=rows.map(([title,d,h,mins,p],i)=>({id:i+1,title,p,day:dates[d],time:h?String(h).padStart(2,'0')+':00':'',mins,status:0,prev:0,note:'',tag:'',pr:0}))
 await page.addInitScript(seed=>{if(!localStorage.test)localStorage.test=JSON.stringify(seed)},{version:4,projectInfo:{},tasks,trash:[],logs:[{title:'مطالعه',secs:2700,day,type:0}],projects:['شخصی','استودیو موج','فروشگاه آبان','یادگیری'],prefs:[0,2,0],minutes:25,timer:null,folders:['','','',''],gregorian:false})
 await page.goto(pathToFileURL('.qa/desktop.html').href)
 await l('.quick').waitFor();await saved()
 assert.deepEqual((await data()).tasks,tasks)
 assert.equal((await data()).version,12)
 const click=s=>txt(s).first().click()
 const submit=async()=>{await l('dialog button[type=submit]').click();await saved()}
 const ev=s=>l('.k-sched__event').filter({hasText:s}).first()
 const drag=async(el,dx,dy,edge=false)=>{
   const r=await el.boundingBox(),x=r.x+r.width/2,y=r.y+(edge?r.height-3:r.height/2)
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(x+dx,y+dy,{steps:10});await page.mouse.up()
 }
 await jump(2)
 await page.evaluate(()=>document.fonts.ready)
 await l('.capacity').first().waitFor()
 await shot('calendar-light')
 await l('.bar [title="تم تاریک"]').click();await saved()
 await shot('calendar-dark')
 await l('.bar [title="تم روشن"]').click()
 await l('.calLink').first().click()
 await l('.planTray button').first().dragTo(l('[data-slot="3-21"]'))
 await submit()
 assert.equal((await data()).tasks.at(-1).time,'10:30')
 await click('برگردان');await saved()
 await l('.calLink').first().click()
 await drag(l('[data-slot="4-25"]'),0,78)
 assert.equal(await l('dialog input[type=number]').inputValue(),'60')
 await click('رزرو مستقل')
 await page.getByPlaceholder('مثلاً جلسه یا استراحت').fill('کار شبانه')
 await l('dialog input[type=time]').fill('23:30')
 await submit()
 assert.equal(await l('.k-sched__event').filter({hasText:'کار شبانه'}).count(),2)
 await click('برگردان');await saved()
 await drag(ev('طرح اولیه'),0,78)
 await l('.blockForm').waitFor()
 assert.equal(await l('.blockForm input[type=time]').inputValue(),'10:00')
 await submit()
 assert.equal((await data()).tasks[0].time,'10:00')
 await click('برگردان');await saved()
 assert.equal((await data()).tasks[0].time,'09:00')
 await drag(ev('طرح اولیه'),0,39,true);await submit()
 assert.equal((await data()).tasks[0].mins,120)
 await ev('طرح اولیه').click()
 await click('تقسیم به دو نوبت');await submit()
 assert.equal((await data()).tasks[0].slots[0].mins,60)
 await click('ثبت بازه');await click('رزرو مستقل')
 await page.getByPlaceholder('مثلاً جلسه یا استراحت').fill('مرور طرح')
 await l('dialog input[type=time]').fill('09:30')
 await l('.calWarn').waitFor()
 await shot('calendar-conflict')
 await click('پیشنهاد زمان آزاد')
 assert.equal(await l('dialog input[type=time]').inputValue(),'11:30')
 await click('قفل زمان');await submit()
 assert.equal((await data()).reservations[0].locked,true)
 await ev('مرور طرح').click()
 assert(await l('dialog input[type=time]').isDisabled())
 await click('قفل زمان');await click('حذف رزرو');await saved()
 assert.equal((await data()).reservations.length,0)
 await click('ثبت بازه');await click('کار موجود')
 await l('dialog select').first().selectOption('7')
 await l('dialog input[type=time]').fill('14:30')
 await submit()
 assert.equal((await data()).tasks[6].slots[0].time,'14:30')
 await click('برنامه و تمرکز')
 await click('دستور کار')
 await l('.toast .iconbtn').click()
 await saved()
 assert.equal(await l('.agendaDay').count(),7)
 await shot('calendar-agenda')
 await l('[title="ساعات کاری و ظرفیت"]').click()
 await l('dialog input[type=time]').last().fill('04:00')
 await submit()
 await page.reload();await jump(2)
 assert.equal((await data()).calendar.boundary,'04:00')
 await l('.agendaDay').first().waitFor()
 await click('زمان‌بندی')
 await ev('طراحی سبد خرید').click();await click('جزئیات کار')
 await click('شروع، مهلت و نوبت‌ها')
 await l('[aria-label="مهلت تحویل"]').click()
 await l('.dayField .k-calendar__day').filter({hasText:/^۶$/}).first().click()
 await click('افزودن نوبت')
 await submit()
 assert.equal((await data()).tasks[6].slots.length,2)
 assert((await data()).tasks[6].due)
 for(const width of [1550,1366,1090,820,780,650]){
   await page.setViewportSize({width,height:800})
   for(const name of ['دستور کار','ماه','زمان‌بندی']){
    await click(name)
    assert(await l('main').evaluate(el=>el.scrollWidth<=el.clientWidth+2),width+' '+name)
   }
 }
 assert.deepEqual(issues,[])
 console.log('PASS v4 migration, drag, undo, resizing, splitting, reservations, conflicts, suggestions, lock, multiple sessions, settings, deadline, six widths')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

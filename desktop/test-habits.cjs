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
 const btn=name=>page.getByRole('button',{name,exact:true}).click()
 await page.clock.install({time:new Date('2026-12-22T13:00:00')})
 await page.goto(pathToFileURL('.qa/desktop.html').href);await jump(8)
 const add=async(title,kind,goal=false)=>{
   await btn(goal?'هدف جدید':'عادت جدید')
   await l('.habitEditor input').first().fill(title)
   await l('.habitEditor select').first().selectOption(kind)
 }
 const save=async(goal=false)=>{await btn(goal?'ذخیرهٔ هدف':'ذخیرهٔ عادت');await saved()}
 await add('نوشیدن آب','number')
 await l('.habitEditor input[type=number]').fill('8')
 await l('.habitEditor input[placeholder]').nth(1).fill('لیوان')
 await l('.habitEditor input[type=checkbox]').check()
 await save()
 await btn('ثبت نوشیدن آب');await l('dialog input').fill('5');await btn('ثبت مقدار')
 await add('مطالعهٔ روزانه','time');await save()
 await add('پیاده‌روی','check');await l('.habitEditor select').nth(1).selectOption('week');await save()
 await btn('ثبت پیاده‌روی');await saved()
 await add('نوشتن یادداشت','check');await save()
 await btn('ثبت نوشتن یادداشت');await saved()
 await page.clock.fastForward(6000);await page.evaluate(()=>document.querySelector('main').scrollTo(0,0));await shot('habits080')
 assert.equal(await page.evaluate(()=>alerts.length),1)
 await l('.habitName').last().click();await l('.habitCalendar .hit').click()
 await btn('ثبت نوشتن یادداشت')
 await btn('تمرکز برای مطالعهٔ روزانه')
 await page.clock.fastForward(125000);await btn('پایان و ثبت');await saved()
 await jump(8)
 assert((await data()).logs[0].habitId)
 assert.match(await l('.habitMeter').nth(1).innerText(),/۲/)
 await txt('اهداف شخصی').click()
 await add('سه روز نوشتن','linked',true)
 await l('.habitEditor select').nth(1).selectOption({index:4})
 await save(true)
 await txt('همهٔ عادت‌ها').click()
 await btn('حذف نوشتن یادداشت');await btn('انتقال به سطل زباله');await saved()
 assert.equal((await data()).trash[0].habits.length,2)
 await l('.binLink').click();await btn('بازیابی');await saved()
 await jump(8);await txt('اهداف شخصی').click();assert.match(await l('.habitMeter').innerText(),/۱ از ۳/)
 await add('تمرکز هفتگی','focus',true);await save(true)
 await page.reload();await jump(8)
 await btn('ویرایش نوشیدن آب');await btn('بایگانی');await saved()
 await txt('بایگانی').first().click();await btn('بازگردانی');await saved()
 await txt('برنامهٔ روز').click()
 await l('.bar [title="تم تاریک"]').click()
 for(const width of [1440,1180,1050,930,780]){
 await page.setViewportSize({width,height:840})
 assert(await page.evaluate(()=>['main','.habitDesk','.habitItem'].every(s=>{const el=document.querySelector(s);return el.scrollWidth<=el.clientWidth+1})),String(width))
 }
 await shot('habitsDark080')
 await l('.bar [title="رنگ و تراکم"]').click()
 await txt('عادت‌ها، اهداف و یادآوری‌هایشان').click()
 await saved();assert.equal((await data()).habits.enabled,false)
 assert.deepEqual(issues,[])
 console.log('PASS habits, reminder, calendar, focus, goals, archive, restart, widths and toggle')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})



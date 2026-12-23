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
 await page.clock.setFixedTime(new Date('2026-12-22T09:30:00'))
 await page.goto(pathToFileURL('.qa/desktop.html').href)
 const click=s=>txt(s).first().click()
 const submit=async()=>{await l('dialog button[type=submit]').click();await saved()}
 const add=async s=>{await l('.quick input').fill(s);await l('.quick input').press('Enter');await saved()}
 await jump(6)
 await add('مرور طرح اولیه')
 await add('جمع‌آوری بازخورد مشتری')
 await l('.quick input').fill('فردا ساعت ۱۰:۱۵ انتشار نسخه 2.4 #طراحی')
 await l('.smartParts button').first().waitFor()
 await page.evaluate(()=>document.querySelector('.toast .iconbtn')?.click())
 await shot('inbox050')
 await l('.quick input').press('Enter');await saved()
 const t=(await data()).tasks.at(-1)
 assert.equal(t.time,'10:15');assert.equal(t.title,'انتشار نسخه 2.4');assert.equal(t.tag,'طراحی');assert(!t.inbox)
 await jump(0);assert.equal(await l('.task').count(),0)
 await jump(6);await l('.hubTabs button').nth(1).click()
 assert.equal(await l('.task').count(),1)
 await l('.hubTabs button').first().click()
 await click('انتخاب گروهی')
 await l('.bulkBox input').first().check()
 await click('انتقال به روز انتخابی');await saved()
 await jump(0)
 assert.equal(await l('.task').count(),2)
 await l('.dayStar').first().click();await saved();assert.equal(await l('.pickedStar').count(),1)
 await l('.importantToday .name').click()
 await l('dialog input[type=time]').fill('10:00')
 await l('dialog .reminder input').check()
 await click('یادآوری‌های بیشتر')
 await l('.leadChoices input').nth(3).check()
 await l('.moreTask summary').first().click()
 await l('.moreTask select').first().selectOption('weekdays')
 await l('.calDays button').nth(4).click()
 await l('.dateMore summary').last().click()
 await page.getByLabel('استفاده به‌عنوان قالب').check()
 await submit()
 await page.evaluate(()=>receive('pulse'));await saved()
 assert.equal(await page.evaluate(()=>alerts.length),1)
 await l('.alertHub').click();await click('تعویق');await saved()
 await page.keyboard.press('Escape')
 await page.reload();await l('.quick').waitFor()
 await page.clock.setFixedTime(new Date('2026-12-22T09:41:00'))
 await page.evaluate(()=>receive('pulse'));await saved()
 assert.equal(await page.evaluate(()=>alerts.length),1)
 await page.clock.setFixedTime(new Date('2026-12-22T10:01:00'))
 await page.evaluate(()=>{receive('pulse')});await saved()
 assert.equal(await page.evaluate(()=>alerts.length),2)
 await l('.pickedStar').first().waitFor()
 await l('.importantToday .tick').click();await saved()
 assert.equal((await data()).tasks.at(-1).day,'2026-12-23')
 await jump(6);await click('قالب‌ها')
 await click('استفاده از قالب')
 await submit()
 await jump(0)
 await add('یک');await add('دو');await add('سه');await add('چهار')
 for(let i=0;i<4;i++)await l('.dayStar').first().click()
 assert.equal(await l('.pickedStar').count(),3)
 await jump(6)
 await l('.bar [title="تم تاریک"]').click()
 await l('.hubTabs button').nth(6).click()
 await page.evaluate(()=>document.querySelector('.toast .iconbtn')?.click())
 await shot('tasks050')
 for(const width of [1440,1090,820,780,650]){
   await page.setViewportSize({width,height:800})
   assert(await l('main').evaluate(el=>el.scrollWidth<=el.clientWidth+2),width)
 }
 assert.deepEqual(issues,[])
 console.log('PASS inbox, smart capture, tomorrow, bulk, top three, snooze across restart, multiple reminders, weekdays, templates, widths')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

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
 await page.goto(pathToFileURL('.qa/desktop.html').href)
 await l('.quick').waitFor()
 await page.evaluate(()=>document.fonts.ready)
 assert.equal(await l('.task').count(),0)
 assert.equal(await l('html').getAttribute('data-density'),'2')
 await shot('start')
 await l('.shortcuts .iconbtn').click()
 await l('dialog input').first().fill('بازطراحی فروشگاه')
 await l('dialog input').nth(1).fill('استودیو موج')
 await l('dialog [type=submit]').click()
 await l('.board').waitFor()
 await l('.addcard').nth(1).click()
 await l('dialog input').first().fill('بررسی مسیر خرید در موبایل')
 await l('dialog input[type=time]').fill('09:30')
 await page.getByLabel('مدت بازه (دقیقه)').fill('45')
 await l('dialog .reminder input').check()
 await page.getByLabel('زمان یادآوری').selectOption('1440')
 await l('dialog .choices button').nth(2).click()
 await l('dialog [type=submit]').click()
 await jump(5);assert.equal(await l('.task').count(),1)
 await jump(0)
 for(const title of ['هماهنگی جلسهٔ طراحی','مطالعهٔ فصل جدید','مرور برنامهٔ فردا']){
   await l('.quick input').fill(title)
   await l('.quick input').press('Enter')
 }
 await saved()
 assert.equal((await data()).tasks.length,4)
 assert((await data()).tasks[0].remind)
 await page.evaluate(()=>receive('pulse'));await saved()
 assert.equal(await page.evaluate(()=>alerts.length),1)
 await page.evaluate(()=>receive('pulse'))
 assert.equal(await page.evaluate(()=>alerts.length),1)
 await page.reload();await l('.quick').waitFor()
 assert.equal(await l('.task').count(),4)
 assert.equal(await l('.shortcuts div small').innerText(),'استودیو موج')
 await page.evaluate(()=>document.fonts.ready)
 await shot('planner-light')
 await l('.bar [title="تم تاریک"]').click()
 await shot('planner-dark')
 await l('.bar [title="رنگ و تراکم"]').click()
 await page.getByRole('switch',{name:'نمایش تاریخ میلادی کنار تاریخ شمسی'}).check()
 await page.keyboard.press('Escape')
 assert.match(await l('.title p').innerText(),/\d{4}-\d\d-\d\d/)
 await jump(1);await shot('planner-board')
 await l('.card').first().dragTo(l('.board section').nth(2))
 await jump(2);await l('.k-sched__event').first().waitFor()
 await jump(3);await txt('شروع تمرکز').click()
 await page.waitForTimeout(1200);await txt('مکث').click();await saved()
 await page.reload();await l('.quick').waitFor()

 assert.equal(await txt('ادامه').count(),1)
 assert.match(await l('.title p').innerText(),/\d{4}-\d\d-\d\d/)
 await txt('پایان و ثبت').click();await saved()
 assert.equal((await data()).logs[0].type,0)
 await page.evaluate(()=>{window.fail=true})
 await l('.tick').first().click();await l('.sync.failed').waitFor()
 await page.evaluate(()=>{window.fail=false})
 await l('.sync.failed').click();await saved()
 assert.equal((await data()).tasks.filter(t=>t.status===3).length,1)
 await l('.sync').click();await txt('ساخت نسخهٔ پشتیبان').click()
 await l('dialog [role=status]').waitFor();await page.keyboard.press('Escape')
 for(const width of [1550,1366,1090,1032,915,820,780,650]){
   await page.setViewportSize({width,height:760})
   for(let i=0;i<6;i++){
     await jump(i)
     const extra=await l('main').evaluate(el=>el.scrollWidth-el.clientWidth)
     assert(extra<=2,width+' '+i+' overflow '+extra)
     if(width===1032&&i===0)await shot('planner-small')
   }
 }
 await jump(0)
 await l('.quick input').fill('آزمون خروج');await l('.quick input').press('Enter')
 await page.evaluate(()=>receive('quit'));await page.waitForFunction(()=>window.flushed)
 assert.equal((await data()).tasks.at(-1).title,'آزمون خروج')
 assert.deepEqual(issues,[])
 console.log('PASS offline desktop UI: empty profile, projects, folders, board, schedule, reminder setting, quick capture, reload, focus, retry, backup flow, quit, six views x eight widths')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})


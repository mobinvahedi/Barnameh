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

 const click=s=>txt(s).first().click()
 const button=s=>page.getByRole('button',{name:s,exact:true})
 const submit=async()=>{await l('dialog button[type=submit]').click();await saved()}
 const check=async()=>{
   for(const width of [1440,1260,1080,820,780]){
     await page.setViewportSize({width,height:820})
     assert(await l('main').evaluate(el=>el.scrollWidth-el.clientWidth<3),'width '+width)
   }
   await page.setViewportSize({width:1440,height:940})
 }
 await button('ساخت پروژه').click()
 await l('dialog input').first().fill('بازطراحی فروشگاه')
 await l('dialog input').nth(1).fill('استودیو موج')
 assert(!await page.getByRole('switch',{name:'امور مالی این پروژه'}).isChecked())
 await page.getByRole('switch',{name:'امور مالی این پروژه'}).check()
 await submit()
 await click('بخش‌ها')
 for(const name of ['طراحی','توسعه','انتشار']){
   await page.getByLabel('نام بخش جدید').fill(name);await click('افزودن')
 }
 await click('ذخیرهٔ بخش‌ها');await saved()
 assert.equal((await data()).projectInfo[1].sections.length,3)
 for(const [i,t] of ['طراحی صفحهٔ محصول','اتصال درگاه پرداخت','بررسی نسخهٔ نهایی'].entries()){
   await l('.addcard').nth(i).click();await l('dialog input').first().fill(t);await submit()
 }
 await page.waitForTimeout(100)
 await l('.toast .iconbtn').click()
 await check()
 await shot('project-sections')
 const card=l('.card').first()
 await card.dragTo(l('.board section').nth(1))
 await saved()
 const d=await data()
 assert.equal(d.tasks[0].section,d.projectInfo[1].sections[1].id)
 assert.equal(d.tasks[0].status,0)
 await page.getByLabel('گروه‌بندی').selectOption('pr')
 await l('.card').first().dragTo(l('.board section').nth(1));await saved()
 assert.equal((await data()).tasks[0].pr,1)
 await click('فهرست');await check()
 await click('امور مالی')
 await button('ویرایش مبلغ قرارداد').click()
 await l('dialog input').fill('۱۲٬۰۰۰٬۰۰۰');await submit()
 for(const [kind,title,amount] of [['دریافتی','پیش‌پرداخت','۵۰۰۰۰۰۰'],['هزینه','خرید قلم','۱۵۰۰۰۰۰']]){
   await click('ثبت '+kind)
   await l('dialog input').nth(0).fill(title)
   await l('dialog input').nth(1).fill(amount)
   await submit()
 }
 assert((await l('.net').innerText()).includes('۳٬۵۰۰٬۰۰۰'))
 assert((await l('.figures').innerText()).includes('۷٬۰۰۰٬۰۰۰'))
 await check();await shot('project-finance')
 await l('.bar [title="تم تاریک"]').click();await saved()
 await shot('project-finance-dark')
 await button('ویرایش پروژه').click();await page.getByRole('switch',{name:'امور مالی این پروژه'}).uncheck();await submit()
 assert.equal(await txt('امور مالی').count(),0)
 await page.reload();await l('.quick').waitFor()
 const copy=await data()
 assert.equal(copy.projectInfo[1].entries.length,2)
 assert.equal(copy.projectInfo[1].financial,false)
 await l('.shortcuts button').filter({hasText:'بازطراحی'}).click()
 await button('ویرایش پروژه').click();await page.getByRole('switch',{name:'امور مالی این پروژه'}).check();await submit()
 await click('امور مالی')
 assert.equal(await l('.ledgerRow').count(),2)
 await l('.shortcuts button').filter({hasText:'شخصی'}).click()
 assert.equal(await txt('امور مالی').count(),0)
 assert.equal(await l('.ledgerRow').count(),0)
 assert.deepEqual(issues,[])
 console.log('PASS sections, grouped drag, payment and cost, balance, opt-in and retention, RTL and 5 window widths')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

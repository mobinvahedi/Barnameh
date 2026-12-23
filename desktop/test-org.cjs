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
 await add('تحویل طرح #استودیو #طراحی')
 await add('بررسی پرداخت #فروشگاه')
 await add('مرور گزارش #استودیو')
 await add('تحقیق بازار #مطالعه')
 await jump(7)
 const zone=n=>l('[data-zone="'+n+'"]')
 for(let n=1;n<5;n++){
   if(n===1)await click('ماتریس')
   await zone(0).locator('.quadRow').first().dragTo(zone(n));await saved()
   assert.equal(await zone(n).locator('.quadRow').count(),1)
 }
 await page.evaluate(()=>document.querySelector('.toast .iconbtn')?.click())
 await shot('matrix051')
 await click('کار بعدی')
 assert.equal(await l('.nextBox h2').innerText(),'تحویل طرح')
 await click('فهرست');await click('فیلترها')
 await l('.orgFilter .chipList button').filter({hasText:'استودیو'}).click()
 assert.equal(await l('.organizer .task').count(),2)
 await click('ذخیرهٔ نما')
 await page.getByLabel('نام نما').fill('کارهای استودیو')
 await submit()
 await page.reload();await jump(7);await click('کارهای استودیو')
 assert.equal(await l('.organizer .task').count(),2)
 await l('.bar [title="تم تاریک"]').click();await saved()
 await shot('filters051')
 await l('.organizer .title button').filter({hasText:'برچسب‌ها'}).click()
 await l('[title="ویرایش استودیو"]').click()
 await page.getByLabel('ادغام در برچسب دیگر').selectOption({label:'طراحی'})
 await click('تأیید ادغام');await saved()
 const d=await data()
 assert.deepEqual(d.org.views[0].filter.tags,['طراحی'])
 assert.equal(d.tasks[0].tag,'طراحی')
 await l('.organizer .title button').filter({hasText:'برچسب‌ها'}).click()
 await click('برچسب جدید')
 await page.getByLabel('نام برچسب').fill('مشتری')
 await page.getByLabel('گروه').fill('کاری')
 await submit()
 assert.equal((await data()).org.tags[0].name,'مشتری')
 await page.keyboard.press('Control+k');await l('dialog input').fill('#طراحي')
 assert.equal(await l('dialog .results button').count(),2)
 await l('dialog [title=بستن]').click()
 for(const width of [1550,1366,1090,820,780,650]){
   await page.setViewportSize({width,height:800})
   for(const name of ['ماتریس','کار بعدی','فهرست']){
    await click(name)
    assert(await l('main').evaluate(el=>el.scrollWidth<=el.clientWidth+2),width+' '+name)
   }
 }
 assert.deepEqual(issues,[])
 console.log('PASS matrix drag, next, saved views reload, tags, merge, search, widths')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})


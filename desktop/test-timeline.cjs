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
 await button('ساخت پروژه').click()
 await l('dialog input').first().fill('بازطراحی فروشگاه')
 await l('dialog input').nth(1).fill('استودیو موج')
 await submit()
 await click('گانت')
 await click('افزودن کار')
 await l('dialog input').first().fill('تحلیل مسیر خرید')
 await l('.timing summary').click()
 await l('.timing input[type=number]').fill('2')
 await submit()
 const first=(await data()).tasks[0]
 await click('نقطهٔ عطف جدید')
 await l('dialog input').first().fill('تأیید طرح')
 await l('.timing select').selectOption(String(first.id))
 await submit()
 assert.equal((await data()).tasks[1].milestone,true)
 assert.equal(await l('.diamond').count(),1)
 await l('.timeLabel').nth(1).click()
 await l('.timing summary').first().waitFor()
 assert.equal(await l('.timing option').count(),1)
 await page.keyboard.press('Escape')
 const shift=n=>new Date(Date.parse(first.day)+n*86400000).toISOString().slice(0,10)
 const plan=[['تحلیل مسیر خرید',-1,2,[],3],['طراحی صفحهٔ محصول',1,3,[1]],['طراحی سبد خرید',1,2,[1]],['تأیید طرح',4,1,[2,3],0,true],['پیاده‌سازی رابط',5,4,[4]],['آزمون پرداخت',9,2,[5]],['تحویل نسخهٔ اول',11,1,[6],0,true]]
 const d=await data()
 d.tasks=plan.map(([title,n,planDays,needs,status=0,milestone=false],i)=>({...first,id:i+1,title,day:shift(n),planDays,needs,status,milestone}))
 await page.evaluate(d=>localStorage.test=JSON.stringify(d),d)
 await page.reload();await l('.quick').waitFor()
 await button('بازطراحی فروشگاه').click()
 await click('گانت')
 await l('.timeRow').first().waitFor()
 assert.equal(await l('.connections g').count(),7)
 await shot('gantt')
 const item=l('.timeBar').nth(1)
 const before=await item.boundingBox()
 const cell=await l('.timeCol').first().evaluate(el=>el.getBoundingClientRect().width)
 const x=before.x+before.width/2,y=before.y+before.height/2
 await page.mouse.move(x,y);await page.mouse.down()
 await page.mouse.move(x-cell*2,y,{steps:10});await page.mouse.up()
 await l('.moveDates').waitFor()
 assert.equal(await l('.moveDates div').count(),5)
 await l('dialog').screenshot({path:'.qa/gantt-preview.png'})
 await click('انصراف')
 assert.equal((await data()).tasks[1].day,shift(1))
 await item.press('ArrowLeft');await l('dialog .k-btn--primary').click();await saved()
 assert.equal((await data()).tasks[1].day,shift(2))
 assert.equal((await data()).tasks[6].day,shift(12))
 await click('برگردان');await saved()
 assert.equal((await data()).tasks[6].day,shift(11))
 await click('نقاط عطف');assert.equal(await l('.timeRow').count(),2);await click('نقاط عطف')
 await l('.bar [title="تم تاریک"]').click();await saved()
 await shot('gantt-dark')
 for(const width of [1680,1366,1090,820,780]){
  await page.setViewportSize({width,height:820})
  for(const n of [7,14,28]){
    await page.getByLabel('طول بازهٔ گانت').selectOption(String(n))
    assert(await l('main').evaluate(el=>el.scrollWidth-el.clientWidth<3),'width '+width)
  }
 }
 await click('فهرست');await button('تکمیل آزمون پرداخت').click()
 await l('dialog[aria-label="پیش‌نیاز باز است"]').waitFor()
 await click('انصراف')
 await button('ویرایش پروژه').click()
 await page.getByRole('switch',{name:'نمای گانت'}).uncheck();await submit()
 assert.equal(await txt('گانت').count(),0)
 assert.equal((await data()).tasks[6].needs[0],6)
 assert.deepEqual(issues,[])
 console.log('PASS Gantt, milestones, blocking, preview, pointer, keyboard, undo, toggle, 15 viewport/range combinations')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:1000},reducedMotion:'reduce'})
 const issues=[]
 page.on('pageerror',e=>{issues.push(e.message);console.log(e.message.slice(0,200))})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,220))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())})
 page.setDefaultTimeout(4000)
 const l=s=>page.locator(s),frame=page.frameLocator('iframe'),f=s=>frame.locator(s)
 const shot=async n=>page.screenshot({path:'.qa/'+n+'.png'})
 await page.goto(pathToFileURL('release/Barnameh-Landing-1.0.0/index.html').href)
 await page.waitForTimeout(500)
 await shot('landing')
 await f('.task').first().waitFor()
 const open=await f('.task').count()
 await l('a[href="#show"].btn').click()
 await f('.task .tick').first().click()
 await page.waitForTimeout(300);await shot('checkdemo');assert((await f('.task').count())<open)
 await l('[data-tab="3"]').click();await frame.getByText('شروع تمرکز',{exact:true}).click()
 await frame.getByText('مکث',{exact:true}).click()
 await l('#expand').click();await frame.getByText('ادامه',{exact:true}).waitFor();await l('#expand').click()
 // Synchronize with the replacement srcdoc before querying the new application.
 await l('body:not(.wide)').waitFor()
 const reset=l('#reset')
 await reset.focus()
 await reset.press('Enter')
 await page.getByText('Select Reset again to discard demo changes.',{exact:true}).waitFor()
 await Promise.all([
   page.waitForEvent('framenavigated',{predicate:child=>child.parentFrame()===page.mainFrame()&&child.url()==='about:srcdoc',timeout:15000}),
   reset.press('Enter')
 ])
 await f('.task').first().waitFor({timeout:15000})
 assert.equal(await f('.task').count(),open)
 await l('#features').scrollIntoViewIfNeeded()
 await page.evaluate(()=>document.querySelector('#features').scrollIntoView())
 await shot('feat')
 await l('[data-view="4"]').click();await f('.analytics').waitFor()
 await l('#theme').click();await f('html[data-theme=dark]').waitFor()
 await l('#show').scrollIntoViewIfNeeded();await shot('demodark')
 for(const w of [1280,1024,840,768,600,430,390,360,320]){
   await page.setViewportSize({width:w,height:844});await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(90)
   if(w===390||w===1024||w===320)await shot('mobile'+w)
   assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),'overflow '+w)
 }
 await l('#expand').click()
 await l('[data-tab="2"]').click(); await f('.calDesk').waitFor()
 await l('#expand').click()
 await page.setViewportSize({width:1400,height:900})
 for(const a of await l('a[download]').all()){
   const [file]=await Promise.all([page.waitForEvent('download'),a.click()])
   assert.equal(await file.failure(),null)
 }
 assert.deepEqual(issues,[])
 console.log('PASS offline demo, task, timer, reset, theme, calendar, 10 widths, downloads')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})



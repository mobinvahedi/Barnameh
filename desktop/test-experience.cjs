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
 await page.goto(pathToFileURL('.qa/desktop.html').href)
 await l('.week').first().waitFor()
 assert((await l('.week').first().textContent()).includes('سه‌شنبه'))
 await page.evaluate(()=>receive('action:quick'))
 await l('input[aria-label="عنوان کار سریع"]').fill('کار از ویندوز')
 await btn('ثبت کار');await saved()
 assert((await data()).tasks.at(-1).inbox)
 await jump(3)
 await btn('شروع تمرکز');await page.clock.fastForward(34000)
 await btn('مکث');await btn('پایان بدون ثبت');await btn('لغو جلسه بدون ثبت');await saved()
 assert.equal((await data()).logs.length,0);assert.equal((await data()).timer,null)
 await l('.duration input').fill('1')
 await btn('شروع تمرکز');await page.clock.fastForward(65000);await l('.overtime').waitFor()
 await btn('پایان بدون ثبت');await btn('لغو جلسه بدون ثبت');await saved()
 assert.equal((await data()).logs.length,0);assert.equal((await data()).focusPrefs.round,0)
 await l('.sync').click()
 await shot('desk090')
 await page.evaluate(()=>receive('preview-copy:{"version":12}'))
 await l('dialog [role=alert]').waitFor()
 await page.evaluate(()=>receive('preview-copy:'+localStorage.test))
 await txt('تأیید بازیابی').waitFor()
 await btn('انصراف');await btn('بستن')
 await page.evaluate(()=>{
 const d=JSON.parse(localStorage.test)
 d.logs=Array.from({length:26},(_,i)=>({day:'2026-12-22',sessionId:+new Date(2026,11,22-i,9),secs:[1500,300,4500,600,0,1800,3900,3300,650,1600,2300,600][i%12]||1,total:1500,type:0,title:'تمرکز عمومی'}))
 localStorage.test=JSON.stringify(d)
 })
 await page.reload();await jump(4)
 await l('.trendCanvas').waitFor()
 await l('.trendCard [title="دورهٔ قبلی نمودار"]').click()
 await l('.badgeCase summary').click()
 await l('.trendCard').scrollIntoViewIfNeeded()
 await page.evaluate(()=>{const el=document.querySelector('.trendCard');document.querySelector('main').scrollBy(0,el.getBoundingClientRect().top-85)})
 await shot('trend090')
 await l('.trendCanvas button').first().click();await l('.reportDetails').waitFor();await btn('بستن')
 await l('.trendMode').getByText('هفته',{exact:true}).click()
 assert.equal(await l('.trendCanvas button').count(),4)
 await l('.trendMode').getByText('سال',{exact:true}).click()
 assert.equal(await l('.trendCanvas button').count(),10)
 await l('.bar [title="تم تاریک"]').click()
 await page.setViewportSize({width:780,height:860})
 await shot('night090')
 assert.deepEqual(issues,[])
 console.log('PASS Tuesday, shortcut UI, discard before and after bell, restore validation, trends, badges')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

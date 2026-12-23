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
 const advance=async ms=>{await page.clock.fastForward(ms);await page.waitForTimeout(140)}
 await page.goto(pathToFileURL('.qa/desktop.html').href);await jump(3);await page.clock.install()
 await shot('focus060')
 await btn('تنظیمات تمرکز')
 await shot('prefs060')
 const fields=l('.studioPrefs input[type=number]')
 for(let i=0;i<4;i++)await fields.nth(i).fill('1')
 await l('.studioPrefs input[type=checkbox]').first().check()
 await l('.studioPrefs input[placeholder]').fill('نمونه')
 await btn('ذخیرهٔ تنظیمات');await saved()
 await btn('شروع تمرکز');await btn('تایمر شناور')
 await advance(61000)
 assert.equal((await data()).timer.rest,'long')
 await advance(61000)
 await btn('شروع دورهٔ بعد');await advance(5000);await btn('پایان و ثبت');await saved()
 assert.equal((await data()).logs.length,2)
 await txt('کرنومتر').click()
 await btn('شروع کرنومتر');await advance(10000)
 await page.evaluate(()=>receive('mini-control:pause'));await saved()
 assert.equal((await data()).timer.origin,0)
 await btn('ادامه');await advance(8000);await btn('پایان و ثبت');await saved()
 assert.ok((await data()).logs[0].secs>=18)
 await btn('ثبت دستی تمرکز');await l('dialog input[placeholder]').fill('بررسی');await btn('ثبت جلسه');await saved()
 await txt('بررسی').click();await btn('حذف جلسه');await btn('تأیید حذف جلسه');await saved()
 assert.equal((await data()).logs.length,3)
 await page.reload();await jump(3);await l('.journalRows button').first().waitFor()
 await shot('history060')
 assert.equal((await data()).focusPrefs.profiles[0].name,'نمونه')
 assert.deepEqual(issues,[])
 console.log('PASS cycles, long rest, pause, stopwatch, manual log, delete, reload')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

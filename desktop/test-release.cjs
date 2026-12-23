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
 await page.clock.setFixedTime(new Date('2026-12-22T13:00:00'))
 await page.goto(pathToFileURL('.qa/desktop.html').href)
 await l('.quick input').waitFor();await saved()
 async function seed(count){
 await page.evaluate(count=>{
 const d=JSON.parse(localStorage.test)
 d.projects=Array.from({length:count>50?150:4},(_,i)=>['طراحی سایت','آموزش','شخصی','محصول'][i%4]+(i>3?' '+i:''))
 d.folders=d.projects.map((_,i)=>i%2?'شخصی':'استودیو')
 d.tasks=Array.from({length:count},(_,i)=>({id:i+1,status:i%5===4?3:i%3,pr:i%4,title:['بازبینی طرح صفحهٔ اصلی','توسعهٔ پنل مدیریت و بررسی تجربهٔ کاربر','تمرین زبان','اصلاحات فروشگاه نسخهٔ ۲.۰ و آماده‌سازی برای ارائه به کارفرما'][i%4]+' '+i,p:i%d.projects.length,day:'2026-12-22',time:i%3===0&&i<30?'11:00':'',mins:30,tag:i%3===0?'مشتری، طراحی':'',inbox:i%9===8,completedAt:i%5===4?+new Date(2026,11,22-i%12,12):null}))
 d.logs=Array.from({length:count>50?3000:33},(_,i)=>({day:'2026-12-22',sessionId:+new Date(2026,11,22-i%80,9+i%9,i%60),secs:1500+i%5*600,total:1500,type:i%3,project:i%3?i%d.projects.length:undefined,title:'تمرکز '+i}))
 localStorage.test=JSON.stringify(d)
 },count)
 await page.reload();await l('.week').first().waitFor({timeout:20000})
 }
 await seed(12)
 const pages=['today','projects','calendar','focus','analytics','active','inbox','organize','habits']
 for(const width of [1440,1120,900,780]){
 await page.setViewportSize({width,height:width===1440?940:780})
 if(width===900)await l('.bar [title="تم تاریک"]').click()
 for(let i=0;i<pages.length;i++){
 await jump(i);await page.waitForTimeout(70)
 const overflow=await page.evaluate(()=>{const main=document.querySelector('main');return main.scrollWidth-main.clientWidth})
 if(overflow>1)issues.push([width,i,overflow])
 if(width===1440||width===780)await shot(pages[i]+width)
 }
 }
 await page.setViewportSize({width:1440,height:940})
 await jump(4);await btn('گزارش شخصی')
 await shot('review100')
 await l('.personalReport').getByText('ماهانه',{exact:true}).click()
 await btn('گزارش قبلی');await btn('گزارش بعدی')
 await btn('بستن')
 await l('.badgeCase summary').click()
 assert.equal(await l('.badgeCase section').count(),12)
 await l('.badgeCase').scrollIntoViewIfNeeded()
 await shot('xp100')
 await l('.bar [title="تم روشن"]').click()
 await btn('گزارش شخصی');await shot('week100');await btn('بستن')
 await l('.badgeCase').scrollIntoViewIfNeeded();await shot('xpLight100')
 assert.deepEqual(issues,[])
 const start=Date.now()
 await seed(5000)
 console.log('Load 5000 tasks, 150 projects, 3000 sessions',Date.now()-start)
 assert.equal(await l('.task').count(),70)
 await l('.loadRows').first().click()
 assert.equal(await l('.task').count(),140)
 for(let i of [1,2,3,4,5,6,7,8,0]){
 const now=Date.now();await jump(i)
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 console.log(pages[i],Date.now()-now,'ms',await l('main *').count(),'nodes')
 }
 await page.keyboard.press('Control+k');await l('dialog input[type=search]').fill('۴۹۹۹')
 await l('.results button').first().waitFor()
 assert.match(await l('.results button').first().innerText(),/4999/)
 await btn('بستن')
 await l('.quick input').fill('آزمون ماندگاری نسخه یک')
 await l('.quick input').press('Enter');await saved()
 await page.reload();await l('.week').first().waitFor()
 assert.equal((await data()).tasks.length,5001)
 assert.equal((await data()).logs.length,3000)
 assert.deepEqual(issues,[])
 console.log('PASS audit, review, XP, search, stress and restart')

 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})


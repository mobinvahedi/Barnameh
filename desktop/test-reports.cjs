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
 await page.clock.setFixedTime(new Date('2026-12-22T17:30:00'))
 await page.goto(pathToFileURL('.qa/desktop.html').href)
 await jump(4);await l('.reportPlot').waitFor();await saved()
 await page.evaluate(()=>{
 const d=JSON.parse(localStorage.test)
 d.projects=['طراحی سایت','شخصی','محتوا'];d.folders=['','','']
 const base=new Date(2026,11,22,12)
 d.tasks=[{id:11,p:0,status:3,title:'طراحی صفحهٔ اصلی',time:'',day:'2026-12-22',tag:'طراحی',completedAt:+base}]
 d.logs=Array.from({length:42},(_,i)=>{
 const time=new Date(2026,11,22-Math.floor(i/3),[9,11,15][i%3]+(i%4))
 const type=i%3
 return {day:'2026-12-22',sessionId:+time,secs:60*(i%5===1?10:25+i%7*3),total:1500,type,project:type===2?0:type===1?1+i%2:undefined,taskId:type===2?11:undefined,title:['تمرکز عمومی','مطالعه','طراحی صفحهٔ اصلی'][type]}
 })
 d.logs.push({manual:true,day:'2026-12-22',title:'مرور',secs:600,type:0})
 localStorage.test=JSON.stringify(d)
 })
 await page.reload();await jump(4);await l('.reportPlot').waitFor()
 await shot('reports070')
 assert.equal(await l('.heatGrid button').count(),21)
 await l('.heatGrid button').first().click();await l('.reportDetails').waitFor();await btn('بستن')
 await btn('ریز جلسه‌ها');assert.equal(await l('.reportDetails>div').count(),22);await btn('بستن')
 await l('.reportPlot button').first().click();assert.equal(await l('.reportDetails>div').count(),3);await btn('بستن')
 await l('.statTile').last().click();assert.equal(await l('.reportDetails>div').count(),1);await btn('بستن')
 await txt('عمومی').first().click();await btn('ریز جلسه‌ها');assert.equal(await l('.reportDetails>div').count(),8);await btn('بستن')
 await l('.reportControls').getByText('همه',{exact:true}).click()
 await l('.reportControls select').selectOption('0');await btn('ریز جلسه‌ها');assert.equal(await l('.reportDetails>div').count(),7);await btn('بستن')
 await l('.reportControls select').selectOption('')
 for(let i=1;i<=5;i++)await l('.analytics .title select').selectOption(String(i))
 await btn('انتخاب بازهٔ دلخواه');await btn('اعمال بازه')
 await l('.reportControls input[type=checkbox]').uncheck()
 await l('.bar [title="تم تاریک"]').click()
 for(const width of [1440,1200,1040,920,780]){
 await page.setViewportSize({width,height:860})
 assert(await page.evaluate(()=>['main','.analytics'].every(s=>{const el=document.querySelector(s);return el.scrollWidth<=el.clientWidth+1})),String(width))
 }
 await shot('reportsNarrow070')
 assert.deepEqual(issues,[])
 console.log('PASS RTL, ranges, compare, heatmap, drilldown, type, project, completed tasks and dark theme')
 }catch(e){throw e}finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

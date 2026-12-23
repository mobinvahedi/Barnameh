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

 const capture=async (locator,name)=>l(locator).first().screenshot({path:'.qa/alignment-'+name+'.png'})
 const check=async()=>{
   const errors=await page.evaluate(()=>{
     const bad=[]
     for(const el of document.querySelectorAll('select')){
       const box=el.getBoundingClientRect(),icon=getComputedStyle(el,'::picker-icon')
       if(!box.width)continue
       if(getComputedStyle(el).backgroundImage==='none'||getComputedStyle(el).backgroundPositionY!=='50%'||icon.display!=='none'||el.scrollHeight>el.clientHeight+1)bad.push([el.className,el.value,el.scrollHeight,el.clientHeight,icon.top])
     }
     for(const el of document.querySelectorAll('button .ico,.selectWrap .ico,.flag .ico,.k-calendar__header button svg,.k-btn .ico')){
       const p=el.parentElement
       if(!p.matches('.selectWrap,button,.flag,.k-btn__icon'))continue
       const a=el.getBoundingClientRect(),b=p.getBoundingClientRect()
       if(!a.width||p.classList.contains('card'))continue
       if(Math.abs((a.y+a.height/2)-(b.y+b.height/2))>1.6)bad.push([p.className,p.textContent,a.height,b.height])
     }
     return bad
   })
   assert.deepEqual(errors,[])
 }
 for(const theme of ['light','dark']){
   if(theme==='dark'){await l('.bar [title="تم تاریک"]').click();await saved()}
   await jump(0)
   await capture('.focus','focus-'+theme);await capture('.listhead','filter-'+theme)
   await check()
   await jump(2);await txt('ماه').click()
   await capture('.calcols .box','month-'+theme)
   await check()
   for(const width of [1550,1366,1090,820,780]){
     await page.setViewportSize({width,height:800})
     for(let i=0;i<12;i++){
       await l('.k-calendar__select').first().selectOption({index:i})
       await check()
       assert(await l('.k-calendar__select').first().evaluate(s=>s.clientWidth>=s.scrollWidth-1))
     }
     await jump(0);await check()
     await page.keyboard.press('n');await page.getByRole('button',{name:'روز برنامه‌ریزی',exact:true}).click();await check()
     await page.keyboard.press('Escape')
     await jump(2)
   }
   await page.setViewportSize({width:1440,height:940})
 }
 assert.deepEqual(issues,[])
 console.log('PASS 2 themes, 5 window widths, 12 months, focus, filter and task editor')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})


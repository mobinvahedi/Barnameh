const {chromium}=require('playwright-core')
const fs=require('node:fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({offline:true,viewport:{width:1366,height:850},reducedMotion:'reduce'})
 await p.clock.setFixedTime(new Date('2026-04-14T09:00:00'))
 await p.setContent(fs.readFileSync('.qa/desktop.html','utf8').replace('<body>',()=>'<body><script>'+fs.readFileSync('landing/demo.js','utf8')+'</script>'))
 await p.locator('.task').first().waitFor({timeout:5000})
 await p.evaluate(()=>document.fonts.ready)
 for(const [id,file] of [[0,'today'],[2,'calendar'],[3,'focus'],[4,'insights']]){
 await p.locator('nav button').nth(id).click()
 if(id===3){await p.locator('.bar [title="تم تاریک"]').click();await p.getByText('شروع تمرکز',{exact:true}).click()}
 await p.waitForTimeout(600)
 await p.screenshot({path:'docs/'+file+'.png'})
 }
 }finally{await b.close()}
})()

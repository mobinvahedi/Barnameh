const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [390,1440]){
 const page=await b.newPage({viewport:{width,height:844},offline:true})
 await page.goto(pathToFileURL('release/Barnameh-Landing-1.0.0/index.html').href)
 await page.waitForTimeout(500)
 await page.locator(width===390?'#screen':'#expand').click()
 await page.waitForTimeout(850)
 console.log(await page.evaluate(()=>[document.body.className,scrollY,document.elementFromPoint(200,40)?.tagName,...['.glass','.window','.screen','iframe'].map(s=>{let el=document.querySelector(s),r=el.getBoundingClientRect();return [s,r.left,r.top,r.width,r.height,getComputedStyle(el).position]})]))
 await page.screenshot({path:'.qa/big'+width+'.png'})
 await page.close()
 }
 }finally{await b.close()}
})()

import {chromium} from 'playwright-core'
import {readFileSync, writeFileSync} from 'node:fs'

const mark = new URL('./planner.svg',import.meta.url)
const src='data:image/svg+xml;base64,'+readFileSync(mark).toString('base64')
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const page=await browser.newPage({offline:true,viewport:{width:1024,height:1024}})
  await page.setContent('<style>body{margin:0}img{display:block;width:100vw;height:100vh}</style><img src="'+src+'">')
  await page.evaluate(()=>document.images[0].decode())
  const render=async size=>{
    await page.setViewportSize({width:size,height:size})
    return page.screenshot({omitBackground:true})
  }
  writeFileSync(new URL('./planner.png',mark),await render(1024))
  const sizes=[16,20,24,32,40,48,64,96,128,256]
  const header=Buffer.alloc(6+16*sizes.length)
  header.writeUInt16LE(1,2)
  header.writeUInt16LE(sizes.length,4)
  const images=[header]
  let offset=header.length
  for (const [i,size] of sizes.entries()){
    const data=await render(size)
    const start=6+i*16
    header[start]=header[start+1]=size===256?0:size
    header.writeUInt16LE(1,start+4)
    header.writeUInt16LE(32,start+6)
    header.writeUInt32LE(data.length,start+8)
    header.writeUInt32LE(offset,start+12)
    images.push(data)
    offset+=data.length
  }
  writeFileSync(new URL('./planner.ico',mark),Buffer.concat(images))
} finally { await browser.close() }

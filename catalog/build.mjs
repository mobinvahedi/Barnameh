import {build} from 'esbuild'
import {readFileSync as read, writeFileSync, mkdirSync} from 'node:fs'
import {chime} from './chime.mjs'
mkdirSync('.qa',{recursive:true})
const desktop=process.argv.includes('--desktop')
const target=desktop?'.qa/desktop.html':'Planner.html'
const from = p => read('node_modules/'+p,'utf8')
const font = name=>read('node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-'+name+'-wght-normal.woff2').toString('base64')
const logo='data:image/svg+xml;base64,'+read('catalog/brand/planner.svg').toString('base64')
const fontCSS=['arabic','latin'].map(name=>'@font-face{font-family:Vazirmatn;font-weight:100 900;'+(name==='latin'?'unicode-range:U+0000-00FF;':'')+'src:url(data:font/woff2;base64,'+font(name)+')}').join('\n')
const icons=JSON.parse(read('catalog/icons.json','utf8'))
const drawings={}
for (let key of Object.keys(icons)) {
  const svg=from('@kashi-ui/icons/dist/svg/'+key+'.svg')
  if(!svg.startsWith('<svg ')||/<script|<foreignObject|on\w+=["']|href=/i.test(svg)) throw Error(key)
  drawings[key]=svg
}
const wave=chime()
if(desktop)writeFileSync('.qa/finish.wav',wave)
const files=await build({entryPoints:['catalog/main.jsx'],write:false,bundle:true,format:'iife',minify:true,charset:'utf8',define:{CHIME:JSON.stringify(desktop?'':'data:audio/wav;base64,'+wave.toString('base64')),DESKTOP:JSON.stringify(desktop),'process.env.NODE_ENV':'"production"',ICON_DATA:JSON.stringify(drawings),PLANNER_LOGO:JSON.stringify(logo),FONT_LABEL:JSON.stringify('وزیرمتن')}})
const js=files.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const css=['tokens','base',...'button checkbox calendar segmented field input popover scheduler'.split(' ').map(n=>'components/'+n)].map(p=>from('@kashi-ui/css/dist/'+p+'.css')).join('\n')
const licences=['react','react-dom','scheduler','@fontsource-variable/vazirmatn',...['css','react','tokens','icons','persian'].map(n=>'@kashi-ui/'+n)].map(n=>n+'\n'+from(n+'/LICENSE')).join('\n\n')
const html=`<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; media-src data:; img-src data:; font-src data:"><title>برنامه‌ریز${desktop?"":" | کتابخانهٔ تعاملی"}</title><link rel="icon" type="image/svg+xml" href="${logo}"><style>
${fontCSS}

@layer defaults,kashi;
@layer kashi{${css}}
${read('catalog/style.css','utf8')}
${read('catalog/polish.css','utf8')}
${read('catalog/timeline.css','utf8')}
${read('catalog/calendar.css','utf8')}
${read('catalog/tasks.css','utf8')}
${read('catalog/organizer.css','utf8')}${read('catalog/analytics.css','utf8')}${read('catalog/habits.css','utf8')}${read('catalog/experience.css','utf8')}${read('catalog/release.css','utf8')}
${read('catalog/recycle.css','utf8')}
</style><body><div id="root"></div><script>${js}</script><!--\n${licences.replaceAll('--','- -')}\n--></body></html>`
writeFileSync(target,html)
console.log('Typeface: Vazirmatn')
console.log(target,Math.round(Buffer.byteLength(html)/1024),'KB',Object.keys(icons).length,'icons')


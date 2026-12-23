import {readFileSync as read, writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const file=p=>read(p,'utf8'),asset=p=>file('landing/'+p),base=p=>read(p).toString('base64')
const icon=n=>file('node_modules/@kashi-ui/icons/dist/svg/'+n+'.svg').trim().replace('<svg ','<svg aria-hidden="true" ')
const icons=s=>s.replace(/\[([a-z]+(?:-[a-z]+)*)\]/g,(m,n)=>['data-tab','data-view','i','el','n'].includes(n)?m:icon(n))
const str=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const logo='data:image/svg+xml;base64,'+base('catalog/brand/planner.svg')
const font=['arabic','latin'].map(n=>'@font-face{font-family:Vazirmatn;src:url(data:font/woff2;base64,'+base('node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-'+n+'-wght-normal.woff2')+') format("woff2");font-weight:100 900;font-display:swap;'+(n==='latin'?'unicode-range:U+0000-00FF;':'')+'}').join('')
const win='<svg viewBox="0 0 20 20" fill="currentColor" width="19" height="19" aria-hidden="true"><path d="M1 1h8.4v8.4H1zM10.6 1H19v8.4h-8.4zM1 10.6h8.4V19H1zM10.6 10.6H19V19h-8.4z"/></svg>'
const clock=asset('clock.svg').replace('MARKS',str(12,i=>'<path transform="rotate('+i*30+' 128 128)" d="M128 62V'+(i%3?67:72)+'"/>'))
const cal=asset('calendar.svg').replace('RINGS',[72,173].map(x=>'<circle cx="'+x+'" cy="56" r="13" fill="#5342c9"/><rect x="'+(x-8)+'" y="12" width="16" height="48" rx="8" fill="url(#ring)"/>').join('')).replace('CELLS',str(12,i=>'<rect x="'+(55+i%4*36)+'" y="'+(107+Math.floor(i/4)*30)+'" width="24" height="20" rx="6" fill="'+([1,4,9].includes(i)?'#9389f8':'#d9d9f6')+'"/>'))
const tabs=[['Today',0,'list-checks'],['Projects',1,'folder'],['Calendar',2,'calendar'],['Focus',3,'timer'],['Insights',4,'chart-column'],['Habits',8,'flame']].map(([name,n,k])=>'<button data-tab="'+n+'">['+k+']'+name+'</button>').join('')
const sparks=[[7,21,24,'#ffb554'],[20,63,18,'#8077fd'],[79,24,17,'#70c8bc'],[94,73,28,'#998aff'],[25,80,10,'#7dc1ff'],[82,66,21,'#ffb657'],[34,15,12,'#bbadff']].map(([x,y,d,c],i)=>'<svg viewBox="0 0 28 28" width="'+d+'" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.8+'s" fill="'+c+'"><path d="M14 0C16 10 18 12 28 14C18 16 16 18 14 28C12 18 10 16 0 14C10 12 12 10 14 0Z"/></svg>').join('')
execFileSync(process.execPath,['catalog/build.mjs','--desktop'])
const app=file('.qa/desktop.html').replace('<body>',()=>'<body><style>.bar .sync,.appearance .dataLink,.foot .dataLink{display:none!important}.bar .crumb{font-size:0}.bar .crumb:after{content:"Demo";font-size:13px}@media(max-width:600px){.week button span{font-size:10px}.week{grid-template-columns:24px repeat(7,minmax(0,1fr)) 24px}.title{flex-wrap:wrap}.week button{padding-inline:1px}.task{gap:6px}.task .flag small{display:none}.cols>.stack{grid-template-columns:1fr}.board{grid-template-columns:1fr 1fr}.tabs{overflow:auto}}</style><script>'+asset('demo.js')+'</script>')
const leaf='release/Barnameh-Landing-1.0.0'
mkdirSync(leaf+'/files',{recursive:true})
for(const f of ['Barnameh-1.0.0-Setup-x64.msi','Barnameh-1.0.0-win-x64.zip','SHA256-1.0.0.txt'])copyFileSync('release/'+f,leaf+'/files/'+f)
copyFileSync('node_modules/@fontsource-variable/vazirmatn/LICENSE',leaf+'/FontLicense.txt')
const source=icons(asset('index.html').replaceAll('LOGO',logo).replaceAll('WIN',win).replace('CLOCK',clock).replace('CALENDAR',cal).replace('SPARKS',sparks).replace('TABS',tabs).replace('CHAIN','<i>[check]</i>'.repeat(6)+'<i>[flame]</i>'))
.replace('FONT',()=>font).replace('STYLES',()=>asset('style.css')).replace('CODE',()=>icons(asset('main.js'))).replace('DEMOAPP',()=>Buffer.from(app).toString('base64'))
write(leaf+'/index.html',source.replaceAll('FILES/','files/'))
console.log('Landing',source.length)



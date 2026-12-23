import {readFileSync as read, writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const file=p=>read(p,'utf8'),asset=p=>file('landing/'+p),base=p=>read(p).toString('base64')
const icon=n=>file('node_modules/@kashi-ui/icons/dist/svg/'+n+'.svg').trim().replace('<svg ','<svg aria-hidden="true" ')
const icons=s=>s.replace(/\[([a-z]+(?:-[a-z]+)*)\]/g,(m,n)=>['data-tab','data-view','i','el','n'].includes(n)?m:icon(n))
const str=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const logo='data:image/svg+xml;base64,'+base('catalog/brand/planner.svg')
const font=['arabic','latin'].map(n=>'@font-face{font-family:Vazirmatn;src:url(data:font/woff2;base64,'+base('node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-'+n+'-wght-normal.woff2')+') format("woff2");font-weight:100 900;font-display:swap;'+(n==='latin'?'unicode-range:U+0000-00FF;':'')+'}').join('')
const win='<svg viewBox="0 0 20 20" fill="currentColor" width="19" height="19" aria-hidden="true"><path d="M1 1h8.4v8.4H1zM10.6 1H19v8.4h-8.4zM1 10.6h8.4V19H1zM10.6 10.6H19V19h-8.4z"/></svg>'
const copy=JSON.parse(asset('copy.json'))
const views=[[0,'list-checks'],[1,'folder'],[2,'calendar'],[3,'timer'],[4,'chart-column'],[8,'target']]
const tabs=views.map(([n,k])=>'<button data-tab="'+n+'">['+k+']{{tab'+n+'}}</button>').join('')
const features=views.map(([n,k])=>'<article class="feature">['+k+']<h3 id="text'+n+'">{{feature'+n+'}}</h3><p>{{body'+n+'}}</p><button data-view="'+n+'" aria-labelledby="view'+n+' text'+n+'"><span id="view'+n+'">{{view}}</span>[arrow-right]</button></article>').join('')
const questions=str(5,i=>'<details'+(!i?' open':'')+'><summary>{{q'+(i+1)+'}}[plus]</summary><p>{{a'+(i+1)+'}}</p></details>')
execFileSync(process.execPath,['catalog/build.mjs','--desktop'])
const app=file('.qa/desktop.html').replace('<body>',()=>'<body><style>.bar .sync,.appearance .dataLink,.foot .dataLink{display:none!important}.bar .crumb{font-size:0}.bar .crumb:after{content:"دمو";font-size:13px}@media(max-width:600px){.week button span{font-size:10px}.week{grid-template-columns:24px repeat(7,minmax(0,1fr)) 24px}.title{flex-wrap:wrap}.week button{padding-inline:1px}.task{gap:6px}.task .flag small{display:none}.cols>.stack{grid-template-columns:1fr}.board{grid-template-columns:1fr 1fr}.tabs{overflow:auto}}</style><script>'+asset('demo.js')+'</script>')
const leaf='release/Barnameh-Landing-1.0.0'
mkdirSync(leaf+'/files',{recursive:true})
for(const f of ['Barnameh-1.0.0-Setup-x64.msi','Barnameh-1.0.0-win-x64.zip','SHA256-1.0.0.txt'])copyFileSync('release/'+f,leaf+'/files/'+f)
copyFileSync('node_modules/@fontsource-variable/vazirmatn/LICENSE',leaf+'/FontLicense.txt')
const template=asset('index.html').replace('TABS',tabs).replace('FEATURES',features).replace('QUESTIONS',questions)
 .replaceAll('REPO','https://github.com/mobinvahedi/Barnameh')
 .replace('PAGE_TITLE',copy.title[0]).replace('PAGE_DESCRIPTION',copy.description[0])
 .replace(/{{(\w+)}}/g,(_,key)=>'<span data-copy="'+key+'">'+copy[key][0]+'</span>')
const source=icons(template.replaceAll('LOGO',logo).replaceAll('WIN',win))
 .replace('FONT',()=>font).replace('STYLES',()=>asset('style.css'))
 .replace('CODE',()=> 'const copy='+JSON.stringify(copy)+';\n'+asset('main.js').replace(/\[(play|pause|close|expand|sun|moon|menu)\]/g,(_,name)=>icon(name)))
 .replace('DEMOAPP',()=>Buffer.from(app).toString('base64'))
const downloads=process.argv.includes('--pages')
 ? 'https://github.com/mobinvahedi/Barnameh/releases/download/v1.0.0/'
 : 'files/'
write(leaf+'/index.html',source.replaceAll('FILES/',downloads))
console.log('Landing',source.length)



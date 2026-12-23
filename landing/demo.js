(()=>{
 const day=(offset=0)=>{
   const d=new Date();d.setDate(d.getDate()+offset)
   return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 }
 const tasks=[
 ['طراحی صفحهٔ اصلی وب‌سایت',1,'09:00',1,1,'طراحی'],
 ['جلسهٔ هماهنگی تیم',2,'10:30',2,0,'جلسه'],
 ['آماده‌سازی تقویم محتوا',2,'13:00',0,2,'محتوا'],
 ['مرور یادداشت‌های دوره',3,'16:30',3,0,'مطالعه'],
 ['پیاده‌روی عصرگاهی',0,'18:00',0,0,''],
 ['مرور برنامهٔ امروز',0,'08:00',0,3,''],
 ['تهیهٔ پیش‌نویس خبرنامه',2,'09:30',2,1,'نوشتن',1],
 ['بررسی نسخهٔ موبایل',1,'11:00',1,0,'طراحی',2],
 ['تحویل طرح نهایی',1,'15:00',1,0,'',3],
 ['انتخاب پالت رنگ',1,'10:00',0,3,'طراحی',-1],
 ['تدوین ویدئوی معرفی',2,'14:00',0,2,'محتوا',1],
 ['خرید کتاب',0,'',0,0,'',0,true]
 ].map(([title,p,time,pr,status,tag,d=0,inbox=false],i)=>({id:100+i,title,p,time,pr,status,tag,day:day(d),inbox,mins:time?60:0,note:'',prev:0,completedAt:status===3?+new Date(day(d)+'T08:30'):null}))
 const logs=[]
 for(let i=0;i<60;i++){
   for(let j=0;j<[3,4,1,6,2,4,5,0,1,5,3,7,2][i%13];j++){
     const t=tasks[(i+j)%5]
     logs.push({type:2,project:t.p,title:t.title,taskId:t.id,day:day(-i),secs:1500,total:1500,sessionId:+new Date(day(-i)+'T'+String(8+j*2).padStart(2,'0')+':00')})
   }
 }
 const items=['مطالعهٔ روزانه','نوشیدن آب','پیاده‌روی','مدیتیشن'].map((title,i)=>({id:i+1,title,start:day(-18),kind:['time','number','check','time'][i],goal:false,days:[0,1,2,3,4],cycle:'daily',unit:i===1?'لیوان':'',target:[30,8,1,10][i],entries:Object.fromEntries(Array.from({length:18},(_,j)=>[day(-j),j?[30,8,1,10][i]:[20,5,0,10][i]]))}))
 const data={version:10,notices:[],habits:{enabled:true,items},org:{tags:[],views:[]},calendar:{start:'09:00',end:'17:00',boundary:'00:00',days:[6,0,1,2,3],mode:'week',tab:0,holidays:true},reservations:[],projectInfo:{},trash:[],tasks,logs,projects:['شخصی','وب‌سایت آبان','استودیو روشن','یادگیری'],prefs:[0,2,0],minutes:25,timer:null,folders:['','پروژه‌های کاری','پروژه‌های کاری',''],gregorian:false}
 let listener
 const receive=data=>listener({data})
 const ping=value=>parent.postMessage({demo:true,...value},'*')
 const bridge={addEventListener:(name,f)=>listener=f,postMessage:m=>{
   if(m==='load')setTimeout(()=>receive('data:'+JSON.stringify(data)),0)
   if(m==='ready')setTimeout(()=>ping({ready:true}),60)
   if(m.startsWith('save:'))setTimeout(()=>receive('saved'),10)
   if(m.startsWith('ring:'))receive('ring')
   if(m==='preview'||m.startsWith('sample:')||m==='pick-file'||m.startsWith('mini:['))ping({limited:true})
 }}
 window.chrome??={}
 window.chrome.webview=bridge
 window.addEventListener('message',e=>{
   if(e.source!==parent||!e.data?.planner)return
   const {tab,dark}=e.data
   if(Number.isInteger(tab)){
     document.querySelectorAll('dialog[open]').forEach(d=>d.querySelector('header button')?.click())
     document.querySelectorAll('nav button')[tab]?.click()
   }
   if(typeof dark==='boolean'&&dark!==(document.documentElement.dataset.theme==='dark'))document.querySelector('.bar [title="تم روشن"],.bar [title="تم تاریک"]')?.click()
 })
 let last
 const observe=()=>{
   const page=[...document.querySelectorAll('nav button')].findIndex(b=>b.hasAttribute('aria-current'))
   if(last!==page){last=page;ping({page})}
 }
 new MutationObserver(observe).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-current']})
 for(const t of ['pointerdown','keydown','wheel'])window.addEventListener(t,()=>ping({interact:true}),{passive:true})
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))ping({exit:true})})
})()

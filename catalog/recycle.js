const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16)).replace(/[\s\u200c\u064b-\u065fـ]/g,'')
import {makeGraph} from './planning.js'

const unique=(name,names)=>{
 const taken=new Set(names.map(normalize))
 let result=name,i=1
 while(taken.has(normalize(result)))result=name+' ('+(++i)+')'
 return result
}
function changeProject(s,b,restore){
 const index=restore?s.projects.length:b.index
 const map=(n)=>!restore&&n>index?n-1:n
 const marker=b.id
 const task=t=>{
   if(restore)return t.deletedProject===marker?{...t,p:index,deletedProject:undefined}:t
   if(t.deletedProject)return t
   return t.p===index?{...t,p:0,deletedProject:marker}:{...t,p:map(t.p)}
 }
 const filter=f=>{
   if(restore)return f.deletedProject===marker?{...f,project:String(index),deletedProject:undefined}:f
   if(f.project===''||f.project==null)return f
   return +f.project===index?{...f,project:'',deletedProject:marker}:{...f,project:String(map(+f.project))}
 }
 const keep=(_,i)=>i!==index
 const projects=restore?[...s.projects,unique(b.title,s.projects)]:s.projects.filter(keep)
 const folders=restore?[...s.folders,b.folder]:s.folders.filter(keep)
 if(!projects.length){projects.push(b.title==='شخصی'?'صندوق کارها':'شخصی');folders.push('')}
 const projectInfo=restore?{...s.projectInfo,[index]:b.info}:Object.fromEntries(Object.entries(s.projectInfo).filter(([k])=>+k!==index).map(([k,v])=>[map(+k),v]))
 const logs=s.logs.map(l=>{
   if(restore)return l.deletedProject===marker?{...l,project:index,deletedProject:undefined}:l
   if(l.project==null)return l
   return l.project===index?{...l,project:undefined,deletedProject:marker}:{...l,project:map(l.project)}
 })
 const org={...s.org,views:s.org.views.map(v=>({...v,filter:filter(v.filter)}))}
 const trash=s.trash.map(row=>({...row,items:row.items.map(task)}))
 const tasks=restore?[...s.tasks,...b.items.map(task)]:s.tasks.filter(t=>t.p!==index).map(task)
 if(restore&&makeGraph(tasks).hasCycle())throw Error('بازیابی این پروژه وابستگی چرخه‌ای می‌سازد.')
 if(!restore)b.items=s.tasks.filter(t=>t.p===index).map(task)
 return {...s,projects,folders,projectInfo,tasks,org,logs,trash}
}
export function recycle(s,action,id){
 const {kind,index,habit}=action
 let b={kind,id,items:[],title:action.title}
 if(kind==='project'){
   b={...b,index,title:s.projects[index],folder:s.folders[index],info:s.projectInfo[index]||{}}
   s=changeProject(s,b,false)
 }else if(kind==='habit'){
   const included=h=>h.id===habit.id||h.kind==='linked'&&h.link===habit.id
   b.habits=s.book.items.filter(included);b.title=habit.title
   s={...s,book:{...s.book,items:s.book.items.filter(h=>!included(h))}}
 }
 return {...s,trash:[b,...s.trash]}
}
export function recover(s,b){
 s={...s,trash:s.trash.filter(x=>x!==b)}
 if(b.kind==='project')return changeProject(s,b,true)
 if(b.kind==='habit'){
   if(b.habits.some(h=>h.kind==='linked'&&![...s.book.items,...b.habits].some(x=>x.id===h.link)))throw Error('ابتدا عادت مرتبط را بازیابی کن.')
   return {...s,book:{...s.book,items:[...s.book.items,...b.habits]}}
 }
 throw Error('مورد نامعتبر')
}
export function purge(s,b){
 const ids=new Set(b.items.map(t=>t.id))
 const clean=t=>{
   let next=t
   if(t.deletedProject===b.id)next={...next,p:0,section:0,deletedProject:undefined}
   if(ids.has(t.parent))next={...next,parent:null}
   if(t.needs?.some(n=>ids.has(n)))next={...next,needs:t.needs.filter(n=>!ids.has(n))}
   return next
 }
 const trash=s.trash.filter(x=>x!==b).map(x=>({...x,items:x.items.map(clean)}))
 return {...s,trash,tasks:s.tasks.map(clean)}
}

// Local calendar days, independent of DST or the duration of a focus session.
export const daysBetween=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
export const span=t=>t.milestone?1:(t.planDays||1)
export function makeGraph(tasks){
 const index=new Map(tasks.map(t=>[t.id,t]))
 const next=new Map(),children=new Map()
 for(const task of tasks){
   for(const id of task.needs||[]){
     if(!index.has(id))continue
     if(!next.has(id))next.set(id,[])
     next.get(id).push(task.id)
   }
   if(task.parent){
     if(!children.has(task.parent))children.set(task.parent,[])
     children.get(task.parent).push(task.id)
   }
 }
 // Parents need their children for collective completion. Treat that
 // relationship as an edge for cycle checks, not for automatic date moves.
 function forbidden(id){
   const visited=new Set(),pending=[id]
   while(pending.length){
     const n=pending.pop()
     if(visited.has(n))continue
     visited.add(n)
     const parent=index.get(n)?.parent
     if(parent)pending.push(parent)
     for(const child of next.get(n)||[])pending.push(child)
   }
   return visited
 }
 const blockers=t=>(t.needs||[]).map(id=>index.get(id)).filter(a=>a&&a.status!==3)
 const hasCycle=()=>{
   const left=new Map(tasks.map(t=>[t.id,(t.needs||[]).filter(id=>index.has(id)).length+(children.get(t.id)?.length||0)]))
   const queue=tasks.filter(t=>left.get(t.id)===0).map(t=>t.id)
   let processed=0
   function release(id){
     if(!left.has(id))return
     left.set(id,left.get(id)-1)
     if(left.get(id)===0)queue.push(id)
   }
   while(queue.length){
     const id=queue.pop()
     processed++
     for(const nextId of next.get(id)||[])release(nextId)
     release(index.get(id).parent)
   }
   return processed!==tasks.length
 }
 return {index,next,forbidden,blockers,hasCycle}
}
export function progress(rows){
 const parents=new Set(rows.map(r=>r.parent))
 const work=rows.filter(t=>!t.milestone&&!parents.has(t.id))
 const completed=work.filter(t=>t.status===3).length
 return {completed,total:work.length,percent:work.length?Math.floor(100*completed/work.length):null}
}
// Only move open successors that would overlap a delayed predecessor.
// A move to an earlier date never consumes explicitly scheduled gaps.
export function previewShift(rows,root,day,shift){
 const graph=makeGraph(rows)
 const dates=new Map([[root.id,day]])
 const moves=[]
 const pending=[root.id]
 if(graph.hasCycle())throw Error('Cyclic schedule')
 while(pending.length){
   const id=pending.shift(),task=graph.index.get(id)
   if(dates.get(id)<=task.day)continue
   const earliest=shift(dates.get(id),span(task))
   for(const target of graph.next.get(id)||[]){
     const t=graph.index.get(target)
     if(t.status===3||earliest<=(dates.get(target)||t.day))continue
     dates.set(target,earliest)
     if(!pending.includes(target))pending.push(target)
   }
 }
 for(const [id,newDay] of dates){
   const t=graph.index.get(id)
   if(t.day!==newDay)moves.push({task:t,day:newDay})
 }
 return moves
}
export function moveDates(tasks,moves){
 const dates=new Map(moves.map(m=>[m.task.id,m.day]))
 return tasks.map(t=>dates.has(t.id)?{...t,day:dates.get(t.id),alerted:'',monthAnchor:undefined}:t)
}

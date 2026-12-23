export const settings={short:5,long:15,count:4,autoBreak:false,autoWork:false,goal:120,volume:80,tone:0,round:0,profiles:[]}
export const deadline=t=>t?.origin&&!t.finished&&!t.watch?t.origin+(t.total-t.offset)*1000:0
export const elapsed=(t,n)=>Math.min(t.watch?Infinity:t.total,t.offset+(t.origin?Math.max(0,Math.floor((n-t.origin)/1000)):0))
export const restName=t=>t.rest==='long'?'استراحت بلند':'استراحت کوتاه'
export function phase(t,rest,n,opts,day){
 return {habitId:t.habitId,taskId:t.taskId,project:t.project,title:t.title,type:t.type,origin:n,sessionId:n,day,offset:0,
   total:rest?opts[rest]*60:t.workSeconds,workSeconds:t.workSeconds||t.total,rest}
}
export const presetList=[
 {name:'کلاسیک',minutes:25,short:5,long:15,count:4},
 {name:'تمرکز عمیق',minutes:50,short:10,long:25,count:3},
 {name:'شروع سبک',minutes:15,short:3,long:12,count:4}
]

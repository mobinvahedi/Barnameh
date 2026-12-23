import assert from 'node:assert/strict'
import {commit,following} from '../catalog/tasks.js'
const shift=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
let seq=30
const id=()=>++seq
const parent={id:1,title:'p',day:'2026-09-22',repeat:'monthly',status:0,checks:[{title:'A',done:true}]}
const child={id:2,parent:1,status:1}
const leaf={id:3,parent:2,status:2}
const tasks=[parent,child,leaf]
assert.equal(commit(tasks,{...parent,status:3},null,id,shift),null)
const detached=commit(tasks,{...parent,status:3},'detach',id,shift)
assert(!detached[1].parent)
assert.equal(detached[2].parent,2)
assert.equal(tasks[1].parent,1)
const all=commit(tasks,{...parent,status:3},'all',id,shift)
assert(all.slice(0,3).every(t=>t.status===3))
assert.equal(all[3].checks[0].done,false)
assert.equal(all[3].day,'2026-10-22')
assert.equal(all[3].monthAnchor,31)
assert.equal(following({...parent,repeat:'weekly'},shift),'2026-09-29')
const reopened=commit(all,{...all[0],status:0},null,id,shift)
assert.equal(commit(reopened,{...reopened[0],status:3},null,id,shift).length,4)
let r=all[3]
for(let i=0;i<6;i++)r={...r,day:following(r,shift)}
assert.equal(r.day,'2027-04-20')
console.log('PASS descendants, detach, completion, recurrence after reopen, weekly and Persian month end including Esfand')

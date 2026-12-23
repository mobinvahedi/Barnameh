import assert from 'node:assert/strict'
import {makeGraph,progress,previewShift,moveDates} from '../catalog/planning.js'
const shift=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
const a={id:1,day:'2026-03-19',planDays:2,status:0}
const b={id:2,day:'2026-03-21',planDays:3,status:0,needs:[1]}
const c={id:3,day:'2026-03-24',milestone:true,status:0,needs:[1,2]}
const d={id:4,day:'2026-03-30',status:0,needs:[3]}
const e={id:5,day:'2026-03-22',status:3,needs:[1]}
const rows=[a,b,c,d,e]
assert.equal(makeGraph(rows).hasCycle(),false)
assert(makeGraph([{...a,needs:[3]},b,c]).hasCycle())
assert(makeGraph([a,{...b,parent:1}]).hasCycle())
assert(makeGraph(rows).forbidden(1).has(4))
assert.deepEqual(makeGraph(rows).blockers(c),[a,b])
const moves=previewShift(rows,a,'2026-03-21',shift)
assert.deepEqual(moves.map(m=>m.day),['2026-03-21','2026-03-23','2026-03-26'])
const changed=moveDates(rows,moves)
assert.equal(changed[2].day,'2026-03-26')
assert.equal(changed[3],d)
assert.equal(changed[4],e)
assert.equal(b.day,'2026-03-21')
assert.equal(previewShift(rows,a,'2026-03-18',shift).length,1)
assert.deepEqual(progress([a,{...b,parent:1,status:3},c,d]),{total:2,completed:1,percent:50})
assert.equal(progress([c]).percent,null)
console.log('PASS cycles including parent edges, day offsets, transitive planning, gaps, progress and completed tasks')

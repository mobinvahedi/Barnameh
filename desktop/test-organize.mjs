import assert from 'node:assert/strict'
import {matches,filterRows,recommend,catalog,emptyFilter} from '../catalog/organize.js'
import {makeGraph} from '../catalog/planning.js'
const today='2026-03-20',shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
const base={title:'مشتری',day:today,p:0,tag:'فروش، طراحی',status:0,estimate:20,energy:1,note:'شمارهٔ ۱۲۳'}
const rows=[{...base,id:1},{...base,id:2,needs:[1],pr:1},{...base,id:3,tag:'طراحي',energy:3,estimate:60,starDay:today},{...base,id:4,status:2,pr:1}]
const graph=makeGraph(rows)
const env={today,shift,projects:['کار'],graph}
assert(matches(base,'#طراحي 123',env.projects))
assert.equal(catalog([],rows).length,2)
assert.equal(filterRows(rows,{...emptyFilter,tags:['فروش','طراحی'],match:'all'},env).length,3)
assert.equal(filterRows(rows,{...emptyFilter,tags:['فروش'],match:'except'},env)[0].id,3)
assert.equal(recommend(rows,graph,today,30,1).t.id,1)
assert.equal(recommend(rows,graph,today,60,3).t.id,3)
assert.equal(recommend(rows,graph,today,10,3),undefined)
console.log('PASS filter semantics, normalization, time, energy, blockers and priority')

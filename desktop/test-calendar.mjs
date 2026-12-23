import assert from 'node:assert/strict'
import {blocks,defaults,serial,stamp,reportDay,dayAt,conflicts,gaps,suggest,patchSlot,fragments,onDay,upcoming,alerted,pastPlans,validCalendar,dueEnd} from '../catalog/calendar.js'
import {commit} from '../catalog/tasks.js'
import {workingDay} from '../catalog/calendar.js'
assert(!workingDay('2026-03-21',defaults))
const day='2026-03-21'
const hours={...defaults,holidays:false}
const base={day,time:'09:00',mins:90,title:'a',id:1,status:0,remind:true,due:'2026-03-23'}
const list=blocks([base],[{id:2,day,time:'10:00',mins:60,title:'b'},{id:3,day,time:'11:00',mins:90,title:'c',free:true}])
assert.deepEqual(gaps(list,day,hours),[[660,1020]])
assert.deepEqual(gaps(list,day,{...hours,off:[day]}),[])
assert.deepEqual(conflicts(list,list[0]),[{title:'b',mins:30}])
assert.deepEqual(suggest(list,{day,mins:45},hours,serial(day)),{day,time:'11:00'})
assert(!suggest(list,{day,mins:45,task:{due:day,dueTime:'11:44'}},hours,serial(day)))
assert.equal(reportDay(new Date(2026,2,21,2).getTime(),'04:00'),'2026-03-20')
assert.equal(dueEnd(base),serial('2026-03-24'))
const late={day,time:'23:45',mins:120,remind:true,index:-1}
const t=patchSlot(base,late)
const grid=blocks([t],[])
assert.equal(fragments(grid,day).at(-1).end,1440)
assert.equal(fragments(grid,'2026-03-22')[0].end,105)
assert(onDay(t,'2026-03-22')&&onDay(t,t.due))
assert(!pastPlans(t,'2026-03-22'))
const n=new Date(day+'T14:00').getTime()
assert.equal(upcoming([t],n).length,1)
const after=alerted(t,n)
assert(!upcoming([after],n).length)
assert(upcoming([after],n+86400000).length)
const moved=patchSlot(after,{...grid[1],day:'2026-03-25'})
assert.equal(moved.due,base.due)
assert.equal(moved.alerted,after.alerted)
assert.equal(moved.slots[0].day,'2026-03-25')
assert.throws(()=>patchSlot({...t,locked:true},{...grid[0],locked:true,time:'10:30'}))
const cfg={calendar:defaults,reservations:[],tasks:[t]}
assert(validCalendar(cfg))
assert(!validCalendar({...cfg,reservations:[{}]}))
const next=commit([t],{...t,status:3,repeat:'daily'},null,()=>2,(d,n)=>dayAt(serial(d)+1440*n))[1]
assert.equal(next.slots[0].day,'2026-03-22')
assert.equal(next.due,'2026-03-24')
console.log('PASS conflicts, union of busy intervals, deadlines, night shift, midnight, extra slots, locks, independent reminders and recurrence')

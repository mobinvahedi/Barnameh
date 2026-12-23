import assert from 'node:assert/strict'
import {dailyValues,progress,month,streak,reminders} from '../catalog/habits.js'
const sat='2026-03-21',sun='2026-03-22',mon='2026-03-23'
assert.deepEqual(month(sat),[sat,'2026-04-20'])
const base={id:1,title:'a',kind:'check',start:sat,cycle:'custom',days:[0,2],target:1,reminder:'01:00',entries:{[sat]:1}}
assert.deepEqual(streak(base,base.entries,mon),{current:1,best:1,hits:1,trials:1})
assert.equal(streak(base,base.entries,'2026-03-24').current,0)
const weekly={...base,cycle:'week',quota:2,entries:{[sat]:1,[sun]:1}}
assert.equal(streak(weekly,weekly.entries,'2026-03-28').current,1)
assert.equal(streak(weekly,weekly.entries,'2026-04-04').current,0)
const focus={...base,kind:'time',cycle:'daily',entries:{[sat]:5},target:30}
const goal={...base,id:2,goal:true,kind:'linked',link:1,cycle:'month',target:1}
const tasks={...goal,id:3,kind:'tasks'}
const pomos={...goal,id:4,kind:'pomos'}
const minutes={...goal,id:5,kind:'focus'}
const daily=dailyValues([focus,goal,tasks,pomos,minutes],[{habitId:1,secs:1500,total:1500,day:sat},{day:sun,secs:60,watch:true,total:60}],[{completedAt:+new Date(sun+'T00:30'),status:3}],'04:00')
assert.equal(daily.get(1)[sat],30)
assert.equal(daily.get(2)[sat],1)
assert.equal(daily.get(3)[sat],1)
assert.equal(progress(pomos,daily.get(4),sun).value,1)
assert.equal(progress(minutes,daily.get(5),sun).value,26)
assert.equal(progress(minutes,daily.get(5),'2026-04-21').value,0)
assert.equal(reminders([focus],daily,sat,'01:05','04:00').length,0)
assert.equal(reminders([focus],daily,sun,'22:05','04:00').length,0)
assert.equal(reminders([focus],daily,sun,'01:05','04:00').length,1)
assert.equal(reminders([{...focus,notified:sun}],daily,sun,'01:05','04:00').length,0)
console.log('PASS custom streak, weekly quota, Nowruz, goals, focus, overnight reminders')

import {execFileSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
const run=file=>{console.log(file);execFileSync(process.execPath,[file],{stdio:'inherit'})}
run('catalog/test.cjs')
for(const file of readdirSync('desktop').filter(f=>/^test.*\.[mc]js$/.test(f)).sort())run('desktop/'+file)

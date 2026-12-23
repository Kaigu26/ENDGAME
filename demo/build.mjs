import {build} from 'esbuild'
import {readFile,copyFile,mkdir} from 'node:fs/promises'
const dir=process.argv[2]||'dist'
await mkdir(dir,{recursive:true})
await copyFile('demo/index.html',dir+'/index.html')
await build({entryPoints:['demo/main.tsx'],outfile:dir+'/demo.js',bundle:true,minify:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'sample-data',setup(builder){
 builder.onLoad({filter:/app\/(tracker|archive|preferences)\.tsx$/},async ({path})=>{
 let contents=await readFile(path,'utf8')
 if(path.endsWith('tracker.tsx'))contents="import {simulate as fetch,memory as localStorage} from '../demo/sample'\n"+contents.replaceAll("'Synced'","'Demo mode'").replace(' Endgame</strong>',' ENDGAME</strong>')
 if(path.endsWith('archive.tsx'))contents=contents.replace(/const supported=.*/,'const supported=false').replace('For automatic backups, open this page directly in desktop Chrome.','Folder backups are disabled in this demo.')
 if(path.endsWith('preferences.tsx'))contents=contents.replace('Paste code','Any sample code').replace('Send this one-time code','Demo only. Simulate sharing with this code')
 return {contents,loader:'tsx'}
 })
}}]})

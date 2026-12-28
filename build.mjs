import {build} from 'esbuild'
import {mkdirSync,copyFileSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
await build({entryPoints:['app.js'],bundle:true,minify:true,legalComments:'none',target:['safari16','chrome107'],outfile:'dist/app.js'})
for(const file of ['index.html','icon.svg','style.css','grid.jpg'])if(existsSync(file))copyFileSync(file,'dist/'+file)
const space='node_modules/@fontsource-variable/space-grotesk',bar='node_modules/@fontsource/barlow-condensed'
copyFileSync(space+'/files/space-grotesk-latin-wght-normal.woff2','dist/space.woff2')
copyFileSync(bar+'/files/barlow-condensed-latin-800-italic.woff2','dist/race.woff2')
writeFileSync('dist/licenses.txt',['node_modules/three',space,bar].map(d=>readFileSync(d+'/LICENSE','utf8')).join('\n\n'))

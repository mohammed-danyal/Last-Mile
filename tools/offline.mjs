import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const digest = bytes => createHash('sha256').update(bytes).digest()
const pins = JSON.parse(readFileSync('src/domain/snapshot.json','utf8'))
const integrity = {}
function include(path, pin) {
  const hash = digest(readFileSync('dist/'+path))
  if (pin !== undefined && pin!==hash.toString('hex')) throw Error('Unverified production file '+path)
  integrity['/'+path] = 'sha256-'+hash.toString('base64')
}
include('index.html')
for (const [day, snapshot] of Object.entries(pins)) {
  for (const name of ['manifest','rides']) {
    const path = snapshot.folder+name+'.json'
    if (!snapshot[name] || JSON.parse(readFileSync('dist/'+path,'utf8')).date !== day)
      throw Error('Missing pin or incorrect service date for '+path)
    include(path,snapshot[name])
  }
  include(snapshot.folder+'NOTICE.txt')
}
for (const name of readdirSync('dist/assets').sort()) include('assets/'+name)
const code = readFileSync('tools/service-worker.js','utf8')
const index = JSON.stringify(integrity)
const version = digest(index+code).toString('hex')
writeFileSync('dist/sw.js', 'const version = "'+version+'"\nconst integrity = '+index+'\n'+code)

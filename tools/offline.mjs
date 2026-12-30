import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const digest = bytes => createHash('sha256').update(bytes).digest()
const pins = JSON.parse(readFileSync('src/domain/snapshot.json','utf8'))
const files = ['index.html','data/NOTICE.txt','data/manifest.json','data/rides.json',
  ...readdirSync('dist/assets').sort().map(name=>'assets/'+name)]
const integrity = {}
for (const path of files) {
  const hash = digest(readFileSync('dist/'+path))
  const pin = Object.keys(pins).find(name=>path==='data/'+name+'.json')
  if (pin && pins[pin]!==hash.toString('hex')) throw Error('Unverified production file '+path)
  integrity['/'+path] = 'sha256-'+hash.toString('base64')
}
const code = readFileSync('tools/service-worker.js','utf8')
const index = JSON.stringify(integrity)
const version = digest(index+code).toString('hex')
writeFileSync('dist/sw.js', 'const version = "'+version+'"\nconst integrity = '+index+'\n'+code)

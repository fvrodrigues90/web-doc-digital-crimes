import test from 'node:test'
import assert from 'node:assert/strict'
import {demo,frameSVG} from '../src/digital/story.mjs'
import {host} from '../src/digital/host.mjs'
import {starterFiles} from '../scripts/create-project.mjs'
import {openingNotes} from '../scripts/action-opening.mjs'
test('A digital documentary uses the 2D opening and keeps the fixed score',()=>{
 const p=starterFiles({id:'case-demo',duration:90,simulation:'documentary',driveFolders:{}})
 const settings=JSON.parse(p['production-settings.json'])
 assert.equal(settings.opening3D.mode,'manual')
 assert.equal(settings.visualIdentity.id,'digital-crimes')
 assert.equal(settings.soundDirector.musicGain,10**(-22/20))
 assert.equal(openingNotes([{startSec:0,durationSec:4}],settings.opening3D,30)[0].actionDirection.pose,'inspect')
})
test('Host animates, routes resolve and totals agree',()=>{
 assert.notEqual(host(.3),host(1))
 assert.match(frameSVG(3),/#eb372b/)
 assert.match(frameSVG(9),/São Paulo/)
 assert.match(frameSVG(17),/>47</)
 assert.match(frameSVG(2,{...demo,question:'<script>'}),/&lt;script&gt;/)
 assert.throws(()=>frameSVG(4,{...demo,values:[1]}))
 assert.throws(()=>frameSVG(6,{...demo,cities:[['x',0,95],['y',1,1]]}))
})

import {legacyMaterial} from '../src/directors/legacy-material.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
test('Legacy diffuse map survives import, modern materials untouched',()=>{
 const extensions={KHR_materials_pbrSpecularGlossiness:{diffuseTexture:{index:0,texCoord:1},glossinessFactor:.2}}
 const modern={metallicFactor:.6}
 const materials=[{extensions},{extensions,pbrMetallicRoughness:modern}]
 legacyMaterial({json:{materials}}).beforeRoot()
 assert.equal(materials[1].pbrMetallicRoughness,modern)
 assert.deepEqual(materials[0].pbrMetallicRoughness.baseColorTexture,{index:0,texCoord:1})
 assert.equal(materials[0].pbrMetallicRoughness.roughnessFactor,.8)
})

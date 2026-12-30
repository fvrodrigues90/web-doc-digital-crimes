// Supply a non-metallic PBR approximation for older Sketchfab exports.
// Leave authored modern materials and texture coordinates intact.
export function legacyMaterial(parser){
 const name='KHR_materials_pbrSpecularGlossiness'
 return {name,beforeRoot(){
  for(const material of parser.json.materials??[]){
   const spec=material.extensions?.[name]
   if(!spec||material.pbrMetallicRoughness)continue
   material.pbrMetallicRoughness={
    baseColorFactor:spec.diffuseFactor??[1,1,1,1],
    ...(spec.diffuseTexture?{baseColorTexture:spec.diffuseTexture}:{}),
    metallicFactor:0,roughnessFactor:Math.max(.14,1-(spec.glossinessFactor??.3))
   }
  }
 }}
}

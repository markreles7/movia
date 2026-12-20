// Prefer low GPU cost on short clips, audio support when requested,
// and skip landscape-only models for non-landscape sources.
export function rank(models,{seconds,prompt,photo,two},excluded){
 const audio=/\b(musica|suono|voce|parla|audio|sound|music|voice|speaks?|singing|canta)\b/i.test(prompt)
 const order=two?[5]:audio?[1,2]:seconds>=4?[1,0,4,3,2]:[0,1,4,3,2]
 return order.filter(i=>i!==3||!photo||photo.width/photo.height>=1.35)
   .map(i=>models[i]).filter(m=>m!==excluded&&m.status==='Online')
}

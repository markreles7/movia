import {kleinSize} from './providers.js'

const examples=[
 '',
 'Trasforma la foto 1 in un acquerello dai colori caldi. Mantieni la composizione e i dettagli del soggetto.',
 'Inserisci il personaggio della foto 2 nella scena della foto 1. Mostralo una sola volta e adatta luce e ombre alla scena.',
 'Inserisci il personaggio della foto 2 nella scena della foto 1, con gli abiti della foto 3. Mantieni i tratti del viso.',
 'Inserisci il personaggio della foto 2 nella scena della foto 1, con gli abiti della foto 3. Usa lo stile e i colori della foto 4.'
]
const limit=4
export function setupReferences($,icon,normalize,toast){
 const items=[],list=$('#refList'),input=$('#refFiles'),add=$('#addRefs')
 const group=$('#references'),submit=$('#imageGenerate'),prompt=$('#imagePrompt')
 const placeholder=prompt.placeholder,hint=$('#refHint').textContent
 const action=()=>items.length?'Modifica immagine':'Genera immagine'
 function control(label,symbol,handler){
  const button=document.createElement('button')
  button.type='button'
  button.title=label
  button.setAttribute('aria-label',label)
  button.innerHTML=icon(symbol)
  button.onclick=handler
  return button
 }
 function move(i,j){
  const [item]=items.splice(i,1)
  if(j===undefined)URL.revokeObjectURL(item.url)
  else items.splice(j,0,item)
  render()
  if(prompt.value.trim())toast('Controlla i numeri delle foto nella descrizione.')
  const row=list.children[j??Math.min(i,items.length-1)]
  const target=row?.querySelector('button')||add
  target.focus({preventScroll:true})
 }
 function render(){
  const n=items.length
  list.replaceChildren()
  items.forEach(({url},i)=>{
   const row=document.createElement('div')
   const number=i+1
   row.innerHTML='<img alt=""><strong>Foto '+number+'</strong>'
   row.firstChild.src=url
   if(i>0){
    const up=control('Sposta su la foto '+number,'ChevronDown',()=>move(i,i-1))
    up.className='moveUp'
    row.append(up)
   }
   if(i<n-1)row.append(control('Sposta giù la foto '+number,'ChevronDown',()=>move(i,i+1)))
   row.append(control('Rimuovi foto '+number,'X',()=>move(i)))
   list.append(row)
  })
  add.hidden=n===limit
  $('#refCount').textContent=n?n+' / '+limit:'Facoltativi'
  $('#refHint').textContent=n>1?'La foto 1 determina il formato. Indica nel testo come usare ciascuna foto per numero.':
   n?'Descrivi la modifica o aggiungi altre foto come riferimento.':hint
  $('#imageSize').textContent=kleinSize(items[0]).join(' × ')+' px · 4 passaggi'
  $('#imageDisclosure').textContent=n?'Invii testo e '+n+' foto':'Invii solo il testo'
  $('#imageFeedback').hidden=true
  submit.innerHTML=icon('Sparkles')+action()
  prompt.placeholder=n?'Es. '+examples[n]:placeholder
 }
 add.onclick=()=>input.click()
 input.onchange=async()=>{
  const files=Array.from(input.files)
  input.value=''
  if(!files.length||group.disabled||$('#imageInputs').disabled)return
  if(items.length+files.length>limit)return toast('Puoi selezionare al massimo 4 foto in tutto.')
  group.disabled=submit.disabled=true
  $('#refCount').textContent='Preparazione…'
  try{
   // Decode one file at a time on mobile, then commit the whole selection.
   const prepared=[]
   for(const file of files)prepared.push(await normalize(file))
   for(const photo of prepared)items.push({...photo,url:URL.createObjectURL(photo.blob)})
  }catch(error){toast(error.message)}
  finally{
   group.disabled=submit.disabled=false
   render()
  }
 }
 return {
  get pending(){return group.disabled},
  photos:()=>items.slice(),
  example:()=>examples[items.length],
  action
 }
}

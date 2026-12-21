// MyMemory accepts up to 500 UTF-8 bytes per segment. Keep word and sentence
// boundaries where possible and never split a Unicode code point.
export function segments(text){
 const parts=[]
 const bytes=new TextEncoder()
 while(bytes.encode(text).length>500){
  let limit=0,size=0,sentence=0,space=0
  for(const char of text){
   size+=bytes.encode(char).length
   if(size>500)break
   if(/\s/u.test(char)){
    space=limit
    if(/[.!?]/.test(text[limit-1]))sentence=limit
   }
   limit+=char.length
  }
  const split=sentence||space||limit
  parts.push(text.slice(0,split))
  text=text.slice(split).trimStart()
 }
 if(text)parts.push(text)
 return parts
}

async function remote(text,signal){
 const result=[]
 const quota='Limite gratuito di MyMemory raggiunto. Riprova più tardi o usa il testo originale.'
 for(const q of segments(text)){
  const query=new URLSearchParams({q,langpair:'it|en'})
  const response=await fetch('https://api.mymemory.translated.net/get?'+query,{
   signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
  })
  if(response.status===429)throw Error(quota)
  if(!response.ok)throw Error('MyMemory non è disponibile. Riprova più tardi.')
  const data=await response.json()
  if(data.quotaFinished===true||Number(data.responseStatus)===429)throw Error(quota)
  const value=data.responseData?.translatedText
  if(Number(data.responseStatus)!==200||typeof value!=='string'||!value.trim()){
   throw Error('Traduzione incompleta. Riprova o modifica il testo originale.')
  }
  result.push(value.trim())
 }
 return result.join(' ')
}

export function setupTranslation($,toast){
 const dialog=$('#translation'),source=$('#italianText'),consent=$('#consent')
 let prompt,action,restore,update
 const message=$('#translationStatus'),output=$('#englishText'),apply=$('#applyTranslation')
 const english=$('#englishPanel'),send=$('#sendTranslation')
 let controller
 const validate=()=>{
  const length=output.value.length
  $('#translationCount').textContent=length+' / '+prompt.maxLength
  apply.disabled=!output.value.trim()||length>prompt.maxLength
  message.textContent=length>prompt.maxLength?'Accorcia il testo prima di usarlo.':''
 }
 function preview(value){
  output.value=value
  consent.hidden=true
  english.hidden=false
  validate()
  output.focus()
  output.setSelectionRange(0,0)
 }
 function close(){
  controller?.abort()
  dialog.close()
 }
 dialog.oncancel=()=>controller?.abort()
 dialog.onclose=()=>{
  if(dialog.open)return
  controller?.abort()
  output.value=''
  source.textContent=''
 }
 $('#cancelTranslation').onclick=$('#closeTranslation').onclick=close
 function bind(input,translate,reset,onChange){
  const clear=()=>{
   reset.value=''
   reset.hidden=true
   translate.hidden=false
  }
  reset.onclick=()=>{
   input.value=reset.value
   clear()
   onChange()
   translate.focus()
  }
  translate.onclick=()=>{
   prompt=input
   action=translate
   restore=reset
   update=onChange
   open()
  }
  return clear
 }
 apply.onclick=()=>{
  if(apply.disabled)return
  if(prompt.value!==source.textContent){
   close()
   toast('Il testo è cambiato. Traduci di nuovo il testo aggiornato.')
   return
  }
  restore.value=prompt.value
  prompt.value=output.value
  update()
  action.hidden=true
  restore.hidden=false
  close()
  restore.focus()
 }
 output.oninput=validate
 async function open(){
  const text=prompt.value.trim()
  if(!text){
   prompt.focus()
   toast('Prima scrivi il testo in italiano.')
   return
  }
  controller=new AbortController()
  const {signal}=controller
  source.textContent=prompt.value
  consent.hidden=english.hidden=true
  send.disabled=false
  message.textContent='Verifico il traduttore del dispositivo…'
  dialog.showModal()
  const languages={sourceLanguage:'it',targetLanguage:'en'}
  let translator
  try{
   if(await window.Translator?.availability(languages)==='available'&&!signal.aborted){
    message.textContent='Traduzione sul dispositivo…'
    translator=await window.Translator.create({...languages,signal})
    const value=await translator.translate(text,{signal})
    if(signal.aborted)return
    if(value?.trim()){preview(value);return}
   }
  }catch{
   // A local failure must never send the prompt to a remote service.
  }finally{translator?.destroy?.()}
  if(signal.aborted)return
  message.textContent='Traduzione locale non disponibile.'
  consent.hidden=false
 }
 send.onclick=async()=>{
  if(send.disabled||consent.hidden)return
  const {signal}=controller
  const request=new AbortController()
  const stop=()=>request.abort()
  signal.addEventListener('abort',stop,{once:true})
  const timeout=setTimeout(stop,25000)
  send.disabled=true
  message.textContent='Traduzione con MyMemory…'
  try{
   const value=await remote(source.textContent.trim(),request.signal)
   if(!signal.aborted)preview(value)
  }catch(error){
   if(signal.aborted)return
   message.textContent=request.signal.aborted?'Tempo scaduto. Riprova tra poco.':
    error.name==='Error'?error.message:'Connessione a MyMemory non riuscita. Controlla la rete.'
  }finally{
   clearTimeout(timeout)
   signal.removeEventListener('abort',stop)
   if(!signal.aborted)send.disabled=false
  }
 }
 return bind
}

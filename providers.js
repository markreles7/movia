import {signSpace} from './account.js'
if(!AbortSignal.timeout)AbortSignal.timeout=ms=>{
 const controller=new AbortController()
 setTimeout(()=>controller.abort(),ms)
 return controller.signal
}
if(!AbortSignal.prototype.throwIfAborted)AbortSignal.prototype.throwIfAborted=function(){
 if(this.aborted)throw new DOMException('Interrotto','AbortError')
}
const hub = 'https://huggingface.co/'
const dimensions = ({width,height},base=512,cap=896) => {
 const snap = n => Math.min(cap, Math.round(n/64)*64)
 return width>height ? [base, snap(base*width/height)] : [snap(base*height/width),base]
}
function model(name,id,host,desc,endpoint,parameters,build,output="Video"){
 return {name,id,output,api:'https://'+host+'.hf.space/gradio_api',url:hub+'spaces/'+id,
  desc,endpoint,parameters:parameters.split(' '),build,status:'Verifica…'}
}
export const models=[
 model('Wan 2.2 rCM','linoyts/wan2-2-i2v-rCM','linoyts-wan2-2-i2v-rcm','Un’immagine iniziale, con formato adattato alla foto. Per la prima prova scegli 2 o 3 secondi.','generate_video','input_image prompt steps negative_prompt duration_seconds guidance_scale guidance_scale_2 seed randomize_seed',
 (img,p,t)=>[img,p,6,'',t,1,1,42,true]),
 model('LTX 2.3','Lightricks/LTX-2-3','lightricks-ltx-2-3','Genera un video da una foto e dal testo, con supporto per l’audio.','generate_video','input_image prompt duration enhance_prompt seed randomize_seed height width',
 (img,p,t,size)=>[img,p,t,false,10,true,...dimensions(size,512,768)]),
 model('LTX 2.5','Lightricks/LTX-2.5','lightricks-ltx-2-5','Video con audio. Usa una GPU di taglia XL che consuma il doppio della quota.','run','prompt image_path height width duration_s seed decoder auto_len randomize_seed do_enhance',
 (img,p,t,size)=>[p,img,...dimensions(size),t,42,'conv',false,true,false]),
 model('HunyuanVideo 1.5','multimodalart/Hunyuan-Video-1-5','multimodalart-hunyuan-video-1-5','Formato orizzontale 16:9. Può richiedere tutta la quota anonima.','generate','input_image prompt length steps shift seed guidance do_rewrite',
 (img,p,t)=>[img,p,t*24+1,6,5,-1,1,false]),
 model('LTX Distilled','Lightricks/ltx-video-distilled','lightricks-ltx-video-distilled','Versione compatta di LTX Video per brevi animazioni da una foto.','image_to_video','prompt negative_prompt input_image_filepath input_video_filepath height_ui width_ui mode duration_ui ui_frames_to_use seed_ui randomize_seed ui_guidance_scale improve_texture_flag',
 (img,p,t,size)=>[p,'blurry, jittery, distorted',img,null,...dimensions(size,512,704),'image-to-video',t,9,42,true,1,true]),
 model('LTX 2.3 · Due foto','linoyts/LTX-2-3-First-Last-Frame','linoyts-ltx-2-3-first-last-frame','Scegli una foto per l’inizio e una per la fine. Il modello crea la transizione.','generate_video','first_image last_image input_audio prompt duration enhance_prompt seed randomize_seed height width',
 (img,p,t,size,end)=>[img,end,null,p,t,false,10,true,...dimensions(size,512,768)])
]
models[models.length-1].two=true
// Match the first reference's aspect ratio within Klein's 256–1024 px range.
export function kleinSize(base){
 if(!base)return [1024,1024]
 const scale=1024/Math.max(base.width,base.height)
 return [base.width,base.height].map(side=>Math.max(256,Math.round(side*scale/16)*16))
}
// Keep image generation out of the video selector and AUTO ranking.
export const klein=model('FLUX.2 Klein 4B','black-forest-labs/FLUX.2-klein-4B','black-forest-labs-flux-2-klein-4b',
 'Crea un’immagine da testo, modifica una foto o combina fino a quattro riferimenti.','infer',
 'prompt input_images mode_choice seed randomize_seed width height num_inference_steps guidance_scale prompt_upsampling',
 (gallery,prompt,_,refs)=>[prompt,gallery,'Distilled (4 steps)',0,true,...kleinSize(refs[0]),4,1,false],'Image')
export const sites=[
 ['PixVerse','https://pixverse.ai/','Crediti di benvenuto e crediti giornalieri con account. I crediti giornalieri scadono a fine giornata UTC.'],
 ['Adobe Firefly','https://www.adobe.com/products/firefly/features/image-to-video.html','Prove giornaliere limitate con account Adobe gratuito. Carica una foto e aggiungi un prompt.'],
 ['Vidu','https://www.vidu.com/ai-image-to-video','Prova da una foto con descrizione del movimento. Disponibilità e accesso dipendono dal modello.'],
 ['Runway','https://runwayml.com/pricing','Il piano Free offre crediti iniziali una tantum. Verifica quali modelli video sono inclusi nel tuo account.'],
 ['CapCut','https://www.capcut.com/tools/image-to-video-ai','Strumento web per animare foto. Alcuni effetti e funzioni di esportazione possono richiedere un piano a pagamento.']
]
const read = async (url,options={})=>{
 const r=await fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000),...options})
 if(!r.ok)throw Error(r.status===429?'Troppe richieste. Attendi prima di riprovare.':r.status===403||r.status===401?'Accesso negato. Apri la demo e verifica se richiede un account.':'Errore del servizio (HTTP '+r.status+').')
 return r
}
async function json(url,o){return (await read(url,o)).json()}
const active=d=>d.runtime?.stage==='RUNNING' && d.runtime?.hardware?.current?.startsWith('zero-')
export async function check(m){
 m.responseMs=null
 m.queueSize=null
 try{
  const d=await json(hub+'api/spaces/'+m.id)
  if(!active(d))return m.status=d.runtime?.stage==='SLEEPING'?'In pausa':'Non attivo'
  if(d.host+'/gradio_api'!==m.api)return m.status='Indirizzo cambiato'
  const start=performance.now()
  const schema=await json(m.api+'/info')
  m.responseMs=Math.round(performance.now()-start)
  const call=schema.named_endpoints['/'+m.endpoint]
  const galleryOK=m!==klein||call?.parameters[1]?.component==='Gallery'
  m.status=galleryOK&&call?.parameters.map(x=>x.parameter_name).join()===m.parameters.join() && call.returns[0]?.component===m.output?'Online':'API cambiata'
 }catch{m.status='Non verificato'}
 return m.status
}
// Queue telemetry is optional and must never block generation.
export async function checkQueue(m){
 m.queueSize=null
 if(m.status!=='Online')return
 try{
  const result=await json(m.api+'/queue/status',{
   signal:AbortSignal.timeout(5000),redirect:'error',referrerPolicy:'no-referrer'
  })
  const size=result?.queue_size
  if(Number.isSafeInteger(size)&&size>=0)m.queueSize=size
 }catch{
  // Missing telemetry is distinct from an empty queue.
 }
}
export async function discover(signal){
 // Mix recent and popular results, keeping the per-visit request budget bounded.
 const searches=[['i2v','lastModified'],['i2v','likes'],['image-to-video','likes'],
   ['wan2.2','likes'],['ltx','likes'],['image-to-video','lastModified']]
 async function get(url,timeout){
  const c=new AbortController()
  const cancel=()=>c.abort()
  signal.throwIfAborted()
  signal.addEventListener('abort',cancel,{once:true})
  const timer=setTimeout(cancel,timeout)
  try{return await json(url,{signal:c.signal,redirect:'error',referrerPolicy:'no-referrer'})}
  finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
 }
 const responses=await Promise.allSettled(searches.map(([q,sort])=>get(
  hub+'api/spaces?search='+q+'&limit=30&sort='+sort+'&direction=-1&expand[]=runtime&expand[]=sdk&expand[]=subdomain',10000)))
 signal.throwIfAborted()
 const groups=responses.map(r=>r.value).filter(Array.isArray)
 let partial=groups.length!==searches.length
 const found=new Map(), integrated=new Set(models.map(m=>m.id.toLowerCase()))
 for(let i=0;i<30 && found.size<24;i++){
  for(const group of groups){
   const d=group[i]
   if(!d||!active(d)||d.sdk!=='gradio'||d.private||d.gated)continue
   if(typeof d.id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]*\/[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(d.id))continue
   if(typeof d.subdomain!=='string'||!/^[a-z0-9][a-z0-9-]{0,62}$/.test(d.subdomain))continue
   const id=d.id.toLowerCase()
   if(integrated.has(id)||/nsfw|uncensored|adult|18\+/i.test(id))continue
   found.set(id,d)
   if(found.size===24)break
  }
 }
 const queue=[...found.values()],items=[]
 async function worker(){
  while(queue.length && !signal.aborted){
   const {id,subdomain}=queue.shift()
   try{
    const schema=await get('https://'+subdomain+'.hf.space/gradio_api/info',5000)
    const ok=Object.values(schema.named_endpoints).some(e=>
     e.parameters.some(p=>p.component==='Image')&&e.parameters.some(p=>p.component==='Textbox')&&
     e.returns.some(p=>p.component==='Video'))
    if(ok)items.push([id,hub+'spaces/'+id,'Demo della community su ZeroGPU. Da aprire su Hugging Face.'])
   }catch{partial=true}
  }
 }
 await Promise.all(Array.from({length:4},worker))
 signal.throwIfAborted()
 return {items:items.sort((a,b)=>a[0].localeCompare(b[0])),partial}
}
async function upload(model,file,signal,signature){
 const body=new FormData()
 body.append('files',file,'foto.jpg')
 const [path]=await json(model.api+'/upload'+signature,{redirect:'error',method:'POST',body,signal})
 if(typeof path!=='string'||!path)throw Error('Il modello non ha accettato la foto.')
 return {path,meta:{_type:'gradio.FileData'}}
}
async function result(stream,editing){
 const reader=stream.pipeThrough(new TextDecoderStream()).getReader()
 let pending=''
 try{
  for(;;){
   const {done,value}=await reader.read()
   pending+=(value||'')+(done?'\n\n':'')
   const blocks=pending.split(/\r?\n\r?\n/)
   pending=blocks.pop()
   for(const block of blocks){
    const type=block.match(/^event: *(\w+)/m)?.[1]
    const payload=block.match(/^data: *(.*)/m)?.[1]
    if(type==='error'){
     if(/quota|gpu time|runs limit/i.test(payload))throw Error('Quota GPU insufficiente. Attendi il rinnovo o verifica l’accesso su Hugging Face.')
     if(editing)throw Error('La demo non ha completato la modifica. La quota GPU potrebbe essere esaurita. Controlla la demo prima di riprovare.')
     throw Error('La demo non ha completato la generazione. Controlla i limiti o prova un altro modello.')
    }
    if(type==='complete')return JSON.parse(payload)[0]
   }
   if(done)throw Error('Connessione interrotta prima della consegna. Il lavoro potrebbe continuare sul server.')
  }
 }finally{reader.cancel().catch(()=>{})}
}
export async function generate(m,input,last,prompt,seconds,signal,progress){
 progress('Verifica del modello…')
 const state=await check(m)
 if(state!=='Online')throw Error('Modello non disponibile o non verificabile. Controlla la rete o scegli un altro modello.')
 signal.throwIfAborted()
 const signature=await signSpace(m.id,signal)
 signal.throwIfAborted()
 const image=m.output==='Image'
 progress((image?'Invio della descrizione a ':'Invio della foto a ')+m.name+'…')
 let first
 if(image){
  first=[]
  for(const ref of input){
   signal.throwIfAborted()
   progress('Invio foto '+(first.length+1)+' di '+input.length+' a '+m.name+'…')
   first.push({image:await upload(m,ref.blob,signal,signature),caption:null})
  }
 }else first=await upload(m,input.blob,signal,signature)
 const end=m.two?await upload(m,last.blob,signal,signature):null
 signal.throwIfAborted()
 const data=m.build(first,prompt,seconds,input,end)
 const call=m.api+'/call/'+m.endpoint
 const {event_id}=await json(call+signature,{redirect:'error',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data}),signal})
 if(!event_id)throw Error('Il modello non ha confermato la richiesta.')
 progress('In coda o in elaborazione. Lascia aperta la pagina.')
 const file=await result((await read(call+'/'+encodeURIComponent(event_id)+signature,{redirect:'error',signal})).body,image&&input.length>0)
 const url=new URL((image?file?.url:file?.video?.url||file?.url)||'',m.api+'/')
 if(url.origin!==new URL(m.api).origin||!url.pathname.startsWith('/gradio_api/file='))throw Error('La demo non ha restituito un file scaricabile.')
 progress(image?'Download dell’immagine…':'Download del video…')
 if(signature)url.searchParams.set('__sign',new URLSearchParams(signature).get('__sign'))
 const blob=await (await read(url,{redirect:'error',signal})).blob()
 if(image){
  const format={'image/webp':'webp','image/jpeg':'jpg','image/png':'png'}[blob.type]
  if(!format||!blob.size||blob.size>16*1024*1024)throw Error('Formato o dimensione dell’immagine non validi.')
  const bitmap=await createImageBitmap(blob).catch(()=>null)
  if(!bitmap)throw Error('Immagine illeggibile. Apri la demo per riprovare.')
  bitmap.close()
  signal.throwIfAborted()
  return {blob,format}
 }
 if(!blob.size||await blob.slice(4,8).text()!=='ftyp')throw Error('Il file ricevuto non è un MP4 valido.')
 return blob
}

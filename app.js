import {setupReferences} from './references.js'
import {setupTranslation} from './translation.js'
import {setupDiscovery} from './discovery.js'
import {setupAccount} from './controls.js'
import {rank} from './auto.js'
import {models,klein,sites,check,checkQueue,generate,discover} from './providers.js'
const $=s=>document.querySelector(s)
const icon=k=>'<svg aria-hidden="true"><use href="icons.svg#'+k+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
let toastTimer
function toast(message){
 clearTimeout(toastTimer)
 $('#toast').textContent=message
 $('#toast').hidden=false
 toastTimer=setTimeout(()=>$('#toast').hidden=true,3600)
}
function modal(title,html){
 $('#modalTitle').textContent=title
 $('#content').innerHTML=html
 $('#dialog').showModal()
}
setupAccount($,modal,toast)
$('#close').onclick=()=>$('#dialog').close()
$('#guide').onclick=()=>modal('Come usare Movia',
 '<p><b>Per creare un’immagine</b> scegli Immagine, scrivi una descrizione e tocca “Genera immagine”. FLUX.2 Klein riceve il testo senza le foto del video. Scarica il risultato prima di generare di nuovo o ricaricare la pagina.</p>'+
 '<p><b>Per modificare una foto</b> tocca “Aggiungi foto” in Immagine. Puoi scegliere fino a quattro riferimenti. Metti la scena al primo posto con le frecce e descrivi il ruolo delle altre foto. Per esempio, “Inserisci il personaggio della foto 2 nella scena della foto 1, con la giacca della foto 3”. Solo quando generi invii le foto selezionate alla demo. Evita contenuti sensibili.</p>'+
 '<p><b>Per creare un video</b></p>'+
 '<p><b>1. Scegli la foto.</b> Carica un’immagine tua oppure scegli una clip e tocca “Usa esempio”. Le clip di esempio sono filmati di repertorio Pexels. Il primo fotogramma diventa la foto iniziale.</p>'+
 '<p><b>2. Descrivi il movimento.</b> Indica cosa si muove e in quale direzione. Tocca “Traduci in inglese” e controlla la traduzione prima di applicarla. Se il browser non ha già un traduttore locale, puoi autorizzare l’invio del testo a MyMemory. “Ripristina originale” recupera l’italiano finché non cambi esempio, scegli un suggerimento o ricarichi la pagina. Per due immagini, scegli “LTX 2.3 · Due foto”.</p>'+
 '<p><b>Modalità AUTO.</b> Movia controlla le demo online e privilegia Wan per le clip brevi e LTX per quelle più lunghe o con richieste audio. Con due foto usa il modello di transizione. Controlla il nome indicato prima di generare. L’audio dipende dal modello.</p>'+
 '<p><b>3. Genera e scarica.</b> Il browser invia foto e testo solo alla demo scelta quando premi “Genera video”. Usa materiale che puoi condividere con quel gestore ed evita foto sensibili. Le demo sono di terzi e possono conservare i dati.</p>'+
 '<p><b>GPU gratuita.</b> Puoi usare Movia come ospite o collegare un account gratuito con Accedi. La <a href="https://huggingface.co/docs/hub/spaces-zerogpu#usage-tiers" target="_blank" rel="noreferrer">quota di calcolo ZeroGPU</a> è condivisa e può finire anche dopo una sola prova. Dopo un errore puoi scegliere un’altra demo. Ogni nuovo invio richiede un tuo tocco.</p>'+
 '<p><b>Salvataggio.</b> La libreria usa la memoria del browser. Scarica i video prima di cancellare i dati del sito.</p>')
let installer
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e})
$('#install').onclick=async()=>{
 if(installer){await installer.prompt();installer=null;return}
 modal('Movia su Android','<p>Apri questo indirizzo in Chrome sul telefono, accedi se richiesto e tocca <b>⋮ → Aggiungi a schermata Home</b>. Se disponibile, seleziona <b>Installa</b>. Puoi anche creare un collegamento.</p><p>Per generare video servono Internet e l’accesso al servizio. Apri Movia dallo stesso indirizzo per ritrovare i video salvati nel browser.</p><button class="outline" id="copyLink">Copia indirizzo</button>')
 $('#copyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(new URL('./',location.href).href);$('#copyLink').textContent='Copiato'}
  catch{$('#copyLink').textContent=new URL('./',location.href).href}
 }
}

const screen=$('#screen'),seek=$('#seek'),model=$('#model'),prompt=$('#prompt')
const examples=[
 ['jas2','Lago','The camera glides slowly across the lake toward the sunlit mountain peaks. The reflection ripples gently.'],
 ['city7','Tokyo','A slow cinematic push through a neon-lit Tokyo street. Signs flicker and reflections shimmer.'],
 ['cat7','Tigre','The tiger slowly turns its head and blinks. Its whiskers move gently in the breeze.'],
 ['o6','Tramonto','Small waves roll toward the camera. The golden reflection of the sunset glitters on the water.'],
 ['jel2','Oceano','A jellyfish glides gracefully through the blue water, its tentacles floating behind it.']
]
let sample=0,videoURL,photo,last,photoURL
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
function updateTime(){
 const d=screen.duration||5
 $('#time').textContent=time(screen.currentTime)+' / '+time(d)
 seek.value=1000*screen.currentTime/d
 seek.style.setProperty('--played',seek.value/10+'%')
}
screen.ontimeupdate=screen.onloadedmetadata=updateTime
seek.oninput=()=>{if(screen.duration)screen.currentTime=screen.duration*seek.value/1000}
screen.onplay=screen.onpause=()=>{
 $('#play').hidden=!screen.paused
 $('#toggle').innerHTML=icon(screen.paused?'Play':'Pause')
 $('#toggle').ariaLabel=screen.paused?'Riproduci':'Pausa'
}
screen.onclick=$('#play').onclick=$('#toggle').onclick=()=>screen.paused?screen.play().catch(()=>toast('Video non disponibile in questo browser.')):screen.pause()
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen()
 else if($('#player').requestFullscreen)await $('#player').requestFullscreen()
 else screen.webkitEnterFullscreen()}catch{toast('Schermo intero non disponibile.')}
}
screen.muted=true
function audio(){
 $('#audio').innerHTML=icon(screen.muted?'VolumeX':'Volume2')
 $('#audio').ariaLabel=screen.muted?'Attiva audio':'Disattiva audio'
}
$('#audio').onclick=()=>{screen.muted=!screen.muted;audio()}
audio()
function showClip(i,blob){
 screen.pause()
 sample=i
 if(videoURL){URL.revokeObjectURL(videoURL);videoURL=null}
 if(blob){
  screen.removeAttribute('poster')
  screen.src=$('#save').href=videoURL=URL.createObjectURL(blob)
  $('#save').download='movia-'+Date.now()+'.mp4'
 }else{
  screen.poster='media/'+examples[i][0]+'.jpg'
  screen.src='media/'+examples[i][0]+'.mp4'
 }
 $('#badge').textContent=blob?'Il tuo video':'Esempio'
 $('#save').hidden=!blob
 $('#use').hidden=!!blob
 document.querySelectorAll('.sample').forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
 $('#play').hidden=false
 updateTime()
}
examples.forEach(([file,title],i)=>{
 const b=document.createElement('button')
 b.className='sample'
 b.setAttribute('aria-pressed',i===0)
 b.innerHTML='<img alt="" src="media/'+file+'.jpg"><span>'+title+'</span>'
 b.onclick=()=>showClip(i)
 $('#gallery').append(b)
})
const count=()=>{$('#count').textContent=prompt.value.length+' / 800';updateChoice()}
prompt.oninput=count
const bindTranslation=setupTranslation($,toast)
const resetTranslation=bindTranslation(prompt,$('#translate'),$('#restore'),count)
const imagePrompt=$('#imagePrompt')
const countImage=()=>$('#imageCount').textContent=imagePrompt.value.length+' / 800'
imagePrompt.oninput=countImage
const resetImageTranslation=bindTranslation(imagePrompt,$('#imageTranslate'),$('#imageRestore'),countImage)
const refs=setupReferences($,icon,normalize,toast)
const scenes=[
 'Una piccola casa di legno sulla riva di un lago alpino, nebbia sullo specchio d’acqua, fotografia all’alba.',
 'Un tram giallo in una strada di Lisbona dopo la pioggia, riflessi sul selciato, illustrazione a gouache.',
 'Una volpe rossa addormentata tra le felci, luce calda filtrata dagli alberi, acquerello botanico.'
]
let scene=0
$('#imageSuggest').onclick=()=>{
 resetImageTranslation()
 imagePrompt.value=refs.example()||scenes[scene++%scenes.length]
 countImage()
}
$('#imageSource').href=klein.url
const prompts=['La camera si avvicina lentamente al soggetto mentre una brezza leggera anima lo sfondo.','La luce del tramonto attraversa la scena. La camera scorre dolcemente verso destra.','L’inquadratura si allarga per mostrare il paesaggio. Le ombre si spostano lentamente.','Un movimento circolare della camera segue il soggetto, che resta al centro della scena.']
let suggestion=0
$('#suggest').onclick=()=>{resetTranslation();prompt.value=prompts[suggestion++%prompts.length];count()}
async function normalize(file){
 if(!file||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error('Scegli una foto JPG, PNG o WebP.')
 if(file.size>10*1024*1024)throw Error('Scegli una foto fino a 10 MB.')
 const img=await createImageBitmap(file).catch(()=>null)
 if(!img)throw Error('Immagine illeggibile. Scegli un altro file.')
 const scale=Math.min(1,1536/Math.max(img.width,img.height))
 const c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(img.width*scale))
 c.height=Math.max(1,Math.round(img.height*scale))
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
 img.close()
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94))
 if(!blob)throw Error('Impossibile preparare la foto.')
 return {blob,width:c.width,height:c.height}
}
let editing=0,preparing=false
async function selectPhoto(file){
 const id=++editing
 preparing=true
 try{
  const result=file?await normalize(file):null
  if(id!==editing)return false
  photo=result
  updateChoice()
  if(photoURL)URL.revokeObjectURL(photoURL)
  if(photo)$('#thumb').src=photoURL=URL.createObjectURL(photo.blob)
  else $('#thumb').removeAttribute('src')
  $('#upload').hidden=!!photo
  $('#thumb').hidden=$('#change').hidden=$('#remove').hidden=!photo
  $('#feedback').hidden=true
  return true
 }catch(e){toast(e.message);return false}
 finally{if(id===editing)preparing=false}
}
$('#file').onchange=e=>{if(e.target.files.length)selectPhoto(e.target.files[0]);e.target.value=''}
$('#drop').onclick=()=>$('#file').click()
$('#remove').onclick=()=>selectPhoto(null)
$('#drop').ondragover=e=>{e.preventDefault();$('#drop').classList.add('over')}
$('#drop').ondragleave=()=>$('#drop').classList.remove('over')
$('#drop').ondrop=e=>{
 e.preventDefault();$('#drop').classList.remove('over')
 if(!busy)selectPhoto(e.dataTransfer.files[0])
}
$('#use').onclick=async()=>{
 if(busy)return
 const [file,,description]=examples[sample]
 try{
  const response=await fetch('media/'+file+'.jpg')
  const blob=await response.blob()
  if(!busy&&await selectPhoto(blob)){
   resetTranslation();prompt.value=description;count()
   $('#form').scrollIntoView({behavior:'smooth',block:'nearest'})
   toast('Foto e movimento pronti')
  }
 }catch{toast('Impossibile caricare l’esempio.')}
}
const external=(url,label)=>'<a target="_blank" rel="noopener noreferrer" class="text" href="'+url+'">'+label+icon('ArrowUpRight')+'</a>'
function links(list){return list.map(([name,url,desc])=>'<article class="card"><h3>'+name+'</h3><p class="hint">'+desc+'</p>'+external(url,'Apri sito')+'</article>').join('')}
$('#sites').innerHTML=links(sites)
model.add(new Option('AUTO','auto'))
models.forEach((m,i)=>model.add(new Option(m.name,i)))
let autoEnd=false
function preferences(){
 return {seconds:Number($('#duration').value),prompt:prompt.value.trim(),photo,two:model.value==='auto'?autoEnd:!!models[model.value]?.two}
}
function selected(){
 return model.value==='auto'?rank(models,preferences())[0]:models[model.value]
}
function updateChoice(){
 const m=selected()
 $('#choice').textContent=m?(model.value==='auto'?'Scelto: '+m.name:m.status):models.some(m=>m.status==='Verifica…')?'Verifica modelli…':'Nessun modello compatibile'
 $('#source').href=m?.url||'#servizi'
 $('#source').target=m?'_blank':'_self'
 $('#addEnd').hidden=model.value!=='auto'
 $('#addEnd').textContent=autoEnd?'Rimuovi foto finale':'+ Foto finale'
 $('#second').hidden=!preferences().two
}
function changed(){
 $('#feedback').hidden=true
 updateChoice()
}
$('#addEnd').onclick=()=>{
 autoEnd=!autoEnd
 if(!autoEnd)$('#end').value=''
 changed()
 if(autoEnd)$('#end').scrollIntoView({block:'nearest',behavior:'smooth'})
}
model.onchange=changed
$('#duration').onchange=changed
changed()
const cards=$('#models')
const services=[...models,klein]
cards.innerHTML=services.map((m,i)=>`<article class="card">
 <div class="label"><h3>${m.name}</h3><span class="status"></span></div>
 <p class="hint">${m.desc}</p>
 <dl class="metrics">
   <div><dt>Risposta API</dt><dd class="latency"></dd></div>
   <div><dt>Coda Gradio</dt><dd class="queue"></dd></div>
 </dl>
 <div class="actions"><button class="outline" data-pick="${i}">Usa modello</button>${external(m.url,'Apri demo')}</div>
</article>`).join('')
function renderModels(){
 if(!$('#inputs').disabled)updateChoice()
 $('#imageState').textContent=klein.status
 services.forEach((m,i)=>{
  const card=cards.children[i]
  const status=card.querySelector('.status')
  const online=m.status==='Online'
  status.textContent=m.status
  status.classList.toggle('ok',online)
  const missing=m.status==='Verifica…'?'Verifica…':'Non disponibile'
  card.querySelector('.latency').textContent=m.responseMs==null?missing:m.responseMs+' ms'
  card.querySelector('.queue').textContent=online && m.queueSize!=null?
   m.queueSize+(m.queueSize===1?' richiesta':' richieste'):missing
 })
 const n=models.filter(m=>m.status==='Online').length
 $('.availability').classList.toggle('live',!!n)
 $('.online').textContent=n?(n===1?'1 modello online':n+' modelli online'):'Verifica modelli'
}
cards.onclick=e=>{
 const i=e.target.dataset.pick
 if(i===undefined)return
 if(busy)return toast('Attendi la fine della generazione.')
 if(services[i]===klein){location.hash='immagine';return}
 model.value=i;changed();location.hash='crea'
}
const monitorInterval=120000
let checkedAt=0, queuesAt=0, monitorTimer, refreshing=false, busy=false
const monitoring=()=>!document.hidden && !$('#servizi').hidden
function scheduleMonitor(){
 clearTimeout(monitorTimer)
 if(refreshing||!monitoring()||busy||!navigator.onLine)return
 const remaining=Math.min(checkedAt,queuesAt)+monitorInterval-Date.now()
 if(remaining<=0)refresh()
 else monitorTimer=setTimeout(scheduleMonitor,remaining)
}
async function refresh(force=false){
 if(refreshing)return
 clearTimeout(monitorTimer)
 if(!navigator.onLine){
  $('#checked').textContent='Offline · dati non aggiornati'
  return
 }
 refreshing=true
 $('#refresh').disabled=true
 $('#checked').textContent='Verifica in corso…'
 try{
  if(force||!checkedAt||Date.now()-checkedAt>=monitorInterval){
   await Promise.all(services.map(async m=>{await check(m);renderModels()}))
   checkedAt=Date.now()
   queuesAt=0
  }
  if(monitoring()&&navigator.onLine){
   await Promise.all(services.map(async m=>{await checkQueue(m);renderModels()}))
   queuesAt=Date.now()
  }
  $('#checked').textContent=navigator.onLine?
   'Ultimo controllo · '+new Date(queuesAt||checkedAt).toLocaleTimeString('it-IT'):'Offline · dati non aggiornati'
 }finally{
  refreshing=false
  $('#refresh').disabled=false
  scheduleMonitor()
 }
}
$('#refresh').onclick=()=>refresh(true)
renderModels()
const updateDiscovery=setupDiscovery($,discover,links)
function library(action,value){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('movia',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('clips',{keyPath:'id'})
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result
   const tx=db.transaction('clips',action==='getAll'?'readonly':'readwrite')
   const store=tx.objectStore('clips')
   const op=action==='getAll'?store.getAll():store[action](value)
   tx.oncomplete=()=>{db.close();resolve(op.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
let savedURLs=[]
async function renderLibrary(){
 const area=$('#library')
 let records
 try{records=await library('getAll')}catch{area.textContent='Memoria del browser non disponibile.';return}
 savedURLs.forEach(u=>URL.revokeObjectURL(u));savedURLs=[]
 area.replaceChildren()
 if(!records.length)area.innerHTML='<div class="card empty">'+icon('Clapperboard')+'Nessun video salvato.<a class="outline" href="#crea">Crea il primo video</a></div>'
 for(const {blob,name,id,prompt} of records.reverse()){
  const url=URL.createObjectURL(blob)
  savedURLs.push(url)
  const el=document.createElement('article')
  el.className='card'
  el.innerHTML='<video playsinline controls src="'+url+'"></video><strong></strong><small>'+new Date(id).toLocaleString('it-IT')+'</small><p class="hint"></p><div class="actions"><a class="text" href="'+url+'" download="movia-'+id+'.mp4">'+icon('Download')+'Scarica</a><button aria-label="Elimina">'+icon('Trash2')+'</button></div>'
  el.querySelector('strong').textContent=name
  el.querySelector('p').textContent=prompt
  el.querySelector('button').onclick=async()=>{
   if(confirm('Eliminare questo video dal browser?')){
    try{await library('delete',id);renderLibrary()}catch{toast('Eliminazione non riuscita.')}
   }
  }
  area.append(el)
 }
}
function route(){
 const image=location.hash==='#immagine'
 $('#imageStudio').hidden=!image
 $('#videoStudio').hidden=image
 document.querySelectorAll('.modes a').forEach(link=>link.hash===(image?'#immagine':'#crea')?
  link.setAttribute('aria-current','page'):link.removeAttribute('aria-current'))
 const page=['#crea','#servizi','#video'].includes(location.hash)?location.hash:'#crea'
 document.querySelectorAll('main>section').forEach(section=>section.hidden=section!==$(page))
 document.querySelectorAll('nav a').forEach(link=>link.hash===page?link.setAttribute('aria-current','page'):link.removeAttribute('aria-current'))
 document.querySelectorAll('video').forEach(v=>v.pause())
 updateDiscovery()
 if(page==='#video')renderLibrary()
 scheduleMonitor()
 window.scrollTo(0,0)
}
window.onhashchange=route
route()
if(!monitoring())refresh()
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!busy&&Date.now()-checkedAt>=monitorInterval)refresh()
 else scheduleMonitor()
})
window.addEventListener('offline',()=>{
 clearTimeout(monitorTimer)
 $('#checked').textContent='Offline · dati non aggiornati'
 checkedAt=queuesAt=0
})
window.addEventListener('online',()=>{if(!document.hidden)refresh(true)})

let imageURL
function showImage({blob,format},description){
 const output=$('#imageResult'),save=$('#imageSave')
 if(imageURL)URL.revokeObjectURL(imageURL)
 imageURL=URL.createObjectURL(blob)
 output.src=save.href=imageURL
 output.alt=description
 save.download='movia-'+Date.now()+'.'+format
 $('#imageEmpty').hidden=true
 output.hidden=save.hidden=false
}
$('#imageForm').onsubmit=e=>{
 e.preventDefault()
 if(busy)return
 const p=imagePrompt.value.trim()
 if(refs.pending)return toast('Attendi la preparazione delle foto.')
 if(!p){toast('Descrivi l’immagine o tocca Suggerisci.');imagePrompt.focus();return}
 run(klein,p)
}
$('#form').onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const m=selected(),p=prompt.value.trim()
 if(preparing){toast('Preparazione della foto in corso. Riprova tra poco.');return}
 if(!photo){toast('Prima carica una foto o usa un esempio.');$('#drop').focus();return}
 if(!m){
  toast('Nessuna demo compatibile verificata. Aggiorno lo stato dei modelli.')
  refresh(true)
  return
 }
 if(m.two&&!$('#end').files.length){toast('Scegli anche la foto finale.');$('#end').focus();return}
 if(!p){toast('Descrivi il movimento o tocca Suggerisci.');prompt.focus();return}
 run(m,p)
}
async function run(m,p){
 const image=m===klein
 const feedback=$(image?'#imageFeedback':'#feedback')
 const button=$(image?'#imageGenerate':'#generate')
 const field=image?imagePrompt:prompt
 $('#toast').hidden=true
 const controller=new AbortController()
 const start=Date.now()
 const timeout=setTimeout(()=>controller.abort('timeout'),600000)
 busy=$('#account').disabled=$('#inputs').disabled=$('#imageInputs').disabled=$('#use').disabled=true
 button.innerHTML=icon('LoaderCircle')+'Generazione in corso…'
 feedback.hidden=false
 feedback.className=''
 feedback.innerHTML='<span></span> <b></b><button type="button" class="text">Interrompi attesa</button>'
 const progress=text=>feedback.querySelector('span').textContent=text
 feedback.scrollIntoView({block:'nearest',behavior:'smooth'})
 feedback.querySelector('button').onclick=()=>controller.abort('stop')
 const ticker=setInterval(()=>feedback.querySelector('b').textContent=time((Date.now()-start)/1000),1000)
 try{
  if(image){
   const result=await generate(m,refs.photos(),null,p,null,controller.signal,progress)
   clearInterval(ticker)
   showImage(result,p)
   feedback.textContent='Immagine pronta. Scaricala dall’anteprima per conservarla.'
   if(!$('#crea').hidden&&!$('#imageStudio').hidden)$('#imagePreview').scrollIntoView({block:'nearest',behavior:'smooth'})
   else toast('Immagine pronta in Crea → Immagine.')
   return
  }
  last=m.two?await normalize($('#end').files[0]):null
  const blob=await generate(m,photo,last,p,Number($('#duration').value),controller.signal,progress)
  clearInterval(ticker)
  showClip(-1,blob)
  feedback.textContent='Video pronto con '+m.name+'. Puoi scaricarlo dall’anteprima.'
  try{
   await library('put',{id:Date.now(),blob,prompt:p,name:m.name})
   if(location.hash==='#video')renderLibrary()
  }catch{feedback.textContent='Spazio locale non disponibile. Scarica subito il video dall’anteprima.'}
  if(!$('#crea').hidden&&!$('#videoStudio').hidden)$('#player').scrollIntoView({block:'nearest',behavior:'smooth'})
  else toast('Video pronto nella scheda Crea.')
 }catch(err){
  clearInterval(ticker)
  feedback.className='error'
  const reason=controller.signal.reason
  feedback.textContent=reason?(reason==='timeout'?'Tempo scaduto.':'Attesa interrotta.')+' Se già avviato, il lavoro remoto può proseguire e consumare quota.':err instanceof TypeError?'Connessione al modello non riuscita. Verifica la rete oppure apri la demo.':err.message
  feedback.insertAdjacentHTML('beforeend','<button type="button" class="text" data-copy>'+icon('Copy')+(image?'Copia descrizione':'Copia movimento')+'</button><div class="actions">' +external(m.url,'Apri demo')+'<a href="#servizi">Altri servizi</a></div>')
  const next=!image&&rank(models,preferences(),m)[0]
  if(!reason&&next&&!/quota|account|sessione|autorizzazione/i.test(err.message)){
   const retry=document.createElement('button')
   retry.type='button'
   retry.className='outline retry'
   retry.textContent='Seleziona '+next.name
   retry.onclick=()=>{
    model.value=String(models.indexOf(next));changed()
    $('#generate').focus()
    toast('Modello cambiato. Premi Genera video per inviare.')
   }
   feedback.append(retry)
  }
  feedback.querySelector('[data-copy]').onclick=async()=>{
   try{await navigator.clipboard.writeText(p);toast('Testo copiato')}
   catch{field.focus();field.select();toast('Usa Copia sul testo selezionato.')}
  }
 }finally{
  clearTimeout(timeout);clearInterval(ticker)
  busy=$('#account').disabled=$('#inputs').disabled=$('#imageInputs').disabled=$('#use').disabled=false
  button.innerHTML=icon('Sparkles')+(image?refs.action():'Genera video')
  queuesAt=0
  renderModels()
  scheduleMonitor()
 }
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})

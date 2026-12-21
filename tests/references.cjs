const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
;(async()=>{
 const {klein,kleinSize}=await import('../providers.js')
 assert.deepEqual(kleinSize({width:900,height:1600}),[576,1024])
 assert.deepEqual(kleinSize({width:3000,height:200}),[1024,256])
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const p=await browser.newPage({viewport:{width:320,height:680},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const base=process.env.MOVIA_TEST_URL||'http://127.0.0.1:3000/'
 const errors=[],uploads=[],calls=[]
 const lake=path.join(__dirname,'../media/jas2.jpg')
 const tiger=path.join(__dirname,'../media/cat7.jpg')
 const square=path.join(__dirname,'../icon192.png')
 let mode='ok',release,started
 const uploadStarted=new Promise(resolve=>{started=resolve})
 p.on('pageerror',err=>errors.push(err.message))
 await p.route(url=>url.origin!==new URL(base).origin&&url.protocol==='https:',async route=>{
  const r=route.request(),url=r.url()
  if(r.headers().authorization||r.headers().referer||r.headers().cookie)errors.push('Credenziali inattese')
  if(url.endsWith('/api/spaces/'+klein.id))return route.fulfill({json:{host:new URL(klein.api).origin,
   runtime:{stage:'RUNNING',hardware:{current:'zero-a10g'}}}})
  if(url===klein.api+'/info')return route.fulfill({json:{named_endpoints:{'/infer':{
   parameters:klein.parameters.map(parameter_name=>({parameter_name,
    component:parameter_name==='input_images'&&mode!=='changed'?'Gallery':'Textbox'})),
   returns:[{component:'Image'}]
  }}}})
  if(url===klein.api+'/upload'){
   const body=r.postDataBuffer()
   const start=body.indexOf(Buffer.from([255,216,255]))
   const end=body.lastIndexOf(Buffer.from([255,217]))
   assert(start>0&&end>start)
   assert(!body.includes('cat7.jpg'))
   uploads.push(body.subarray(start,end+2).toString('base64'))
   if(mode==='slow')await new Promise(resolve=>{release=resolve;started()})
   if(mode==='fail')return route.fulfill({status:503,body:'Unavailable'})
   return route.fulfill({json:['/tmp/gradio/ref'+uploads.length+'.jpg']})
  }
  if(url===klein.api+'/call/infer'){
   calls.push(r.postDataJSON().data)
   return route.fulfill({json:{event_id:'abc'}})
  }
  if(url===klein.api+'/call/infer/abc')return route.fulfill({contentType:'text/event-stream',
   body:'event: complete\ndata: '+JSON.stringify([{url:klein.api+'/file=x'},19])+'\n\n'})
  if(url===klein.api+'/file=x')return route.fulfill({body:fs.readFileSync(lake),contentType:'image/jpeg'})
  if(r.method()!=='GET')errors.push(url)
  return route.abort()
 })
 await p.goto(base+'#immagine')
 const select=async files=>{
  await p.setInputFiles('#refFiles',files)
  await p.waitForFunction(()=>!document.querySelector('#references').disabled)
 }
 const count=()=>p.locator('#refList img').count()
 const submit=async()=>{
  await p.click('#imageGenerate')
  await p.waitForFunction(()=>!document.querySelector('#imageInputs').disabled)
  return p.innerText('#imageFeedback')
 }
 await select([square,tiger])
 await select([lake,tiger,square])
 assert.equal(await count(),2)
 await select([{name:'broken.jpg',mimeType:'image/jpeg',buffer:Buffer.from('bad')}])
 assert.equal(await count(),2)
 await select([lake,tiger])
 assert.equal(await count(),4)
 assert(!await p.isVisible('#addRefs'))
 assert.equal(await p.innerText('#imageDisclosure'),'Invii testo e 4 foto')
 await p.click('[aria-label="Sposta su la foto 2"]')
 assert.match(await p.innerText('#imageSize'),/1024 × 576/)
 await p.click('#imageSuggest')
 assert.match(await p.inputValue('#imagePrompt'),/foto 4/)
 for(const width of [320,375,768,1024,1440]){
  await p.setViewportSize({width,height:800})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await p.setViewportSize({width:375,height:812})
 const expected=await p.locator('#refList img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
  const bytes=new Uint8Array(await (await fetch(img.src)).arrayBuffer())
  return btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''))
 })))
 assert.equal(uploads.length,0)
 mode='changed'
 assert.match(await submit(),/non disponibile/)
 assert.equal(uploads.length,0)
 mode='ok'
 assert.match(await submit(),/pronta/)
 assert.deepEqual(uploads,expected)
 assert.deepEqual(calls[0][1],[1,2,3,4].map(i=>({image:{path:'/tmp/gradio/ref'+i+'.jpg',meta:{_type:'gradio.FileData'}},caption:null})))
 assert.deepEqual(calls[0].slice(5,7),[1024,576])
 await p.click('[aria-label="Sposta giù la foto 1"]')
 assert.match(await p.innerText('#imageSize'),/1024 × 1024/)
 mode='slow'
 await p.click('#imageGenerate')
 await uploadStarted
 assert(await p.isDisabled('#refList button'))
 await p.click('#imageFeedback button')
 await p.waitForFunction(()=>!document.querySelector('#imageInputs').disabled)
 release()
 assert.equal(uploads.length,5)
 assert.equal(calls.length,1)
 mode='fail'
 assert.match(await submit(),/503/)
 assert.equal(calls.length,1)
 assert.equal(await count(),4)
 assert(await p.isVisible('#imageSave'))
 for(let i=4;i>1;i--)await p.click('[aria-label="Rimuovi foto '+i+'"]')
 mode='ok'
 await p.click('#imageSuggest')
 assert.match(await submit(),/pronta/)
 assert.equal(calls[1][1].length,1)
 await p.click('[aria-label="Rimuovi foto 1"]')
 assert.equal(await count(),0)
 assert.equal(await p.innerText('#imageDisclosure'),'Invii solo il testo')
 assert.match(await submit(),/pronta/)
 assert.deepEqual(calls[2][1],[])
 assert.deepEqual(errors,[])
 await browser.close()
 console.log('Riferimenti, ordine, limiti, privacy, interruzione, errore e ripristino T2I OK')
})().catch(err=>{console.error(err);process.exit(1)})

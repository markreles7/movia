const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
;(async()=>{
 const {klein}=await import('../providers.js')
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const p=await b.newPage({viewport:{width:320,height:680},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const errors=[],calls=[]
 const sample=fs.readFileSync(path.join(__dirname,'../media/jas2.jpg'))
 let mode='ok',release
 p.on('pageerror',err=>errors.push(err.message))
 await p.addInitScript(()=>Object.defineProperty(window,'Translator',{value:{
  availability:async()=>'available',create:async()=>({translate:async s=>'EN '+s,destroy(){}})
 }}))
 await p.route(/^https:/,async route=>{
  const r=route.request(),url=r.url()
  if(r.headers().authorization||r.headers().referer||r.headers().cookie)errors.push('Credenziali inattese')
  if(url.endsWith('/api/spaces/'+klein.id))return route.fulfill({json:{host:new URL(klein.api).origin,
   runtime:{stage:'RUNNING',hardware:{current:'zero-a10g'}}}})
  if(url===klein.api+'/info')return route.fulfill({json:{named_endpoints:{'/infer':{
   parameters:klein.parameters.map(parameter_name=>({parameter_name,component:parameter_name==='input_images'?'Gallery':undefined})),
   returns:[{component:mode==='changed'?'Video':'Image'}]
  }}}})
  if(url===klein.api+'/call/infer'){
   calls.push(r.postDataJSON().data)
   return route.fulfill({json:{event_id:'abc'}})
  }
  if(url===klein.api+'/call/infer/abc'){
   if(mode==='slow')await new Promise(resolve=>{release=resolve})
   const file=mode==='foreign'?'https://example.org/gradio_api/file=x':klein.api+'/file=x'
   const body=mode==='quota'?'event: error\ndata: "GPU quota exceeded"\n\n':
    'event: heartbeat\ndata: null\n\nevent: complete\ndata: '+JSON.stringify([{url:file},19])+'\n\n'
   return route.fulfill({body,contentType:'text/event-stream'})
  }
  if(url===klein.api+'/file=x')return route.fulfill({body:mode==='broken'?'invalid':sample,contentType:'image/jpeg'})
  if(r.method()!=='GET'||url.includes('example.org'))errors.push(url)
  return route.abort()
 })
 await p.goto(process.env.MOVIA_TEST_URL||'http://127.0.0.1:3000/')
 await p.click('#use')
 await p.waitForSelector('#thumb:visible')
 await p.fill('#prompt','Panoramica')
 await p.click('#translate');await p.click('#applyTranslation')
 await p.click('.modes a[href="#immagine"]')
 await p.waitForSelector('#imageStudio:visible')
 assert(!await p.isVisible('#file')&&!await p.isVisible('#drop'))
 await p.click('#imageGenerate')
 assert.equal(calls.length,0)
 await p.fill('#imagePrompt','Un faro')
 await p.click('#imageTranslate');await p.click('#applyTranslation')
 for(const width of [320,375,768,1024,1440]){
  await p.setViewportSize({width,height:800})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await p.setViewportSize({width:375,height:812})
 const submit=async()=>{
  await p.click('#imageGenerate')
  await p.waitForFunction(()=>!document.querySelector('#imageInputs').disabled)
  return p.innerText('#imageFeedback')
 }
 assert.match(await submit(),/pronta/)
 assert.deepEqual(calls,[['EN Un faro',[],'Distilled (4 steps)',0,true,1024,1024,4,1,false]])
 const first=await p.getAttribute('#imageResult','src')
 const downloaded=p.waitForEvent('download')
 await p.click('#imageSave')
 const file=await downloaded
 assert.match(file.suggestedFilename(),/\.jpg$/)
 assert(fs.readFileSync(await file.path()).equals(sample))
 for(const [type,expected] of [['quota',/Quota GPU/],['broken',/illeggibile/],['foreign',/scaricabile/],['changed',/non disponibile/]]){
  mode=type
  assert.match(await submit(),expected)
  assert.equal(await p.getAttribute('#imageSave','href'),first)
 }
 assert.equal(calls.length,4)
 mode='slow'
 await p.click('#imageGenerate')
 await p.waitForFunction(()=>document.querySelector('#imageFeedback').textContent.includes('In coda'))
 assert(await p.isDisabled('#imageGenerate')&&await p.isDisabled('#generate'))
 await p.click('#imageFeedback button')
 await p.waitForFunction(()=>!document.querySelector('#imageInputs').disabled)
 release()
 assert.match(await p.innerText('#imageFeedback'),/interrotta/)
 assert.equal(calls.length,5)
 await p.click('#imageRestore')
 assert.equal(await p.inputValue('#imagePrompt'),'Un faro')
 await p.click('.modes a[href="#crea"]')
 await p.click('#restore')
 assert.equal(await p.inputValue('#prompt'),'Panoramica')
 assert(await p.isVisible('#thumb'))
 assert(!/Klein/.test(await p.innerText('#model')))
 await p.click('nav a[href="#servizi"]')
 await p.locator('#models article').filter({hasText:'Klein'}).locator('button').click()
 await p.waitForSelector('#imageStudio:visible')
 assert.equal(await p.inputValue('#imagePrompt'),'Un faro')
 assert.deepEqual(errors,[])
 await b.close()
 console.log('FLUX T2I, bozze separate, download, quota, errore, interruzione e layout OK')
})().catch(err=>{console.error(err);process.exit(1)})

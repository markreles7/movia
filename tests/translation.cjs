const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const p=await b.newPage({viewport:{width:320,height:680},serviceWorkers:'block'})
 const calls=[],errors=[]
 let mode='ok'
 p.on('pageerror',err=>errors.push(err.message))
 await p.route(/^https:/,route=>{
  const r=route.request(),url=new URL(r.url())
  if(url.hostname!=='api.mymemory.translated.net')return route.abort()
  assert.equal(r.method(),'GET')
  assert(!r.headers().authorization&&!r.headers().referer&&!r.headers().cookie)
  assert.deepEqual([...url.searchParams.keys()],['q','langpair'])
  assert.equal(url.searchParams.get('langpair'),'it|en')
  const text=url.searchParams.get('q')
  assert(Buffer.byteLength(text)<=500)
  calls.push(text)
  if(mode==='quota')return route.fulfill({json:{quotaFinished:true,responseStatus:429}})
  if(mode==='error')return route.abort()
  if(mode==='slow')return new Promise(resolve=>setTimeout(resolve,300)).then(()=>route.fulfill({json:{responseStatus:200,responseData:{translatedText:'Late'}}})).catch(()=>{})
  return route.fulfill({json:{responseStatus:200,responseData:{translatedText:mode==='long'?'x'.repeat(801):'A slow pan.'}}})
 })
 await p.addInitScript(()=>Object.defineProperty(window,'Translator',{configurable:true,value:undefined}))
 await p.goto(process.env.MOVIA_TEST_URL||'http://127.0.0.1:3000/')
 const input='#prompt',it='  La città si illumina di notte. 🌙  '
 const confirm=async()=>{await p.click('#translate');await p.waitForSelector('#consent:visible')}
 await p.click('#translate')
 assert(!await p.isVisible('#translation'))
 await p.fill(input,it)
 await confirm()
 assert.equal(calls.length,0)
 await p.click('#cancelTranslation')
 assert.equal(await p.inputValue(input),it)
 await confirm()
 await p.click('#sendTranslation')
 await p.waitForSelector('#englishPanel:visible')
 assert.equal(calls.length,1)
 assert.equal(await p.inputValue(input),it)
 await p.fill('#englishText','The city lights up at night.')
 await p.click('#applyTranslation')
 assert.equal(await p.inputValue(input),'The city lights up at night.')
 assert.equal(await p.innerText('#count'),'28 / 800')
 await p.click('#restore')
 assert.equal(await p.inputValue(input),it)
 for(const failure of ['quota','error','slow']){
  mode=failure
  await confirm()
  await p.click('#sendTranslation')
  if(mode!=='slow'){
   await p.waitForSelector('#sendTranslation:enabled')
   assert.match(await p.innerText('#translationStatus'),mode==='quota'?/Limite gratuito/:/Connessione/)
  }
  await p.keyboard.press('Escape')
  assert.equal(await p.inputValue(input),it)
 }
 mode='long'
 await confirm()
 await p.click('#sendTranslation')
 await p.waitForSelector('#englishPanel:visible')
 assert(await p.isDisabled('#applyTranslation'))
 await p.click('#closeTranslation')
 mode='ok'
 calls.length=0
 const long='Luce soffusa. '.repeat(30)+'Città sul mare. '.repeat(20)
 await p.fill(input,long)
 await confirm()
 await p.click('#sendTranslation')
 await p.waitForSelector('#englishPanel:visible')
 assert.equal(calls.join(' '),long.trim())
 assert(calls.length>=2)
 await p.click('#cancelTranslation')
 const total=calls.length
 await p.evaluate(()=>Object.defineProperty(window,'Translator',{value:{
  availability:async()=> 'available',
  create:async()=>({translate:async()=>'Local result',destroy(){}})
 }}))
 await p.click('#translate')
 await p.waitForSelector('#englishPanel:visible')
 assert.equal(await p.inputValue('#englishText'),'Local result')
 assert.equal(calls.length,total)
 await p.click('#applyTranslation')
 await p.click('#suggest')
 assert(await p.isHidden('#restore'))
 assert.deepEqual(errors,[])
 await b.close()
 console.log('Traduzione locale simulata, consenso, errori, annullamento, modifica e ripristino OK')
})().catch(err=>{console.error(err);process.exit(1)})

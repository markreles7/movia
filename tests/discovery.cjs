const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const ctx=await b.newContext({serviceWorkers:'block'})
 const p=await ctx.newPage()
 const errs=[]
 p.on('pageerror',err=>errs.push(err.message))
 let calls=0,broken=false
 await p.route('https://huggingface.co/api/spaces?**',r=>{
  calls++
  if(broken)return r.abort()
  const item={id:'demo/model',subdomain:'demo-model',sdk:'gradio',runtime:{stage:'RUNNING',hardware:{current:'zero-a10g'}}}
  return r.fulfill({json:[item,item,{...item,id:'demo/off',runtime:{stage:'PAUSED'}},{...item,id:'demo/<script>'}]})
 })
 await p.route('https://demo-model.hf.space/**',r=>r.fulfill({json:{named_endpoints:{one:{parameters:[{component:'Image'},{component:'Textbox'}],returns:[{component:'Video'}]}}}}))
 await p.clock.install()
 await p.goto(process.env.MOVIA_TEST_URL || 'http://127.0.0.1:3000/')
 assert.equal(calls,0)
 const done=async()=>p.waitForFunction(()=>!document.querySelector('#discover').disabled&&document.querySelector('#info').innerText.length>0)
 const goto=async id=>{await p.click('nav a[href="#'+id+'"]');await p.waitForSelector('#'+id+':visible')}
 await goto('servizi');await done()
 assert.equal(await p.locator('#extra article').count(),1)
 assert.equal(calls,6)
 await p.clock.fastForward(901000);await done();assert.equal(calls,12)
 await goto('crea');await p.clock.fastForward(901000);assert.equal(calls,12)
 await goto('servizi');await done();assert.equal(calls,18)
 await p.uncheck('#autoDiscover')
 await p.clock.fastForward(901000);assert.equal(calls,18)
 broken=true
 await p.click('#discover');await done()
 assert.match(await p.innerText('#info'),/precedenti/)
 assert.equal(await p.locator('#extra article').count(),1)
 assert.equal(calls,24)
 await p.reload();await p.waitForSelector('#servizi:visible')
 assert(!await p.isChecked('#autoDiscover'));assert.equal(calls,24)
 broken=false
 await ctx.setOffline(true)
 await p.check('#autoDiscover')
 assert(await p.isDisabled('#discover'));assert.equal(calls,24)
 await ctx.setOffline(false);await done();assert.equal(calls,30)
 assert.deepEqual(errs,[])
 await b.close()
 console.log('Timer, pause, opt-out, manual retry, offline, deduplication OK')
})().catch(err=>{console.error(err);process.exit(1)})

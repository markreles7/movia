// The personal token only goes to the Hub. Each Space gets its own short-lived
// signed credential, as used by the Gradio client for authenticated streams.
let session=null
const hub='https://huggingface.co'
function auth(token){
 return {headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',
  redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)}
}
export function logout(){session=null}
export function username(){return session?.name}
export async function connect(token){
 if(!/^hf_[A-Za-z0-9_-]{12,}$/.test(token))throw Error('Inserisci un token personale Hugging Face valido.')
 const r=await fetch(hub+'/api/whoami-v2',auth(token))
 if(!r.ok)throw Error(r.status===401?'Token non valido o scaduto.':'Verifica di Hugging Face non riuscita.')
 const data=await r.json()
 const role=data.auth?.accessToken?.role
 if(!data.name||!['fineGrained','fine-grained'].includes(role))throw Error('Per Movia crea un token di tipo Fine-grained, senza accesso in scrittura.')
 if(data.isPro||data.isEnterprise)throw Error('I piani a pagamento possono consumare crediti oltre la quota. Per mantenere gratuite le richieste usa la modalità ospite.')
 return {name:data.name,activate:()=>{session={name:data.name,token}}}
}
export async function signSpace(id,signal){
 if(!session)return ''
 const current=session
 const r=await fetch(hub+'/api/spaces/'+id+'/jwt',auth(current.token))
 signal.throwIfAborted()
 if(!r.ok)throw Error('Autorizzazione del modello non riuscita. Ricollega il tuo account o passa a ospite.')
 const {token}=await r.json()
 if(typeof token!=='string'||!token||current!==session)throw Error('Sessione non disponibile. Ricollega il tuo account.')
 return '?__sign='+encodeURIComponent(token)
}

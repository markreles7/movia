import {connect,logout,username} from './account.js'
export function setupAccount($,modal,toast){
 const button=$('#account')
 function render(){
  $('#accountName').textContent=username()?'@'+username():'Accedi'
  button.classList.toggle('connected',!!username())
 }
 button.onclick=()=>{
  if(username()){
   modal('Account Hugging Face','<p>Collegato come <strong id="user"></strong>. La quota ZeroGPU è condivisa tra le demo. Il gestore determina i minuti disponibili.</p><p>La sessione termina anche quando ricarichi la pagina. La disconnessione rimuove il token da Movia. Puoi revocarlo nelle <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noreferrer">impostazioni di Hugging Face</a>.</p><button id="leave" class="outline">Disconnetti</button>')
   $('#user').textContent=username()
   $('#leave').onclick=()=>{logout();render();$('#dialog').close();toast('Modalità ospite attiva')}
   return
  }
  modal('Collega Hugging Face',
   '<p>Puoi generare anche come ospite. Per usare il tuo account gratuito crea un token personale dedicato a Movia.</p>'+
   '<p><a href="https://huggingface.co/settings/tokens/new?tokenType=fineGrained&amp;displayName=Movia&amp;preset=custom" target="_blank" rel="noreferrer">Crea un token Fine-grained</a></p>'+
   '<p>Lascia deselezionati scrittura, fatturazione e accesso ai repository privati. Il token va solo a huggingface.co e resta in memoria fino al ricaricamento o alla disconnessione.</p>'+
   '<label for="credential">Token personale</label><input id="credential" type="password" placeholder="hf_…" autocomplete="off" autocapitalize="off" spellcheck="false">'+
   '<small>Non inviarlo in chat. Evita piani a pagamento che possono addebitare consumi extra.</small><p role="status" id="authError"></p><button id="linkAccount" class="primary">Collega account</button>')
  const field=$('#credential'),submit=$('#linkAccount'),err=$('#authError')
  let disposed=false
  $('#dialog').addEventListener('close',()=>{disposed=true;field.value=''},{once:true})
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit.click()}}
  submit.onclick=async()=>{
   err.textContent=''
   submit.disabled=true
   submit.textContent='Verifica in corso…'
   try{
    const pending=connect(field.value.trim())
    field.value=''
    const result=await pending
    if(!disposed&&$('#dialog').open&&field.isConnected){
     result.activate()
     render()
     $('#dialog').close()
     toast('Account collegato')
    }
   }catch(e){
    err.textContent=e.name==='Error'?e.message:'Hugging Face non raggiungibile. Controlla la rete e riprova.'
   }finally{submit.disabled=false;submit.textContent='Collega account'}
  }
 }
 window.addEventListener('pagehide',()=>{logout();render();if($('#credential'))$('#credential').value=''})
}

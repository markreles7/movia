const interval = 15 * 60 * 1000
const preference = 'movia:discovery:' + new URL('./', location.href).pathname

export function setupDiscovery($, discover, links) {
  const button = $('#discover'), toggle = $('#autoDiscover')
  const info = $('#info'), results = $('#extra'), stamp = $('#discoveryTime')
  let timer, pending, lastAttempt = null, lastResult = ''
  try { toggle.checked = localStorage.getItem(preference) !== 'off' } catch {}

  function visible() {
    return !document.hidden && !$('#servizi').hidden
  }
  function update() {
    clearTimeout(timer)
    if (!visible() || !navigator.onLine || (pending?.automatic && !toggle.checked)) {
      pending?.controller.abort()
    }
    button.disabled = !!pending || !navigator.onLine
    if (!navigator.onLine) {
      info.textContent = 'Sei offline. Le demo già elencate potrebbero non essere più attive.'
      return
    }
    if (!visible() || pending) return
    if (!toggle.checked) {
      info.textContent = lastResult || 'Tocca Cerca ora per controllare le demo disponibili.'
      return
    }
    const delay = lastAttempt === null ? 0 : lastAttempt + interval - Date.now()
    if (delay <= 0) search(true)
    else {
      info.textContent = lastResult
      timer = setTimeout(update, delay)
    }
  }
  async function search(automatic) {
    if (pending || !visible() || !navigator.onLine) return
    clearTimeout(timer)
    const controller = new AbortController()
    pending = {controller, automatic}
    button.disabled = true
    info.textContent = 'Cerco demo ZeroGPU con ingresso immagine e uscita video…'
    try {
      const {items, partial} = await discover(controller.signal)
      if (controller.signal.aborted) return
      if (!items.length && partial) throw Error()
      results.innerHTML = links(items)
      const now = new Date().toLocaleString('it-IT', {day:'2-digit', month:'2-digit', hour:'2-digit',minute:'2-digit'})
      stamp.textContent = 'Ultima verifica · ' + now
      lastResult = items.length ? items.length + (items.length === 1 ? ' demo compatibile.' : ' demo compatibili.') : 'Nessuna demo compatibile trovata.'
      if (partial) lastResult += ' Alcune verifiche non sono riuscite.'
    } catch {
      if (!controller.signal.aborted) {
        lastResult = 'Ricerca non riuscita. ' + (results.childElementCount ?
          'Restano visibili i risultati precedenti.' : 'Riprova tra poco.')
      }
    } finally {
      if (!controller.signal.aborted) lastAttempt = Date.now()
      pending = null
      update()
    }
  }
  toggle.onchange = () => {
    try { localStorage.setItem(preference, toggle.checked ? 'on' : 'off') } catch {}
    if (toggle.checked) lastAttempt = null
    update()
  }
  button.onclick = () => search(false)
  document.addEventListener('visibilitychange', update)
  window.addEventListener('online', update)
  window.addEventListener('offline', update)
  return update
}

# Movia

Webapp in italiano per creare un’immagine da testo o trasformare una foto in un breve video usando le demo pubbliche Hugging Face ZeroGPU. Apri **[Movia](https://markreles7.github.io/movia/)** in Chrome per Android e scegli **⋮ → Aggiungi a schermata Home**.

[Piano di produzione e stato delle tappe](PIANO.md)

## Creare un’immagine

Apri [Crea → Immagine](https://markreles7.github.io/movia/#immagine), scrivi la descrizione o tocca **Suggerisci**. La traduzione in inglese è facoltativa. Premi **Genera immagine** e lascia la pagina aperta. Senza riferimenti, la demo [FLUX.2 Klein 4B](https://huggingface.co/spaces/black-forest-labs/FLUX.2-klein-4B) riceve il testo senza foto e genera un’immagine quadrata di 1024 × 1024 pixel in quattro passaggi. La quota è condivisa con le richieste video.

Usa **Scarica** per conservare il risultato. L’anteprima resta disponibile fino alla generazione successiva riuscita o alla chiusura o ricarica della pagina. Cambiando modalità, le bozze restano separate. **Interrompi attesa** ferma l’attesa nel browser. Il servizio può continuare a consumare quota.

## Modificare una foto o combinare più riferimenti

1. In [Immagine](https://markreles7.github.io/movia/#immagine) tocca **Aggiungi foto**. Seleziona da una a quattro foto JPG, PNG o WebP fino a 10 MB ciascuna. Puoi aggiungerle anche una alla volta.
2. Usa le frecce per riordinarle. Movia calcola il formato dalla foto 1, con lato lungo di 1024 px e lato corto di almeno 256 px. Controlla le dimensioni mostrate sotto il modello.
3. Scrivi la modifica o tocca **Suggerisci**. Per esempio, «Inserisci il personaggio della foto 2 nella scena della foto 1. Mostralo una sola volta e usa gli abiti della foto 3». Se una scheda mostra più pose, puoi usare un ritaglio della posa desiderata. Dopo aver riordinato le foto, ricontrolla i numeri nel testo.
4. Tocca **Modifica immagine** e scarica il risultato. Rimuovi tutti i riferimenti con la × per tornare alla generazione da solo testo.

La scelta delle foto e il riordino avvengono sul dispositivo. Quando avvii la modifica, Movia invia alla demo le copie JPEG preparate dal browser in ordine e poi il testo. Le foto scelte per un video rimangono separate. Usa soltanto materiale condivisibile con il gestore. La quota e la disponibilità della GPU possono variare. Se l’invio si interrompe, i file già caricati possono restare sul server.

## Creare un video

1. Scegli una foto o tocca **Usa esempio**.
2. Descrivi il movimento, lascia **AUTO** e seleziona **2 sec**. Verifica la demo scelta sotto il menu.
3. Tocca **Genera video** e lascia la pagina aperta. Al termine salva l’MP4 sul dispositivo.

Per una transizione tra due immagini usa **+ Foto finale**. La pagina **Servizi** consente di controllare le API o cercare altre demo. Lo stato online non garantisce una GPU libera. La [quota ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu#usage-tiers) è condivisa tra le demo e può esaurirsi anche dopo una sola richiesta.

## Traduzione dall’italiano all’inglese

Nel campo **Movimento** scrivi il testo italiano e tocca **Traduci in inglese**. Se il browser ha già il traduttore locale per questa coppia di lingue, lo usa sul dispositivo. In alternativa puoi scegliere **Invia a MyMemory e traduci**. Controlla la proposta, modificala se necessario e tocca **Usa il testo inglese**. La traduzione non avvia la generazione del video.

**Annulla** lascia il prompt invariato. Dopo aver applicato l’inglese puoi scegliere **Ripristina originale**. L’originale resta in memoria per il prompt corrente, finché non cambi esempio, scegli un suggerimento o ricarichi la pagina. La libreria conserva il testo usato per il video.

La traduzione online è facoltativa. Solo dopo la conferma il browser invia il testo a MyMemory tramite HTTPS, senza foto o credenziali Hugging Face. Il servizio dichiara di conservare a lungo i testi ricevuti. Evita dati personali o riservati. I prompt lunghi vengono divisi in segmenti fino a 500 byte. L’uso anonimo è soggetto alla quota del servizio, attualmente 5.000 caratteri al giorno. Consulta [condizioni e privacy](https://mymemory.translated.net/terms-and-conditions) e [limiti](https://mymemory.translated.net/doc/usagelimits.php).

## Monitoraggio dei servizi

In **Servizi** ogni modello integrato mostra lo stato della demo, il tempo in millisecondi per leggere la sua API Gradio e il numero di richieste in coda segnalato da Gradio. Premi **Aggiorna** per ripetere il controllo. L’aggiornamento periodico avviene ogni due minuti mentre la sezione è visibile, con connessione disponibile e senza generazioni in corso.

I tempi dipendono anche dalla rete del dispositivo. La coda è quella dichiarata dalla demo al momento del controllo. Zero richieste non garantiscono l’accesso immediato alla GPU. Quando il servizio non comunica un numero valido appare **Non disponibile**. La lettura non avvia una generazione e non usa il token personale.

## Ricerca automatica

In [Servizi](https://markreles7.github.io/movia/#servizi) Movia cerca demo pubbliche ZeroGPU all’apertura e ogni 15 minuti mentre la sezione è visibile. Controlla fino a 24 candidati per ciclo tra quelli popolari e aggiornati di recente. Verifica le interfacce pubbliche senza inviare foto o token. Per limitare il traffico puoi disattivare la ricerca automatica e usare **Cerca ora**. Le demo trovate si aprono sul sito del gestore e non entrano nella selezione AUTO.

## Privacy

GitHub Pages ospita i file statici. La generazione avviene sulla demo di terzi indicata. Quando avvii la richiesta, il browser le invia direttamente il testo e le eventuali immagini scelte nella modalità attiva. Usa solo immagini che puoi condividere. La libreria conserva i video nel browser, separatamente per ogni dispositivo e origine. Scarica i risultati per conservarli.

Puoi usare la modalità ospite. Per collegare facoltativamente un account gratuito, usa un token personale Fine-grained dedicato con privilegi minimi. Movia lo tiene nella memoria della pagina e lo invia a huggingface.co per verificare il profilo e richiedere un’autorizzazione temporanea per lo Space. Non pubblicare credenziali nel repository, nelle segnalazioni o nelle chat.

## Pubblicazione

Il sito è statico. In **Settings → Pages**, seleziona **Deploy from a branch**, il ramo che contiene index.html e la cartella **/ (root)**. Non serve un server Node. Per una prova locale esegui `python3 -m http.server 3000` dalla radice del progetto e apri http://localhost:3000/.

## Risorse

Gli esempi sono estratti di riprese di repertorio con regolazioni di colore. Il fotogramma iniziale e il testo dell’esempio sono usati come input solo dopo la conferma.

- [Lago](https://www.pexels.com/video/20625752/), [Tokyo](https://www.pexels.com/video/17981480/), [Tigre](https://www.pexels.com/video/11038949/), [Tramonto](https://www.pexels.com/video/40384201/), [Oceano](https://www.pexels.com/video/3297379/) su [licenza Pexels](https://www.pexels.com/license/).
- [DM Sans](font-license.txt) e [icone Lucide](icons-license.txt).

## Test dei servizi

Con il server locale sulla porta 3000 e Playwright con Chromium disponibile, esegui `node tests/discovery.cjs`, `node tests/monitor.cjs` e `node tests/translation.cjs`. Puoi indicare il percorso del browser con `CHROMIUM_PATH`. I test simulano la ricerca, le risposte delle code, lo scorrere del tempo e la perdita di rete. Il test di traduzione simula entrambe le modalità e controlla consenso, annullamento, limiti e ripristino.

# Movia

Webapp in italiano per trasformare una foto in un breve video usando le demo pubbliche Hugging Face ZeroGPU. Apri **[Movia](https://markreles7.github.io/movia/)** in Chrome per Android e scegli **⋮ → Aggiungi a schermata Home**.

## Prima prova

1. Scegli una foto o tocca **Usa esempio**.
2. Descrivi il movimento, lascia **AUTO** e seleziona **2 sec**. Verifica la demo scelta sotto il menu.
3. Tocca **Genera video** e lascia la pagina aperta. Al termine salva l’MP4 sul dispositivo.

Per una transizione tra due immagini usa **+ Foto finale**. La pagina **Servizi** consente di controllare le API o cercare altre demo. Lo stato online non garantisce una GPU libera. La [quota ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu#usage-tiers) è condivisa tra le demo e può esaurirsi anche dopo una sola richiesta.

## Privacy

GitHub Pages ospita i file statici. La generazione avviene sulla demo di terzi indicata. Quando avvii la richiesta, il browser le invia direttamente foto e testo. Usa solo immagini che puoi condividere. La libreria conserva i video nel browser, separatamente per ogni dispositivo e origine. Scarica i risultati per conservarli.

Puoi usare la modalità ospite. Per collegare facoltativamente un account gratuito, usa un token personale Fine-grained dedicato con privilegi minimi. Movia lo tiene nella memoria della pagina e lo invia a huggingface.co per verificare il profilo e richiedere un’autorizzazione temporanea per lo Space. Non pubblicare credenziali nel repository, nelle segnalazioni o nelle chat.

## Pubblicazione

Il sito è statico. In **Settings → Pages**, seleziona **Deploy from a branch**, il ramo che contiene index.html e la cartella **/ (root)**. Non serve un server Node. Per una prova locale esegui `python3 -m http.server 3000` dalla radice del progetto e apri http://localhost:3000/.

## Risorse

Gli esempi sono estratti di riprese di repertorio con regolazioni di colore. Il fotogramma iniziale e il testo dell’esempio sono usati come input solo dopo la conferma.

- [Lago](https://www.pexels.com/video/20625752/), [Tokyo](https://www.pexels.com/video/17981480/), [Tigre](https://www.pexels.com/video/11038949/), [Tramonto](https://www.pexels.com/video/40384201/), [Oceano](https://www.pexels.com/video/3297379/) su [licenza Pexels](https://www.pexels.com/license/).
- [DM Sans](font-license.txt) e [icone Lucide](icons-license.txt).

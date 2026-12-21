# Movia · Piano di produzione

[Webapp](https://markreles7.github.io/movia/) · [Servizi](https://markreles7.github.io/movia/#servizi) · [Pubblicazioni](https://github.com/markreles7/movia/actions)

## Metodo di lavoro

Una sola funzione o miglioria per rilascio. Per ogni tappa si controllano la fattibilità e le condizioni del servizio, si implementa il cambiamento, si provano il flusso su schermo mobile e i casi di errore, poi si verifica la versione pubblicata. Al termine si comunica il risultato, si aggiorna questo piano e si attende un via libera esplicito prima della tappa successiva. Eventuali correzioni necessarie per completare la tappa fanno parte dello stesso collaudo.

Il codice è su `main`, la pubblicazione su `gh-pages`. Per riprendere, confrontare i due rami e leggere lo stato seguente. Se un rilascio è difettoso, ripristinare il comportamento precedente con un commit di annullamento e verificare di nuovo il sito. Non pubblicare credenziali, contenuti personali o file di lavoro.

## Stato

- **01 · Integrata.** Ricerca automatica di demo pubbliche Hugging Face ZeroGPU. Il test copre l’avvio in Servizi, l’intervallo di aggiornamento, la pausa, la disattivazione e il recupero dagli errori.
- **02 · Integrata.** Monitoraggio dei sei modelli in Servizi ogni due minuti mentre la scheda è visibile. I test coprono tempi di risposta, coda vuota o non disponibile, pausa e ripresa.
- **03 · Integrata.** Traduzione italiano–inglese nel browser quando disponibile o tramite MyMemory con conferma esplicita. Anteprima modificabile e ripristino del testo originale.
- **03-A · Integrata.** [Da testo a immagine](https://markreles7.github.io/movia/#immagine) con FLUX.2 Klein 4B. Verificati generazione reale da ospite, anteprima e download WebP 1024 × 1024. I test simulano anche errori, quota esaurita e interruzione.
- **03-B · Integrata.** [Editing e riferimenti](https://markreles7.github.io/movia/#immagine) con FLUX.2 Klein 4B. Risultati reali con una e due foto. Limite di Movia fissato a quattro. Upload di quattro file riuscito, generazione con quattro bloccata dalla quota ospite. Test simulati per ordine, rimozione, errori, interruzione e ritorno al solo testo.
- **03-C · In attesa di autorizzazione.** MiniMax H3 Image.
- **03-D–03-H · Proposte.** Ogni integrazione richiede una conferma separata.
- **04 · Pianificata.** Miglioramento del prompt con AI.
- **05–18 · Pianificate.** L’ordine tiene conto delle dipendenze. L’APK resta sospeso.

## Sequenza e criteri di verifica

| N. | Funzione | Risultato da verificare prima di procedere |
|---|---|---|
| 01 | Ricerca automatica | Elenco aggiornato di demo ZeroGPU con una funzione che accetta immagine e testo e produce video. Nessuna foto, credenziale o richiesta di generazione durante la ricerca. |
| 02 | Monitoraggio dei servizi | Distinguere stato, tempo di risposta dell’API e coda dichiarata dal gestore. Indicare quando i dati non sono disponibili. |
| 03 | Traduzione del prompt | Mostrare la traduzione inglese modificabile e conservare il testo originale. Chiedere prima di usare un servizio esterno. |
| 03-A | Da testo a immagine | Generare con FLUX.2 Klein senza inviare foto, mostrare e scaricare il risultato. Tenere separate le bozze per video e immagini. |
| 03-B | Editing e più riferimenti | Modificare una foto e combinare scena e soggetto con FLUX.2 Klein. Verificare ordine e limiti delle immagini. |
| 03-C | MiniMax H3 Image | Verificare l’uso di riferimenti numerati, i limiti della demo e la quota XL. |
| 03-D | Altri modelli per immagini | Valutare Qwen e Z-Image Turbo con un rilascio separato per ciascun modello. |
| 03-E | Inpainting | Disegnare una maschera su Android e verificare la modifica dell’area selezionata. |
| 03-F | Da risultato a fotogramma | Usare l’immagine generata come inizio del video senza ricaricarla. |
| 03-G | MiniMax H3 Video | Verificare le immagini di riferimento per il video in coordinamento con la tappa 07. |
| 03-H | Ricerca demo per immagini | Distinguere le API per generazione ed editing e verificare la disponibilità senza inviare contenuti. |
| 04 | Miglioramento del prompt con AI | Proporre istruzioni per soggetto, azione, camera e luce. L’utente può accettare o scartare la proposta. |
| 05 | Formati 9:16, 16:9 e 1:1 | Mostrare il ritaglio o le bande prima dell’invio e verificare le dimensioni del risultato. |
| 06 | Salvataggio dei progetti | Riaprire in locale prompt, immagini e impostazioni. Gestire la cancellazione e la memoria insufficiente. |
| 07 | Più immagini di riferimento | Distinguere i riferimenti per soggetto e ambiente dai fotogrammi iniziale e finale. Mostrare solo le opzioni supportate dal modello. |
| 08 | Coda di generazione | Eseguire i lavori in sequenza con pausa, ripresa e annullamento. Fermarsi a quota esaurita senza invii duplicati. |
| 09 | Notifiche | Avvisare al completamento con consenso, offrendo un avviso interno dove il browser limita le notifiche. |
| 10 | Regista automatico · scene | Da una descrizione e una durata ricavare una scaletta modificabile con durata e prompt di ogni scena. Mostrare quanti invii richiede. |
| 11 | Continuità fra clip | Estrarre l’ultimo fotogramma e utilizzarlo per la scena seguente con autorizzazione dell’utente. Verificare che un errore non faccia perdere le clip pronte. |
| 12 | Video lunghi | Unire clip compatibili in un MP4, verificare durata e riproduzione su Android. Provare il caso di sei clip da cinque secondi prima di offrire il flusso completo. |
| 13 | Musica | Importare una traccia autorizzata, regolarne volume e durata e controllare l’esportazione. |
| 14 | Effetti sonori | Posizionare un effetto sulla sequenza e verificare la sincronizzazione. |
| 15 | Doppiaggio | Aggiungere una voce registrata o sintetica autorizzata, allinearla alla scena e verificare il mix. |
| 16 | Aumento della risoluzione | Confrontare originale e risultato, controllare dimensioni, memoria e tempi su telefono. |
| 17 | Interpolazione dei fotogrammi | Aumentare la frequenza dei fotogrammi preservando durata e sincronizzazione dell’audio. |
| 18 | Altri fornitori | Valutare un servizio alla volta e fermarsi dopo ciascuna integrazione. Verificare API ufficiale, termini, autenticazione, costi e supporto alle immagini prima di proporre l’invio. |

## Vincoli e alternative

- GitHub Pages è statico. Timer e code nel browser possono essere sospesi da Android. Una funzione che richieda un backend continuativo va valutata separatamente prima del rilascio.
- Per elaborazioni pesanti verificare prima i limiti di memoria su telefono. Conservare le singole clip se il montaggio fallisce. La durata richiesta e la coerenza visiva dipendono anche dai modelli.
- Candidati della tappa 18: ModelScope, Kling, Hailuo, Pika, Luma, PixVerse e Vidu. Per Colab, Kaggle e progetti GitHub verificare separatamente i notebook avviabili dall’utente. Un repository di codice non fornisce di per sé una GPU.
- Niente acquisti automatici o aggiramento delle quote. Le demo esterne restano link finché non viene verificata l’integrazione. Non trasferire foto ad altri gestori senza una scelta esplicita.

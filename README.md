# Laboratorio Casorati — Liceo Artistico "Felice Casorati", Novara

Sito del laboratorio di scultura del **Liceo Artistico, Musicale e
Coreutico "Felice Casorati"** di Novara (Via Mario Greppi 18, 28100 Novara
NO; sede di Romagnano Sesia per Design) —
[sito ufficiale](https://www.liceodellearticasorati.edu.it/).
Indirizzi: Arti Figurative, Scenografia, Architettura e Ambiente, Design,
Musicale, Coreutico (biennio comune + triennio di indirizzo).
Il logo della scuola (`logo-casorati.svg`) è usato in testata, piè di
pagina, favicon e icone PWA.

Sito statico (GitHub Pages) + Supabase gratuito: tutorial di scultura con
account approvati, revisione dei contenuti, editor visuale del sito,
annunci programmati, opere in evidenza e guida espositiva con QR code.
Interfaccia in italiano.

## Interfaccia semplificata

- Prima schermata essenziale: logo piccolo, ricerca, opere. I filtri si
  aprono con l'icona a cursori; le azioni in alto sono icone con tooltip.
- Il pulsante circolare **+** in basso a destra crea un nuovo tutorial
  (solo account approvati).
- In modalità modifica, il **pannello laterale** (sinistra/destra, larghezza
  trascinabile, su mobile foglio inferiore) raccoglie: aggiunta elementi a
  griglia di icone, colori sfondo/testo, icona dell'elemento, livelli con
  mostra/nascondi e blocca/sblocca.
- Editor tutorial: titolo, descrizione, copertina e fasi subito visibili;
  il resto sta in **Altre opzioni**. La **copertina è una sola foto**:
  **Nuova foto** (carica), **Dalle foto** (scegli una foto già nelle fasi)
  o **Da video** (trascina la barra su un video delle fasi e tocca
  **Usa fotogramma**: il fotogramma viene caricato come foto di copertina).

## Struttura

- `index.html` — pagina principale
- `styles.css` — stile scritto a mano (niente Tailwind): galleria
  contemporanea pulita con colori Bauhaus/Memphis, animazioni e layout mobile
- `app.js` — tutta la logica frontend; in alto trovi `SUPABASE_URL` e
  `SUPABASE_PUBLISHABLE_KEY` (già compilati per il progetto attuale)
- `manifest.webmanifest`, `sw.js`, `logo-casorati.svg`, `icon.svg`,
  `icon.svg` — logo della scuola e PWA installabile (vedi sotto)
- `supabase/schema.sql` — schema unico e rieseguibile: tabelle, RLS, RPC,
  bucket Storage. Sostituisce i vecchi `setup.sql` e `media` (da eliminare).
  In fondo trovi la **sezione 8**: migrazione idempotente che aggiunge
  `bookmarks_count` alla vista `tutorial_stats` (ordinamento "Più
  apprezzati"). Puoi rieseguire solo quella sezione; senza, il sito
  funziona uguale usando like + commenti.

> La publishable key è pubblica per design e può stare nel frontend:
> la sicurezza è nelle policy Row Level Security. **Non inserire mai**
> la chiave `service_role` nel sito o nel repository.

## 1. Configurare Supabase

1. Crea un progetto su [supabase.com](https://supabase.com) (piano gratuito).
2. Apri **SQL Editor**, incolla tutto `supabase/schema.sql` ed eseguilo.
   Lo script è idempotente: puoi rieseguirlo dopo aggiornamenti.
3. In **Project Settings → API** copia l'URL del progetto
   (es. `https://xxxx.supabase.co`, senza `/rest/v1/`) e la
   **publishable key**, e inseriscili in cima ad `app.js`.
4. In **Authentication → Sign In / Providers → Email**: lascia attiva la
   registrazione via email. Se attivi "Confirm email", i nuovi utenti
   devono confermare via email prima del primo accesso (nome/identità/classe
   inseriti in registrazione vengono completati al primo login).
5. In **Authentication → URL Configuration** (obbligatorio, altrimenti il
   link di conferma email porta all'indirizzo predefinito
   del progetto invece che al sito):
   - **Site URL**: `https://fernanz08.github.io/Tutorial/`
   - **Redirect URLs**: aggiungi `https://fernanz08.github.io/Tutorial/**`
     (aggiungi anche `http://localhost:8000/**` se provi in locale)
6. Registrati dal sito con `fernandozhiyu.zhu@gmail.com`: quell'account
   diventa automaticamente super amministratore approvato. Tutti gli altri
   account partono "in attesa" e vanno approvati da **Utenti** nel sito.

### Login con Google (rimosso)

Il login con Google è stato **rimosso**: nella finestra di accesso /
registrazione resta solo l'accesso con **email e password**. Non serve
configurare Google Cloud Console né il provider Google in Supabase.

In futuro si potrà riaggiungere: pulsante Google nella finestra di
accesso con `signInWithOAuth({ provider: "google" })`, credenziali
OAuth 2.0 (tipo "Web") in Google Cloud Console (origine JavaScript
`https://fernanz08.github.io`, URI di reindirizzamento
`https://<progetto>.supabase.co/auth/v1/callback`) e provider Google
attivato in Supabase (**Authentication → Sign In / Providers → Google**,
Client ID e Client Secret), con URL Configuration come al punto 5 sopra.

## 2. Pubblicare su GitHub Pages

1. Carica i file nella root del repository `FernanZ08/Tutorial`
   (`index.html`, `styles.css`, `app.js`, `README.md`, `manifest.webmanifest`,
   `sw.js`, `logo-casorati.svg`, `icon.svg`, `icon.svg`,
   `supabase/schema.sql`).
2. Nel repository: **Settings → Pages → Build and deployment**:
   Source = "Deploy from a branch", Branch = `main`, cartella = `/ (root)`.
3. Dopo qualche minuto il sito è su `https://fernanz08.github.io/Tutorial/`.

## 3. Come funziona

- **Visitatori**: vedono pagine e tutorial pubblicati, cercano e filtrano
  per categoria, aprono la guida espositiva (`#esposizione=<id>`) e il QR.
- **Utenti approvati**: creano tutorial (titolo, descrizione, categoria,
  firma completo/nome/anonimo, copertina, fasi con foto/video fino a 50 MB,
  compressione automatica delle immagini), salvano bozze, inviano in
  revisione, commentano, mettono like e salvano nei preferiti.
- **Revisori**: approvano/rifiutano (motivo facoltativo, notifica all'autore),
  modificano o eliminano contenuti e commenti; secondo i permessi impostati
  dal super amministratore gestiscono annunci, opere in evidenza ed
  esposizione.
- **Super amministratore**: approva account, assegna ruoli e permessi,
  marca i laureati (account e opere restano), modifica tutto il sito.
- **Modifica sito**: due bottoni separati in barra (su telefono nel menu
  **Altro**) — **Modifica** entra subito nell'editor sulla pagina con la
  barra in basso, **Studio** apre solo il pannello di gestione
  (impostazioni, pagine, eventi, dati, versioni, backup) senza attivare
  l'editor. Blocchi testo/immagine/galleria/video/
  pulsante/opere/timeline/contatti/annunci/esposizione/calendario eventi,
  clic per modificare, maniglia ✥ per trascinare qualsiasi elemento
  (griglia 24px, anche da telefono), **livelli** sopra/sotto
  (Porta avanti/indietro, In primo piano/In fondo, pannello **Livelli**),
  blocco elementi, colori liberi, Google Fonts, avviso di contrasto,
  pagine e menu, piè di pagina, anteprima della bozza, pubblicazione con
  storico di 10 versioni, ripristino default, registro operazioni, avviso
  di modifica simultanea ed esportazione backup JSON.
- **Media facili**: in modifica puoi trascinare foto/video sulla pagina o su
  un blocco, incollarli con Ctrl+V, o usare i pulsanti **+ Immagine /
  + Video** vicino a ogni blocco. Stesso sistema in copertina e nelle fasi
  del tutorial (trascina, incolla, pulsanti). Upload con progresso e
  compressione automatica delle immagini, max 50 MB.
- **Home**: carosello a tutto schermo con le opere in evidenza (o le più
  recenti), scorrimento automatico, frecce, puntini e swipe; calendario
  attività/mostre; scheletri di caricamento e animazioni di filtro.
- **Tutorial ricchi**: difficoltà, tempo stimato, lista materiali, tecniche,
  classe e anno scolastico, indicazioni di sicurezza (più un testo di
  sicurezza predefinito del sito in Studio → Sito). Filtri per materiale,
  tecnica, classe, anno e difficoltà; ordinamento recenti / più apprezzati /
  titolo. Nelle fasi puoi spuntare "Fatta ✓" (progresso salvato sul
  dispositivo), stampare o salvare in PDF, condividere (sistema, copia link,
  WhatsApp), vedere tutorial correlati e la pagina dell'autore toccando il
  suo nome (gli anonimi restano anonimi).
- **Eventi**: Studio → **Eventi** per aggiungere/modificare/eliminare
  attività e mostre (titolo, data, ora, luogo, descrizione, opera collegata
  con QR). Compaiono in home e nel blocco "Calendario eventi" dopo la
  pubblicazione della bozza.
- **Dati**: Studio → **Dati** mostra totali tutorial, in attesa, like,
  commenti, salvataggi, categorie, opere più apprezzate e (solo super
  amministratore) i conteggi utenti.
- **Bozze locali**: mentre scrivi un tutorial, una copia viene salvata
  automaticamente sul dispositivo; riaprendo l'editor puoi ripristinarla.
- **Mobile**: barra inferiore Home / Tutorial / Preferiti / Notifiche /
  Profilo, lightbox con pinch, doppio tocco, trascinamento e scorrimento
  tra le immagini dello stesso gruppo, pulsante torna-su e barra di
  progresso di lettura.
- **Admin sul posto**: sulle schede opera, nel dettaglio e nella guida
  espositiva, revisori e super amministratore trovano subito
  Modifica / Evidenza / Elimina, senza passare dal pannello. Le modifiche
  seguono le solite regole di revisione.
- Le modifiche a un tutorial già pubblicato **non** toccano la versione
  online finché un revisore non le approva.

## Note sui limiti del piano gratuito

- Storage Supabase gratuito: circa 1 GB totali; i video da 50 MB si
  accumulano in fretta, meglio comprimerli prima del caricamento.
- I progetti gratuiti in pausa dopo inattività vanno riattivati dalla
  dashboard Supabase.
- Il backup JSON esportato dal sito contiene configurazione e opere
  pubblicate, non i file media né gli account.

## 4. App sul telefono (PWA) / 添加到主屏幕

Il sito è una PWA: si può installare come un'app, gratis, da GitHub Pages.
Il service worker (`sw.js`) mette in cache **solo** la shell statica
(index/styles/app/manifest/icone) con strategia network-first: gli
aggiornamenti arrivano subito e le risposte di Supabase non vengono mai
salvate in cache.

**Per gli studenti — Aggiungi alla schermata Home:**

- **iPhone/iPad (Safari)**: apri il sito → pulsante **Condividi** (quadrato
  con freccia) → **Aggiungi a Home** → **Aggiungi**.
- **Android (Chrome)**: apri il sito → menu **⋮** → **Installa app** oppure
  **Aggiungi a schermata Home** → conferma.

**学生如何添加到主屏幕：**

- **iPhone/iPad（Safari）**：打开网站 → 点**分享**按钮 → **添加到主屏幕**
  → **添加**。
- **Android（Chrome）**：打开网站 → 点右上角 **⋮** 菜单 → **安装应用**
  或**添加到主屏幕** → 确认。

Dopo l'installazione l'icona "Laboratorio Casorati" apre il sito a tutto schermo,
come un'app. 安装后点主屏幕上的 Laboratorio Casorati 图标即可全屏打开，像 App 一样使用。

## 5. Interfaccia: carosello, icone con etichetta, ridimensiona, Annulla/Ripeti

- **Carosello home sempre visibile**: foto caricate in Studio → Sito →
  "Carosello home" (aggiungi/elimina/riordina, titolo e testo; poi
  Pubblica) hanno priorità; altrimenti copertine delle opere in
  evidenza/recenti; se non c'è nulla, segnaposto con logo Casorati.
- **Pulsante "＋ Nuovo"** a capsula in basso a destra, separato da
  navigazione inferiore e pulsante "Su" (mai sovrapposti, safe-area
  inclusa). Ogni icona ha una piccola etichetta italiana sotto.
- **Ridimensiona elementi**: in modifica, maniglia gialla in basso a
  destra di ogni blocco (mouse/touch/tastiera); elementi bloccati non
  si ridimensionano. Dimensione salvata in bozza/pubblicazione/versioni.
- **Annulla / Ripeti**: in barra superiore, banner di modifica e cima
  del pannello laterale; gialli quando attivi, grigi se non c'è nulla
  da annullare/ripetere. Fino a 50 passi, Ctrl+Z / Ctrl+Shift+Z
  (o Ctrl+Y), coprono spostamenti, ridimensionamenti, livelli, colori,
  testi, aggiunta/eliminazione blocchi e pagine.
- **Caricamento in blocco**: in fasi tutorial, carosello ed editor
  (blocco, barra rapida, pannello) il pulsante **Foto/Video** /
  **Media** apre la selezione multipla: foto e video misti in una
  volta sola, come trascinamento e incolla (Ctrl+V) di più file.
  Solo la copertina resta una foto singola. Ogni file ha la sua
  scheda con anteprima e progresso ("File 2 di 5"), in cima alla
  scheda Caricamenti c'è il totale "In blocco: n/totale completati"
  con barra. Le foto partono in parallelo (max 3) senza aspettare i
  video; su iPad/iPhone i video si caricano **uno alla volta per
  intero** (compressione + upload, le foto intanto partono in
  parallelo): due video insieme saturavano decoder/memoria e il
  secondo non partiva. Su desktop restano due corsie video. Le
  anteprime video in attesa non caricano decoder (icona + nome +
  progresso; miniatura a upload finito). Un file fallito aspetta **Riprova / Elimina** nella sua
  scheda senza bloccare gli altri, e i risultati si inseriscono
  nell'ordine di scelta. **Una Fase può contenere più foto e più
  video insieme** (`passi[].media` è un array in ordine; i vecchi
  dati con un solo media si leggono come array di uno): caricando
  in blocco in una fase tutti i file restano in quella fase, senza
  creare fasi nuove per file. Nell'editor ogni media della fase si
  può spostare prima/dopo o togliere; nel dettaglio i media della
  fase si vedono in ordine. Nell'editor sito solo le foto
  consecutive diventano galleria.
- **Upload veloci**: le foto (PNG inclusi) vengono compresse nel browser
  prima dell'invio (max 1280 px, WebP/JPEG qualità 0.8; la scheda mostra
  es. "PNG 4.2 MB → WEBP 280 KB (−93%)"), i video oltre 6 MB usano
  l'upload resumable TUS di Supabase
  (pezzi da 6 MB in sequenza — misura fissa di Supabase, non
  parallelizzabili sullo stesso file — con ripresa automatica), la
  scheda mostra inviati/totale, velocità e tempo mancante stimato, e
  ogni file ha cache lunga
  (1 anno, nome unico) per ridurre traffico e consumo di quota.
- **Compressione video (qualità e audio prima di tutto)**: i video
  oltre 8 MB o con lato lungo oltre 1280 px vengono ricodificati nel
  browser prima dell'invio (max 720p, circa 1,38 Mbps video, meno a
  risoluzioni minori, audio 80 kbps; WebM/VP9 o MP4/H.264 su Safari;
  un video da 40 s diventa circa 7,3 MB). **L'audio non si perde
  mai**: il contesto audio viene sbloccato al tocco dell'utente
  (su iPad Safari un contesto creato fuori dal gesto resta sospeso
  ed era la causa dei video muti); se nessuna via garantisce una
  traccia audio viva, la compressione viene saltata e si carica
  **l'originale con il suono**, con avviso chiaro nella scheda
  ("compressione saltata per conservare l'audio"). La scheda dice
  sempre "audio conservato ✓" oppure che è stato caricato
  l'originale. **I video già caricati senza audio restano muti:
  vanno ricaricati** (l'audio perso in compressione non è
  recuperabile dal file online).
  *Perché non transcodifica in background / WebCodecs?* Il piano
  gratuito Supabase non offre transcodifica server-side, e fingere
  il contrario sarebbe scorretto. WebCodecs (VideoEncoder/
  AudioEncoder) su iPad Safari ha supporto incompleto e richiederebbe
  librerie di demux/mux MP4 aggiuntive: rischio concreto di file
  muti o illeggibili, quindi non è la via scelta. La via affidabile
  e gratuita è questa: originale intatto quando l'audio non è
  garantito, altrimenti 720p con audio conservato.
  Comprimere e caricare lo stesso file insieme non è affidabile:
  la ricodifica produce pezzi senza dimensione finale nota, mentre
  l'upload resumable vuole la lunghezza totale alla creazione, e in
  caso di errore serve il ripiego sull'originale; la pipeline è tra
  file diversi, vedi Caricamento in blocco),
  uno alla volta, con progresso e annullamento nella scheda di anteprima
  (es. "Video 42 MB → WEBM 6.5 MB (−85%)"). La ricodifica avviene in
  tempo reale (un video da 1 minuto richiede circa 1 minuto, senza
  chiudere la pagina); se il browser non la supporta o fallisce, viene
  caricato l'originale con un avviso. Un video sorgente fino a 200 MB
  può rientrare nel limite di 50 MB dopo la compressione.

- **Scheda informazioni opera**: nel dettaglio, una scheda unificata
  con icona + piccola etichetta + valore: Autore, Classe, Anno
  scolastico, Categoria, Materiali, Tecniche, Difficoltà, Tempo
  stimato (solo campi compilati), comoda per docenti e revisione.
- **Backup e Cestino (Studio → Backup · Cestino)**: un clic esporta
  un JSON con configurazione sito (pubblica e bozza), tutte le opere
  visibili (pubblicate e bozze) e il Cestino; la pagina ricorda
  l'ultimo backup e segnala se è più vecchio di 30 giorni.
  Conservare il file fuori dal browser. Prima di eliminare opera,
  elemento, pagina, evento o foto del carosello (sempre con conferma)
  una copia va nel **Cestino locale di quel browser** (max 50):
  da lì si ripristina — le opere tornano come bozza da ripubblicare
  (commenti/like non recuperabili), elementi/pagine/eventi tornano
  nella bozza del sito. Limite onesto: è locale, da un altro
  dispositivo il Cestino è vuoto; in modifica resta anche
  Annulla/Ripeti (Ctrl+Z). Nessun costo, nessun servizio nuovo.

- **Modifica a interruttore**: il pulsante **Modifica** entra in
  modifica pagina e, toccato di nuovo (come **Fine modifica**),
  ne esce. Se la bozza ha modifiche non ancora salvate chiede
  **Salva e chiudi / Chiudi senza salvare / Resta in modifica**.

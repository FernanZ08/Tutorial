# Sculpture Lab — Laboratorio di Scultura

Sito statico (GitHub Pages) + Supabase gratuito: tutorial di scultura con
account approvati, revisione dei contenuti, editor visuale del sito,
annunci programmati, opere in evidenza e guida espositiva con QR code.
Interfaccia in italiano.

## Struttura

- `index.html` — pagina principale
- `styles.css` — stile Bauhaus/Memphis scritto a mano (niente Tailwind)
- `app.js` — tutta la logica frontend; in alto trovi `SUPABASE_URL` e
  `SUPABASE_PUBLISHABLE_KEY` (già compilati per il progetto attuale)
- `supabase/schema.sql` — schema unico e rieseguibile: tabelle, RLS, RPC,
  bucket Storage. Sostituisce i vecchi `setup.sql` e `media` (da eliminare).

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
5. Registrati dal sito con `fernandozhiyu.zhu@gmail.com`: quell'account
   diventa automaticamente super amministratore approvato. Tutti gli altri
   account partono "in attesa" e vanno approvati da **Utenti** nel sito.

### Login con Google (facoltativo)

1. In Google Cloud Console crea credenziali OAuth 2.0 (tipo "Web"):
   - Origine JavaScript autorizzata: `https://fernanz08.github.io`
   - URI di reindirizzamento: `https://<progetto>.supabase.co/auth/v1/callback`
2. In Supabase: **Authentication → Sign In / Providers → Google**, attiva il
   provider e incolla Client ID e Client Secret.
3. In **Authentication → URL Configuration** imposta:
   - Site URL: `https://fernanz08.github.io/Tutorial/`
   - Redirect URLs: `https://fernanz08.github.io/Tutorial/`
     (aggiungi anche `http://localhost:8000/` se provi in locale)

Senza questa configurazione il pulsante Google mostra un avviso e resta
disponibile l'accesso con email e password.

## 2. Pubblicare su GitHub Pages

1. Carica i file nella root del repository `FernanZ08/Tutorial`
   (`index.html`, `styles.css`, `app.js`, `README.md`, `supabase/schema.sql`).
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
- **Modifica sito** (Studio): blocchi testo/immagine/galleria/video/
  pulsante/opere/timeline/contatti/annunci/esposizione, clic per modificare,
  trascinamento con griglia da 24px, blocco elementi, colori liberi,
  Google Fonts, avviso di contrasto, pagine e menu, piè di pagina,
  anteprima della bozza, pubblicazione con storico di 10 versioni,
  ripristino default, registro operazioni, avviso di modifica simultanea
  ed esportazione backup JSON.
- Le modifiche a un tutorial già pubblicato **non** toccano la versione
  online finché un revisore non le approva.

## Note sui limiti del piano gratuito

- Storage Supabase gratuito: circa 1 GB totali; i video da 50 MB si
  accumulano in fretta, meglio comprimerli prima del caricamento.
- I progetti gratuiti in pausa dopo inattività vanno riattivati dalla
  dashboard Supabase.
- Il backup JSON esportato dal sito contiene configurazione e opere
  pubblicate, non i file media né gli account.

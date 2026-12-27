-- Laboratorio Casorati — schema Supabase unificato
-- Eseguire nel SQL Editor di Supabase. Script idempotente: può essere rieseguito.
-- Sostituisce i vecchi setup.sql / media.

create extension if not exists pgcrypto;

-- ============================================================
-- 1. Tabelle
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  nome text not null default '',
  identita text not null default '',
  classe text not null default '',
  ruolo text not null default 'utente' check (ruolo in ('utente','revisore','super')),
  approvato boolean not null default false,
  laureato boolean not null default false,
  permessi jsonb not null default '{"annunci":true,"in_evidenza":true,"esposizione":true}'::jsonb
);

create table if not exists public.tutorials (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles on delete cascade,
  bozza jsonb not null default '{}'::jsonb,
  pubblico jsonb,
  stato text not null default 'bozza' check (stato in ('bozza','attesa','approvato','rifiutato')),
  nota text,
  in_evidenza boolean not null default false,
  creato timestamptz not null default now(),
  aggiornato timestamptz not null default now()
);

create table if not exists public.tutorial_comments (
  id uuid primary key default gen_random_uuid(),
  tutorial_id uuid not null references public.tutorials(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  autore_nome text not null default 'Utente',
  corpo text not null check (char_length(trim(corpo)) between 1 and 2000),
  creato timestamptz not null default now()
);

create table if not exists public.tutorial_likes (
  tutorial_id uuid not null references public.tutorials(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  creato timestamptz not null default now(),
  primary key (tutorial_id, user_id)
);

create table if not exists public.tutorial_bookmarks (
  tutorial_id uuid not null references public.tutorials(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  creato timestamptz not null default now(),
  primary key (tutorial_id, user_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  messaggio text not null,
  letto boolean not null default false,
  creato timestamptz not null default now()
);

create table if not exists public.site_config (
  id text primary key check (id in ('pubblico','bozza')),
  config jsonb not null default '{}'::jsonb,
  aggiornato timestamptz not null default now()
);

create table if not exists public.site_versions (
  id uuid primary key default gen_random_uuid(),
  config jsonb not null,
  autore_email text,
  creato timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  attore_email text,
  azione text not null,
  dettaglio text,
  creato timestamptz not null default now()
);

create table if not exists public.edit_locks (
  scope text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_email text,
  aggiornato timestamptz not null default now()
);

create index if not exists idx_tutorials_author on public.tutorials(author_id);
create index if not exists idx_tutorials_stato on public.tutorials(stato);
create index if not exists idx_comments_tutorial on public.tutorial_comments(tutorial_id, creato);
alter table public.notifications add column if not exists tutorial_id uuid references public.tutorials(id) on delete set null;
create index if not exists idx_notifications_user on public.notifications(user_id, letto, creato desc);
create index if not exists idx_versions_creato on public.site_versions(creato desc);
create index if not exists idx_audit_creato on public.audit_logs(creato desc);

-- Colonne aggiunte in caso di tabelle preesistenti
alter table public.profiles add column if not exists laureato boolean not null default false;
alter table public.profiles add column if not exists permessi jsonb not null
  default '{"annunci":true,"in_evidenza":true,"esposizione":true}'::jsonb;
alter table public.tutorials add column if not exists in_evidenza boolean not null default false;
alter table public.tutorials add column if not exists aggiornato timestamptz not null default now();

-- ============================================================
-- 2. Funzioni di supporto (security definer, search_path fissato)
-- ============================================================
create or replace function public.mio_ruolo()
returns text language sql stable security definer set search_path = public as $$
  select ruolo from public.profiles where id = auth.uid() and approvato
$$;

create or replace function public.sono_approvato()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approvato)
$$;

create or replace function public.ha_permesso(chiave text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare r text; p jsonb;
begin
  select ruolo, permessi into r, p from public.profiles where id = auth.uid() and approvato;
  if r is null then return false; end if;
  if r = 'super' then return true; end if;
  if r = 'revisore' then return coalesce((p ->> chiave)::boolean, false); end if;
  return false;
end $$;

-- Chi può modificare la configurazione del sito (bozza):
-- super sempre; revisore solo se ha permesso annunci o esposizione.
create or replace function public.puo_modificare_sito()
returns boolean language sql stable security definer set search_path = public as $$
  select public.mio_ruolo() = 'super'
      or public.ha_permesso('annunci')
      or public.ha_permesso('esposizione')
$$;

create or replace function public.tutorial_pubblicato(tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tutorials where id = tid and pubblico is not null)
$$;

create or replace function public.mia_email()
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select email from public.profiles where id = auth.uid()),
    auth.jwt() ->> 'email')
$$;

create or replace function public.registra_log(p_azione text, p_dettaglio text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs(attore_email, azione, dettaglio)
  values (public.mia_email(), p_azione, p_dettaglio);
end $$;

-- ============================================================
-- 3. Trigger: nuovo utente, aggiornato, nome autore commenti
-- ============================================================
create or replace function public.nuovo_utente()
returns trigger language plpgsql security definer set search_path = public as $$
declare is_super boolean := lower(coalesce(new.email,'')) = 'fernandozhiyu.zhu@gmail.com';
begin
  insert into public.profiles(id, email, nome, ruolo, approvato)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'nome', new.raw_user_meta_data ->> 'full_name', ''),
    case when is_super then 'super' else 'utente' end,
    is_super
  )
  on conflict (id) do update set
    email = excluded.email,
    ruolo = case when is_super then 'super' else public.profiles.ruolo end,
    approvato = case when is_super then true else public.profiles.approvato end;
  return new;
end $$;

drop trigger if exists t_nuovo_utente on auth.users;
create trigger t_nuovo_utente after insert on auth.users
  for each row execute function public.nuovo_utente();

-- Backfill per utenti già esistenti
insert into public.profiles(id, email, nome, ruolo, approvato)
select u.id, u.email,
       coalesce(u.raw_user_meta_data ->> 'nome', u.raw_user_meta_data ->> 'full_name', ''),
       case when lower(coalesce(u.email,'')) = 'fernandozhiyu.zhu@gmail.com' then 'super' else 'utente' end,
       lower(coalesce(u.email,'')) = 'fernandozhiyu.zhu@gmail.com'
from auth.users u
on conflict (id) do nothing;

update public.profiles
set ruolo = 'super', approvato = true
where lower(coalesce(email,'')) = 'fernandozhiyu.zhu@gmail.com';

create or replace function public.tocca_aggiornato()
returns trigger language plpgsql set search_path = public as $$
begin new.aggiornato := now(); return new; end $$;

drop trigger if exists t_tutorials_aggiornato on public.tutorials;
create trigger t_tutorials_aggiornato before update on public.tutorials
  for each row execute function public.tocca_aggiornato();

drop trigger if exists t_site_config_aggiornato on public.site_config;
create trigger t_site_config_aggiornato before update on public.site_config
  for each row execute function public.tocca_aggiornato();

-- Il nome mostrato nei commenti viene dal profilo, non dal client.
create or replace function public.imposta_autore_commento()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  select coalesce(nullif(trim(nome),''), split_part(coalesce(email,'Utente'),'@',1))
    into new.autore_nome from public.profiles where id = auth.uid();
  new.autore_nome := coalesce(new.autore_nome, 'Utente');
  return new;
end $$;

drop trigger if exists t_commento_autore on public.tutorial_comments;
create trigger t_commento_autore before insert on public.tutorial_comments
  for each row execute function public.imposta_autore_commento();

-- ============================================================
-- 4. Viste pubbliche
--    (proprietario = postgres: espongono solo colonne sicure)
-- ============================================================
create or replace view public.pubblicati as
  select id, pubblico, in_evidenza, aggiornato
  from public.tutorials
  where pubblico is not null;

create or replace view public.tutorial_stats as
  select t.id as tutorial_id,
         count(distinct l.user_id)::int as likes_count,
         count(distinct c.id)::int as comments_count,
         count(distinct b.user_id)::int as bookmarks_count
  from public.tutorials t
  left join public.tutorial_likes l on l.tutorial_id = t.id
  left join public.tutorial_comments c on c.tutorial_id = t.id
  left join public.tutorial_bookmarks b on b.tutorial_id = t.id
  where t.pubblico is not null
  group by t.id;

-- ============================================================
-- 5. RPC
-- ============================================================
create or replace function public.modera(tid uuid, ok boolean, motivo text, contenuto jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare au uuid; tit text; a text; firma text;
begin
  if coalesce(public.mio_ruolo(),'') not in ('revisore','super') then
    raise exception 'Non autorizzato';
  end if;
  select t.author_id into au from public.tutorials t where t.id = tid;
  if au is null then raise exception 'Tutorial non trovato'; end if;

  if ok then
    if contenuto is null or jsonb_typeof(contenuto) <> 'object' then
      raise exception 'Contenuto mancante';
    end if;
    firma := coalesce(contenuto ->> 'firma', 'anonimo');
    select case firma
             when 'completo' then coalesce(nullif(trim(p.nome),''), split_part(coalesce(p.email,'Autore'),'@',1))
             when 'nome' then coalesce(nullif(split_part(trim(p.nome),' ',1),''), 'Autore')
             else 'Anonimo'
           end
      into a from public.profiles p where p.id = au;
    tit := coalesce(contenuto ->> 'titolo', 'Tutorial');
    update public.tutorials
       set bozza = contenuto,
           pubblico = contenuto || jsonb_build_object('autore', coalesce(a,'Anonimo')),
           stato = 'approvato', nota = null
     where id = tid;
    insert into public.notifications(user_id, messaggio, tutorial_id)
    values (au, 'Il tuo tutorial "' || tit || '" è stato approvato e pubblicato.', tid);
    perform public.registra_log('MODERA_APPROVA', tit);
  else
    select coalesce(t.bozza ->> 'titolo','Tutorial') into tit
      from public.tutorials t where t.id = tid;
    update public.tutorials
       set stato = 'rifiutato',
           nota = nullif(trim(coalesce(motivo,'')),'')
     where id = tid;
    insert into public.notifications(user_id, messaggio, tutorial_id)
    values (au, 'Il tuo tutorial "' || tit || '" non è stato approvato.' ||
      case when nullif(trim(coalesce(motivo,'')),'') is not null
           then ' Motivo: ' || trim(motivo) else '' end, tid);
    perform public.registra_log('MODERA_RIFIUTA', tit);
  end if;
end $$;

create or replace function public.gestisci(uid uuid, approvato boolean, ruolo text,
                                           laureato boolean, permessi jsonb)
returns void language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
begin
  if coalesce(public.mio_ruolo(),'') <> 'super' then
    raise exception 'Non autorizzato';
  end if;
  if uid = auth.uid() then raise exception 'Non puoi modificare te stesso'; end if;
  if ruolo not in ('utente','revisore','super') then
    raise exception 'Ruolo non valido';
  end if;
  update public.profiles p set
    approvato = coalesce(gestisci.approvato, p.approvato),
    ruolo = gestisci.ruolo,
    laureato = coalesce(gestisci.laureato, p.laureato),
    permessi = '{"annunci":true,"in_evidenza":true,"esposizione":true}'::jsonb
               || coalesce(gestisci.permessi, '{}'::jsonb)
  where p.id = gestisci.uid;
  if not found then raise exception 'Utente non trovato'; end if;
  perform public.registra_log('GESTISCI_UTENTE', uid::text || ' ruolo=' || ruolo);
end $$;

create or replace function public.imposta_evidenza(tid uuid, valore boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.ha_permesso('in_evidenza') then
    raise exception 'Non autorizzato';
  end if;
  update public.tutorials set in_evidenza = coalesce(valore,false) where id = tid;
  if not found then raise exception 'Tutorial non trovato'; end if;
  perform public.registra_log('EVIDENZA', tid::text || ' = ' || coalesce(valore,false)::text);
end $$;

create or replace function public.pubblica_sito()
returns void language plpgsql security definer set search_path = public as $$
declare cfg jsonb;
begin
  if not public.puo_modificare_sito() then
    raise exception 'Non autorizzato';
  end if;
  select config into cfg from public.site_config where id = 'bozza';
  if cfg is null then raise exception 'Nessuna bozza da pubblicare'; end if;
  insert into public.site_config(id, config) values ('pubblico', cfg)
  on conflict (id) do update set config = excluded.config;
  insert into public.site_versions(config, autore_email)
  values (cfg, public.mia_email());
  delete from public.site_versions
   where id not in (select id from public.site_versions order by creato desc limit 10);
  perform public.registra_log('PUBBLICA_SITO', 'Configurazione sito pubblicata');
end $$;

-- Permessi di esecuzione funzioni
revoke all on function public.modera(uuid,boolean,text,jsonb) from public;
revoke all on function public.gestisci(uuid,boolean,text,boolean,jsonb) from public;
revoke all on function public.imposta_evidenza(uuid,boolean) from public;
revoke all on function public.pubblica_sito() from public;
revoke all on function public.registra_log(text,text) from public;
grant execute on function public.modera(uuid,boolean,text,jsonb) to authenticated;
grant execute on function public.gestisci(uuid,boolean,text,boolean,jsonb) to authenticated;
grant execute on function public.imposta_evidenza(uuid,boolean) to authenticated;
grant execute on function public.pubblica_sito() to authenticated;
grant execute on function public.mio_ruolo() to anon, authenticated;
grant execute on function public.sono_approvato() to anon, authenticated;
grant execute on function public.ha_permesso(text) to anon, authenticated;
grant execute on function public.puo_modificare_sito() to anon, authenticated;
grant execute on function public.tutorial_pubblicato(uuid) to anon, authenticated;

-- ============================================================
-- 6. RLS + grant
-- ============================================================
alter table public.profiles enable row level security;
alter table public.tutorials enable row level security;
alter table public.tutorial_comments enable row level security;
alter table public.tutorial_likes enable row level security;
alter table public.tutorial_bookmarks enable row level security;
alter table public.notifications enable row level security;
alter table public.site_config enable row level security;
alter table public.site_versions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.edit_locks enable row level security;

revoke all on public.profiles, public.tutorials, public.tutorial_comments,
  public.tutorial_likes, public.tutorial_bookmarks, public.notifications,
  public.site_config, public.site_versions, public.audit_logs, public.edit_locks
  from anon, authenticated;

-- profiles: proprio profilo o super (i revisori non vedono le email altrui)
grant select on public.profiles to authenticated;
grant update (nome, identita, classe) on public.profiles to authenticated;
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.mio_ruolo() = 'super');
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- tutorials: bozza solo autore/revisore/super; autore scrive solo bozza+stato
grant select, delete on public.tutorials to authenticated;
grant insert (bozza, stato) on public.tutorials to authenticated;
grant update (bozza, stato) on public.tutorials to authenticated;
drop policy if exists tutorials_select on public.tutorials;
create policy tutorials_select on public.tutorials for select to authenticated
  using (author_id = auth.uid() or public.mio_ruolo() in ('revisore','super'));
drop policy if exists tutorials_insert on public.tutorials;
create policy tutorials_insert on public.tutorials for insert to authenticated
  with check (author_id = auth.uid() and public.sono_approvato()
              and stato in ('bozza','attesa'));
drop policy if exists tutorials_update on public.tutorials;
create policy tutorials_update on public.tutorials for update to authenticated
  using ((author_id = auth.uid() and public.sono_approvato())
         or public.mio_ruolo() in ('revisore','super'))
  with check ((author_id = auth.uid() and stato in ('bozza','attesa'))
              or public.mio_ruolo() in ('revisore','super'));
drop policy if exists tutorials_delete on public.tutorials;
create policy tutorials_delete on public.tutorials for delete to authenticated
  using (author_id = auth.uid() or public.mio_ruolo() in ('revisore','super'));

-- commenti: pubblici solo su tutorial pubblicati
grant select on public.tutorial_comments to anon, authenticated;
grant insert, delete on public.tutorial_comments to authenticated;
drop policy if exists comments_select on public.tutorial_comments;
create policy comments_select on public.tutorial_comments for select
  using (public.tutorial_pubblicato(tutorial_id)
         or user_id = auth.uid()
         or public.mio_ruolo() in ('revisore','super'));
drop policy if exists comments_insert on public.tutorial_comments;
create policy comments_insert on public.tutorial_comments for insert to authenticated
  with check (user_id = auth.uid() and public.sono_approvato()
              and public.tutorial_pubblicato(tutorial_id));
drop policy if exists comments_delete on public.tutorial_comments;
create policy comments_delete on public.tutorial_comments for delete to authenticated
  using (user_id = auth.uid() or public.mio_ruolo() in ('revisore','super'));

-- likes: mai esposti agli anonimi (conteggi via tutorial_stats)
grant select, insert, delete on public.tutorial_likes to authenticated;
drop policy if exists likes_select on public.tutorial_likes;
create policy likes_select on public.tutorial_likes for select to authenticated
  using (user_id = auth.uid() or public.mio_ruolo() in ('revisore','super'));
drop policy if exists likes_insert on public.tutorial_likes;
create policy likes_insert on public.tutorial_likes for insert to authenticated
  with check (user_id = auth.uid() and public.sono_approvato()
              and public.tutorial_pubblicato(tutorial_id));
drop policy if exists likes_delete on public.tutorial_likes;
create policy likes_delete on public.tutorial_likes for delete to authenticated
  using (user_id = auth.uid());

-- bookmarks: solo propri
grant select, insert, delete on public.tutorial_bookmarks to authenticated;
drop policy if exists bookmarks_all on public.tutorial_bookmarks;
create policy bookmarks_all on public.tutorial_bookmarks for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.sono_approvato());

-- notifications: proprie, aggiornabile solo letto
grant select on public.notifications to authenticated;
grant update (letto) on public.notifications to authenticated;
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- site_config: pubblico aperto, bozza solo editori
grant select on public.site_config to anon, authenticated;
grant insert, update on public.site_config to authenticated;
drop policy if exists site_config_select on public.site_config;
create policy site_config_select on public.site_config for select
  using (id = 'pubblico' or public.puo_modificare_sito());
drop policy if exists site_config_insert on public.site_config;
create policy site_config_insert on public.site_config for insert to authenticated
  with check (public.puo_modificare_sito());
drop policy if exists site_config_update on public.site_config;
create policy site_config_update on public.site_config for update to authenticated
  using (public.puo_modificare_sito())
  with check (public.puo_modificare_sito());

-- site_versions: lettura editori, cancellazione solo super
grant select, delete on public.site_versions to authenticated;
drop policy if exists versions_select on public.site_versions;
create policy versions_select on public.site_versions for select to authenticated
  using (public.puo_modificare_sito());
drop policy if exists versions_delete on public.site_versions;
create policy versions_delete on public.site_versions for delete to authenticated
  using (public.mio_ruolo() = 'super');

-- audit_logs: lettura revisore/super; scrittura diretta solo con propria email
grant select, insert on public.audit_logs to authenticated;
drop policy if exists audit_select on public.audit_logs;
create policy audit_select on public.audit_logs for select to authenticated
  using (public.mio_ruolo() in ('revisore','super'));
drop policy if exists audit_insert on public.audit_logs;
create policy audit_insert on public.audit_logs for insert to authenticated
  with check (public.sono_approvato()
              and attore_email = (auth.jwt() ->> 'email'));

-- edit_locks: visibili agli approvati, modificabili solo i propri
grant select, insert, update, delete on public.edit_locks to authenticated;
drop policy if exists locks_select on public.edit_locks;
create policy locks_select on public.edit_locks for select to authenticated
  using (public.sono_approvato());
drop policy if exists locks_insert on public.edit_locks;
create policy locks_insert on public.edit_locks for insert to authenticated
  with check (user_id = auth.uid() and public.sono_approvato());
drop policy if exists locks_update on public.edit_locks;
create policy locks_update on public.edit_locks for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists locks_delete on public.edit_locks;
create policy locks_delete on public.edit_locks for delete to authenticated
  using (user_id = auth.uid());

grant select on public.pubblicati to anon, authenticated;
grant select on public.tutorial_stats to anon, authenticated;

-- ============================================================
-- 7. Storage: bucket media pubblico, scrittura solo nella propria cartella
-- ============================================================
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('media','media',true,52428800,
        array['image/jpeg','image/png','image/webp','image/gif',
              'video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_select on storage.objects;
create policy media_select on storage.objects for select
  using (bucket_id = 'media');
drop policy if exists media_insert on storage.objects;
create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.sono_approvato()
              and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists media_update on storage.objects;
create policy media_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'media' and public.sono_approvato()
              and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists media_delete on storage.objects;
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);


-- ============================================================
-- 8. Migrazione 2026-12-24 (idempotente, rieseguibile da sola)
--    Aggiunge bookmarks_count a tutorial_stats per l'ordinamento
--    "Più apprezzati" (like + salvataggi). Solo conteggi aggregati,
--    nessun dato personale esposto. Se non viene eseguita, il sito
--    funziona uguale usando like + commenti.
-- ============================================================
create or replace view public.tutorial_stats as
  select t.id as tutorial_id,
         count(distinct l.user_id)::int as likes_count,
         count(distinct c.id)::int as comments_count,
         count(distinct b.user_id)::int as bookmarks_count
  from public.tutorials t
  left join public.tutorial_likes l on l.tutorial_id = t.id
  left join public.tutorial_comments c on c.tutorial_id = t.id
  left join public.tutorial_bookmarks b on b.tutorial_id = t.id
  where t.pubblico is not null
  group by t.id;
grant select on public.tutorial_stats to anon, authenticated;

-- ============================================================
-- 9. Riparazione like + salvataggi (2026-12-25, idempotente)
--    Sintomo: "like e salvataggi non funzionano" e tutorial_stats
--    online senza bookmarks_count (schema nuovo mai eseguito tutto).
--    Questa sezione da sola basta: incollarla in Supabase ->
--    SQL Editor -> Run. Non cancella nessun dato.
-- ============================================================
create table if not exists public.tutorial_likes (
  tutorial_id uuid not null references public.tutorials(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  creato timestamptz not null default now(),
  primary key (tutorial_id, user_id)
);
create table if not exists public.tutorial_bookmarks (
  tutorial_id uuid not null references public.tutorials(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  creato timestamptz not null default now(),
  primary key (tutorial_id, user_id)
);
-- Se le tabelle esistevano gia' senza default su user_id, aggiungilo.
alter table public.tutorial_likes alter column user_id set default auth.uid();
alter table public.tutorial_bookmarks alter column user_id set default auth.uid();

create or replace function public.sono_approvato()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approvato)
$$;
create or replace function public.tutorial_pubblicato(tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tutorials where id = tid and pubblico is not null)
$$;
grant execute on function public.sono_approvato() to anon, authenticated;
grant execute on function public.tutorial_pubblicato(uuid) to anon, authenticated;

alter table public.tutorial_likes enable row level security;
alter table public.tutorial_bookmarks enable row level security;
grant select, insert, delete on public.tutorial_likes to authenticated;
grant select, insert, delete on public.tutorial_bookmarks to authenticated;

drop policy if exists likes_select on public.tutorial_likes;
create policy likes_select on public.tutorial_likes for select to authenticated
  using (user_id = auth.uid());
drop policy if exists likes_insert on public.tutorial_likes;
create policy likes_insert on public.tutorial_likes for insert to authenticated
  with check (user_id = auth.uid() and public.sono_approvato()
              and public.tutorial_pubblicato(tutorial_id));
drop policy if exists likes_delete on public.tutorial_likes;
create policy likes_delete on public.tutorial_likes for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists bookmarks_all on public.tutorial_bookmarks;
create policy bookmarks_all on public.tutorial_bookmarks for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.sono_approvato()
              and public.tutorial_pubblicato(tutorial_id));

-- Conteggi pubblici (include bookmarks_count, assente nella vista vecchia)
create or replace view public.tutorial_stats as
  select t.id as tutorial_id,
         count(distinct l.user_id)::int as likes_count,
         count(distinct c.id)::int as comments_count,
         count(distinct b.user_id)::int as bookmarks_count
  from public.tutorials t
  left join public.tutorial_likes l on l.tutorial_id = t.id
  left join public.tutorial_comments c on c.tutorial_id = t.id
  left join public.tutorial_bookmarks b on b.tutorial_id = t.id
  where t.pubblico is not null
  group by t.id;
grant select on public.tutorial_stats to anon, authenticated;

-- ============================================================
-- 10. Notifiche cliccabili (2026-12-25, idempotente)
-- Aggiunge tutorial_id: le nuove notifiche di moderazione puntano
-- all'opera. Da eseguire una volta in SQL Editor insieme alla
-- funzione modera aggiornata (sezione 5). Le notifiche vecchie
-- restano cliccabili dal frontend tramite il titolo nel messaggio.
-- ============================================================
alter table public.notifications
  add column if not exists tutorial_id uuid
  references public.tutorials(id) on delete set null;

-- ============================================================
-- 11. Pulizia media orfani (2026-12-27, idempotente)
-- Il super amministratore puo' eliminare dal bucket media anche
-- file caricati da altri (per la pulizia degli orfani in
-- Studio -> Dati). Gli altri utenti restano limitati alla
-- propria cartella (sezione 7).
-- ============================================================
drop policy if exists media_delete_super on storage.objects;
create policy media_delete_super on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.mio_ruolo() = 'super');

-- ============================================================
-- 12. Limiti anti-spam + registro scritture site_config
--     (2026-12-27, idempotente: rieseguibile da sola)
-- Da eseguire una volta in Supabase -> SQL Editor -> Run.
-- Senza questa sezione il sito funziona uguale, ma commenti/like
-- non hanno limite nel database e le scritture dirette su
-- site_config (via API, fuori dal sito) non lasciano traccia.
-- Limiti: commenti max 5/minuto per utente; like+salvataggi
-- max 30/minuto per utente (insert; togliere resta libero).
-- ============================================================
create or replace function public.limite_commenti()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.tutorial_comments
      where user_id = auth.uid()
        and creato > now() - interval '1 minute') >= 5 then
    raise exception 'Troppi commenti di fila: aspetta un minuto.';
  end if;
  return new;
end $$;
drop trigger if exists t_limite_commenti on public.tutorial_comments;
create trigger t_limite_commenti before insert on public.tutorial_comments
  for each row execute function public.limite_commenti();

create or replace function public.limite_like_salva()
returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select (select count(*) from public.tutorial_likes
          where user_id = auth.uid() and creato > now() - interval '1 minute')
       + (select count(*) from public.tutorial_bookmarks
          where user_id = auth.uid() and creato > now() - interval '1 minute')
    into n;
  if n >= 30 then
    raise exception 'Troppe azioni di fila: aspetta un minuto.';
  end if;
  return new;
end $$;
drop trigger if exists t_limite_like on public.tutorial_likes;
create trigger t_limite_like before insert on public.tutorial_likes
  for each row execute function public.limite_like_salva();
drop trigger if exists t_limite_salva on public.tutorial_bookmarks;
create trigger t_limite_salva before insert on public.tutorial_bookmarks
  for each row execute function public.limite_like_salva();

-- Ogni scrittura su site_config (bozza o pubblico, anche via API
-- diretta) lascia una riga in audit_logs con chi l'ha fatta.
-- Non blocca nulla e non isola i campi: rende visibile l'azione.
create or replace function public.registra_scrittura_sito()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs(attore_email, azione, dettaglio)
  values (coalesce(public.mia_email(), 'sconosciuto'),
          case when new.id = 'pubblico' then 'SCRITTURA_SITO_PUBBLICO'
               else 'SCRITTURA_BOZZA_SITO' end,
          'Ruolo: ' || coalesce(public.mio_ruolo(), 'nessuno') ||
          ' · riga site_config: ' || new.id);
  return new;
end $$;
drop trigger if exists t_registra_sito on public.site_config;
create trigger t_registra_sito after insert or update on public.site_config
  for each row execute function public.registra_scrittura_sito();

create table profiles(id uuid primary key references auth.users on delete cascade, email text,
 nome text default '', identita text default '', classe text default '',
 ruolo text not null default 'utente' check (ruolo in ('utente','revisore','super')),
 approvato boolean not null default false);
create table tutorials(id uuid primary key default gen_random_uuid(),
 author_id uuid not null default auth.uid() references profiles on delete cascade,
 bozza jsonb not null, pubblico jsonb,
 stato text not null default 'bozza' check (stato in ('bozza','attesa','approvato','rifiutato')),
 nota text, creato timestamptz default now());

create function nuovo_utente() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,email) values(new.id,new.email); return new; end $$;
create trigger t_nuovo after insert on auth.users for each row execute function nuovo_utente();

create function mio_ruolo() returns text language sql stable security definer set search_path=public as
$$ select ruolo from profiles where id=auth.uid() and approvato $$;

alter table profiles enable row level security;
alter table tutorials enable row level security;
revoke all on profiles, tutorials from anon, authenticated;
grant select on profiles to authenticated;
grant update(nome,identita,classe) on profiles to authenticated;
grant select, delete on tutorials to authenticated;
grant insert(bozza,stato), update(bozza,stato) on tutorials to authenticated;

create policy p1 on profiles for select using (id=auth.uid() or mio_ruolo() in ('revisore','super'));
create policy p2 on profiles for update using (id=auth.uid());
create policy t1 on tutorials for select using (author_id=auth.uid() or mio_ruolo() in ('revisore','super'));
create policy t2 on tutorials for insert with check (author_id=auth.uid() and mio_ruolo() is not null and stato in ('bozza','attesa'));
create policy t3 on tutorials for update using (author_id=auth.uid() and mio_ruolo() is not null) with check (stato in ('bozza','attesa'));
create policy t4 on tutorials for delete using (author_id=auth.uid() or mio_ruolo() in ('revisore','super'));

create view pubblicati as select id, pubblico from tutorials where pubblico is not null;
grant select on pubblicati to anon, authenticated;

create function modera(tid uuid, ok boolean, motivo text, contenuto jsonb) returns void
language plpgsql security definer set search_path=public as $$
declare a text;
begin
 if coalesce(mio_ruolo(),'') not in ('revisore','super') then raise exception 'Non autorizzato'; end if;
 select case contenuto->>'firma' when 'completo' then p.nome when 'nome' then split_part(p.nome,' ',1) else 'Anonimo' end
   into a from tutorials t join profiles p on p.id=t.author_id where t.id=tid;
 if ok then update tutorials set bozza=contenuto, pubblico=contenuto||jsonb_build_object('autore',a), stato='approvato', nota=null where id=tid;
 else update tutorials set stato='rifiutato', nota=motivo where id=tid; end if;
end $$;

create function gestisci(uid uuid, ok boolean, nuovo text) returns void
language plpgsql security definer set search_path=public as $$
begin
 if coalesce(mio_ruolo(),'')<>'super' or uid=auth.uid() then raise exception 'Non autorizzato'; end if;
 update profiles set approvato=ok, ruolo=nuovo where id=uid;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('media','media',true,52428800,array['image/jpeg','video/mp4','video/webm','video/quicktime']);
create policy m1 on storage.objects for insert to authenticated
with check (bucket_id='media' and public.mio_ruolo() is not null and (storage.foldername(name))[1]=auth.uid()::text);

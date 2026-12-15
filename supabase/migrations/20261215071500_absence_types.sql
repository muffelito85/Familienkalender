alter table public.vacation_entries
 add column if not exists absence_kind text not null default 'vacation'
 check (absence_kind in ('vacation','overtime','special','comp','sick','other')),
 add column if not exists deduct_days boolean not null default true;

create or replace function vacation_internal.validate_write() returns trigger
language plpgsql security invoker set search_path='' as $$
declare item record; d date; y integer;
begin
 if tg_op='UPDATE' and (new.family_id<>old.family_id or new.user_id<>old.user_id or new.id<>old.id or new.created_at<>old.created_at) then
  raise exception 'Urlaub kann nicht auf eine andere Person oder Familie übertragen werden.' using errcode='23514';
 end if;
 if not exists(select 1 from public.family_members m where m.family_id=new.family_id and m.user_id=new.user_id and m.role in ('admin','adult')) then
  raise exception 'Urlaubskonten sind nur für erwachsene Familienmitglieder vorgesehen.' using errcode='23514';
 end if;
 if tg_table_name='vacation_accounts' then
  if tg_op='UPDATE' and new.year<>old.year then raise exception 'Das Kontojahr kann nicht verschoben werden.' using errcode='23514';end if;
  if cardinality(new.workweek)<>(select count(distinct x) from unnest(new.workweek) x) or array_position(new.workweek,null) is not null then
   raise exception 'Arbeitstage müssen eindeutig sein.' using errcode='23514';
  end if;
  if jsonb_typeof(new.work_location)<>'object' or not coalesce(new.work_location->>'state'=any(array['BW','BY','BE','BB','HB','HH','HE','MV','NI','NW','RP','SL','SN','ST','SH','TH']),false) then
   raise exception 'Bundesland am Arbeitsort fehlt.' using errcode='23514';
  end if;
  for item in select key,value from jsonb_each(new.work_location) loop
   if item.key in ('assumption','augsburg','corpus_christi') and jsonb_typeof(item.value)<>'boolean' then raise exception 'Regionale Feiertagsauswahl ungültig.' using errcode='23514';end if;
   if item.key not in ('state','assumption','augsburg','corpus_christi','additional_holidays') then raise exception 'Unbekannte Arbeitsortangabe.' using errcode='23514';end if;
  end loop;
  if new.work_location ? 'additional_holidays' then
   if jsonb_typeof(new.work_location->'additional_holidays')<>'array' then raise exception 'Freie Tage müssen eine Liste sein.' using errcode='23514';end if;
   for item in select value #>> '{}' as value from jsonb_array_elements(new.work_location->'additional_holidays') loop
    if item.value is null or item.value !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ungültiges Feiertagsdatum.' using errcode='23514';end if;
    d:=item.value::date;
    if d::text<>item.value or extract(year from d)<>new.year then raise exception 'Zusätzliche freie Tage müssen im Kontojahr liegen.' using errcode='23514';end if;
   end loop;
  end if;
 else
  if new.deduct_days and new.status<>'cancelled' then
   for y in extract(year from new.start_date)::integer..extract(year from new.end_date)::integer loop
    if not exists(select 1 from public.vacation_accounts a where a.family_id=new.family_id and a.user_id=new.user_id and a.year=y) then
     raise exception 'Urlaubskonto für % fehlt.',y using errcode='23514';
    end if;
   end loop;
  end if;
  if jsonb_typeof(new.half_day_information)<>'object' then raise exception 'Halbe Tage müssen nach Datum angegeben werden.' using errcode='23514';end if;
  for item in select key,value from jsonb_each(new.half_day_information) loop
   d:=item.key::date;
   if d::text<>item.key or d<new.start_date or d>new.end_date or item.value<>'0.5'::jsonb then
    raise exception 'Halbe Tage sind nur innerhalb des Urlaubszeitraums zulässig.' using errcode='23514';
   end if;
  end loop;
 end if;
 new.updated_at:=clock_timestamp();return new;
end; $$;
revoke all on function vacation_internal.validate_write() from public,anon,authenticated;

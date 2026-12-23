alter table silvester.game add column round_id uuid not null default gen_random_uuid(),
 add column revision bigint not null default 0;
create or replace function silvester.play(request jsonb) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 g silvester.game%rowtype;
 action text:=request->>'action';
 pname text:=btrim(request->>'name');
 costume text:=btrim(request->>'costume');
 ident text:=encode(sha256(convert_to(request->>'id','UTF8')),'hex');
 owner boolean;
 n int;
 seat int;
 err text;
begin
 if action in ('join','edit','draw') then
 select * into strict g from silvester.game for update;
 else
 select * into strict g from silvester.game;
 end if;
 owner:=coalesce(encode(sha256(convert_to(request->>'token','UTF8')),'hex')=g.admin_hash,false);
 n:=jsonb_array_length(g.players);
 if action in ('join','edit','draw') and request->>'round' is distinct from g.round_id::text then
 err:='Začalo sa nové kolo. Obnov stránku.';
 elsif action in ('join','edit','draw') and g.results is not null then
 err:='Losovanie už začalo.';
 elsif action in ('join','edit') then
 select i into seat from generate_series(0,n-1) i where g.players->i->>'id'=ident;
 if action='edit' then pname:=g.players->seat->>'name'; end if;
 if (request->>'id' ~ '^[0-9a-f-]{36}$' and length(pname) between 1 and 16 and length(costume) between 1 and 24
 and pname ~ '^[[:alnum:] .’''()-]+$' and costume ~ '^[[:alnum:] .’''()-]+$'
 and pname ~ '[[:alnum:]]' and costume ~ '[[:alnum:]]') is not true then err:='Neplatné meno alebo kostým.';
 elsif action='edit' then
 if seat is null then err:='Toto miesto ti nepatrí.';
 elsif exists(select from jsonb_array_elements(g.players) p where p->>'id'<>ident and lower(p->>'costume')=lower(costume)) then err:='Tento kostým už pri stole je.';
 else
 g.players:=jsonb_set(g.players,array[seat::text,'costume'],to_jsonb(costume));
 update silvester.game set players=g.players,revision=revision+1 where singleton returning * into g;
 end if;
 elsif seat is not null then null;
 elsif n>=32 then err:='Stôl je plný.';
 elsif exists(select from jsonb_array_elements(g.players) p where lower(p->>'name')=lower(pname)) then err:='Toto meno je obsadené.';
 elsif exists(select from jsonb_array_elements(g.players) p where lower(p->>'costume')=lower(costume)) then err:='Tento kostým už pri stole je.';
 else
 g.players:=g.players||jsonb_build_array(jsonb_build_object('id',ident,'name',pname,'costume',costume));
 update silvester.game set players=g.players,revision=revision+1 where singleton returning * into g;
 end if;
 elsif action='draw' and g.results is null then
 if not owner then err:='Losovať môže iba správca.';
 elsif n<2 or (request->>'count') is distinct from n::text then err:='Počet hráčov sa zmenil. Skús znova.';
 else
 loop
 select array_agg(i order by gen_random_uuid()) into g.results from generate_series(0,n-1) i;
 exit when not exists(select from generate_series(1,n) i where g.results[i]=i-1);
 end loop;
 loop
 select array_agg(i order by gen_random_uuid()) into g.seating from generate_series(0,n-1) i;
 exit when not exists(select from generate_series(1,n) i where g.seating[i]=i-1);
 end loop;
 g.started:=floor(extract(epoch from clock_timestamp())*1000);
 update silvester.game set seating=g.seating,results=g.results,started=g.started,revision=revision+1 where singleton returning * into g;
 end if;
 end if;
 return jsonb_build_object('state',jsonb_build_object('round',g.round_id,'revision',g.revision,'players',g.players,'order',g.seating,'result',g.results,'start',g.started),'admin',owner,'error',err,'now',floor(extract(epoch from clock_timestamp())*1000));
end $fn$;

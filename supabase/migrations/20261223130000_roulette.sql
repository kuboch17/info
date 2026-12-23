create schema silvester;
revoke all on schema silvester from public;
grant usage on schema silvester to anon;
create table silvester.game(
 singleton boolean primary key default true check(singleton),
 players jsonb not null default '[]',
 seating int[] not null default '{}',
 results int[],
 started bigint,
 admin_hash text not null
);
alter table silvester.game enable row level security;
revoke all on silvester.game from public,anon,authenticated;
insert into silvester.game(admin_hash) values ('SET_ADMIN_HASH_BEFORE_USE');
create function silvester.play(request jsonb) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 g silvester.game%rowtype;
 action text:=request->>'action';
 pname text:=btrim(request->>'name');
 costume text:=btrim(request->>'costume');
 ident text:=encode(sha256(convert_to(request->>'id','UTF8')),'hex');
 owner boolean;
 n int;
 err text;
begin
 if action in ('join','draw') then
 select * into strict g from silvester.game for update;
 else
 select * into strict g from silvester.game;
 end if;
 owner:=coalesce(encode(sha256(convert_to(request->>'token','UTF8')),'hex')=g.admin_hash,false);
 n:=jsonb_array_length(g.players);
 if action='join' and g.results is null then
 if (request->>'id' ~ '^[0-9a-f-]{36}$' and length(pname) between 1 and 16 and length(costume) between 1 and 24
 and pname ~ '^[[:alnum:] .’''()-]+$' and costume ~ '^[[:alnum:] .’''()-]+$'
 and pname ~ '[[:alnum:]]' and costume ~ '[[:alnum:]]') is not true then err:='Neplatné meno alebo kostým.';
 elsif exists(select from jsonb_array_elements(g.players) p where p->>'id'=ident) then null;
 elsif n>=32 then err:='Stôl je plný.';
 elsif exists(select from jsonb_array_elements(g.players) p where lower(p->>'name')=lower(pname)) then err:='Toto meno je obsadené.';
 elsif exists(select from jsonb_array_elements(g.players) p where lower(p->>'costume')=lower(costume)) then err:='Tento kostým už pri stole je.';
 else
 g.players:=g.players||jsonb_build_array(jsonb_build_object('id',ident,'name',pname,'costume',costume));
 select array_agg(i order by gen_random_uuid()) into g.seating from generate_series(0,n) i;
 update silvester.game set players=g.players,seating=g.seating where singleton;
 end if;
 elsif action='draw' and g.results is null then
 if not owner then err:='Losovať môže iba správca.';
 elsif n<2 or (request->>'count') is distinct from n::text then err:='Počet hráčov sa zmenil. Skús znova.';
 else
 loop
 select array_agg(i order by gen_random_uuid()) into g.results from generate_series(0,n-1) i;
 exit when not exists(select from generate_series(1,n) i where g.results[i]=i-1);
 end loop;
 g.started:=floor(extract(epoch from clock_timestamp())*1000);
 update silvester.game set results=g.results,started=g.started where singleton;
 end if;
 end if;
 return jsonb_build_object('state',jsonb_build_object('players',g.players,'order',g.seating,'result',g.results,'start',g.started),'admin',owner,'error',err,'now',floor(extract(epoch from clock_timestamp())*1000));
end $fn$;
create function public.roulette(request jsonb) returns jsonb language sql security invoker set search_path='' as $$select silvester.play(request)$$;
revoke all on function silvester.play(jsonb),public.roulette(jsonb) from public,authenticated;
grant execute on function silvester.play(jsonb),public.roulette(jsonb) to anon;

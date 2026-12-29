-- Panel de asistencias: ejecutar en Supabase > SQL Editor.
-- El acceso se valida contra un PIN de 6 dígitos guardado con bcrypt (pgcrypto).

create extension if not exists pgcrypto with schema extensions;

-- Las 3 personas del panel. Editá los nombres en la tabla o más abajo en la semilla.
create table if not exists public.personal (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(trim(nombre)) > 0),
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

-- Fila única con el hash del PIN de acceso.
create table if not exists public.app_pin (
  id smallint primary key default 1 check (id = 1),
  pin_hash text not null,
  updated_at timestamptz not null default now()
);

-- Una fila por persona y día; salida nullable mientras la persona sigue presente.
create table if not exists public.asistencia (
  id bigint generated always as identity primary key,
  personal_id uuid not null references public.personal(id) on delete cascade,
  fecha date not null default current_date,
  entrada timestamptz not null default now(),
  salida timestamptz,
  constraint asistencia_salida_posterior check (salida is null or salida > entrada),
  constraint asistencia_personal_fecha_unica unique (personal_id, fecha)
);

create index if not exists asistencia_fecha_idx on public.asistencia (fecha, personal_id);

-- Cambiar el PIN: select public.set_pin('654321');
create or replace function public.set_pin(nuevo_pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if nuevo_pin is null or nuevo_pin !~ '^\d{6}$' then
    raise exception 'El PIN debe tener exactamente 6 dígitos';
  end if;

  insert into public.app_pin (id, pin_hash, updated_at)
  values (1, extensions.crypt(nuevo_pin, extensions.gen_salt('bf')), now())
  on conflict (id) do update
    set pin_hash = excluded.pin_hash,
        updated_at = excluded.updated_at;
end;
$$;

create or replace function public.verificar_pin(pin text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.app_pin
    where id = 1
      and pin_hash = extensions.crypt(coalesce(pin, ''), pin_hash)
  );
$$;

-- Solo el servidor (service_role) accede a los datos; anon/authenticated no tienen permisos.
alter table public.personal enable row level security;
alter table public.app_pin enable row level security;
alter table public.asistencia enable row level security;

revoke all on public.personal, public.app_pin, public.asistencia from anon, authenticated;
revoke all on function public.set_pin(text), public.verificar_pin(text) from public, anon, authenticated;
grant all on public.personal, public.app_pin, public.asistencia to service_role;
grant execute on function public.set_pin(text), public.verificar_pin(text) to service_role;

-- Semilla de las 3 personas (ids fijos para poder re-ejecutar sin duplicar).
insert into public.personal (id, nombre) values
  ('11111111-1111-4111-8111-111111111111', 'Renzo'),
  ('22222222-2222-4222-8222-222222222222', 'Mary'),
  ('33333333-3333-4333-8333-333333333333', 'Ruben')
on conflict (id) do nothing;

-- PIN inicial: 123456. Cambiarlo con: select public.set_pin('TU_PIN_DE_6_DIGITOS');
select public.set_pin('123456');

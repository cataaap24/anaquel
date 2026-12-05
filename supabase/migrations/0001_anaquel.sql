-- Anaquel: esquema inicial
-- Cada fila pertenece a un usuario; las políticas RLS impiden que alguien vea libros ajenos.

create type public.estado_libro as enum ('leido', 'leyendo', 'pendiente', 'abandonado', 'deseado');
create type public.formato_libro as enum ('fisico', 'ebook', 'audiolibro');
create type public.tipo_nota as enum ('nota', 'cita');

create table public.libros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  isbn text,
  titulo text not null check (char_length(titulo) between 1 and 500),
  subtitulo text,
  autores text[] not null default '{}',
  editorial text,
  anio int,
  paginas int check (paginas is null or paginas > 0),
  generos text[] not null default '{}',
  idioma text,
  descripcion text,
  portada_url text,
  formato public.formato_libro not null default 'fisico',
  estado public.estado_libro not null default 'pendiente',
  calificacion numeric(2,1) check (calificacion is null or (calificacion >= 0.5 and calificacion <= 5)),
  resena text,
  inicio date,
  fin date,
  pagina_actual int,
  progreso smallint not null default 0 check (progreso between 0 and 100),
  prestado_a text,
  prestado_desde date,
  relecturas smallint not null default 0,
  -- Diseño del lomo: { modo, color, colorTexto, textura, fuente, fotoRuta }
  lomo jsonb not null default '{}'::jsonb,
  desempolvado timestamptz,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create index libros_user_estado_idx on public.libros (user_id, estado);
-- Sin unicidad: se puede tener más de una copia del mismo libro
create index libros_user_isbn_idx on public.libros (user_id, isbn) where isbn is not null;

create table public.notas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  libro_id uuid not null references public.libros (id) on delete cascade,
  tipo public.tipo_nota not null default 'nota',
  texto text not null check (char_length(texto) between 1 and 5000),
  pagina int,
  color text not null default 'amarillo' check (color in ('amarillo', 'rosa', 'verde', 'azul')),
  creado timestamptz not null default now()
);

create index notas_libro_idx on public.notas (libro_id);
create index notas_user_idx on public.notas (user_id);

-- Mantener "actualizado" al día sin depender del cliente
create or replace function public.tocar_actualizado()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.actualizado = now();
  return new;
end;
$$;

create trigger libros_actualizado before update on public.libros
  for each row execute function public.tocar_actualizado();

-- Seguridad por fila
alter table public.libros enable row level security;
alter table public.notas enable row level security;

create policy "ver mis libros" on public.libros for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear mis libros" on public.libros for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "editar mis libros" on public.libros for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "borrar mis libros" on public.libros for delete to authenticated using ((select auth.uid()) = user_id);

create policy "ver mis notas" on public.notas for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear mis notas" on public.notas for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.libros l where l.id = libro_id and l.user_id = (select auth.uid())));
create policy "editar mis notas" on public.notas for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "borrar mis notas" on public.notas for delete to authenticated using ((select auth.uid()) = user_id);

-- Fotos de lomos: bucket privado, cada usuario solo toca su carpeta <user_id>/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lomos', 'lomos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "ver mis lomos" on storage.objects for select to authenticated
  using (bucket_id = 'lomos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "subir mis lomos" on storage.objects for insert to authenticated
  with check (bucket_id = 'lomos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cambiar mis lomos" on storage.objects for update to authenticated
  using (bucket_id = 'lomos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "borrar mis lomos" on storage.objects for delete to authenticated
  using (bucket_id = 'lomos' and (storage.foldername(name))[1] = (select auth.uid())::text);

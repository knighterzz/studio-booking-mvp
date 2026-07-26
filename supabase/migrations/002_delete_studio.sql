create or replace function public.delete_studio_with_related_data(p_studio_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin aktif yang dapat menghapus studio';
  end if;

  if not exists (select 1 from public.studios where id = p_studio_id) then
    raise exception 'Studio tidak ditemukan';
  end if;

  delete from public.bookings where studio_id = p_studio_id;
  delete from public.studios where id = p_studio_id;
end;
$$;

revoke all on function public.delete_studio_with_related_data(uuid) from public;
grant execute on function public.delete_studio_with_related_data(uuid) to authenticated;

do $$
declare
  definition text := pg_get_functiondef('public.list_fabrics'::regproc);
  shown text := 'where stock.archived_at is null or stock.remaining > 0';
begin
  if strpos(definition, shown) = 0 then
    raise exception 'list_fabrics changed';
  end if;
  execute replace(
    definition, shown,
    'where stock.remaining > 0 or (stock.archived_at is null and not private.is_unknown_color(stock.color_name))'
  );
end
$$;

grant execute on function private.is_unknown_color(text) to authenticated;

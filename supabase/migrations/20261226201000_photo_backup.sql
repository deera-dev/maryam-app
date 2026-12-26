select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'photo_backup_key')
where not exists (select from vault.secrets where name = 'photo_backup_key');

create function private.sign_photo_ticket(expires_at bigint) returns text
language sql stable security definer set search_path = ''
as $$
  select encode(extensions.hmac(sign_photo_ticket.expires_at::text, secrets.decrypted_secret, 'sha256'), 'hex')
  from vault.decrypted_secrets as secrets
  where secrets.name = 'photo_backup_key'
$$;

create function private.issue_photo_ticket() returns text
language sql stable security definer set search_path = ''
as $$
  select ends.expires_at || '.' || private.sign_photo_ticket(ends.expires_at)
  from (select extract(epoch from now() + interval '1 hour')::bigint) as ends (expires_at)
$$;

create function public.check_photo_ticket(ticket text) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  expires_at bigint;
begin
  if coalesce(check_photo_ticket.ticket, '') !~ '^\d{10}\.[0-9a-f]{64}$' then
    return false;
  end if;

  expires_at := split_part(check_photo_ticket.ticket, '.', 1)::bigint;
  return expires_at > extract(epoch from now())
    and coalesce(private.sign_photo_ticket(expires_at) = split_part(check_photo_ticket.ticket, '.', 2), false);
end
$$;

revoke execute on function private.sign_photo_ticket(bigint) from public, anon, authenticated;
revoke execute on function private.issue_photo_ticket() from public, anon, authenticated;
revoke execute on function public.check_photo_ticket(text) from public, anon, authenticated;
grant execute on function private.issue_photo_ticket() to backup_reader;
grant execute on function public.check_photo_ticket(text) to service_role;

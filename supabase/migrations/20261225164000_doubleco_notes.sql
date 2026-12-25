create table private.doubleco_notes (
  id bigint generated always as identity primary key,
  subject text not null,
  note text not null,
  written_at timestamptz not null default now()
);

alter table private.doubleco_notes enable row level security;

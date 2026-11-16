-- Stable Catalogs: a loader refresh keeps the entry (and its id) of every image it finds again,
-- so Looks keep pointing at their Outfit entries. Images are matched by a SHA-256 of their bytes.
-- Rows loaded before this migration have no hash; the loader fills it in on their next refresh.
alter table public.catalog_entries add column image_hash text;
create unique index catalog_entries_store_hash_idx on public.catalog_entries (store_id, image_hash);

-- A Store that has Looks is never deleted: the cascade would delete Users' Looks with it.
alter table public.looks
  drop constraint looks_store_id_fkey,
  add constraint looks_store_id_fkey foreign key (store_id) references public.stores (id) on delete restrict;

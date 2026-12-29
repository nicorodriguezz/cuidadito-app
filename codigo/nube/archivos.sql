-- Los PDF de los resúmenes: una carpeta por persona, que solo ella puede ver
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('resumenes', 'resumenes', false, 8388608, array['application/pdf', 'text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'])
  on conflict (id) do update set allowed_mime_types = excluded.allowed_mime_types;
create policy "resumenes: ver los propios" on storage.objects for select to authenticated using (bucket_id = 'resumenes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumenes: subir los propios" on storage.objects for insert to authenticated with check (bucket_id = 'resumenes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumenes: cambiar los propios" on storage.objects for update to authenticated using (bucket_id = 'resumenes' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'resumenes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumenes: borrar los propios" on storage.objects for delete to authenticated using (bucket_id = 'resumenes' and (storage.foldername(name))[1] = (select auth.uid())::text);

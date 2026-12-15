# guides_admin split migrations

Numbered split of `supabase/guides_admin.sql` (the canonical single file used in the
Supabase SQL Editor). Files are in run order: `00` preamble, then one file per section
banner in the original.

- To apply from scratch: run these files in numeric order, **or** paste the canonical
  `supabase/guides_admin.sql` instead — same result.
- When editing guide/admin SQL, edit the canonical file first, then re-run the split
  so these copies stay in sync (concatenating the bodies reproduces the canonical file).
- The older `supabase/migrations/20261201000000_guides_admin.sql` is the pre-split copy;
  this folder is the sectioned record.

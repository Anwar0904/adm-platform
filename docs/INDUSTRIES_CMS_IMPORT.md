# Industries CMS owner migration

The Industries directory keeps its existing seven legacy cards as a temporary compatibility fallback. Published CMS records replace the matching fallback card automatically; draft/archived records remain excluded from public detail pages and the CMS sitemap. The existing Healthcare record is never modified by this importer.

## Import missing drafts

Run against an isolated Preview database first. Provide the connection through the normal secure environment configuration; do not paste credentials into chat or commit them.

1. Confirm the target database is the isolated Preview database and note its exact database name.
2. Confirm the intended active CMS admin user ID using the existing admin UI.
3. Run the read-only plan:

   ```powershell
   npm run industries:import -- --dry-run
   ```

   The output lists the connected database, records to create, existing title/slug matches and conflicts. The command does not write.

4. If the plan is correct and contains no conflicts, apply only to the exact same database:

   ```powershell
   npm run industries:import -- --apply --confirm-db <exact-preview-database-name> --confirm-host <exact-preview-mongodb-host> --author-id <active-cms-admin-id>
   ```

   The importer creates only missing records, always with `draft` status. Existing records (including Healthcare and custom-slug matches) are left untouched. Slug collisions fail closed. Re-running is idempotent.

5. In `/admin/industries`, review each imported draft, select approved media, confirm the media alternative text, edit the rich overview and SEO fields, relate currently published services, and approve the technologies. Publish each record only after content owner approval. The corresponding legacy card becomes a CMS detail link after publication; no legacy card is removed by the importer.

The importer requires explicit `--apply`, exact database-name and MongoDB-host confirmation, and a valid active CMS admin ID. It never publishes records or edits existing content. Do not point it at Production until the owner has reviewed the dry run and explicitly approved that database target.

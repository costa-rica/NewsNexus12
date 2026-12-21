---
created_at: 2026-12-21T20:05:35Z
updated_at: 2026-12-21T20:37:15Z
created_by: hermes (gpt-6.1-sol) nws-nn12dev
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# Server agent guide

## Verification scope

- Restore procedure: verified on nn12dev (`nws-nn12dev`) on December 21, 2026. The added port/app-role guards use values verified during that restore; the revised procedure has not been rerun.
- Production read-only verification: completed December 21, 2026 on `nws-nn12prod`; see Part 3 for evidence, differences, and limits. Production restore behavior and service-control execution remain unverified and require separate authorization.
- Part 1 contains reusable nn12dev instructions. Part 2 records the December 21 restore; its observations are historical, not current-state guarantees.
- This revision changes documentation only; no runtime operations were performed.

## Part 1 — Reusable nn12dev instructions

### Restore scope and authorization

- Dev uses `localhost:5432/newsnexus_prod`. The production-looking database name does not identify the host. Never authorize maintenance from the database name alone.
- This procedure replaces the public schema and its data, not the PostgreSQL database object. No separate `DROP DATABASE` is needed.
- Obtain authorization for each future destructive restore, its backup policy, and its stopping point. The December 21 authorization is not standing permission to replace data again.
- Complete repository, identity, privilege, and ZIP checks before stopping apps or replacing data. Stop on mismatches rather than silently changing the target.

### Repository and authority

```bash
cd /home/limited_user/applications/NewsNexus12
git status --short --branch
git fetch origin main
git pull --ff-only origin main
git rev-parse HEAD origin/main
```

- Read `AGENTS.md`, all of `docs/_CANONICAL_RULES.md`, and `db-manager/README.md` first.
- Read `db-manager/src/index.ts`, `src/modules/zipImport.ts`, and `src/config/logger.ts` for import order, schema replacement, grants, and logging behavior; the command executes existing `dist/` artifacts.
- Follow the current operator's publication scope; this guide's fixed filename and direct-to-main publication were explicitly requested.

### Identity and permission checks

- Try Linux `nick` first; do not assume `limited_user` is necessary because runtime services use it. Linux identity and PostgreSQL role are separate.
- Recheck ZIP traversal/readability, `.env` and compiled-tool readability, and configured log write access under the chosen Linux identity.
- Verified dev values: `PG_HOST=localhost`, `PG_PORT=5432`, `PG_DATABASE=newsnexus_prod`, `PG_USER=newsnexus_boot`, `PG_APP_ROLE=newsnexus_app`.
- Confirm the connected database/role and public-schema ownership with the read-only preflight below. Part 2 records the observed permissions.
- Do not print passwords, JWT secrets, complete environments, or raw application data. Load credentials locally from the existing environment file.

#### Read-only database preflight

Run from `db-manager/`. This uses the same dotenv/pg dependencies as the installed tooling without printing the password:

```bash
node - <<'JS'
require('dotenv').config({quiet:true});
const {Client}=require('pg');
(async()=>{
  const c=new Client({host:process.env.PG_HOST,port:process.env.PG_PORT,
    database:process.env.PG_DATABASE,user:process.env.PG_USER,
    password:process.env.PG_PASSWORD});
  await c.connect();
  for(const sql of [
    'SELECT current_database(),current_user,inet_server_addr(),inet_server_port()',
    "SELECT datname,pg_get_userbyid(datdba) owner,has_database_privilege(current_user,oid,'CREATE') can_create_schema FROM pg_database WHERE datname=current_database()",
    "SELECT nspname,pg_get_userbyid(nspowner) owner,has_schema_privilege(current_user,oid,'USAGE') usage,has_schema_privilege(current_user,oid,'CREATE') can_create FROM pg_namespace WHERE nspname='public'",
    'SELECT rolname,rolsuper,rolcreatedb FROM pg_roles WHERE rolname=current_user'
  ]) console.log((await c.query(sql)).rows);
  await c.end();
})().catch(e=>{console.error(e.message);process.exitCode=1});
JS
```

If the configured role does not own the public schema or lacks database CREATE privilege, stop before replacement. Have the database administrator reconcile the exact target's ownership/grants. CREATEDB alone does not grant permission to drop another role's database.

### ZIP validation

Record the authorized ZIP's size, hash, CRC result, entry counts, and available extraction/database disk space. The path below is the December 21 nn12dev example; use the currently authorized archive for a future restore.

- ZIP readability and CRC validation are not proof of relational integrity or exact restoration; compare CSV and database counts afterward.

```bash
python3 - <<'PY'
import csv, hashlib, io, pathlib, sys, zipfile
csv.field_size_limit(sys.maxsize)
p=pathlib.Path('/home/nick/db_backup_202612181300285.zip')
with zipfile.ZipFile(p) as z:
    assert z.testzip() is None, 'ZIP CRC failure'
    for n in z.namelist():
        if n.endswith('.csv'):
            with io.TextIOWrapper(z.open(n), encoding='utf-8-sig', newline='') as f:
                print(n, sum(1 for _ in csv.DictReader(f)))
print('sha256', hashlib.file_digest(p.open('rb'), 'sha256').hexdigest())
PY
```

Use a CSV parser, not line counts: article/content fields can contain embedded newlines.

### Restore command and service boundary

Verified nn12dev procedure: run as `nick` from `db-manager/` after preflight and explicit restore authorization. The input ZIP and output log below retain the December 21 example paths; choose the authorized input and a fresh log for a future restore.

```bash
set -euo pipefail
cd /home/limited_user/applications/NewsNexus12/db-manager
[ "$(hostname)" = nws-nn12dev ]
[ "$(id -un)" = nick ]
node - <<'JS'
require('dotenv').config({quiet:true});
if(process.env.PG_DATABASE!=='newsnexus_prod' ||
   process.env.PG_HOST!=='localhost' ||
   process.env.PG_PORT!=='5432' ||
   process.env.PG_USER!=='newsnexus_boot' ||
   process.env.PG_APP_ROLE!=='newsnexus_app') process.exit(1);
JS
for unit in newsnexus12-api.service newsnexus12-worker-node.service \
  newsnexus12-portal.service newsnexus12-worker-python.service; do
  sudo -n /usr/bin/systemctl stop "$unit"
done
for unit in newsnexus12-api.service newsnexus12-worker-node.service \
  newsnexus12-portal.service newsnexus12-worker-python.service; do
  state=$(systemctl is-active "$unit" || true)
  printf '%s %s\n' "$unit" "$state"
  [ "$state" = inactive ]
done
node dist/index.js --zip_file /home/nick/db_backup_202612181300285.zip \
  > /home/nick/nn12dev-restore-20261221.log 2>&1
```

- Import extracts into a temporary directory, drops/recreates `public`, syncs models, reapplies `PG_APP_ROLE` table/sequence/default grants, imports recognized CSVs in model load order, resets sequences, and emits status.
- Import uses batches of 1,000 and may skip orphaned foreign-key rows; a zero exit code alone is insufficient to assert exact CSV parity.
- Empty recognized CSVs are not listed as imported tables by the tool. Non-CSV `manifest.json` is not an unmatched-model CSV.
- Verify row counts, skips, and grants before any authorized startup. Follow the current task's stopping point; restoring data does not itself authorize a backup crash test.
- `newsnexus12-db-manager.service` is a maintenance CLI unit, not a required long-running app; exclude it from routine runtime service control.

### Post-restore count verification

For a portable count check without the host-local verifier, run from `db-manager/`:

```bash
node - <<'JS'
require('dotenv').config({quiet:true});
const {Client}=require('pg');
(async()=>{
  const c=new Client({host:process.env.PG_HOST,port:process.env.PG_PORT,
    database:process.env.PG_DATABASE,user:process.env.PG_USER,
    password:process.env.PG_PASSWORD});
  await c.connect();
  await c.query('SET default_transaction_read_only=on');
  const tables=(await c.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows;
  for(const {tablename} of tables){
    const q='"'+tablename.replaceAll('"','""')+'"';
    console.log(tablename,(await c.query('SELECT count(*) AS n FROM public.'+q)).rows[0].n);
  }
  await c.end();
})().catch(e=>{console.error(e.message);process.exitCode=1});
JS
```

### TheServerManager inspection and service control

#### Local evidence and authoritative paths

TSM checkout: `/home/limited_user/applications/TheServerManager/`.

Read these existing files rather than guessing paths:

- `docs/The_Server_Manager_Overview.md` — ecosystem and API purpose.
- `docs/Agent_Server_Access.md` — exact sudo matching and service operations.
- `api/src/routes/machines.ts`, `api/src/routes/services.ts`, and `api/src/modules/authentication.ts` — current endpoint and bearer-token behavior.
- `/home/nick/nick-systemctl.csv` — per-action service permissions; `sudo -n -l` corroborated installed NOPASSWD rules.

Older remembered names `docs/TheServerManagerOverview.md` and `docs/SERVER_INTERACTIONS.md` do not exist in this checkout. Use the current filenames above.

```bash
systemctl show tsm-api.service -p User -p WorkingDirectory -p ActiveState
ss -ltn '( sport = :8000 )'
sudo -n -l
```

Check the API user, working directory, listener, machine identity, registered filenames, and current states before control. Part 2 records the December 21 nn12dev observations.

#### Authenticated local inspection

The established local operator method signs a short-lived bearer token using TSM's existing secret. Keep the token only in memory and never print it. `quiet:true` prevents dotenv banners from corrupting captured stdout.

```bash
cd /home/limited_user/applications/TheServerManager/api
TOKEN=$(node - <<'JS'
require('dotenv').config({quiet:true});
process.stdout.write(require('jsonwebtoken').sign(
  {id:'000000000000000000000000'},process.env.JWT_SECRET,{expiresIn:'5m'}));
JS
)
curl --fail-with-body -sS -H "Authorization: Bearer $TOKEN" \
  http://127.0.0.1:8000/machines/name
curl --fail-with-body -sS -H "Authorization: Bearer $TOKEN" \
  http://127.0.0.1:8000/services
unset TOKEN
```

The token is not an administrator login; this method depends on the inspected local service-route authentication contract. Do not assume the same behavior on another deployment. Part 2 records the exercised inspection path.

#### Starting or stopping apps when authorized

Direct commands are available to `nick` for each of the four runtime units:

```bash
sudo -n /usr/bin/systemctl stop newsnexus12-api.service
sudo -n /usr/bin/systemctl start newsnexus12-api.service
systemctl is-active newsnexus12-api.service
```

- Stop order: API, worker-node, portal, worker-python.
- Start order when authorized: worker-python, worker-node, API, portal.
- NewsNexus units have start/stop/status/enable/disable rules, but no restart rule. Refresh with stop then start only when requested.
- Generic `sudo -n true` may fail despite approved service commands working. Test the exact allowed command, not generic sudo availability.
- Do not alter sudoers or service registration just to bypass a failure. The documented permission-update helper is `/home/nick/update-nick-systemctl.sh`; its use requires separate scope and authorization.

TSM also exposes the following established control route, source-verified on nn12dev; production control-route execution remains unverified:

```bash
# With the short-lived TOKEN above, and only after verifying machine identity:
curl --fail-with-body -sS -X POST -H "Authorization: Bearer $TOKEN" \
  http://127.0.0.1:8000/services/control/newsnexus12-api.service/stop
# Use /start instead of /stop when startup is authorized.
```

- TSM requires the exact service filename in the local machine's `servicesArray` and the matching per-action sudo rule.
- Verify registered filenames with GET `/services`; the verified nn12dev portal unit is `newsnexus12-portal.service`, not `newsnexus12-web.service`.
- GET `/services/logs/:name` uses the registered service name and reads its configured log; source/docs verified, not called here. Avoid publishing raw logs or environments.
- Local TSM controls this host. For another machine, first verify its registered network API URL, identity, services, and permissions. Production authenticated endpoint and control behavior remain unverified; Part 3 records host-level read-only checks.

## Part 2 — December 21, 2026 nn12dev execution record

### Completed task authorization and boundary

- Nick authorized replacing disposable nn12dev data without a new backup or further confirmation for this restore only.
- “Stop before the backup crash test” was the boundary of the completed restore task, not a permanent restriction. No backup creation or crash reproduction occurred; any future crash test requires its own authorization and scope.
- The restore initially left runtime apps stopped. In a separately authorized follow-up, all four apps were started and returned HTTP 200 locally; db-manager was left stopped. This historical note is not a fresh health check.

### Repository checkpoint

- Baseline worktree was clean. Main was fast-forwarded, including the operator-requested second pull, to `688c923fa1bcb9505430111653422d00a9768341` before restoration and guide creation.
- No package installation, application code changes, builds, Jest, or scratch-database tests were required.
- The fixed filename and direct-to-main publication are operator instructions overriding the default filename/branch conventions.

### Identities and permissions observed on nn12dev

| Layer | Observed value | Meaning |
|---|---|---|
| Host | `nws-nn12dev` | Confirmed with `hostname` and TSM `/machines/name` |
| Linux operator | `nick`, uid 1000 | Actual restore execution identity |
| Supplemental group | `limited_user` | Allows access to shared app files and logs |
| PostgreSQL endpoint | `localhost:5432/newsnexus_prod`, server address `127.0.0.1` | Local dev target |
| Restore role | `newsnexus_boot` | Configured in `db-manager/.env`; not a superuser; has CREATEDB |
| Database owner | `postgres` | Ownership is not changed by schema restore |
| Public schema owner | `newsnexus_boot` | Can drop/recreate its schema; database CREATE privilege verified |
| Runtime role | `newsnexus_app` | API and both workers use this role and the same endpoint/database |
| Runtime Linux user | `limited_user` | All four NewsNexus runtime units |
| TSM Linux user | `nick` | Active `tsm-api.service` |

- `db-manager/.env`: `nick:limited_user`, mode `660`.
- Existing `db-manager/dist/index.js`: `nick:limited_user`, mode `660`, read by Node.
- `/home/limited_user/logs`: `limited_user:limited_user`, mode `2770`.
- `NewsNexus12DbManager.log`: `limited_user:limited_user`, mode `660`; write access verified as `nick`.
- ZIP: `nick:nick`, mode `664`; `/home/nick` is mode `750`. Readability of a file does not imply another Linux user can traverse its parent directory.

### ZIP validation observed on nn12dev

- Input: `/home/nick/db_backup_202612181300285.zip`.
- Size: `282611898` bytes; uncompressed entries: `920419444` bytes.
- SHA-256: `5c909de3dd32dd6684bc85a903702340af3b487ba9d29c8ed6732240075ac5fc`.
- Python `ZipFile.testzip()` returned `None`: all entry CRCs passed.
- Archive has 27 CSV files and `manifest.json`, 28 entries total.
- Disk check showed 120 GiB available before extraction/import.

### Restore results verified on nn12dev — December 21, 2026

- Actual CLI: first attempt as Linux `nick`, PostgreSQL `newsnexus_boot`; exit code `0`. No fallback to `limited_user`, passwordless user switch, log override, or permission change was needed.
- Import started at 20:03:55 UTC; schema grants were reapplied at 20:04:05; import summary at 20:10:24; status summary at 20:10:25.
- Tool reported `Imported 1833100 records across 27 tables`.
- Independent read-only PostgreSQL counts completed at 20:10:35 UTC. All 27 CSV counts matched their physical tables; total `1,833,100` rows across 32 public tables.
- Skipped CSV files: none. Orphan-row skips: none reported. `manifest.json` is non-CSV metadata and is not imported as a table.
- Runtime grants verified: schema USAGE, all four DML privileges on each of 32 tables, and USAGE/SELECT/UPDATE on each of 32 sequences. No missing table privileges. Bootstrap-owned default table/sequence grants also include `newsnexus_app`.
- At restore completion, all four runtime apps were inactive; db-manager was inactive and was not controlled. No backup or backup crash test was performed.
- Importer emitted its existing normalization warnings for dates, booleans, integers, floats, nullable strings, and JSON. Row-count parity is not byte-for-byte data fidelity; normalized fields can differ from CSV text.
- No dev restore blockers remained at completion. See Part 3 for the separately scoped production read-only verification.

#### Imported CSVs and verified row counts

| CSV | PostgreSQL table | CSV rows | Database rows |
|---|---|---:|---:|
| `AiApproverArticlePredictionV02.csv` | `AiApproverArticlePredictionsV02` | 64,722 | 64,722 |
| `AiApproverPromptVersionV02.csv` | `AiApproverPromptVersionsV02` | 1 | 1 |
| `AiApproverRunV02.csv` | `AiApproverRunsV02` | 43 | 43 |
| `Article.csv` | `Articles` | 294,983 | 294,983 |
| `ArticleApproved.csv` | `ArticleApproveds` | 12,967 | 12,967 |
| `ArticleContents02.csv` | `ArticleContents02` | 136,057 | 136,057 |
| `ArticleEntityWhoCategorizedArticleContract.csv` | `ArticleEntityWhoCategorizedArticleContracts` | 455,422 | 455,422 |
| `ArticleEntityWhoCategorizedArticleContracts02.csv` | `ArticleEntityWhoCategorizedArticleContracts02` | 525 | 525 |
| `ArticleIsRelevant.csv` | `ArticleIsRelevants` | 205,008 | 205,008 |
| `ArticleReportContract.csv` | `ArticleReportContracts` | 13,013 | 13,013 |
| `ArticleReviewed.csv` | `ArticleRevieweds` | 151 | 151 |
| `ArticleStateContract.csv` | `ArticleStateContracts` | 13,610 | 13,610 |
| `ArticleStateContract02.csv` | `ArticleStateContracts02` | 186,385 | 186,385 |
| `ArticlesApproved02.csv` | `ArticlesApproved02` | 105 | 105 |
| `ArtificialIntelligence.csv` | `ArtificialIntelligences` | 7 | 7 |
| `EntityWhoCategorizedArticle.csv` | `EntityWhoCategorizedArticles` | 7 | 7 |
| `EntityWhoFoundArticle.csv` | `EntityWhoFoundArticles` | 15 | 15 |
| `Keyword.csv` | `Keywords` | 705 | 705 |
| `NewsApiRequest.csv` | `NewsApiRequests` | 192,573 | 192,573 |
| `NewsApiRequestWebsiteDomainContract.csv` | `NewsApiRequestWebsiteDomainContracts` | 255,594 | 255,594 |
| `NewsArticleAggregatorSource.csv` | `NewsArticleAggregatorSources` | 9 | 9 |
| `Prompt.csv` | `Prompts` | 2 | 2 |
| `Report.csv` | `Reports` | 98 | 98 |
| `State.csv` | `States` | 65 | 65 |
| `User.csv` | `Users` | 6 | 6 |
| `WebsiteDomain.csv` | `WebsiteDomains` | 1,015 | 1,015 |
| `WeeklyArticleFlowRun02.csv` | `WeeklyArticleFlowRuns02` | 12 | 12 |

At verification, rebuilt tables absent from the ZIP were empty: `ArticleDuplicateAnalyses`, `ArticleEmbeddings`, `ArticleKeywordContracts`, `NewsArticleAggregatorSourceStateContracts`, `NewsRssRequests`.

CLI status also reported 204,992 articles marked not relevant, 12,963 articles approved, 200,831 older than June 24, 2026, and 4,255 old articles eligible for deletion. These status metrics are not raw relation row counts; no deletion flags were passed.

#### Verification commands and retained evidence

Actual local evidence, outside Git:

- `/home/nick/nn12dev-restore-20261221.log` — captured CLI output.
- `/home/nick/nn12dev-restore-20261221-zip-counts.json` — CSV-parser counts.
- `/home/nick/nn12dev-restore-20261221-model-map.json` — installed model-to-table mapping.
- `/home/nick/nn12dev-restore-20261221-verify.cjs` — exercised read-only catalog/count/grant verifier.
- `/home/nick/nn12dev-restore-20261221-db-counts.json` — independent PostgreSQL verification results.

The verifier loads credentials from `db-manager/.env`, sets `default_transaction_read_only=on`, counts every public table, and checks runtime-role privileges. It writes only its local evidence JSON, not database data.

```bash
node /home/nick/nn12dev-restore-20261221-verify.cjs
systemctl show newsnexus12-api.service newsnexus12-worker-node.service \
  newsnexus12-portal.service newsnexus12-worker-python.service \
  newsnexus12-db-manager.service -p Id -p ActiveState
```

### TSM and service-control evidence on nn12dev

Observed: active TSM API, Linux user `nick`, working directory `TheServerManager/api`, listening on port 8000. Authenticated GET `/machines/name` returned HTTP 200 and `machineName=nws-nn12dev`. GET `/services` returned HTTP 200 with registered service filenames and inactive NewsNexus12 runtime states after the stops.

- The equivalent in-memory Node token/fetch inspection path was exercised successfully without publishing JWTs or secrets.
- The restore stopped all four previously active runtime apps through direct, command-specific passwordless sudo. The TSM control route was source-verified, not exercised for service changes.
- Direct starts were subsequently exercised in the separately authorized website-check follow-up, in worker-python, worker-node, API, then portal order.
- Production read-only findings are recorded in Part 3; production restore/control execution remains unverified.

## Part 3 — Production read-only verification — December 21, 2026

### Authorization, time, and repository safety

- Host: `nws-nn12prod`; evidence collected from `2026-12-21T20:34:08Z` through the final service snapshot at `2026-12-21T20:35:34Z`. These are point-in-time observations, not continuing health guarantees.
- Nick authorized read-only production checks and publication of this guide only, directly to `main`. No application code/configuration changes, database modifications, backups, restores, builds, package installs, or service interruptions were authorized or performed.
- Before pulling, `main` was clean at `688c923fa1bcb9505430111653422d00a9768341`. Fetch showed three incoming commits and no local divergence.
- `git diff --name-status HEAD origin/main` showed only Markdown under `docs/`: this guide and eight archived voice-chat documents. The documentation-only gate passed before `git pull --ff-only origin main` advanced to `e9b676aaf6f732b517c71de2c5119e999fba3729`.
- Read `AGENTS.md`, all of `docs/_CANONICAL_RULES.md`, this guide, db-manager README, and relevant source/compiled excerpts. No application entrypoint, ORM initialization, restore CLI, or scratch-database validator was executed.

### Host, Linux identity, and file access

- `hostname`: `nws-nn12prod`. `id`: `nick`, uid/gid `1000`, supplemental group `limited_user` (gid `988`), among other groups. No Linux-user switch was attempted.
- `namei -l` verified traversal to `db-manager/dist/index.js`: shared application directories are group-accessible, mode `2770`. Actual file reads and `fs.accessSync` succeeded as `nick`.
- `db-manager/.env`, `dist/index.js`, `dist/modules/zipImport.js`, and `dist/config/logger.js`: `nick:limited_user`, mode `660`, readable. Credentials were loaded locally; only selected nonsecret connection fields were printed.
- Configured log directory `/home/limited_user/logs`: `limited_user:limited_user`, mode `2770`; read/write/traverse permission checks passed.
- Configured log `/home/limited_user/logs/NewsNexus12DbManager.log`: `limited_user:limited_user`, mode `660`; read/write permission checks passed. No test write or logger initialization was performed.
- `/tmp`: `root:root`, mode `1777`; permission checks passed. `df -h` reported approximately `133G` available on the shared root filesystem. This is not an extraction-capacity calculation for a selected archive.
- Dev's example `/home/nick/db_backup_202612181300285.zip` does not exist here. No production restore input was selected, opened, validated, or created; archive CRC, contents, readability, size, and restore parity remain unverified.

### PostgreSQL connection, PG_PORT, and PG_APP_ROLE

Credentials came from existing package `.env` files using `dotenv.parse`, not application startup. A standalone `pg.Client` connected with startup options `default_transaction_read_only=on`, `statement_timeout=5000`, and `lock_timeout=1000`; each connection used `BEGIN READ ONLY` and `ROLLBACK`.

- All four connections succeeded: db-manager as `newsnexus_boot`; API, worker-node, and worker-python each as `newsnexus_app`. `current_user` and `session_user` matched the configured role on each connection.
- Each file specifies `PG_HOST=localhost`, `PG_PORT=5432`, and `PG_DATABASE=newsnexus_prod`. Server observations independently returned address `127.0.0.1`, port `5432`, and database `newsnexus_prod`.
- `db-manager/.env` explicitly specifies `PG_APP_ROLE=newsnexus_app`. The three checked runtime environment files specify `PG_USER=newsnexus_app` and do not contain `PG_APP_ROLE`.
- Server version: PostgreSQL `16.16 (Ubuntu 16.16-0ubuntu0.24.04.1)`. `transaction_read_only` returned `on` for every verification transaction.
- Successful authentication verifies these current credentials from Linux `nick`; it does not inspect `pg_hba.conf`, establish its exact matching rule, or prove the environment currently loaded by already-running services.
- The production and dev host/port/database field spellings are identical but identify separate hosts. Keep the explicit hostname guard; Part 1's restore commands remain dev-only.

### Schema ownership and effective grants

Catalog queries used `pg_database`, `pg_namespace`, `pg_roles`, `pg_class`, and `pg_default_acl`, with `has_database_privilege`, `has_schema_privilege`, `has_table_privilege`, and `has_sequence_privilege`. No application table contents or exact row counts were queried.

- Database owner: `postgres`. `newsnexus_boot` has effective database CONNECT and CREATE privileges.
- `public` owner: `newsnexus_boot`; effective USAGE/CREATE are true for that role. Schema ACL: bootstrap role has USAGE/CREATE; app role has USAGE only.
- `newsnexus_boot`: login enabled, not superuser, CREATEDB true, CREATEROLE false. `newsnexus_app`: login enabled, not superuser, CREATEDB/CREATEROLE false.
- All `32` public ordinary tables and `32` public sequences are owned by `newsnexus_boot`.
- `newsnexus_app`: effective schema USAGE true, CREATE false. All 32 tables have SELECT/INSERT/UPDATE/DELETE; all 32 sequences have USAGE/SELECT/UPDATE. Missing privilege counts: zero for both categories.
- Existing `public` default privileges for objects created by `newsnexus_boot` grant app-role table SELECT/INSERT/UPDATE/DELETE and sequence USAGE/SELECT/UPDATE. These defaults are creator-specific, not guarantees for objects created by other roles.
- These findings match the dev ownership/grant pattern in Part 2. Ownership and grants are prerequisites, not proof that a production schema replacement will succeed; no DDL, DML, sequence reset, or privilege change was attempted.

### Restore tooling: inspected, never invoked

- Node `v24.22.3`; Python `3.11.15`. `psql` and `pg_restore` are installed, both version `16.16`. `unzip` was not found on the current PATH; no package was installed.
- Dependency resolution from db-manager succeeded for `dotenv`, `pg`, `adm-zip`, `csv-parser`, `sequelize`, and `@newsnexus/db-models`. Models resolve to existing `db-models/dist/index.js`; resolution does not execute the models or prove import compatibility.
- Existing `db-manager/dist/index.js`, importer, and logger artifacts are dated November 15, 2026. Artifact timestamps are not an exact build identity or proof of source/dist equivalence.
- Compiled `db-models/dist/models/_connection.js:34–40` reads `PG_HOST`, `PG_PORT` (default 5432), `PG_DATABASE`, `PG_USER`, and schema settings. It was read, not imported.
- Compiled `db-manager/dist/modules/zipImport.js:462–479` contains public-schema drop/recreation, model sync, and conditional `PG_APP_ROLE` table/sequence/default grants. Presence verifies the implementation exists, not its execution or restore correctness.
- Important production mismatch: `newsnexus12-db-manager.service` has working directory `db-manager` and `ExecStart=/usr/bin/node index.js`, but that root `index.js` is absent. The readable CLI artifact is `dist/index.js`. Do not start this unit as a restore path; reconcile it only under separate authorization.
- No CLI invocation, including no-flag status or `--dry_run`, was used. The entrypoint imports the logger/models and can initialize schema; a scratch restore also writes a database. Neither is an acceptable read-only permission check.

### Service-control permissions without exercising controls

- `sudo -n -l` succeeded. Its installed rules explicitly list NOPASSWD `/usr/bin/systemctl` start/stop/status/enable/disable for each of `newsnexus12-api.service`, `newsnexus12-worker-node.service`, `newsnexus12-portal.service`, `newsnexus12-worker-python.service`, and `newsnexus12-db-manager.service`.
- No command-specific NOPASSWD restart rule is listed for those five units. A separate `(ALL : ALL) ALL` entry exists; it is not evidence of passwordless arbitrary commands. TSM has a separate explicit restart rule.
- Read-only inspection of `/home/nick/nick-systemctl.csv` corroborated the five-unit action inventory. No sudoers/helper changes were made. Listing permissions is not an executed-control test or a promise of future success.
- `systemctl show` observed all four runtime units active as Linux `limited_user`, and db-manager inactive as `limited_user`. Runtime MainPIDs: API `895782`, worker-node `255236`, portal `255028`, worker-python `1873126` at the final evidence snapshot.
- `tsm-api.service` was active as `nick`, working directory `/home/limited_user/applications/TheServerManager/api`, `NoNewPrivileges=no`; `ss -ltn` observed port `8000` listening. Listener and unit state do not establish authenticated API health.
- No start, stop, restart, reload, enable, disable, daemon-reload, or service-control HTTP call was issued. Units were inspected only; no runtime health or end-to-end service-control test was performed.

### Differences from dev and remaining limits

- Host identity differs; the verified Linux operator, database endpoint spelling, bootstrap/app-role split, ownership, and current grants match dev's recorded pattern. This establishes database ownership/grant parity, not complete filesystem or service-user access parity, data parity, or restore certification. Effective file access checks in this section apply only to Linux `nick`.
- Production TSM docs exist at `docs/TheServerManagerOverview.md` and `docs/SERVER_INTERACTIONS.md`. Dev's `docs/The_Server_Manager_Overview.md` and `docs/Agent_Server_Access.md` are absent here. The statement in Part 1 about missing older names applies only to dev.
- Read the production TSM overview and relevant server-interaction sections. No bearer token was minted and no TSM endpoint was called. Production machine registration, authenticated identity, service list, log routes, and control-route behavior remain unverified.
- Dev's example archive and host-local restore-verification artifacts are not portable prerequisites. No production archive validation, extraction, restore, counts/parity check, restore fidelity test, or backup crash test was performed.
- The inactive db-manager unit's missing entrypoint remains an unresolved production tooling issue. Application code/configuration and service definitions were deliberately left unchanged.
- Future production maintenance requires its own authorization, target/archive confirmation, fresh privilege checks, backup policy, service boundary, and post-restore validation. This section grants no permission to reuse dev's destructive commands on production.

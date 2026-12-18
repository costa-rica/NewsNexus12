---
created_at: 2026-12-01T02:39:27Z
updated_at: 2026-12-01T02:39:27Z
created_by: codex (gpt-6) nicksmacbookair
modified_by: codex (gpt-6) nicksmacbookair
---

# Deduper Embedding Performance Change Report

## Purpose and evidence

- Reference for another agent investigating the deduper speed improvements implemented on October 6, 2026.
- Written November 30, 2026, Los Angeles time: 55 days after implementation.
- Describes the previous implementation, the current checked-out source, and the decisions that reduce work.
- Evidence includes archived planning documents, implementation commits, current source, and the model publisher's Hugging Face model card.
- This is a source review. It does not verify the deployed production version, environment overrides, or current hardware.

## Main finding

1. We moved expensive embedding generation out of the article-pair comparison loop.
2. We persist one embedding per article and model in PostgreSQL, reusing it across deduper runs.
3. We encode missing or changed article texts in batches, defaulting to 64 articles.
4. We write comparison scores through one bulk SQL statement per page, defaulting to 5,000 scores.
5. Pair similarity calculations still happen individually using saved vectors. The proposed all-pairs matrix multiplication was not implemented in the inspected processor.

## What the process was before

1. Load all analysis records needing an embedding score into memory.
2. For every new/approved article pair, query article content twice: once for each article.
3. Look for each article's embedding in the processor's in-memory dictionary.
4. On a cache miss, preprocess that article's text and call `model.encode([processed_text], ...)` for that single article.
5. Compute a normalized-vector dot product for the pair and clamp its score to the range 0–1.
6. Collect score updates in groups, defaulting to 100, and pass them to `executemany`. This still executes a separate `UPDATE` for each score.

### Why this was expensive

- The embedding dictionary belonged to a processor instance. It did not persist embeddings across jobs.
- At the default 10,000-entry limit, inserting another entry cleared the entire dictionary. With more than 10,000 approved articles, previously encoded articles could be encoded again during the same run.
- Even cache hits did not remove the two article-content queries per comparison.
- Single-article encoding repeatedly invoked the neural model with tiny inputs.
- Grouping database updates through `executemany` did not turn them into one set-based update.

The archived problem statement describes roughly 150 new articles against more than 10,000 approved articles: about 1.5 million comparisons, approximately eight comparisons per second, and approximately 60 hours per run. These were historical approximate figures, not a benchmark reproduced for this report.

## What the process is now

### 1. Synchronize stored article embeddings

1. The standard queued deduper uses `run_analyze_fast`: load → states → URL check → embedding sync → embedding scoring.
2. Sync reads the newest approved row per article, selected by descending approved-row ID, and uses its `textForPdfReport`.
3. Preprocessing strips HTML tags, collapses whitespace, and retains at most 1,000 characters. SHA-256 hashes this preprocessed text.
4. Incremental mode compares those hashes with stored hashes for the configured model. Only missing or changed texts are encoded.
5. Texts are encoded in batches of up to 64 by default. Normalized float32 vectors and their hashes are saved in `ArticleEmbeddings`.
6. Sync deletes embeddings for the current model when an article no longer has selected non-null approved text.

### 2. Load reusable vectors before comparing pairs

1. The scoring processor gathers the distinct article IDs used in the analysis table.
2. It calls `ensure_embeddings` once for that set, outside the pair loop.
3. That method checks current text hashes and reads saved vectors. It encodes and saves any missing or changed texts, including changes made after sync.
4. The resulting dictionary maps article IDs to vectors. Comparisons use that dictionary instead of querying text and running the encoder for each pair.

### 3. Score and save one page at a time

1. Read eligible analysis records in ascending ID order, defaulting to 5,000 rows per page.
2. Compute each pair's dot product from the two stored normalized vectors, then clamp to 0–1.
3. Write all scores in that page with one `UPDATE ... FROM (VALUES ...)` statement.
4. Advance past the last ID before reading another page. Legitimate zero scores are not repeatedly selected within the same pass.
5. Check cancellation between pages; embedding generation also checks cancellation between encoding batches.

### Storage and edge cases

- `ArticleEmbeddings` has a unique key on `(articleId, modelName)` and stores vector dimension, text hash, vector bytes, and timestamps.
- Vectors are serialized as little-endian float32 bytes in PostgreSQL `bytea`.
- Null or absent selected text produces no stored vector. Empty, non-null text produces a zero vector.
- For pair scoring, both articles without text give 1.0; one without text gives 0.0. Otherwise, the vector dot product is used.
- The full `run_analyze` pipeline also includes content hashing before embedding sync. The queued fast pipeline omits that step.

## Which decisions make it faster

| Decision | Before | Now | Benefit |
| --- | --- | --- | --- |
| Persist article vectors | Temporary processor dictionary | PostgreSQL rows reused across runs | Avoid repeated model inference for unchanged articles |
| Encode by article, outside pair loop | Cache misses trigger encoding during comparisons | Sync and ensure encode only missing or changed articles | Encoding work follows changed articles rather than repeated pair appearances |
| Batch model inference | One article per encode call | Up to 64 article texts per batch by default | More efficient use of model computation |
| Remove per-pair text queries | Two content reads per pair | Shared text/vector reads before scoring | Removes repeated database work from the pair loop |
| Bulk score updates | Individual updates through executemany | One set-based update per page | Reduces statement overhead |
| Increase score page size | Default 100 updates per group | Default 5,000 scores per page | Fewer update groups |
| Page analysis records | All eligible records loaded together | One page of records and updates at a time | Bounds record/update memory; vectors still remain in memory |
| Reuse the loaded model | Model held on a processor instance | Lazy process-wide cache keyed by model name | Avoid repeated model loading across jobs in the same process |

### Example of the work reduction

- With 10,000 existing articles and 150 new articles, there are approximately 1.5 million pair scores.
- If all existing vectors are current and all 150 new articles have eligible text, only those 150 texts need new embeddings.
- At batch size 64, that is three encoding batches, rather than repeated single-article encode calls inside the pair loop.
- All 1.5 million pair similarities still need scoring. If all need updates, 5,000-row pages require approximately 300 bulk score statements, rather than 1.5 million individual score updates.
- This is an illustration of work counts, not a measured runtime prediction.

## Model and local execution

1. The default model is `sentence-transformers/all-MiniLM-L6-v2`, published on Hugging Face by Sentence Transformers.
2. It is a MiniLM-based sentence/short-paragraph embedding encoder. It converts text into a 384-number semantic vector used to compare meaning. Model type and intended use are documented in the [publisher's model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2).
3. The worker loads it through the Python `SentenceTransformer` class and calls `model.encode` locally inside the worker process. The inspected embedding code does not send article text to a hosted embedding inference API.
4. Loading by model name can require downloading model assets from Hugging Face when they are not already cached. Local inference does not mean the initial model load is guaranteed to work offline.
5. The code does not explicitly select CPU or GPU. Device selection is left to the library and available hardware; this review did not inspect production hardware.
6. The worker sets `max_seq_length = 256` tokens. Its separate 1,000-character preprocessing limit also applies. It therefore embeds a truncated representation of long articles.
7. The old implementation used the same default model, text preprocessing limit, and token limit. The performance change came from reuse, batching, and database access changes.

## Configuration and operations

| Setting or operation | Default or behavior |
| --- | --- |
| `ARTICLE_EMBEDDINGS_MODEL_NAME` | `sentence-transformers/all-MiniLM-L6-v2` |
| `ARTICLE_EMBEDDINGS_BATCH_SIZE` | 64 article texts per encoding batch |
| `DEDUPER_BATCH_SIZE_EMBEDDING` | 5,000 comparison records per scoring page/bulk update |
| `DEDUPER_CACHE_MAX_ENTRIES` | Still exists for other deduper code; no longer controls this embedding processor |
| `POST /article-embeddings/jobs` | Standalone synchronization; mode is `incremental` or `rebuild` |
| Deduper POST job body: `rebuildEmbeddings: true` | Recompute eligible vectors instead of encoding only missing/changed texts |

- The two batch-size settings control different work: neural encoding versus comparison score paging/writes.
- Environment variables can override these defaults. This report did not read private environment files.
- A rebuild overwrites embeddings for current eligible text; ordinary incremental runs preserve unchanged embeddings.
- `ArticleEmbeddings` is excluded from database backups and can be regenerated after import. A first fill or rebuild has more encoding work than a routine incremental run.
- Vector upserts currently use `executemany` within each encoding batch. The single-statement bulk SQL improvement described above specifically applies to comparison score updates.

## What was proposed but not implemented here

1. The archived ideas proposed stacking vectors into matrices and scoring all pairs with one matrix multiplication. The current processor instead calls `numpy.dot` for each pair within a page.
2. Date windows, state-based candidate reduction, and broader candidate filtering were separate suggestions. The embedding plan explicitly excluded likely-candidate selection.
3. Removing per-pair work in the states, URL check, and content-hash processors was excluded from this change and identified as follow-up work.
4. This change reduces the cost of processing comparisons; it does not itself reduce the number of candidate pairs.

## Implementation dates and performance evidence

- October 6, 2026: planning committed as `7c85b5c`.
- October 6, 2026: model/storage and backup work committed as `3f39bc7` and `5e04b51`.
- October 6, 2026: embedding module committed as `714c813`; paging and bulk score writes as `8ad581c`; pipeline integration as `61338ed`.
- October 6, 2026: routes and documentation committed as `1466661` and `5b6c3b4`.
- October 16, 2026: planning documents archived in commit `b89d99d`.
- The archived TODO marks implementation phases 1–7 complete. Phase 8, operator deployment and verification, remains unchecked in that document.
- The plan estimated a 5–15-minute CPU backfill. This is a planning estimate, not a verified result.
- The inspected sources do not establish a measured post-change total runtime or speedup factor. A claim about actual production improvement requires run logs or a recorded benchmark.

## Reference material for the next agent

### Archived decisions

1. [Original workload description](archive/202610/20261006_deduper_window.md).
2. [Initial speed ideas](archive/202610/20261006_deduper_claude_ideas.md), especially idea 2; distinguish suggestions from shipped behavior.
3. [Final embedding plan v06](archive/202610/20261006_article_embeddings_plan_v06.md).
4. [Implementation TODO v02](archive/202610/20261006_article_embeddings_todo_v02.md).

### Current implementation

1. [Embedding configuration](../worker-python/src/modules/article_embeddings/config.py), [encoder](../worker-python/src/modules/article_embeddings/encoder.py), and [text preprocessing](../worker-python/src/modules/article_embeddings/text.py).
2. [Embedding service](../worker-python/src/modules/article_embeddings/service.py): `sync`, `ensure_embeddings`, and `_encode_items`.
3. [Embedding repository](../worker-python/src/modules/article_embeddings/repository.py): text selection, stored vectors, and upserts.
4. [Scoring processor](../worker-python/src/modules/deduper/processors/embedding.py): page loop and `_score`.
5. [Deduper repository](../worker-python/src/modules/deduper/repository.py): `get_analysis_records_for_embedding_update_page` and `update_analysis_embedding_batch`.
6. [Pipeline coordinator](../worker-python/src/modules/deduper/orchestrator.py), [job manager](../worker-python/src/services/job_manager.py), and [database model](../db-models/src/models/ArticleEmbedding.ts).
7. Historical processor: `git show 714c813^:worker-python/src/modules/deduper/processors/embedding.py`.
8. Historical score writes: `git show 8ad581c^:worker-python/src/modules/deduper/repository.py`.

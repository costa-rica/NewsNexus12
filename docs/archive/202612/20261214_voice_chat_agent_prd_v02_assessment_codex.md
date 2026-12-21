---
created_at: 2026-12-14T18:02:41Z
updated_at: 2026-12-14T18:02:41Z
created_by: codex (gpt-6) nicksmacbookair
modified_by: codex (gpt-6) nicksmacbookair
---

# VoiceChatAgent PRD v02 Assessment

## 1. Verdict

- Reviewed `docs/20261214_voice_chat_agent_prd_v02.md` under `docs/PLAN_AND_VET.md`.
- An assessment is necessary: two concerns meet the workflow's criteria for risks to existing functionality or an approach that will not achieve the intended result.
- Recommend revising these requirements before implementation planning. The documentation folder and existing flat_export utility are otherwise a feasible foundation.

## 2. Findings

### 1. Keep production checkout unchanged

- Priority: high.
- PRD references: 6.9, lines 174–177; 6.11, lines 186–187; phase 3, line 260.
- Workflow criterion: risk to existing functionality.

The PRD directs Hermes to check out the active development branch on nn12prod, then return to `main`. After the initial merge, that branch can contain application changes because VoiceChatAgent follows whichever development branch is active. A Markdown-only task does not make the whole branch Markdown-only.

Evidence from the repository:

1. `ops/systemd/newsnexus-weekly-flow-02.service` uses `/home/limited_user/applications/NewsNexus12` as its working directory and starts npm from that checkout.
2. Root `package.json` defines the npm workspaces. Changing tracked manifests or launcher files can affect a subsequent scheduled start without rebuilding.
3. `worker-python/README.md` starts Uvicorn from `src.main:app`; Python runtime source is also tracked in the repository.

Switching a checkout used by services can expose development files while services or timers are running. Returning to `main` afterward does not prevent that interval. The actual production unit configuration was not inspected, so this is a supported risk, not a claim that an outage is certain.

Recommended correction:

1. Read and commit VoiceChatAgent files from a separate clone or worktree on nn12prod. Keep the service checkout on its deployed revision throughout.
2. Inspect runtime state and record the branch and commit from the service checkout, separately from the documentation checkout.
3. Preserve the nn12dev-first routing and production-only snapshot scope already chosen by the operator.

### 2. Document age cannot establish truth

- Priority: medium.
- PRD references: 6.4, line 120; 6.5, lines 130–137.
- Workflow criterion: approach will not reliably achieve the intended goal.

Section 6.5 lets PRDs and plans enter reference_docs, then tells the voice agent that the newer document wins a disagreement with nn12_context. A newer plan can describe an unimplemented change. An incident report can describe an older deployed revision despite having a recent publication date.

For example, a newly written PRD proposing a different queue system would outrank context verified against the current code. Adding an open question afterward would still leave the voice agent explaining the proposed system as current behavior. This conflicts with 6.4's code-authority rule and the goal of accurate technical conversations.

Recommended correction:

1. Treat reference documents according to their purpose: proposed work, historical observations, or verified current facts.
2. Use code-verified context for repository behavior and host-specific snapshots for observed deployment state, with their commit and observation date.
3. When evidence conflicts or covers different revisions, describe that uncertainty and create an open question. Use recency only among comparable observations of the same subject and environment.

## 3. Review boundaries and next step

- Read the root instructions, canonical rules, workflow, both PRD versions, flat_export README and implementation, and the runtime files cited above.
- The export command matches the utility's interface. It includes root Markdown, recursively exports the named folders, and appends the file map to exported AGENTS.md. Omitting workflows from the folder arguments excludes that directory.
- No server connection, Claude Project test, export execution, or application change was performed.
- The planner should address the two findings in a new PRD version. Once resolved, this multi-step feature still needs implementation planning and a phased todo under plan-and-vet.

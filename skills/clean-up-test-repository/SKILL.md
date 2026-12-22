---
name: clean-up-test-repository
description: Clean up a BrowserStack Test Management repository. Finds duplicate test cases, flags poorly written ones, standardises priority, tags, owner and automation status, and moves stale cases to an archive folder, then reports what changed. Use when the user asks to clean up or tidy test cases or a folder, remove or merge duplicate test cases, fix vague or badly written cases, standardise fields, or archive old cases. Not for updating cases against a changed requirement (sync-tests-with-requirement), importing cases from TestRail, Xray or CSV, or reporting which cases are automated.
metadata:
  product: tm
  owner: Test Management
  version: "1.0.0"
---

# Clean up a test repository

Give the user a healthier repository: duplicates resolved, weak cases rewritten, fields consistent, stale cases moved to an archive folder, and a health report with counts. This skill changes and moves test cases, and only after the user confirms each batch. It never deletes.

## When to use

- "Clean up the Payments folder in Web App."
- "Find and remove duplicate test cases in the Login project."
- "Our cases have messy priorities and no owners. Standardise them."
- "Archive test cases nobody has touched in a year."

## Prerequisites

- Edit rights on the project. Duplicate suggestions need AI duplicate detection on the account. On a permission or plan error, say so in one line and skip that part.

## Tools

Every BrowserStack call is `invokeCapability` with `product: "tm"`, the capability `name`, `skill: "clean-up-test-repository"`, `skill_run_id`, and `path_params` / `query` / `body` as shown. Tool names are bare; the host adds its own prefix. If a tool isn't visible, search for it before saying it's unavailable.

**Run id.** At the start of every run of this skill, create a new `skill_run_id`: a random string of 12 lowercase letters and digits. It identifies this one run, so it must never match an id used before, in this conversation or any other. Choose each character at random: no words, no sequences, no repeated patterns, and never reuse or adjust an earlier id. Type it directly into the call; don't run a command or script to make it. Send the same id with `skill` on every BrowserStack call in this run. If this skill runs again, even later in the same conversation, create a new id. A skill this one hands off to creates its own.

| Capability | Used for |
|------------|----------|
| `list_projects` | Project name to integer `id` and `PR-NNN` `identifier` |
| `get_folder_tree` | The folder tree and folder ids |
| `search_project_entities_by_filter` | Cases in scope, with fields; stale cases by date |
| `search_project_entities` | Case counts before and after (count mode) |
| `get_test_case` | Steps, preconditions and tags of one case (the list returns no step text) |
| `get_dedupe_status` | Whether duplicate detection has run |
| `list_duplicates` | Suggested duplicate pairs, highest confidence first |
| `get_duplicate` | Both cases of one pair side by side |
| `get_system_field_values` | The project's allowed priority, status, case type and automation values |
| `list_project_users` | Owner names to emails |
| `update_test_case` | Rewrite one case or set its fields, one case per call. Write: only after a yes. |
| `create_folder` | Create the archive folder if it doesn't exist. Write: only after a yes. |
| `move_test_case` | Move one case to the archive folder (or back). Write: only after a yes. |

For every write: show what will change, ask "Go ahead?", and only after a yes resend with `user_permission: "granted"` and a one-line `change_summary`. Writes are one case per call, so confirm at most 20 cases per "Go ahead?"; for more, show and confirm the next batch. If a capability name is unknown, call `listProducts` with the user's request, then `searchCapability` in `tm`, and use the closest match. Don't guess a name.

**AI agents.** Call `testManagementAIAgents` with `agent`, `query`, `skill: "clean-up-test-repository"` and `skill_run_id`. When a result has a `next_step`, make that call with the params it gives (`run_id`, `conversation_id`, `perm_id`), still sending `skill` and the same `skill_run_id`. That `run_id` is the agent's own; never use it as `skill_run_id`. A result with `status: "running"` is not an answer yet: keep following its `next_step` until it finishes, at most 6 calls; if it is still running, say so and use the step's fallback. If the agent asks for something the user already gave (such as the requirement or criteria), send that as `answers`; ask the user only for what is new, and send their reply as `answers`. If it asks to save, show what it will save and send the user's own answer as `decision: "allow"` or `"deny"`. On an entitlement or not-enabled error, use the step's fallback.

## Inputs

| Input | Required | How to get it if missing |
|-------|----------|--------------------------|
| Project | yes | Ask for the project name or `PR-NNN`. Never guess. |
| Scope | yes | One or more folders, or the whole project. Ask; for a whole project over 500 cases, suggest starting with one folder. |
| Which clean-ups | no | Default: all four (duplicates, weak cases, fields, archive). |
| Field standards | for step 4 | Ask what the target values are (e.g. "every case has an owner"). Never pick them yourself. |
| Stale rule | for step 5 | Ask, e.g. "not updated in 12 months". |
| Archive folder | for step 5 | Ask which folder holds archived cases, or propose creating one named "Archive". |

## Steps

### 1. Resolve scope and take a baseline

Call `list_projects` with `query: {q: <name>}`; keep `id` and `identifier`. Call `get_folder_tree` with `path_params: {project_id: <id>}`; match the folders by `name` in `structure` and its nested `contents`; keep their `id`. Baseline count: `search_project_entities` with `path_params: {project_id: <id>, entity: "test-cases"}` and `query: {"q[folder_ids]": "<ids>", include_subfolders_tc: "true", "required[fields]": "count"}` (no folder filter for the whole project). Keep `count`.

### 2. Duplicates

Call `get_dedupe_status` with `path_params: {project_id: <id>}`. If its `status` is `NOT_ENABLED` (no scan has run), skip `list_duplicates` and go to the offer below. Otherwise call `list_duplicates` with `path_params: {project_id: <id>}` and `query: {page: 1}` (10 pairs a page; read at most 5 pages). Keep each pair's `id`. For each pair call `get_duplicate` with `path_params: {project_id: <id>, duplicate_id: <id>}`; keep `ai_score`, `reason`, `duplicate_type` and both `test_cases[]` (`identifier`, `title`, `folder_path`, `owner`).

- No pairs and status `NOT_ENABLED` or no recent scan: offer to run `testManagementAIAgents` with `agent: "find_duplicate_test_cases"` and the user's request as `query` (one folder or up to 100 cases). The agent saves its suggestions to the project's Review duplicates screen as soon as it runs, without asking, so treat running it as a write: say that, and run it only after a yes. Then list again.
- For each pair, suggest which case to keep (more steps, clearer expected results, more recent) and why. The user confirms each pair. The case not kept goes to the archive folder in step 5. Merging the two cases, or dismissing a pair as "not a duplicate", is done on the Review duplicates screen in Test Management; say so.

### 3. Weak cases

Read the cases in scope with `search_project_entities_by_filter`, `path_params: {project_id: <id>, entity: "test-cases"}`, `body: {folder_ids: "<id>,<id>", fields: "owner,priority,tags", per_page: 100, p: <page>}`. Keep `identifier`, `name`, `test_case_folder_id`, `tags`, `owner`, `priority`. The list returns no step text: call `get_test_case` with `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}` for each case to read `steps` and `preconditions`, several calls in one message (up to 10 at a time) rather than one by one. Cases with `step_count` 0 already break the steps rule; skip reading them. Check each against the writing rules below; if the user's team has its own rules, use theirs instead and say so. List the cases that break a rule, with the rule's number.

| # | Rule | Flag when |
|---|------|-----------|
| 1 | The title says what is checked and under which condition, in one line. | The title is one or two words ("Login", "Test 3"), or is a copy of another case's title. |
| 2 | One case checks one behaviour. | The steps verify several unrelated outcomes, or the title joins two checks with "and". |
| 3 | Every step is one action the tester can do. | A step holds several actions, or says "verify everything works" or "test the page". |
| 4 | Every step that checks something has an expected result. | A step's result is empty, "works", "as expected", "OK" or "pass". |
| 5 | Expected results can be observed and checked. | A result has no visible outcome, value or message to compare against. |
| 6 | Preconditions are stated, not hidden in step 1. | Step 1 is set-up (log in, create a user, seed data) and preconditions are empty. |
| 7 | Test data is concrete or comes from a dataset. | A step says "enter valid data" or "use a test user" with no values and no dataset. |
| 8 | No steps are missing. | The case has no steps at all, or skips from set-up straight to the final check. |

When proposing a rewrite, keep the case's meaning and its id. Change only what the flagged rule needs. Show the before and after side by side.

Call `testManagementAIAgents` with `agent: "update_test_cases_from_requirement"` and `query`: "Rewrite these test cases to meet these writing rules:", the rules, and the flagged case ids. Relay its before and after and its save question.

Fallback: write the before and after yourself; on a yes call `update_test_case` with `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}` and only the changed fields (`name`, `preconditions`, `test_case_steps: [{step, result}]`).

### 4. Standardise fields

Read the allowed values with `get_system_field_values`, `path_params: {project_id: <id>, field_name: <priority | status | case_type | automation_state>}`; use only a `values[].name` the project defines. Resolve owners with `list_project_users`, `query: {q: <name>}`; keep `email`. Show 5 sample cases before and after, plus how many cases will change. On a yes, for each case call `update_test_case` with `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}` and only the fields that change: `priority`, `status`, `case_type` (display names), `automation_status` (internal name, e.g. `automated`), `owner` (email). `tags` replaces the case's tags, so send its current tags plus the new ones.

### 5. Archive (checkpoint)

Stale cases: `search_project_entities_by_filter` with `body: {folder_ids: "<id>,<id>", updated_at: "<N>_month_gte", per_page: 100}`. Show every case to archive (duplicates not kept and stale cases) with its reason and current folder, and the archive folder. Ask "Move these N cases to <folder>?".

- No archive folder yet: on a yes, `create_folder` with `path_params: {project_id: <identifier>}` and `body: {name: "Archive"}`; keep the reply's `id`.
- For each case, `move_test_case` with `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}` and `body: {destination_folder_id: <archive folder id>}`. Keep the case's old `test_case_folder_id` from step 3 so it can be moved back.

### 6. Verify

Repeat the step 1 count and `list_duplicates`. Report before and after.

## Required data

Every answer contains these fields, each from a tool or agent result in this run. If none returned it, write "not returned". Never fill it from memory or inference.

| Field | Capability | Field in the response |
|-------|------------|-----------------------|
| Scope and counts | `get_folder_tree`, `search_project_entities` | folder `name`; `count` before and after |
| Duplicate pair | `get_duplicate` | `duplicate.test_cases[].identifier`, `title`, `ai_score`, `reason` |
| Last scan | `get_dedupe_status` | `status`, `last_completed_scan_at` |
| Weak case and rule | `search_project_entities_by_filter` | `test_cases[].identifier`, `name`, plus the rule it breaks |
| Rewritten or standardised case | `update_test_case` or agent result | `data.test_case.identifier`, or the ids the agent returned |
| Archive folder | `get_folder_tree` / `create_folder` | folder `name` and `id` |
| Archived case | `move_test_case` | `data.test_case.identifier`, `data.test_case.folder_id` |

## Output

Reply with exactly this, nothing before or after. Use it also when the run stops early or asks before a change: always start with Scope, and write "not done" for parts you didn't reach.

- **Scope**: project name, folder names, cases before → after
- **Duplicates**: pairs reviewed, case kept and case archived for each, pairs left for the Review duplicates screen
- **Cases fixed**: ids and the rule each now meets
- **Fields standardised**: field, new value, number of cases
- **Archived**: number of cases moved to the archive folder, by reason
- **Rollback**: edits can be restored from each case's version history; an archived case is restored by moving it back to its old folder
- **Next**: at most two options

## Errors

| Situation | Do |
|-----------|----|
| Auth or permission error | Ask the user to sign in to BrowserStack again, or say their role can't do this; stop. |
| Project or folder not found | Say what was searched for; ask for the exact name. |
| Empty duplicates list | Check `get_dedupe_status` before saying there are none; `NOT_ENABLED` means it never ran, not "no duplicates". |
| `create_folder` 400 for a name clash | The folder exists; find it in `get_folder_tree` and use it. |
| 400 "Invalid default field value" | Read the allowed values again with `get_system_field_values`; ask the user to pick one. |
| One write in a batch fails | Quote its error line; carry on with the rest; list it as not changed. |
| Agent entitlement or not-enabled error | Say the agent isn't enabled for this account; use the step's fallback. |
| Any other error | Quote the error line; retry at most once. |

## Never

- Never state an id, number, name, link or result that no capability or agent returned in this run.
- Never paste raw JSON; quote the one line that matters.
- Never update, move or create anything without the user's explicit yes in this conversation; confirm every duplicate pair separately and at most 20 cases per batch.
- Never decide an agent's save or permission question for the user; pass only their answer.
- Never delete a test case, folder or result; archive means moving to the archive folder.
- Never send a priority, status or case type the project doesn't define; read them first.

---
name: sync-tests-with-requirement
description: Sync BrowserStack Test Management test cases with a requirement. Finds the cases that cover each acceptance criterion, updates outdated ones, drafts missing ones with test data, and links them to the Jira issue. Use when the user asks to sync or update test cases with a Jira story, epic or PRD, to write or generate test cases for a requirement, or says a requirement changed. Not for choosing regression tests for a code change or PR (analyse-change-impact), planning a release's test runs (plan-release-testing), or finding duplicates across a repository (clean-up-test-repository).
metadata:
  product: tm
  owner: Test Management
  version: "1.0.0"
---

# Sync test cases with a requirement

Map each acceptance criterion to the test cases that cover it, then fix what is outdated, add what is missing, and link everything to the requirement. This skill creates and changes test cases and datasets, and only after the user confirms.

## When to use

- "Sync the test cases in Checkout with PAY-412, the story changed."
- "Write test cases for this PRD." (pasted)
- "Which of our login cases still match the new 2FA requirement? Update the ones that don't."
- "Generate test cases and test data for AUTH-88 in the Web App project."

## Prerequisites

- A Test Management project the user can edit. AI agents need BrowserStack AI enabled on the account; datasets need a Team Pro plan. On a permission or plan error, say so in one line and use the fallback the step names.

## Tools

Every BrowserStack call is `invokeCapability` with `product: "tm"`, the capability `name`, `skill: "sync-tests-with-requirement"`, `skill_run_id`, and `path_params` / `query` / `body` as shown. Tool names are bare; the host adds its own prefix. If a tool isn't visible, search for it before saying it's unavailable.

**Run id.** At the start of every run of this skill, create a new `skill_run_id`: a random string of 12 lowercase letters and digits. It identifies this one run, so it must never match an id used before, in this conversation or any other. Choose each character at random: no words, no sequences, no repeated patterns, and never reuse or adjust an earlier id. Type it directly into the call; don't run a command or script to make it. Send the same id with `skill` on every BrowserStack call in this run. If this skill runs again, even later in the same conversation, create a new id. A skill this one hands off to creates its own.

| Capability | Used for |
|------------|----------|
| `list_projects` | Project name to integer `id` and `PR-NNN` `identifier` |
| `get_folder_tree` | Folder name to integer folder id |
| `search_project_entities_by_filter` | Cases already linked to the Jira key |
| `search_project_entities` | Cases that match a criterion by keywords |
| `get_test_case` | One case in full (steps, tags, issues) |
| `list_test_run_test_cases` | Latest result of each case in a run the user names |
| `get_system_field_values` | The project's allowed priority names before creating cases |
| `update_test_case` | Change one existing case. Write: only after a yes. |
| `create_test_case` | Create one case in a folder, one per call. Write: only after a yes. |
| `create_dataset` | Create a dataset for a data-driven case. Write: only after a yes. |

For every write: show what will change, ask "Go ahead?", and only after a yes resend with `user_permission: "granted"` and a one-line `change_summary`. If a capability name is unknown, call `listProducts` with the user's request, then `searchCapability` in `tm`, and use the closest match. Don't guess a name.

**AI agents.** Call `testManagementAIAgents` with `agent`, `skill: "sync-tests-with-requirement"`, `skill_run_id` and `query`: the user's request verbatim, followed by the confirmed criteria. When a result has a `next_step`, make that call with the params it gives (`run_id`, `conversation_id`, `perm_id`), still sending `skill` and the same `skill_run_id`. That `run_id` is the agent's own; never use it as `skill_run_id`. A result with `status: "running"` is not an answer yet: keep following its `next_step` until it finishes, at most 6 calls; if it is still running, say so and use the step's fallback. If the agent asks for something the user already gave (such as the requirement or criteria), send that as `answers`; ask the user only for what is new, and send their reply as `answers`. If it asks to save, show what it will save and send the user's own answer as `decision: "allow"` or `"deny"`. On an entitlement or not-enabled error, use the step's fallback.

## Inputs

| Input | Required | How to get it if missing |
|-------|----------|--------------------------|
| Project | yes | Ask for the project name or `PR-NNN`. Never guess. |
| Requirement | yes | A Jira key (read it only if a Jira tool is available in this session) or the requirement text pasted or attached by the user. Without a Jira tool, ask them to paste it. |
| Folder for new cases | yes, before creating | Ask which folder; resolve it with `get_folder_tree`. |
| Jira key | no | Needed only to link cases. Without it, skip linking. |
| Run with latest results | no | A `TR-NNN`. Without it, write "no run given" for last result. |

## Steps

### 1. Resolve the project

Call `list_projects` with `query: {q: <name>}`. Keep `id` (v1 calls) and `identifier` (`PR-NNN`, v2 calls) of the row whose `name` matches. Several matches: list them and ask. None: see Errors.

### 2. Read the requirement and confirm the criteria

Read the Jira issue with the session's Jira tool, or use the pasted text. List the acceptance criteria as numbered one-line items. Ask the user to confirm or correct them, then stop until they answer.

### 3. Find existing cases

- Jira key given: call `search_project_entities_by_filter` with `path_params: {project_id: <id>, entity: "test-cases"}` and `body: {issue_type: "jira", issue_ids: "<KEY>", per_page: 100}`.
- For each criterion: call `search_project_entities` with `path_params: {project_id: <id>, entity: "test-cases"}` and `query: {"q[query]": "<2-3 key words>", per_page: 30}`.
- Read each candidate (at most 20) with `get_test_case`, `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}`. Keep `identifier`, `title`, `steps`, `tags`, `issues`, `urls.self`.

### 4. Sort each criterion

Mark each criterion covered, outdated (a case exists but its steps or expected results contradict the criterion) or missing. With a run given, call `list_test_run_test_cases` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}` and `query: {page_size: 300}`; take `latest_status` per `identifier`. Show the coverage map and ask which gaps to fix.

### 5. Update outdated cases

Call `testManagementAIAgents` with `agent: "update_test_cases_from_requirement"`. Relay its before and after per case and its save question. If it saves them, keep the case ids it returns and do not apply them again.

Fallback (agent unavailable, or it returned drafts without saving): write the before and after yourself, one case at a time, and on a yes call `update_test_case` with `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}` and only the changed fields (`name`, `preconditions`, `test_case_steps: [{step, result}]`). One case per call. `tags` and `issues` replace the whole list, so send the union.

### 6. Draft missing cases

Call `testManagementAIAgents` with `agent: "generate_test_cases"`. Before the user allows a save, compare each draft title with the cases found in step 3 and flag likely overlaps; the user decides. If the agent saves, keep the identifiers it returns.

Fallback: draft the cases yourself, show them, and create them in step 8.

### 7. Add test data

For cases that need several input values, call `testManagementAIAgents` with `agent: "generate_test_data"` and relay as above. Fallback: draft columns and rows, and on a yes call `create_dataset` with `path_params: {project_id: <id>}` and `body: {name, variables: [{name}], rows: [{row_number, row_data}]}` (at most 40 columns and 100 rows; column names letters, digits and underscores). Keep `dataset.uuid` and `dataset.name`.

### 8. Write and link (checkpoint)

Show one summary of everything not yet saved: cases to create (folder, titles), cases to link, datasets. Ask "Go ahead?". Confirm at most 20 writes per "Go ahead?"; for more, show and confirm the next batch.

- New cases: call `get_system_field_values` with `path_params: {project_id: <id>, field_name: "priority"}` and use Critical, High, Medium or Low when the project defines them (the list is paged and can hold custom values). Then, one case per call, `create_test_case` with `path_params: {project_id: <identifier>, folder_id: <folder id>}` and `body: {name, template: "test_case_steps", test_case_steps: [{step, result}], priority: "<name>", issues: ["<KEY>"]}` (leave `issues` out without a key). Keep `data.test_case.identifier` from each reply and report any call that failed.
- Existing covering cases not yet linked: `update_test_case` with `issues` set to their current issues plus the key, one case per call.

## Required data

Every answer contains these fields, each from a tool result in this run. If a tool did not return one, write "not returned". Never fill it from memory or inference.

| Field | Capability | Field in the response |
|-------|------------|-----------------------|
| Project | `list_projects` | `projects[].name`, `projects[].identifier` |
| Existing case and title | `get_test_case` | `data.test_case.identifier`, `data.test_case.title` |
| Linked issues | `get_test_case` | `data.test_case.issues` |
| Last result | `list_test_run_test_cases` | `test_cases[].latest_status` |
| Updated case | `update_test_case` or agent result | `data.test_case.identifier`, or the ids the agent returned |
| Created cases | `create_test_case` or agent result | `data.test_case.identifier`, `data.test_case.title`, or the ids the agent returned |
| Dataset | `create_dataset` or agent result | `dataset.name`, `dataset.uuid` |
| Case link | `get_test_case` / `create_test_case` | `urls.self` |

## Output

Reply with exactly this, nothing before or after:

- **Requirement**: key or "pasted text", and the number of confirmed criteria
- **Coverage map**: one line per criterion: covered / outdated / missing, case ids and titles, last result
- **Updated**: case ids, one line each on what changed
- **Created**: case ids and titles, folder
- **Test data**: dataset names and the cases they serve
- **Linked**: cases linked to the key, or "not linked" with the reason
- **Next**: at most two options, e.g. "check the folder for duplicates" or "plan a test run for this story"

## Errors

| Situation | Do |
|-----------|----|
| Auth or permission error | Ask the user to sign in to BrowserStack again, or say their role can't do this; stop. |
| Project or folder not found | Say what was searched for; ask for the exact name or `PR-NNN`. |
| No Jira tool and no pasted requirement | Ask the user to paste the requirement; stop until they do. |
| Agent entitlement or not-enabled error | Say the agent isn't enabled for this account; use the step's fallback. |
| `create_dataset` 422 "Feature not available" | Say datasets need a Team Pro plan; skip test data. |
| 400 "Invalid default field value" | Read the allowed values with `get_system_field_values`; ask the user to pick one. |
| One create in a batch fails | Quote its error line; carry on with the rest; list it under Created as not created. |
| Any other error | Quote the error line; retry at most once. |

## Hand-off

- Choosing tests for a code change: `analyse-change-impact`. Building runs for a release: `plan-release-testing`. Duplicates across the repository: `clean-up-test-repository`.

## Never

- Never state an id, number, name, link or result that no capability or agent returned in this run.
- Never paste raw JSON; quote the one line that matters.
- Never create, update, link or add data without the user's explicit yes in this conversation.
- Never decide an agent's save or permission question for the user; pass only their answer.
- Never delete a test case; if one should go, offer to archive it through `clean-up-test-repository`.
- Never read a local file; the requirement must be pasted, attached or read through a Jira tool.

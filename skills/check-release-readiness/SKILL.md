---
name: check-release-readiness
description: Check whether a release is ready to ship from its BrowserStack Test Management test plan or runs. Gives pass rate and untested, blocked and failed counts by area, recommends go or no-go with reasons, drafts defects for failures, and proposes fixes for cases whose steps are out of date. Use when the user asks if a release, plan or run is ready, for a go or no-go call, or which failures block a release. Not for planning the release's testing (plan-release-testing), logging results (log-test-results), a quality report over a period, or triaging failures as flaky or real.
metadata:
  product: tm
  owner: Test Management
  version: "1.0.0"
---

# Check release readiness

Give the user a readiness summary for a plan or set of runs, a go or no-go recommendation with reasons, drafted defects for the failures, and fixes for outdated cases. The user makes the call. This skill reads data; it links defects and changes cases only after the user confirms.

## When to use

- "Is release 4.2 ready to ship? The plan is TP-31."
- "Go or no-go for TR-58 and TR-59?"
- "Which failures are blocking the Checkout release?"
- "Summarise the regression run and draft bugs for what failed."

## Prerequisites

- View rights on the project's runs. Linking a defect needs edit rights; the maintenance agent needs BrowserStack AI enabled. On a permission or plan error, say so in one line and skip that part.

## Tools

Every BrowserStack call is `invokeCapability` with `product: "tm"`, the capability `name`, `skill: "check-release-readiness"`, `skill_run_id`, and `path_params` / `query` / `body` as shown. Tool names are bare; the host adds its own prefix. If a tool isn't visible, search for it before saying it's unavailable.

**Run id.** At the start of every run of this skill, create a new `skill_run_id`: a random string of 12 lowercase letters and digits. It identifies this one run, so it must never match an id used before, in this conversation or any other. Choose each character at random: no words, no sequences, no repeated patterns, and never reuse or adjust an earlier id. Type it directly into the call; don't run a command or script to make it. Send the same id with `skill` on every BrowserStack call in this run. If this skill runs again, even later in the same conversation, create a new id. A skill this one hands off to creates its own.

| Capability | Used for |
|------------|----------|
| `list_projects` | Project name to integer `id` and `PR-NNN` `identifier` |
| `get_folder_tree` | Folder names for the folder ids the run returns |
| `get_test_plan` | The plan's name, dates and run count |
| `list_test_plan_test_runs` | The runs in a plan, with state and progress |
| `get_test_run` | One run's header and status counts |
| `get_test_run_progress` | Status counts per configuration |
| `list_test_run_test_cases` | Failed, blocked and untested cases with priority and folder |
| `list_test_results_for_test_case` | The failure note and defects on a case's newest result |
| `search_test_results` | Results already linked to a defect key |
| `get_test_case` | Steps of a failed case, for the defect draft |
| `update_test_case` | Add a filed defect key to a failed case; fallback fix of one outdated case. One case per call. Write: only after a yes. |

For every write: show what will change, ask "Go ahead?", and only after a yes resend with `user_permission: "granted"` and a one-line `change_summary`. Confirm at most 20 cases per "Go ahead?"; for more, confirm the next batch. If a capability name is unknown, call `listProducts` with the user's request, then `searchCapability` in `tm`, and use the closest match. Don't guess a name.

**AI agents.** Call `testManagementAIAgents` with `agent`, `query`, `skill: "check-release-readiness"` and `skill_run_id`. When a result has a `next_step`, make that call with the params it gives (`run_id`, `conversation_id`, `perm_id`), still sending `skill` and the same `skill_run_id`. That `run_id` is the agent's own; never use it as `skill_run_id`. A result with `status: "running"` is not an answer yet: keep following its `next_step` until it finishes, at most 6 calls; if it is still running, say so and use the step's fallback. If the agent asks for something the user already gave (such as the requirement or criteria), send that as `answers`; ask the user only for what is new, and send their reply as `answers`. If it asks to save, show what it will save and send the user's own answer as `decision: "allow"` or `"deny"`. On an entitlement or not-enabled error, use the step's fallback.

## Inputs

| Input | Required | How to get it if missing |
|-------|----------|--------------------------|
| Project | yes | Ask for the project name or `PR-NNN`. Never guess. |
| Plan or runs | yes | A `TP-NNN`, one or more `TR-NNN`, or links. If missing, stop and ask for them before any other call; don't search for plans or runs yourself. |
| Exit criteria | no | Ask if the team has them. Default: the rules in step 3. |

## Steps

### 1. Resolve the plan or runs

Call `list_projects` with `query: {q: <name>}`; keep `id` and `identifier`.

- Plan: `get_test_plan` with `path_params: {project_id: <identifier>, test_plan_id: <TP-NNN>}`; keep `name`, `end_date`, `test_runs_count`, `urls.self`. Then `list_test_plan_test_runs` with the same path and `query: {p: <page>}` until `info.next` is null; keep each run's `identifier`, `name`, `run_state`.
- Runs: `get_test_run` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}` for each; keep `name`, `run_state`, `overall_progress`, `urls.self`.
- No runs found: say the plan has no runs; stop.

### 2. Read status by area

For each run call `list_test_run_test_cases` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}` and `query: {page_size: 300, p: <page>}`. Keep `identifier`, `name`, `priority`, `folder_path`, `latest_status`, `configuration_id`. Group by the first folder in `folder_path` (the area). `folder_path` holds folder ids, not names: call `get_folder_tree` once with `path_params: {project_id: <id>}` and match each id to a folder `id` in `structure` or its nested `contents` to get its `name`. Label each area with that name; only if the id isn't in the tree, write "folder <id>". Count passed, failed, blocked, retest, untested and skipped per area and in total. Pass rate = passed ÷ (total − untested), shown with the untested count beside it.

When the run has several configurations, call `get_test_run_progress` with `path_params: {project_id: <id>, test_run_id: <TR-NNN>}` and `query: {p: 1}`; read `configurations[].name` and the counts under `overall_progress_by_status_id` by `result_status.internal_name`.

### 3. Recommend go or no-go

Use the user's exit criteria if given. Otherwise: **no-go** if any case with priority Critical or High is failed, blocked or untested; **go with risks** if only lower-priority cases are failed, blocked or untested; **go** if every case passed. List each reason with the case ids. Say clearly that the user decides.

Give counts by status only (passed, failed, blocked, untested). Don't count cases by priority; instead list each failed, blocked or untested case with its priority, so every number in the answer is one you counted from the status column.

### 4. Draft defects for failures

For each failed or blocked case (at most 20, Critical and High first) call `list_test_results_for_test_case` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>, test_case_id: <TC-NNN>}`; take the entry with the newest `created_at` and keep `description` and `issues`.

- `issues` not empty: the defect exists; list its key.
- Otherwise read the case with `get_test_case` and draft a defect: title (the case name plus "failed", or the result note's own words when there is one; never describe a failure the data doesn't), steps from `data.test_case.steps`, expected vs actual (actual from the result note; no note: "not returned"), run, configuration, priority. If a Jira tool is available in this session, search it for a matching open bug first and show any match; otherwise give the draft as text for the user to file.
- For a defect key the user gives, `search_test_results` with `query: {issue_id: <KEY>, issue_type: "jira", compact: "false"}` shows results already linked to it.
- After the user files a defect and gives its key: ask "Add <KEY> to <TC-NNN>?", and on a yes call `update_test_case` with `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}` and `body: {issues: [<current keys from get_test_case>, "<KEY>"]}` (the list replaces the case's issues). To put the key on the failed result itself, tell the user to link it on the result in Test Management; this skill doesn't log new results.

### 5. Fix outdated cases

Where the user or the result note says a failure came from outdated steps, not a bug, call `testManagementAIAgents` with `agent: "update_test_cases_from_requirement"` and `query`: "These test cases failed because their steps are out of date:", the case ids, and what the product now does. Relay its before and after and its save question.

Fallback: write the before and after yourself; on a yes call `update_test_case` with `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}` and only the changed fields. One case per call.

## Required data

Every answer contains these fields, each from a tool or agent result in this run. If none returned it, write "not returned". Never fill it from memory or inference.

| Field | Capability | Field in the response |
|-------|------------|-----------------------|
| Plan | `get_test_plan` | `test_plan.identifier`, `test_plan.name`, `test_plan.urls.self` |
| Runs | `list_test_plan_test_runs` / `get_test_run` | `identifier`, `name`, `run_state` |
| Counts by area | `list_test_run_test_cases`, `get_folder_tree` | `latest_status`, `folder_path`, `priority` per row; folder `name` |
| Counts by configuration | `get_test_run_progress` | `configurations[].name`, `overall_progress_by_status_id` |
| Failure note and defects | `list_test_results_for_test_case` | `test_results[].description`, `test_results[].issues` |
| Defect draft steps | `get_test_case` | `data.test_case.steps` |
| Defect key added | `update_test_case` | `data.test_case.issues` |
| Case fixed | `update_test_case` or agent result | `data.test_case.identifier`, or the ids the agent returned |

## Output

Reply with exactly this, nothing before or after:

- **Scope**: plan or runs, with links
- **Readiness**: total passed / failed / blocked / untested, pass rate; then one line per area with the same counts
- **Recommendation**: Go, Go with risks, or No-go, with the reasons and case ids; "Your call."
- **Defects**: existing keys, and drafts (title and one line each) for the user to file
- **Case fixes**: cases updated or proposed, or "none"
- **Next**: at most two options

## Errors

| Situation | Do |
|-----------|----|
| Auth or permission error | Ask the user to sign in to BrowserStack again, or say their role can't do this; stop. |
| Plan or run not found | Say what was searched for; ask for the `TP-NNN`, `TR-NNN` or link. |
| `list_test_run_test_cases` 429 | The run is too large to walk; ask for a folder or status to narrow it. |
| `search_test_results` returns `info: null` | The search failed; say linked results couldn't be read, not "none". |
| Agent entitlement or not-enabled error | Say the agent isn't enabled for this account; use the step's fallback. |
| Any other error | Quote the error line; retry at most once; don't switch capabilities to work around it. |

## Hand-off

- Logging missing results first: `log-test-results`. Re-planning runs for the next release: `plan-release-testing`.

## Never

- Never state an id, number, name, link or result that no capability or agent returned in this run.
- Never paste raw JSON; quote the one line that matters.
- Never state how many cases have a priority (for example "all 9 High cases passed"); say "no Critical or High case is failed, blocked or untested" or list the ones that are.
- Never guess why a case failed or what a failure means for users; say only what the results and case data returned, and write "not returned" for the rest.
- Never make the go or no-go decision for the user; recommend and give reasons.
- Never link a defect or change a case without the user's explicit yes in this conversation.
- Never decide an agent's save or permission question for the user; pass only their answer.
- Never file a Jira issue yourself; draft the text for the user, and say no Jira tool is available when that is the case.

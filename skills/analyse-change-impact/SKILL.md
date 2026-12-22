---
name: analyse-change-impact
description: Find which BrowserStack Test Management test cases a code change affects, say why each was picked, and build a regression test run for it. Use when the user pastes a diff or describes a PR, branch or commit and asks what to retest, which tests it affects, or to create a regression run for the change. Not for writing or updating cases from a story or PRD (sync-tests-with-requirement), planning all testing for a release (plan-release-testing), or deciding whether a release can ship (check-release-readiness).
metadata:
  product: tm
  owner: Test Management
  version: "1.0.0"
---

# Analyse the impact of a code change

Turn a code change into an impact report (which cases, and why) and a regression run with configurations and assignees. This skill can update or add test cases and creates a test run, and only after the user confirms.

## When to use

- "Here's the diff for PR 1832. What should we retest?"
- "Which test cases does this checkout refactor affect?" (pasted description)
- "Create a regression run in Web App for the changes on branch feature/coupons." (pasted summary)
- "We changed the password reset email flow. Build me a regression run."

## Prerequisites

- A Test Management project the user can edit. The selection, maintenance and generation agents need BrowserStack AI enabled on the account. On a permission or plan error, say so in one line and use the step's fallback.

## Tools

Every BrowserStack call is `invokeCapability` with `product: "tm"`, the capability `name`, `skill: "analyse-change-impact"`, `skill_run_id`, and `path_params` / `query` / `body` as shown. Tool names are bare; the host adds its own prefix. If a tool isn't visible, search for it before saying it's unavailable.

**Run id.** At the start of every run of this skill, create a new `skill_run_id`: a random string of 12 lowercase letters and digits. It identifies this one run, so it must never match an id used before, in this conversation or any other. Choose each character at random: no words, no sequences, no repeated patterns, and never reuse or adjust an earlier id. Type it directly into the call; don't run a command or script to make it. Send the same id with `skill` on every BrowserStack call in this run. If this skill runs again, even later in the same conversation, create a new id. A skill this one hands off to creates its own.

| Capability | Used for |
|------------|----------|
| `list_projects` | Project name to integer `id` and `PR-NNN` `identifier` |
| `search_project_entities` | Fallback selection: cases matching the touched flows |
| `get_test_case` | Detail of each selected case |
| `list_test_run_test_cases` | Latest result of each case in a recent run |
| `list_test_runs` | Find the most recent run to read latest results from |
| `list_configurations` | Configuration ids for the run |
| `list_project_users` | Assignee names and emails |
| `update_test_case` | Fallback update of one outdated case. Write: only after a yes. |
| `create_test_run` | Create the regression run. Write: only after a yes. |
| `update_test_run` | Add configurations or new cases to a run the agent created. Write: only after a yes. |
| `assign_test_run_test_cases` | Assign cases in the run to testers. Write: only after a yes. |

For every write: show what will change, ask "Go ahead?", and only after a yes resend with `user_permission: "granted"` and a one-line `change_summary`. If a capability name is unknown, call `listProducts` with the user's request, then `searchCapability` in `tm`, and use the closest match. Don't guess a name.

**AI agents.** Call `testManagementAIAgents` with `agent`, `query`, `skill: "analyse-change-impact"` and `skill_run_id`. When a result has a `next_step`, make that call with the params it gives (`run_id`, `conversation_id`, `perm_id`), still sending `skill` and the same `skill_run_id`. That `run_id` is the agent's own; never use it as `skill_run_id`. A result with `status: "running"` is not an answer yet: keep following its `next_step` until it finishes, at most 6 calls; if it is still running, say so and use the step's fallback. If the agent asks for something the user already gave (such as the requirement or criteria), send that as `answers`; ask the user only for what is new, and send their reply as `answers`. If it asks to save, show what it will save and send the user's own answer as `decision: "allow"` or `"deny"`. On an entitlement or not-enabled error, use the step's fallback.

## Inputs

| Input | Required | How to get it if missing |
|-------|----------|--------------------------|
| Project | yes | Ask for the project name or `PR-NNN`. Never guess. |
| The change | yes | A pasted diff, PR description or plain summary. Read a PR link only if a code-host tool is available in this session; otherwise ask the user to paste it. No local files. |
| Run name | no | Default: "Regression - <short change summary>". |
| Configurations and assignees | no | Ask at the checkpoint; default none. |

## Steps

### 1. Resolve the project

Call `list_projects` with `query: {q: <name>}`. Keep `id` and `identifier` of the matching row. Several matches: ask. None: see Errors.

### 2. Summarise the change

From the pasted change only, list the features and user flows it touches, one line each, plus behaviour that changed and new paths. If the change is too vague to name a flow, ask; stop.

### 3. Select impacted cases

Call `testManagementAIAgents` with `agent: "create_test_run_from_requirement"` and `query`: the user's request verbatim, then "Changed areas:" and the step 2 summary. Keep each case it selects and its reason.

When it asks to save a run, relay that now: allow lets the agent create the run with its selection (configurations, new cases and assignees can still be added in step 7); deny means this skill creates the run in step 7. Keep the run identifier only if the agent returns one.

Fallback (agent unavailable): for each flow call `search_project_entities` with `path_params: {project_id: <id>, entity: "test-cases"}` and `query: {"q[query]": "<flow key words>", per_page: 30}`, one search per key word plus one with the feature's broad name (such as "checkout"). The reason is the flow it matched. Name any case that looks related but you left out, and why.

- Nothing selected: say no existing case matches the change, offer step 5's generation, and stop if the user declines.

### 4. Add detail and last status

For each selected case (at most 30) call `get_test_case` with `path_params: {project_id: <identifier>, test_case_id: <TC-NNN>}`; keep `title`, `priority`, `steps`. For last status, ask for a recent run or call `list_test_runs` with `path_params: {project_id: <identifier>}` and `query: {page_size: 30}` and take the newest by `updated_at`; then `list_test_run_test_cases` on it with `query: {page_size: 300}` and take `latest_status` per `identifier`.

### 5. Fix outdated cases and fill gaps

- Behaviour changed: call `testManagementAIAgents` with `agent: "update_test_cases_from_requirement"` and `query`: "Update these test cases for this code change:", the case ids and the changed behaviour from step 2. Relay its before and after and its save question. Fallback: draft the change yourself and, on a yes, call `update_test_case` with only the changed fields, one case per call and at most 20 cases per "Go ahead?".
- New path with no case: call `testManagementAIAgents` with `agent: "generate_test_cases"` and `query`: the new behaviour in plain words. Relay the drafts and its save question. Fallback: say generation isn't available and list the gap.

### 6. Show the run summary (checkpoint)

Call `list_configurations` with `path_params: {project_id: <id>}` and `query: {q: <name>}` for each configuration the user names; keep `id`. Call `list_project_users` with `path_params: {project_id: <id>}` and `query: {"q[email]": <email>}` or `{q: <name>}` per assignee; keep `email`.

Show: run name, each case with its reason and last status, configurations, assignees. Ask "Create this run?"; stop until yes.

### 7. Create the run and assign

- The agent created the run: if configurations or new cases were added, call `update_test_run` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}` and `body: {configurations: [<ids>]}`; to add cases send `test_cases` with the run's COMPLETE list (the agent's cases plus the new ones), because the list replaces the run's cases.
- Otherwise call `create_test_run` with `path_params: {project_id: <identifier>}` and `body: {name, test_cases: [<TC-NNN>...], configurations: [<ids>]}`. Keep `test_run.identifier` and `test_run.urls.self`.
- Assignees: call `assign_test_run_test_cases` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}` and `body: {assign_to: [{test_case_id, assignee: <email>}]}`. It is queued; say so.

## Required data

Every answer contains these fields, each from a tool or agent result in this run. If none returned it, write "not returned". Never fill it from memory or inference.

| Field | Source | Field in the response |
|-------|--------|-----------------------|
| Selected case and reason | Selection agent, or `search_project_entities` | the agent's case ids and reasons; `test_cases[].identifier`, `name` |
| Title and priority | `get_test_case` | `data.test_case.title`, `data.test_case.priority` |
| Last status | `list_test_run_test_cases` | `test_cases[].latest_status` |
| Configurations | `list_configurations` | `configurations[].id`, `configurations[].name` |
| Assignees | `list_project_users` | user `email`, `full_name` |
| Cases updated or added | `update_test_case` or agent result | `data.test_case.identifier`, or the ids the agent returned |
| Run and link | `create_test_run` / agent result | `test_run.identifier`, `test_run.urls.self`, or the run the agent returned |

## Output

Reply with exactly this, nothing before or after:

- **Change**: one line naming the touched flows
- **Impacted cases**: one line each: id, title, reason selected, last status
- **Cases updated or added**: ids and one line each, or "none"
- **Regression run**: identifier, number of cases, configurations, assignees, link
- **Next**: at most two options, e.g. "log results for this run" or "check if the release is ready"

## Errors

| Situation | Do |
|-----------|----|
| Auth or permission error | Ask the user to sign in to BrowserStack again, or say their role can't do this; stop. |
| Project not found | Say what was searched for; ask for the exact name or `PR-NNN`. |
| No change content | Ask the user to paste the diff or describe the change; stop. |
| Agent entitlement or not-enabled error | Say the agent isn't enabled for this account; use the step's fallback. |
| `create_test_run` 202 with `build_pending` | Say the run was created but isn't readable yet; don't create it again. |
| Any other error | Quote the error line; retry at most once; don't switch capabilities to work around it. |

## Hand-off

- Logging results into the new run: `log-test-results`. A go or no-go call afterwards: `check-release-readiness`.

## Never

- Never state an id, number, name, link or result that no capability or agent returned in this run.
- Never paste raw JSON or the whole diff; quote the one line that matters.
- Never update a case, create or change a run, or assign testers without the user's explicit yes in this conversation.
- Never decide an agent's save or permission question for the user; pass only their answer.
- Never send `update_test_run` a partial `test_cases` list; it removes every case left out.
- Never delete a test case or a run.

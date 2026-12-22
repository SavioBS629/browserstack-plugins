---
name: plan-release-testing
description: Plan testing for a release, sprint or epic in BrowserStack Test Management. Creates a test plan with a test run per testing type (smoke, regression, new features), configurations and owners, and a coverage map of requirements to cases with gaps flagged. Use when the user asks to plan testing, create a test plan, or set up test runs for a release, sprint, milestone or epic. Not for one regression run for a single code change (analyse-change-impact), a go or no-go call on runs already executed (check-release-readiness), or a quality report for a past period.
metadata:
  product: tm
  owner: Test Management
  version: "1.0.0"
---

# Plan testing for a release

Turn a release scope into a test plan with runs, owners and configurations, plus a coverage map that shows which requirements have no cases or only failing ones. This skill creates a test plan, sub-plans and test runs, and can add test cases, only after the user confirms.

## When to use

- "Create a test plan for release 4.2 in the Mobile App project."
- "Plan testing for epic SHOP-120: smoke, regression and the new features."
- "Set up the sprint 31 test runs for Checkout and assign them to Priya and Sam."
- "Which stories in this release have no test cases? Then build the plan."

## Prerequisites

- Edit rights on the project. The selection and generation agents need BrowserStack AI enabled on the account. On a permission or plan error, say so in one line and use the step's fallback.

## Tools

Every BrowserStack call is `invokeCapability` with `product: "tm"`, the capability `name`, `skill: "plan-release-testing"`, `skill_run_id`, and `path_params` / `query` / `body` as shown. Tool names are bare; the host adds its own prefix. If a tool isn't visible, search for it before saying it's unavailable.

**Run id.** At the start of every run of this skill, create a new `skill_run_id`: a random string of 12 lowercase letters and digits. It identifies this one run, so it must never match an id used before, in this conversation or any other. Choose each character at random: no words, no sequences, no repeated patterns, and never reuse or adjust an earlier id. Type it directly into the call; don't run a command or script to make it. Send the same id with `skill` on every BrowserStack call in this run. If this skill runs again, even later in the same conversation, create a new id. A skill this one hands off to creates its own.

| Capability | Used for |
|------------|----------|
| `list_projects` | Project name to integer `id` and `PR-NNN` `identifier` |
| `search_project_entities_by_filter` | Cases linked to each requirement key; fallback selection by tag or folder |
| `list_test_run_test_cases` | Latest result per case in a baseline run |
| `list_configurations` | Configuration ids for the runs |
| `list_project_users` | Owner names and emails |
| `create_test_plan` | Create the plan. Write: only after a yes. |
| `create_sub_test_plan` | Create a child plan (per team, phase or platform). Write: only after a yes. |
| `create_test_run` | Create one run per testing type. Write: only after a yes. |
| `update_test_run` | Link a run the agent created to the plan, add configurations. Write: only after a yes. |
| `assign_test_run_test_cases` | Assign cases in a run to testers. Write: only after a yes. |

For every write: show what will change, ask "Go ahead?", and only after a yes resend with `user_permission: "granted"` and a one-line `change_summary`. If a capability name is unknown, call `listProducts` with the user's request, then `searchCapability` in `tm`, and use the closest match. Don't guess a name.

**AI agents.** Call `testManagementAIAgents` with `agent`, `query`, `skill: "plan-release-testing"` and `skill_run_id`. When a result has a `next_step`, make that call with the params it gives (`run_id`, `conversation_id`, `perm_id`), still sending `skill` and the same `skill_run_id`. That `run_id` is the agent's own; never use it as `skill_run_id`. A result with `status: "running"` is not an answer yet: keep following its `next_step` until it finishes, at most 6 calls; if it is still running, say so and use the step's fallback. If the agent asks for something the user already gave (such as the requirement or criteria), send that as `answers`; ask the user only for what is new, and send their reply as `answers`. If it asks to save, show what it will save and send the user's own answer as `decision: "allow"` or `"deny"`. On an entitlement or not-enabled error, use the step's fallback.

## Inputs

| Input | Required | How to get it if missing |
|-------|----------|--------------------------|
| Project | yes | Ask for the project name or `PR-NNN`. Never guess. |
| Release scope | yes | A release, sprint or epic key read through a Jira tool if one is available in this session; otherwise ask the user to paste the stories or requirement keys in scope. |
| Testing types | no | Default: smoke, regression, new features. Confirm in step 2. |
| Plan name and dates | no | Default name: the release name. Dates only if the user gives them. |
| Configurations and owners | no | Ask at the checkpoint; default none. |
| Baseline run | no | A previous `TR-NNN` for last results. Without it, write "no baseline run". |

## Steps

### 1. Resolve the project

Call `list_projects` with `query: {q: <name>}`. Keep `id` and `identifier` of the matching row. Several matches: ask. None: see Errors.

### 2. Confirm scope (checkpoint)

Read the release or epic with the session's Jira tool, or use the pasted list. Show: requirements in scope (key and one line), risk areas, and the testing types with what each run covers. Ask the user to confirm or edit; stop until they do.

### 3. Select cases for each run

For each testing type call `testManagementAIAgents` with `agent: "create_test_run_from_requirement"` and `query`: the user's request verbatim, then the testing type and the confirmed scope. Keep the cases it selects and why.

When it asks to save a run, relay that now: allow lets the agent create the run (step 6 links it to the plan); deny means step 6 creates it. Keep a run identifier only if the agent returns one.

Fallback (agent unavailable): select with `search_project_entities_by_filter`, `path_params: {project_id: <id>, entity: "test-cases"}`, `body: {issue_type: "jira", issue_ids: "<keys>", per_page: 100}` for new features, or `body: {tags: "<tag>"}` / `body: {folder_ids: "<id>,<id>"}` (a comma-separated string, not a list) for smoke and regression as the user names them. If the user named no tag or folder, ask which ones hold the smoke and regression cases before you select.

### 4. Build the coverage map

Pasted scope without Jira keys: match each scope area to cases by name, and say the map is by name. For each requirement key call `search_project_entities_by_filter` with `body: {issue_type: "jira", issue_ids: "<KEY>", per_page: 100}`; keep `identifier` and `name`. With a baseline run, call `list_test_run_test_cases` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}` and `query: {page_size: 300}`; take `latest_status` per `identifier`. Flag requirements with no cases, and those whose cases all have `latest_status` failed or blocked.

For a requirement with no cases, offer `testManagementAIAgents` with `agent: "generate_test_cases"` and the requirement as `query`. Relay drafts and its save question; new cases it saves go into the matching run in step 6.

### 5. Read configurations and owners

Call `list_configurations` with `path_params: {project_id: <id>}` and `query: {q: <name>}` per configuration named; keep `id`. Call `list_project_users` with `path_params: {project_id: <id>}` and `query: {"q[email]": <email>}` or `{q: <name>}`; keep `email`.

### 6. Write the plan (checkpoint)

Show: plan name and dates, sub-plans, each run with its case count, configurations and owner, and gaps still open. Ask "Create this plan?"; stop until yes.

1. `create_test_plan` with `path_params: {project_id: <identifier>}` and `body: {name, start_date, end_date, issues: [<keys>]}` (dates `YYYY-MM-DD`). Keep `test_plan.identifier` and `test_plan.urls.self`.
2. Sub-plans if asked: `create_sub_test_plan` with `path_params: {project_id: <identifier>, test_plan_id: <TP-NNN>}` and `body: {name}`. Keep `sub_test_plan.identifier`.
3. Each run the agent did not create: `create_test_run` with `path_params: {project_id: <identifier>}` and `body: {name, test_cases: [<TC-NNN>...], configurations: [<ids>], assignee: <owner email>, test_plan_id: <TP-NNN>}` (or `sub_test_plan_id`). Keep `test_run.identifier`.
4. Each run the agent created: `update_test_run` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}` and `body: {test_plan_id: <TP-NNN>, configurations: [<ids>]}`. To add new cases, also send `test_cases` with the run's complete list (its cases plus the new ones).
5. Case assignees: `assign_test_run_test_cases` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}` and `body: {assign_to: [{test_case_id, assignee: <email>}]}`. It is queued; say so.

## Required data

Every answer contains these fields, each from a tool or agent result in this run. If none returned it, write "not returned". Never fill it from memory or inference.

| Field | Source | Field in the response |
|-------|--------|-----------------------|
| Plan and link | `create_test_plan` | `test_plan.identifier`, `test_plan.name`, `test_plan.urls.self` |
| Sub-plans | `create_sub_test_plan` | `sub_test_plan.identifier`, `sub_test_plan.name` |
| Runs | `create_test_run` / agent result | `test_run.identifier`, `test_run.name`, `test_run.assignee`, or the run the agent returned |
| Configurations | `list_configurations` | `configurations[].id`, `configurations[].name` |
| Requirement → cases | `search_project_entities_by_filter` | `test_cases[].identifier`, `test_cases[].name` |
| Last result | `list_test_run_test_cases` | `test_cases[].latest_status` |
| New cases | agent result | the ids the agent returned |

## Output

Reply with exactly this, nothing before or after:

- **Plan**: identifier, name, dates, link
- **Runs**: one line each: identifier, testing type, case count, configurations, owner
- **Coverage map**: one line per requirement: key, case ids, last result; gaps marked "no cases" or "only failing"
- **Cases added**: ids, or "none"
- **Next**: at most two options, e.g. "log results into the smoke run" or "check readiness when runs finish"

## Errors

| Situation | Do |
|-----------|----|
| Auth or permission error | Ask the user to sign in to BrowserStack again, or say their role can't do this; stop. |
| Project not found | Say what was searched for; ask for the exact name or `PR-NNN`. |
| No Jira tool and no pasted scope | Ask the user to paste the stories or keys in scope; stop until they do. |
| `create_test_plan` 400 "Please check date params" | End date is before start date; ask for the right dates. |
| Unknown `TP-NNN` on `create_test_run` | Re-read the plan identifier from step 6.1; don't guess another. |
| Agent entitlement or not-enabled error | Say the agent isn't enabled for this account; use the step's fallback. |
| Any other error | Quote the error line; retry at most once; don't switch capabilities to work around it. |

## Hand-off

- Recording results in these runs: `log-test-results`. Go or no-go once they are executed: `check-release-readiness`.

## Never

- Never state an id, number, name, link or result that no capability or agent returned in this run.
- Never paste raw JSON; quote the one line that matters.
- Never create a plan, sub-plan, run, case or assignment without the user's explicit yes in this conversation.
- Never decide an agent's save or permission question for the user; pass only their answer.
- Never send `update_test_run` a `test_cases` list unless it is the run's complete list; it replaces the run's cases.
- Never delete a plan, run or test case.

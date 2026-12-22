---
name: log-test-results
description: Log test results into a BrowserStack Test Management test run. Matches each result to a case in the run, shows what didn't match, and records pass, fail or blocked with notes, defect keys and step results. Use when the user asks to log, update or record test results, mark cases passed or failed, or import results from pasted JUnit XML, CI output or another run. Not for creating the run itself (analyse-change-impact or plan-release-testing), deciding whether a release can ship (check-release-readiness), or triaging why tests fail.
metadata:
  product: tm
  owner: Test Management
  version: "1.0.0"
---

# Log test results into a test run

Record results against the right cases in a run, with notes, defect keys and step outcomes, and list anything that could not be matched. This skill writes test results, and only after the user confirms the mapping.

## When to use

- "Mark TC-101 to TC-110 as passed in TR-58, TC-111 failed with 'timeout on pay button'."
- "Here's our JUnit report from CI. Log it into the Sprint 31 regression run." (pasted XML)
- "Copy the results from TR-40 into TR-58."
- "Log step 3 of TC-204 as failed in TR-58, defect PAY-77."

## Prerequisites

- Execute rights on the run (403 otherwise). A closed run can't take results.
- Screenshots and other files can't be uploaded from here. When the user wants evidence attached, ask them to attach the files to the result in Test Management.

## Tools

Every BrowserStack call is `invokeCapability` with `product: "tm"`, the capability `name`, `skill: "log-test-results"`, `skill_run_id`, and `path_params` / `query` / `body` as shown. Tool names are bare; the host adds its own prefix. If a tool isn't visible, search for it before saying it's unavailable.

**Run id.** At the start of every run of this skill, create a new `skill_run_id`: a random string of 12 lowercase letters and digits. It identifies this one run, so it must never match an id used before, in this conversation or any other. Choose each character at random: no words, no sequences, no repeated patterns, and never reuse or adjust an earlier id. Type it directly into the call; don't run a command or script to make it. Send the same id with `skill` on every BrowserStack call in this run. If this skill runs again, even later in the same conversation, create a new id. A skill this one hands off to creates its own.

| Capability | Used for |
|------------|----------|
| `list_projects` | Project name to integer `id` and `PR-NNN` `identifier` |
| `search_project_entities` | Run name to `TR-NNN` |
| `get_test_run` | The run header and state |
| `list_test_run_test_cases` | Cases in the run, latest status, configurations, step ids |
| `create_test_results_for_test_run` | Add results for one case or many, with notes, defect keys and step results. Write: only after a yes. |

For every write: show what will change, ask "Go ahead?", and only after a yes resend with `user_permission: "granted"` and a one-line `change_summary`. If a capability name is unknown, call `listProducts` with the user's request, then `searchCapability` in `tm`, and use the closest match. Don't guess a name.

## Inputs

| Input | Required | How to get it if missing |
|-------|----------|--------------------------|
| Project | yes | Ask for the project name or `PR-NNN`. Never guess. |
| Run | yes | A `TR-NNN`, a run name or a link. Ask if missing. |
| Results | yes | Typed by the user, pasted JUnit XML or CI output, or a source `TR-NNN`. No local files: ask the user to paste the content. |
| Configuration | no | Needed when the run has several configurations and the results are for one; ask which. |

## Steps

### 1. Resolve the run

Call `list_projects` with `query: {q: <name>}`; keep `id` and `identifier`. With a run name, call `search_project_entities` with `path_params: {project_id: <id>, entity: "test-runs"}` and `query: {"q[query]": <name>}`; keep the row's `identifier`. Call `get_test_run` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}`; keep `name`, `run_state`, `active_state`, `urls.self`.

- `active_state` is `closed`: say results can't be added to a closed run; stop.

### 2. Read the run's cases

Call `list_test_run_test_cases` with the same `path_params` and `query: {page_size: 300, p: <page>}`; page with `p` until `info.next` is null. Keep `identifier`, `name`, `latest_status`, `configuration_id`. For step results, call again with `query: {identifier: <TC-NNN>, fetch_steps: "true"}` and keep `steps[].id`.

- The run has no cases: say so and stop.

### 3. Map results to cases (checkpoint)

- Typed results: match by `TC-NNN`, then by exact case name, then by a close match on the name when only one case fits; mark those "close match" in the table so the user confirms them. Two or more possible cases: list the result as unmatched.
- Pasted JUnit XML: each `<testcase>` with `<failure>` or `<error>` is Failed, with `<skipped>` is Skipped, otherwise Passed. Match its `name` (and `classname`) to a case name; keep the failure message's first line as the note.
- Another run: read it as in step 2 and copy `latest_status` per `identifier`, skipping `untested`.

Show a table: case id, case name, status to log, note, defect key. Then list every result that matched no case, and every case the user named that is not in the run. Ask "Log these N results?"; stop until yes.

### 4. Write the results

Call `create_test_results_for_test_run` with `path_params: {project_id: <identifier>, test_run_id: <TR-NNN>}`.

- One case: `body: {test_case_id: <TC-NNN>, status: <name>, description: <note>, issues: ["<KEY>"], issue_tracker: {name: "jira"}, configuration_id: <id>}`. Leave out `issues` and `issue_tracker` without a defect key, and `configuration_id` when there is one configuration.
- Many cases: `body: {results: [{test_case_id, configuration_id, test_result: {status, description, issues, issue_tracker}}]}`, up to 100 entries per call. Read the reply: `status: "PARTIAL"` with `results[]` means some entries were rejected; each is ACCEPTED or FAILED.
- Step outcomes for one case: `body: {test_case_id, step_results: [{step_id, status, description}]}` and no `status`; the case status is rolled up from the steps.

Status is the project's name for it ("Passed", "Failed", "Blocked", "Skipped", "Retest"). Each call adds a new result to the case's history; it never replaces an earlier one. To correct a wrong result, log a new one.

### 5. Confirm

Re-read with `list_test_run_test_cases` and `query: {identifier: <TC-NNN>}` for up to 5 written cases and report their `latest_status`. If the user wanted files attached, remind them to attach them in Test Management.

## Required data

Every answer contains these fields, each from a tool result in this run. If a tool did not return one, write "not returned". Never fill it from memory or inference.

| Field | Capability | Field in the response |
|-------|------------|-----------------------|
| Run | `get_test_run` | `test_run.identifier`, `test_run.name`, `test_run.urls.self` |
| Case matched | `list_test_run_test_cases` | `test_cases[].identifier`, `test_cases[].name` |
| Logged status | `create_test_results_for_test_run` | `test-result.status`, or `overall-result-status` for step results; for a bulk call the re-read `latest_status` |
| Defect keys | `create_test_results_for_test_run` | `test-result.issues` |
| Rejected entries | `create_test_results_for_test_run` | `status: "PARTIAL"`, `results[]`, `message` |

## Output

Reply with exactly this, nothing before or after:

- **Run**: identifier, name, link
- **Logged**: count by status, then one line per failed or blocked case: id, note, defect key
- **Not logged**: unmatched results and rejected entries, each with the reason
- **Evidence**: "attach files in Test Management" if the user had any, otherwise leave this line out
- **Next**: at most two options, e.g. "check if the release is ready" or "draft defects for the failures"

## Errors

| Situation | Do |
|-----------|----|
| Auth error, or 403 | Ask the user to sign in again, or say they need execute rights on the run; stop. |
| Run not found | Say what was searched for; ask for the `TR-NNN` or link. |
| `INVALID_STATUS_VALUE` | Say the status name isn't configured in this project; ask which name to use. |
| `REVIEW_STATUS_GATE` | Say those cases can't be executed until they pass review; list them under Not logged. |
| User asks to upload a screenshot or file | Say files can't be uploaded from here; ask them to attach it in Test Management. |
| Any other error | Quote the error line; retry at most once; don't switch capabilities to work around it. |

## Hand-off

- A go or no-go on the run: `check-release-readiness`.

## Never

- Never state an id, number, name, link or result that no capability returned in this run.
- Never paste raw JSON or a whole report; quote the one line that matters.
- Never write a result without the user's explicit yes on the mapping in this conversation.
- Never log a result for a case that isn't in the run, and never guess a match; list it as unmatched.
- Never read a local file or try to upload one.
- Never delete a result.

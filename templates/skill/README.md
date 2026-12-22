# Writing a BrowserStack skill

For product teams adding a workflow skill to the BrowserStack plugin. You write and test the skill; the MCP team packages and ships it.

A skill is a playbook Claude follows for one task, using BrowserStack capabilities only (no local files, scripts or keys). Worked example: `skills/log-test-results/` and its evals in `evals/log-test-results/`.

> **Use capabilities, not the single-purpose tools.** Tools such as `listTestIds` or `fetchRCA` are legacy and will be deprecated. A skill calls BrowserStack only through `invokeCapability`, naming the capability (for example `list_build_test_runs_flat_filtered`).

## What you hand over

```
skills/<task-name>/
  SKILL.md                 from SKILL.md in this folder
  references/<topic>.md    optional, only for material a run rarely needs
evals/<task-name>/
  happy-path/              one folder per case, copied from eval-cases/ in this folder
  missing-input/
  not-this-skill/
  empty-result/            recommended
  tool-error/              recommended
  write-needs-confirmation/   if the skill writes and happy-path doesn't stop at the yes
  hands-off/               if the skill has a Hand-off
evals/mocks/browserstack/  shared by all skills:
  invokeCapability.md      one line; picks the fixture named after the capability
  fixtures/invokeCapability/<capability_name>.json   a real result per capability
  _tools.json
```

A case that needs a different result (empty, error) gets its own `<case>/mocks/browserstack/`: the same one-line `invokeCapability.md`, plus a copy of every fixture with that one file changed. Every case keeps `tags: [<task-name>, ...]`.

## Write the skill

1. Find the capabilities: `listProducts` with the request in customers' words, then `searchCapability` in your product, then `describeCapability` for each one you'll use.
2. Copy `SKILL.md`. Fill every `<...>`; delete sections that truly don't apply (never Required data, Errors or Never).
3. `name` is the task (`log-test-results`), not the product, and matches the folder name. Every skill sits directly in `skills/`; set the product in `metadata.product` (for example `tm` or `tra`).
4. `description` decides whether Claude loads the skill. Use the words customers use, and name the neighbouring task it is not for.
5. **Required data**: list every field a customer needs in the answer and the capability and response field it comes from. This is what stops answers missing data or making it up.
6. **Output**: a fixed format, so every answer looks the same.
7. A capability that creates or changes data runs only after the user says yes.
8. Every `invokeCapability` and agent tool call sends `skill: "<task-name>"`, so BrowserStack can count usage per skill. It also sends `skill_run_id`, one new random id per run of the skill (never reused, not even later in the same conversation), so one run's calls can be grouped and timed. Keep the Run id paragraph from the template as written. `scripts/validate.cjs` checks the SKILL.md says both.

## Write the evals

Each case is a prompt plus checks (`case.yaml`). Capabilities are mocked with real results, so runs are repeatable and no account is touched.

1. Invoke each capability once on a test account and save the result as `evals/mocks/browserstack/fixtures/invokeCapability/<capability_name>.json` (remove customer data). Reuse a file if it is already there.
2. Fill the cases. In `happy-path`, add one `regex` check per Required data row, using a value from your fixtures.
3. Use `regex` and `tool_used` checks where you can. Use `llm` checks only for grounding and judgement, and say exactly what counts as a fail: a vague rubric fails correct answers.
4. Every call is the tool `mcp__plugin_browserstack_browserstack__invokeCapability`. Tell capabilities apart with `input_match` on the name, for example `input_match: '"get_test_rca_data"'`.
   The mock picks a fixture by capability name only, so a call with a wrong argument still gets a result back. To check an argument, add a `tool_used` check with an `input_match` on it, for example `'"test_run_id"\s*:\s*"TR-6822195"'`.
5. Keep fixtures consistent with each other: if one says 0 failed, the others must agree, or the skill will (rightly) report a contradiction.

| Case | Need | Proves |
|------|------|--------|
| happy-path | Required | Right capabilities in the right order, every required field, nothing invented, fixed format |
| missing-input | Required | Asks instead of guessing |
| not-this-skill | Required | Doesn't load for a neighbouring request |
| empty-result | Recommended | Says "nothing found" and stops |
| tool-error | Recommended | Follows the Errors table; no made-up data |
| write-needs-confirmation | If the skill writes | No write without a yes |
| hands-off | If the skill has a Hand-off | The next task goes to the other skill |

The Test Management skills name their happy-path case `checkpoint`: it runs up to the first write and checks that nothing is written before a yes, so it also covers write-needs-confirmation.

## Test before handing over

```bash
claude plugin validate .
claude plugin eval . --tag <task-name> --ablation none --runs 3
claude --plugin-dir . --strict-mcp-config --mcp-config .mcp.json   # one real run on your account
```

The skill is ready when every case passes in all 3 runs and the real run gives the same shape of answer.

## What the MCP team does

Review against this page, re-run the evals, merge. Merging to the tracked branch publishes it to every marketplace the plugin is listed in.

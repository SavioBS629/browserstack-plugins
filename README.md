# BrowserStack plugin

The BrowserStack plugin for AI agents: Claude Code, Cursor, Codex and Kiro. Ask your agent whether a release is ready to ship, which tests a code change affects, or to log results and tidy your test repository, and it does the work in BrowserStack Test Management for you.

## What's included

- **The hosted BrowserStack MCP server** (`https://mcp.browserstack.com/mcp`), which connects the agent to your BrowserStack account. See the [BrowserStack MCP server docs](https://www.browserstack.com/docs/browserstack-mcp-server).
- **Workflow skills** in [`skills/`](skills/), which teach the agent how to carry out common testing jobs end to end.

## What you need

- A BrowserStack account with access to [Test Management](https://www.browserstack.com/test-management).
- One of the supported agents below.

## Skills

| Skill | When to use it | Try asking |
|---|---|---|
| [`check-release-readiness`](skills/check-release-readiness/SKILL.md) | Get a go or no-go call for a release from its test plan or runs, with pass rate and blockers by area. | "Is test plan TP-123 ready to ship?" |
| [`plan-release-testing`](skills/plan-release-testing/SKILL.md) | Create a test plan for a release, sprint or epic, with a run per testing type and a coverage map. | "Plan smoke, regression and new-feature testing for release 2.1." |
| [`analyse-change-impact`](skills/analyse-change-impact/SKILL.md) | Find the test cases a code change affects and build a regression run for it. | "Which test cases does this diff affect? Build a regression run." |
| [`sync-tests-with-requirement`](skills/sync-tests-with-requirement/SKILL.md) | Match test cases to a story or PRD, update outdated ones and draft missing ones. | "Sync our test cases with this requirement." |
| [`log-test-results`](skills/log-test-results/SKILL.md) | Record pass, fail or blocked results in a test run, including from JUnit XML or CI output. | "Log these JUnit results into run TR-456." |
| [`clean-up-test-repository`](skills/clean-up-test-repository/SKILL.md) | Find duplicates, flag poorly written cases, standardise fields and archive stale cases. | "Clean up the Checkout folder: duplicates and badly written cases." |

## What the agent can do in your BrowserStack account

The MCP server acts with the permissions of the BrowserStack account you sign in with. Besides reading projects, test cases, plans, runs and results, the skills can:

- **Create** test cases, test runs and test plans.
- **Change** test cases, test runs and their results.
- **Move** stale test cases to an archive folder. The skills never delete test cases.
- **Run BrowserStack AI agents**, for example to select tests for a run or find duplicate test cases. Some agents save their output in your project as soon as they run.

Every skill shows what it is about to change and waits for your confirmation before it creates, changes or moves anything, or runs an agent that saves its output.

## Install

### Claude Code

1. Add this repository as a marketplace and install the plugin:
   ```
   /plugin marketplace add browserstack/browserstack-plugins
   /plugin install browserstack@browserstack
   ```
2. Run `/mcp`, select **plugin:browserstack:browserstack**, and sign in to BrowserStack in your browser.
3. Ask one of the questions in the table above.

### Cursor

Until the plugin is listed in the Cursor Marketplace, copy it into Cursor's local plugins folder:

```bash
git clone https://github.com/browserstack/browserstack-plugins
mkdir -p ~/.cursor/plugins/local
rsync -a --exclude .git browserstack-plugins/ ~/.cursor/plugins/local/browserstack/
```

Run **Developer: Reload Window**, sign in to the **browserstack** MCP server when asked, and ask one of the questions in the table above.

### Codex

Add the plugin from GitHub with the Codex CLI:

```bash
codex plugin marketplace add browserstack/browserstack-plugins
codex plugin add browserstack@browserstack
```

Sign in to BrowserStack when prompted, then ask one of the questions in the table above.

### Kiro

Install the plugin as a power from a copy of this repository:

```bash
git clone https://github.com/browserstack/browserstack-plugins
kiro-cli powers install ./browserstack-plugins
```

Sign in to BrowserStack when prompted, then ask one of the questions in the table above.

### Other agents

To add only the MCP server, follow the setup steps for your client in the [BrowserStack MCP server docs](https://www.browserstack.com/docs/browserstack-mcp-server).

## Update

- **Claude Code:** `/plugin marketplace update browserstack`, then update the plugin from `/plugin`.
- **Cursor:** pull the repository and run the same `rsync` command again, then reload the window.
- **Codex:** `codex plugin marketplace upgrade browserstack`.
- **Kiro:** pull the repository and run the same `kiro-cli powers install` command again.

## Development

### Repository layout

```
.claude-plugin/plugin.json        Claude manifest
.claude-plugin/marketplace.json   Claude marketplace
.cursor-plugin/plugin.json        Cursor manifest
.agents/plugins/marketplace.json  Codex marketplace
plugin.json                       Codex and Kiro manifest (agent-plugins.org)
.mcp.json                         MCP server for Claude and Cursor (type http)
mcp.json                          MCP server for Codex and Kiro (type streamable-http)
skills/<task-name>/SKILL.md       one folder per skill; metadata.product names the product
evals/<task-name>/<case>/         eval cases for each skill
evals/mocks/browserstack/         shared mocks built from real results
templates/skill/                  skill and eval templates to copy
scripts/validate.cjs              checks the manifests agree and the skills follow the layout
scripts/sync-version.cjs          keeps one version in every manifest
```

### Try your changes

```bash
git clone https://github.com/browserstack/browserstack-plugins
claude --plugin-dir ./browserstack-plugins
```

### Add a skill

Follow [`templates/skill/README.md`](templates/skill/README.md). Put the skill in `skills/<task-name>/`, without a product folder, and set `metadata.product`. Every host finds it there, so no manifest change is needed.

### Test

```bash
node scripts/validate.cjs
claude plugin validate .
claude plugin eval . --tag <task-name> --ablation none --runs 3
```

## Support

- Docs: [BrowserStack MCP server](https://www.browserstack.com/docs/browserstack-mcp-server)
- Email: support@browserstack.com
- Privacy policy: https://www.browserstack.com/privacy

## License

[AGPL-3.0](LICENSE)

# BrowserStack plugin

Workflow skills for BrowserStack on top of the hosted BrowserStack MCP server (`https://mcp.browserstack.com/mcp`). One plugin for Claude (claude.ai, Cowork, Claude Code), Cursor, OpenAI (ChatGPT, Codex) and Kiro.

Skills call BrowserStack through capabilities (`invokeCapability`) and, for Test Management AI agents, `testManagementAIAgents`. They read and change data in your BrowserStack account only after you sign in with OAuth, and ask before any change. Privacy policy: https://www.browserstack.com/privacy. Support: support@browserstack.com.

## Install

Claude Code:

```
/plugin marketplace add browserstack/browserstack-plugins
/plugin install browserstack@browserstack
```

On first use, sign in to BrowserStack when your client asks.

## Layout

```
.claude-plugin/plugin.json      Claude manifest
.claude-plugin/marketplace.json /plugin marketplace add
.cursor-plugin/plugin.json      Cursor manifest
.agents/plugins/marketplace.json Codex marketplace
plugin.json                     OpenAI / Kiro manifest (agent-plugins.org)
.mcp.json                       Claude, Cursor: type http
mcp.json                        OpenAI, Kiro: type streamable-http
skills/<task-name>/SKILL.md     every skill one level deep; metadata.product says which product
evals/mocks/browserstack/       shared mocks: real capability results
evals/<task-name>/<case>/case.yaml
templates/skill/                skeleton and eval templates to copy
scripts/validate.cjs            manifests agree; skills flat, named after their folder, with metadata.product
scripts/sync-version.cjs        one version in every manifest
```

## Add a skill

Follow `templates/skill/README.md`. Put the skill in `skills/<task-name>/` (no product folders) and set `metadata.product`. Every host finds it there; no manifest change is needed.

## Test

```bash
node scripts/validate.cjs
claude plugin validate .
claude plugin eval . --tag <task-name> --ablation none --runs 3
claude --plugin-dir . --strict-mcp-config --mcp-config .mcp.json   # one real run
```

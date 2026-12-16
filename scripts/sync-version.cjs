#!/usr/bin/env node
// Sets one version in every manifest: node scripts/sync-version.cjs 0.2.0
const fs = require("fs");
const path = require("path");

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version || "")) {
  console.error("Usage: node scripts/sync-version.cjs <major.minor.patch>");
  process.exit(1);
}

const root = path.join(__dirname, "..");
for (const file of [".claude-plugin/plugin.json", ".cursor-plugin/plugin.json", "plugin.json"]) {
  const full = path.join(root, file);
  const json = JSON.parse(fs.readFileSync(full, "utf8"));
  json.version = version;
  fs.writeFileSync(full, JSON.stringify(json, null, 2) + "\n");
  console.log(`${file} -> ${version}`);
}

// The MCP configs tell the server which plugin release is calling.
for (const file of [".mcp.json", "mcp.json"]) {
  const full = path.join(root, file);
  const json = JSON.parse(fs.readFileSync(full, "utf8"));
  json.mcpServers.browserstack.headers = { "X-BrowserStack-MCP-Source": `plugin/${version}` };
  fs.writeFileSync(full, JSON.stringify(json, null, 2) + "\n");
  console.log(`${file} header -> plugin/${version}`);
}

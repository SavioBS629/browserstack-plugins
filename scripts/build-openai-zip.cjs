#!/usr/bin/env node
// Builds the ZIP that OpenAI's plugin directory (ChatGPT, Codex) takes as an upload.
// OpenAI refuses an MCP server with custom headers, so the copy of mcp.json in the ZIP
// drops them; the repository keeps them for the other hosts.
// Output: dist/browserstack-openai-<version>.zip. dist/ is not committed.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

process.chdir(path.join(__dirname, ".."));

const INCLUDE = ["plugin.json", "skills", "assets", "README.md", "LICENSE"];
const { version } = JSON.parse(fs.readFileSync("plugin.json", "utf8"));
const stage = path.join("dist", "openai");
const out = path.join("dist", `browserstack-openai-${version}.zip`);

fs.rmSync(stage, { recursive: true, force: true });
fs.rmSync(out, { force: true });
fs.mkdirSync(stage, { recursive: true });

for (const item of INCLUDE) {
  fs.cpSync(item, path.join(stage, item), { recursive: true });
}

const mcp = JSON.parse(fs.readFileSync("mcp.json", "utf8"));
for (const server of Object.values(mcp.mcpServers)) delete server.headers;
fs.writeFileSync(path.join(stage, "mcp.json"), JSON.stringify(mcp, null, 2) + "\n");

execFileSync("zip", ["-qrX", path.resolve(out), "."], { cwd: stage });
fs.rmSync(stage, { recursive: true, force: true });
console.log(`Built ${out}`);

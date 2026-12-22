#!/usr/bin/env node
// Checks the manifests agree with each other and with the skills and evals folders.
const fs = require("fs");
const path = require("path");

// Work from the repo root, so every file below is read by its fixed path in the repo.
process.chdir(path.join(__dirname, ".."));
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const errors = [];

const manifests = {
  claude: read(".claude-plugin/plugin.json"),
  cursor: read(".cursor-plugin/plugin.json"),
  portable: read("plugin.json"),
};

// One name and one version everywhere.
for (const key of ["name", "version"]) {
  const values = new Set(Object.values(manifests).map((m) => m[key]));
  if (values.size !== 1) errors.push(`"${key}" differs across manifests: ${[...values].join(", ")}`);
}
if (manifests.claude.name !== "browserstack") errors.push('plugin name must stay "browserstack"');

// Skills sit one level deep, skills/<name>/SKILL.md, which every host reads by default.
for (const host of ["claude", "cursor"]) {
  if (manifests[host].skills) errors.push(`${host} manifest must not list skill folders; skills/ is read by default`);
}

// Every host connects to the same hosted server.
const urls = new Set([".mcp.json", "mcp.json"].map((f) => read(f).mcpServers?.browserstack?.url));
if (urls.size !== 1) errors.push(`.mcp.json and mcp.json point at different servers: ${[...urls].join(", ")}`);

// Every host sends the plugin header with the current version, so the server can tell plugin calls apart.
const expectedSource = `plugin/${manifests.claude.version}`;
for (const file of [".mcp.json", "mcp.json"]) {
  const header = read(file).mcpServers?.browserstack?.headers?.["X-BrowserStack-MCP-Source"];
  if (header !== expectedSource) errors.push(`${file} must send X-BrowserStack-MCP-Source: ${expectedSource} (has ${header})`);
}

// Each host's marketplace file is present.
for (const file of [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"]) {
  if (!fs.existsSync(file)) errors.push(`${file} is missing`);
}

const skillsDir = "skills";
let count = 0;
for (const skill of fs.readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const where = `skills/${skill.name}`;
  const file = path.join(skillsDir, skill.name, "SKILL.md");
  if (!fs.existsSync(file)) {
    errors.push(`${where} has no SKILL.md (skills must not be nested in product folders)`);
    continue;
  }
  count++;
  if (!fs.existsSync(path.join("evals", skill.name))) errors.push(`${where} has no evals/${skill.name}/`);
  const text = fs.readFileSync(file, "utf8");
  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const field = (re) => front && (front[1].match(re) || [])[1];
  const name = field(/^name:\s*(.+)$/m);
  if (!name) errors.push(`${where}/SKILL.md has no name`);
  else if (name.trim() !== skill.name) errors.push(`${where}: name "${name.trim()}" must match its folder`);
  if (!field(/^description:\s*(.+)$/m)) errors.push(`${where}/SKILL.md has no description`);
  if (!field(/^\s+product:\s*(\S+)/m)) errors.push(`${where}/SKILL.md has no metadata.product`);
  if (!field(/^\s+owner:\s*(.+)$/m)) errors.push(`${where}/SKILL.md has no metadata.owner`);
  if (!text.includes(`skill: "${skill.name}"`)) errors.push(`${where}/SKILL.md must tell every call to send skill: "${skill.name}"`);
  if (!/\*\*Run id\.\*\* At the start of every run of this skill, create a new `skill_run_id`/.test(text) || !/never reuse or adjust an earlier id/.test(text) || !/don't run a command or script to make it/.test(text))
    errors.push(`${where}/SKILL.md must have the template's Run id paragraph (a new random skill_run_id per run, never reused, typed directly)`);
}

if (errors.length) {
  console.error(errors.map((e) => `- ${e}`).join("\n"));
  process.exit(1);
}
console.log(`OK: ${count} skill(s)`);

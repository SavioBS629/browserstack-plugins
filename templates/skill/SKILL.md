---
# Folder name = name. Lowercase, hyphens, a task verb: "log-test-results", not "tra" or "automate".
name: <task-name>
# What it does + when to use it (the user's own words) + what it is not for. One paragraph, <= 1024 chars.
# This is the only part Claude sees before it decides to load the skill, so trigger phrases matter most.
description: <Does X for Y.> Use when the user <says/asks/pastes ...>. Not for <neighbouring task>, which is <other-skill or tool>.
# Optional. Not read by Claude; used by us to route reviews and track changes.
metadata:
  product: <product code, e.g. tm or tra>
  owner: <product team>
  version: "1.0.0"
---

# <Task in plain words>

<One or two sentences: the outcome the user gets.> This skill <only reads data | creates or changes <what>, and only after the user confirms>.

## When to use

<!-- 3-5 requests in customers' own words. Each one becomes an eval prompt. -->
- "<request>"
- "<request>"

## Prerequisites

<!-- Optional: delete if any signed-in BrowserStack user can run it. -->
- <Product access or plan needed, e.g. "a <product> subscription">. If a tool returns a permission or plan error, say so in one line and stop; don't try another route.

## Tools

Call BrowserStack through capabilities, not the older single-purpose tools (those are legacy and will be deprecated). Every call is `invokeCapability` with `product`, the capability `name` , `skill: "<task-name>"` (this skill's name, so usage is counted per skill) and `skill_run_id` (see Run id; send both on agent tool calls too); find names with `listProducts` + `searchCapability` and read each contract with `describeCapability` while writing the skill. Tool names are bare; the host adds its own prefix. If a tool isn't visible, search for it before saying it's unavailable.

**Run id.** At the start of every run of this skill, create a new `skill_run_id`: a random string of 12 lowercase letters and digits. It identifies this one run, so it must never match an id used before, in this conversation or any other. Choose each character at random: no words, no sequences, no repeated patterns, and never reuse or adjust an earlier id. Type it directly into the call; don't run a command or script to make it. Send the same id with `skill` on every BrowserStack call in this run. If this skill runs again, even later in the same conversation, create a new id. A skill this one hands off to creates its own.

| Capability | Used for |
|------------|----------|
| `<capability_name>` | <what this skill uses it for> |
| `<write_capability_name>` | <what it changes>. Write: only after the user confirms, then resend with `user_permission: "granted"` and a `change_summary`. |

If `invokeCapability` says a capability name is unknown, call `listProducts` with the user's request, then `searchCapability` in `<product>`, and use the closest match. Don't guess a name.

## Inputs

| Input | Required | How to get it if missing |
|-------|----------|--------------------------|
| <e.g. build> | yes | Ask for the project and build name, or a dashboard link. Never guess. |
| <e.g. status filter> | no | Default: `<value>`. |

## Steps

### 1. <Resolve the input>

- <Case A>: call `<capability_name>` with `<arg>`.
- <Case B>: call `<capability_name>` with `<arg>`.
- Neither: ask, then stop.

Keep: `<id or field the next step needs>`.

### 2. <Fetch the data>

Call `<capability_name>` with `path_params: {...}`, `query: {...}` or `body: {...}`.

- Empty result: say so in one line and stop.
- More than <N> items: <group / take the top N / ask which>.

### 3. <Get the detail / do the action>

Call `<capability_name>` with ...

<!-- For a write: show what will change, ask "Go ahead?", invoke the write capability only after a yes. -->

## Required data

Every answer must contain these fields. Each comes from a tool result in this run; if a tool did not return it, write "not returned". Never fill it from memory or inference.

| Field | Capability | Field in the response |
|-------|-------------|-----------------------|
| <Build name and number> | `<capability_name>` | `<json path>` |
| <Failed / total> | `<capability_name>` | `<json path>` |
| <Root cause> | `<capability_name>` | `<json path>` |

## Output

Reply with exactly this, nothing before or after:

- **<Label>**: <what goes here>
- **<Label>**: <what goes here>
- **Next**: at most two options the user can pick.

## Errors

| Situation | Do |
|-----------|----|
| Tool returns an auth error | Tell the user to sign in to BrowserStack again; stop. |
| Tool returns not found | Say what was searched for and ask for a link or exact name. |
| Tool fails for another reason | Quote the error line; don't retry more than once; don't switch tools to work around it. |
| <Product-specific case> | <What to do> |

## Hand-off

<!-- Optional: delete if the skill stands alone. -->
- When the user then wants <next task>, use the `<other-skill>` skill instead of doing it here.

## Never

- Never state an id, number, URL, name or cause that no tool returned in this run.
- Never paste raw JSON or full logs; quote the one line that matters.
- Never invoke a write capability without the user's explicit yes in this conversation.
- <Product-specific rule, e.g. "never pass session ids to fetchRCA">.

<!-- Keep anything every run needs (rules, checklists) in this file: reading a separate file can stop for a permission prompt in some hosts. Only material a run rarely needs (long glossaries, examples) goes in references/<topic>.md, linked from the step that needs it. Keep this file under ~200 lines. -->

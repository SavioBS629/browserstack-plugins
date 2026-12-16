# Test case writing rules

Used by step 3 of `clean-up-test-repository`. A case that breaks any rule is flagged with the rule's number. If the user's team has its own rules, use theirs instead and say so.

| # | Rule | Flag when |
|---|------|-----------|
| 1 | The title says what is checked and under which condition, in one line. | The title is one or two words ("Login", "Test 3"), or is a copy of another case's title. |
| 2 | One case checks one behaviour. | The steps verify several unrelated outcomes, or the title joins two checks with "and". |
| 3 | Every step is one action the tester can do. | A step holds several actions, or says "verify everything works" or "test the page". |
| 4 | Every step that checks something has an expected result. | A step's result is empty, "works", "as expected", "OK" or "pass". |
| 5 | Expected results can be observed and checked. | A result has no visible outcome, value or message to compare against. |
| 6 | Preconditions are stated, not hidden in step 1. | Step 1 is set-up (log in, create a user, seed data) and preconditions are empty. |
| 7 | Test data is concrete or comes from a dataset. | A step says "enter valid data" or "use a test user" with no values and no dataset. |
| 8 | No steps are missing. | The case has no steps at all, or skips from set-up straight to the final check. |

When proposing a rewrite, keep the case's meaning and its id. Change only what the flagged rule needs. Show the before and after side by side.

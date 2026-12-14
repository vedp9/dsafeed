# Specs

`specs/` describes how DSA Feed behaves today. `changes/<name>/` holds one proposed change:
`proposal.md` (why), `specs/` (requirements as WHEN/THEN scenarios), `design.md`, `tasks.md`.
A change is done when its scenarios have passing tests in CI. Then its spec delta is merged into
`specs/` and the change folder moves to `changes/archive/`.

# Doctor_Child — Documentation Index

Reference documentation for the Doctor_Child backend — a pediatric health
platform with an AI-to-Doctor escalation system.

## Contents

| Doc | What it covers |
|---|---|
| [tech-stack.md](./tech-stack.md) | Tech stack, layered architecture, key modules, and known gaps/stubs |
| [top-level-directory.md](./top-level-directory.md) | What each top-level directory and config file is for |
| [Entry_points.md](./Entry_points.md) | Main entry points (process, npm scripts, HTTP routes) and external dependencies |
| [code-inventory.md](./code-inventory.md) | Index of all files, functions, and HTTP endpoints with line links |
| [prompt_improvement.md](./prompt_improvement.md) | Prompt/task pattern: scoped fix, verify-before-act, constrained output |
| [architecture.md](./architecture.md) | Mermaid system architecture flowchart + consultation state machine |
| [er-diagram.md](./er-diagram.md) | Mermaid entity-relationship diagram of the Prisma data models |
| [compare.md](./compare.md) | ER diagram vs architecture diagram — how the two views differ |
| [dependency-graph.html](./dependency-graph.html) | Interactive D3 module dependency graph (open in a browser) |
| [sequence-escalation.md](./sequence-escalation.md) | Mermaid sequence diagram of the AI-to-Doctor escalation user flow |
| [state-transition.md](./state-transition.md) | Consultation state machine, transition triggers, and RBAC rules |
| [trace_paths.md](./trace_paths.md) | Full code-path trace of `POST /api/ai-guidance/generate` with file paths + line numbers |
| [diagrams/](./diagrams/) | Standalone Mermaid diagram sources (`.mmd`) for individual rendering/export |

## Suggested reading order

1. **[tech-stack.md](./tech-stack.md)** — start here for the big picture.
2. **[top-level-directory.md](./top-level-directory.md)** — find your way around the repo.
3. **[architecture.md](./architecture.md)** — see how the layers connect.
4. **[er-diagram.md](./er-diagram.md)** — understand the data model.
5. **[state-transition.md](./state-transition.md)** + **[sequence-escalation.md](./sequence-escalation.md)** — the core escalation flow, in rules and in sequence.
6. **[Entry_points.md](./Entry_points.md)** — reference for running and integrating.

> Mermaid diagrams render on GitHub and in VS Code's Markdown preview
> (with Mermaid support enabled).

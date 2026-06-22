# Diagrams

Standalone Mermaid diagram sources (`.mmd`). These are the raw diagrams extracted
from the docs so they can be rendered or exported individually (e.g. with the
Mermaid CLI or an online editor).

| File | Diagram | Embedded in |
|---|---|---|
| [architecture.mmd](./architecture.mmd) | System architecture flowchart | [../architecture.md](../architecture.md) |
| [consultation-state-machine.mmd](./consultation-state-machine.mmd) | Consultation state machine | [../architecture.md](../architecture.md) |
| [er-diagram.mmd](./er-diagram.mmd) | Entity-relationship diagram | [../er-diagram.md](../er-diagram.md) |
| [sequence-escalation.mmd](./sequence-escalation.mmd) | AI-to-Doctor escalation sequence | [../sequence-escalation.md](../sequence-escalation.md) |

## Rendering to images

With the Mermaid CLI (`npm i -g @mermaid-js/mermaid-cli`):

```bash
mmdc -i architecture.mmd -o architecture.svg
```

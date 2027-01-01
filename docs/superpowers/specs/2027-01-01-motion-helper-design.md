# motion-helper: design

**Intent:** a Claude Code plugin so Claude writes and reviews Motion animations accurately.

**Goals:** a write skill and a review skill for React, plain JavaScript and Vue; short
references checked against the Motion 15.1.0 source.

**Non-goals:** no MCP servers, hooks or agents; no Motion+ / AI Kit material; not a
contributor tool for the Motion repository.

**Constraints:** unofficial, and says so. Reference notes are written in our own words.

**Approaches**
- Skills with reference files (picked): small, offline, easy to update.
- MCP server serving live docs: more current, but needs hosting and upkeep.
- Contributor plugin for the Motion repo: a different audience.

**Left to the builder:** file layout inside the standard plugin structure, reference wording.

**Added later (2027-01-01):** a `confetti` skill for canvas-confetti, a separate library.

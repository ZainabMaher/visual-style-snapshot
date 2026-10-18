<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Concept Atlas lives in src/atlas: maps/graph in localStorage, binary files in IndexedDB (storage.ts) — local-first, no backend required.

- Canvas decorations use separate React Flow node types without relationship handles, so knowledge semantics remain independent.
- Serialize rich edge details and decoration dimensions through shared normalization/conversion functions to keep legacy maps compatible.
- UI translation uses a locale provider and translation keys; user data remains untouched by language changes.
- Retain IndexedDB binaries referenced by undo history or imported maps instead of eagerly deleting them, preventing broken shared references.

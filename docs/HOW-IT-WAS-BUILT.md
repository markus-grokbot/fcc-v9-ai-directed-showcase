# How this was built

The owner directed the work and made the decisions; AI coding models wrote most of the code and reviewed each other's output.

- **Direction and decisions:** the owner chose the structure (numbered sections in freeCodeCamp's study order), what each section shows, the shared workshop setting, and what is left out. Open questions were collected in a decision log and answered in batches.
- **Implementation:** pages, generators, tests and sample data were written by three tools working on separate folders: OpenCode (free models), Grok Build and Codex. Each task prompt confined the tool to one folder and asked for tests.
- **Cross-review:** work written by one tool was reviewed by another. Reviewers wrote findings to a file; the author or the integrator fixed what was accepted and the rest was recorded as declined or parked. Examples of what review caught: a double-escaped page title, a missing link on the start page, negative amounts accepted by a budget class, pages that covered less ground than the lesson they mirror.
- **Checks before anything is published:** the test suite (Node's built-in runner and Python's `unittest`), a scan for banned terms and personal names, a link allowlist, and a check that every page works under any path prefix.

Nothing here claims more than the code shows: sections marked "Planned" are plans, and all data is synthetic.

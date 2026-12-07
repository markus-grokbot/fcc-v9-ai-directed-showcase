# Section 6: Back-End Development and APIs

This section connects the workshop data to small, dependency-free HTTP APIs.

- `prime.js` provides gear tooth count helpers and input validation.
- `app.js` implements inventory, jobs, date, crew profile, and role-protected tool lending routes.
- `chat-handshake.js` exercises the existing WebSocket handshake and text-frame helpers. A live chat server is planned.
- `build-docs.js` calls the API in-process and generates the static route reference.
- `server.js` is an optional local server entry point.

Run the optional server from the repository root with `node sections/06-back-end-apis/server.js` (set `PORT` to choose another port). The login endpoint is a teaching stub and does not check passwords. Lending is held in memory and resets when the process restarts. Database-backed storage is planned for section 5.

Run the section tests with `node --test test/section-06-api.test.js`. Regenerate the API page with `node sections/06-back-end-apis/build-docs.js`.

# Contributing to dsviper-web-cdbe (Node)

Thanks for your interest in contributing.

## Reporting issues

Use [GitHub Issues](https://github.com/digital-substrate/dsviper-node-web-cdbe/issues).
Useful reports include the `@digitalsubstrate/dsviper` version, your platform / Node version, the
exact route, and (ideally) a small database that reproduces the problem.

## Submitting pull requests

1. Fork the repository and create a feature branch from the default branch
   (see the project's branch policy).
2. Keep the pure modules binding-free so they unit-test on their own: `src/html_renderer.mjs`,
   `src/urls.mjs` and `src/views.mjs` build HTML strings and must NOT import the binding. Only
   `src/html_documents_renderer.mjs` and `bin/server.mjs` touch `@digitalsubstrate/dsviper`.
3. Add tests under `test/` with the built-in `node:test` runner; run `npm test`. The pure tests
   need no binding; the request handlers are validated by running the app against a real database.
   Run `npm run typecheck` too: TypeScript checks every call into the binding against its
   declarations, in plain `.mjs` through JSDoc. A call on an untyped receiver is checked for
   nothing, so type what you add.

## Design notes

This is a **consumer-side** port of the Python `web-cdbe`: it adds nothing to the binding, it only
drives its public read/write surface. Keeping the routes and the renderer ~1:1 with the Python app
is a deliberate maintainability choice — Flask's `url_for` becomes `src/urls.mjs`, the Jinja2
templates become the `src/views.mjs` string functions, and `render_template` becomes `res.send`.

## License

By contributing you agree your contributions are licensed under the project's MIT License
(inbound = outbound). No CLA required.

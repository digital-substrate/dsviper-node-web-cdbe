// The three server-rendered pages — the Node twin of templates/*.html (Jinja2). Pure HTML5,
// no client JavaScript, exactly like web-cdbe. url_for(...) becomes the urls helper; the
// stylesheet is served by the express.static mount at /static.
import { urls } from './urls.mjs';

/**
 * What the abstractions page reads of a type - a binding Type satisfies it. Kept structural
 * so the views stay binding-free and testable with a plain object.
 * @typedef {{ runtimeId(): { encoded(): string }, representation(): string }} Abstraction
 */
/** @typedef {{ conceptRuntimeId: string, instanceId: string, name: string }} KeyRow */

/** @type {(title: string, body: string) => string} */
const page = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <link rel="stylesheet" type="text/css" href="/static/style.css">
  <title>${title}</title>
</head>
<body>
${body}
</body>
</html>`;

// abstractions.html — the database's concepts / clubs / any-concept, each linking to its keys.
/**
 * @param {Abstraction[]} types
 * @returns {string}
 */
export function abstractionsPage(types) {
    const rows = types.map((t) =>
        `    <tr>
      <td><a href="${urls.keys(t.runtimeId().encoded())}">${t.representation()}</a></td>
    </tr>`).join('\n');
    return page('Databases', `<h2>Database Contents</h2>
<table>
  <thead>
  <tr>
    <th>Abstractions</th>
  </tr>
  </thead>
  <tbody>
${rows}
  </tbody>
</table>`);
}

// keys.html — the instance keys of one abstraction, each linking to its documents.
/**
 * @param {string} name
 * @param {string} abstractionRuntimeId
 * @param {KeyRow[]} keys
 * @returns {string}
 */
export function keysPage(name, abstractionRuntimeId, keys) {
    const rows = keys.map((k) =>
        `    <tr>
      <td><a href="${urls.documents(abstractionRuntimeId, k.conceptRuntimeId, k.instanceId)}">${k.instanceId}</a></td>
      <td>${k.name}</td>
    </tr>`).join('\n');
    return page(`Keys for ${name}`, `<h2>Keys for ${name}</h2>
<table>
  <thead>
  <tr>
    <th>Instance ID</th>
    <th>Name</th>
  </tr>
  </thead>
  <tbody>
${rows}
  </tbody>
</table>
<hr>
<a href="${urls.abstractions()}">Abstractions</a>`);
}

// documents.html — the collapsible document tree (content is pre-rendered HTML), plus nav.
/**
 * @param {string} abstractionRuntimeId
 * @param {string} content
 * @returns {string}
 */
export function documentsPage(abstractionRuntimeId, content) {
    return page('Documents', `<h2>Attached Documents</h2>
<div class="details_indent">
  ${content}
</div>
<hr>
<a href="${urls.abstractions()}">Abstractions</a>
<a href="${urls.keys(abstractionRuntimeId)}">Keys</a>`);
}

// Pure unit over the string helpers and the page views — no binding, no server, so it runs
// everywhere (the binding-driven request handlers are validated by running the app on a real DB).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/html_renderer.mjs';
import { urls } from '../src/urls.mjs';
import { abstractionsPage, keysPage, documentsPage } from '../src/views.mjs';

describe('html_renderer', () => {
    it('wraps content in a classed span', () => {
        assert.equal(R.op('='), '<span class="clr_operator">=</span>');
        assert.equal(R.uuid('x'), '<span class="clr_uuid">x</span>');
        assert.equal(R.sp(), '&nbsp;');
    });
});

describe('urls', () => {
    it('builds each route', () => {
        assert.equal(urls.abstractions(), '/');
        assert.equal(urls.keys('a'), '/keys/a');
        assert.equal(urls.documents('a', 'c', 'i'), '/documents/a/c/i');
        assert.equal(urls.documentsNode('a', 'c', 'i', 'n'), '/documents_node/a/c/i/n');
        assert.equal(urls.update(), '/update');
    });
});

describe('views', () => {
    const fakeType = { runtimeId: () => ({ encoded: () => 'rid' }), representation: () => 'Raptor::Camera' };

    it('renders the abstractions page with a keys link', () => {
        const html = abstractionsPage([fakeType]);
        assert.match(html, /<a href="\/keys\/rid">Raptor::Camera<\/a>/);
        assert.match(html, /<title>Databases<\/title>/);
    });

    it('renders the keys page with a documents link', () => {
        const html = keysPage('Camera', 'aid', [{ conceptRuntimeId: 'c', instanceId: 'i', name: 'cam-1' }]);
        assert.match(html, /<a href="\/documents\/aid\/c\/i">i<\/a>/);
        assert.match(html, /cam-1/);
    });

    it('wraps pre-rendered document content', () => {
        const html = documentsPage('aid', '<div>TREE</div>');
        assert.match(html, /<div>TREE<\/div>/);
        assert.match(html, /href="\/keys\/aid"/);
    });
});

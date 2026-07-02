#!/usr/bin/env node
// Web CDBE — an Express app that builds a Commit Database Editor on top of @digitalsubstrate/dsviper.
// The Node twin of web-cdbe's app.py: pure HTML5, no client JavaScript. It opens the CommitDatabase
// pointed at by the `database.link` symlink and serves three views — abstractions, keys, documents —
// plus an in-place edit that commits a mutation back. Sync request handlers are event-loop-fine: the
// binding calls are in-process and fast; only the (Python-only) blocking network server is excluded.
import express from 'express';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dsviper from '../src/dsviper.mjs';
import { HtmlDocumentsRenderer } from '../src/html_documents_renderer.mjs';
import { abstractionsPage, keysPage, documentsPage } from '../src/views.mjs';
import { urls } from '../src/urls.mjs';

const {
    CommitDatabase, CommitStateBuilder, CommitMutableState,
    KeyNamer, ValueUUId, ValueKey, ValueSet, TypeKey, TypeSet,
    Type, TypeConcept, TypeClub, TypeAnyConcept, DocumentNode,
} = dsviper;

const FILENAME = 'database.link';
if (!fs.existsSync(FILENAME)) {
    console.log('* The symbolic link to the CommitDatabase is missing.');
    console.log(`use ln -sf <commit_database_path> ${FILENAME}`);
    console.log('\nRaptor demo:');
    console.log('$ ln -sf ~/Databases/Raptor/demo_sync_server.rapmc database.link');
    process.exit(1);
}
console.log(` * Database: ${fs.readlinkSync(FILENAME)}`);

const app = express();
app.use('/static', express.static(fileURLToPath(new URL('../static', import.meta.url))));
app.use(express.urlencoded({ extended: false }));

// The abstraction's display name — concept / club by their type name, any-concept as "Any".
function abstractionName(vprType) {
    if (vprType instanceof TypeConcept) return TypeConcept.cast(vprType).typeName().name();
    if (vprType instanceof TypeClub) return TypeClub.cast(vprType).typeName().name();
    if (vprType instanceof TypeAnyConcept) return Type.ANY.typeName().name();
    return '???';
}

function findNode(uuid, documentNodes) {
    for (const node of documentNodes) {
        const found = findNodeAux(uuid, node);
        if (found) return found;
    }
    return null;
}

function findNodeAux(uuid, node) {
    if (node.uuid().equals(uuid)) return node;
    if (node.isExpandable()) {
        for (const child of node.children()) {
            const found = findNodeAux(uuid, child);
            if (found) return found;
        }
    }
    return null;
}

// Coerce the posted string to the native the field expects (int64/uint64 → bigint, per the model).
function valueToNative(node, value) {
    if (node.isBoolean()) return !!value;
    if (node.isInteger()) return (node.isInt64() || node.isUint64()) ? BigInt(value) : parseInt(value, 10);
    if (node.isReal()) return parseFloat(value);
    return value;
}

const byRepresentation = (a, b) => {
    const ra = a.representation(), rb = b.representation();
    return ra < rb ? -1 : ra > rb ? 1 : 0;
};

app.get('/', (req, res) => {
    const db = CommitDatabase.open(FILENAME);
    try {
        const definitions = db.definitions();
        const types = [];
        for (const concept of definitions.concepts()) types.push(concept);
        for (const club of definitions.clubs()) types.push(club);
        for (const attachment of definitions.attachments()) {
            if (attachment.keyType().equals(Type.ANY_CONCEPT)) { types.push(Type.ANY_CONCEPT); break; }
        }
        types.sort(byRepresentation);
        res.send(abstractionsPage(types));
    } finally { db.close(); }
});

app.get('/keys/:abstractionRuntimeId', (req, res) => {
    const abstractionRuntimeId = ValueUUId.create(req.params.abstractionRuntimeId);
    const db = CommitDatabase.open(FILENAME);
    try {
        const definitions = db.definitions();
        const viperType = definitions.checkType(abstractionRuntimeId);
        const typeKey = new TypeKey(viperType);
        const collectedKeys = new ValueSet(new TypeSet(typeKey));
        const attachmentGetting = CommitStateBuilder.state(db, db.lastCommitId()).attachmentGetting();

        for (const attachment of definitions.attachments()) {
            if (attachment.typeKey().equals(typeKey)) collectedKeys.update(attachmentGetting.keys(attachment));
        }
        const keyNamer = new KeyNamer(definitions);
        const templateKeys = [];
        for (const key of collectedKeys) {
            const name = keyNamer.smartName(key, attachmentGetting) || '-';
            templateKeys.push({
                conceptRuntimeId: key.typeConcept().runtimeId().encoded(),
                instanceId: key.instanceId().encoded(),
                name,
            });
        }
        res.send(keysPage(abstractionName(viperType), abstractionRuntimeId.encoded(), templateKeys));
    } finally { db.close(); }
});

app.get('/documents/:abstractionRuntimeId/:conceptRuntimeId/:instanceId', (req, res) => {
    const abstractionRuntimeId = ValueUUId.create(req.params.abstractionRuntimeId);
    const conceptRuntimeId = ValueUUId.create(req.params.conceptRuntimeId);
    const instanceId = ValueUUId.create(req.params.instanceId);

    const db = CommitDatabase.open(FILENAME);
    try {
        const definitions = db.definitions();
        const concept = definitions.checkConcept(conceptRuntimeId);
        const key = ValueKey.create(concept, instanceId);
        const attachmentGetting = CommitStateBuilder.state(db, db.lastCommitId()).attachmentGetting();
        const doc = DocumentNode.createDocuments(key, attachmentGetting);

        const keyNamer = new KeyNamer(definitions);
        const renderer = new HtmlDocumentsRenderer(doc, abstractionRuntimeId, keyNamer, attachmentGetting);
        res.send(documentsPage(abstractionRuntimeId.encoded(), renderer.html()));
    } finally { db.close(); }
});

app.get('/documents_node/:abstractionRuntimeId/:conceptRuntimeId/:instanceId/:nodeUuid', (req, res) => {
    const abstractionRuntimeId = ValueUUId.create(req.params.abstractionRuntimeId);
    const conceptRuntimeId = ValueUUId.create(req.params.conceptRuntimeId);
    const instanceId = ValueUUId.create(req.params.instanceId);
    const nodeUuid = ValueUUId.create(req.params.nodeUuid);

    const db = CommitDatabase.open(FILENAME);
    try {
        const definitions = db.definitions();
        const concept = definitions.checkConcept(conceptRuntimeId);
        const key = ValueKey.create(concept, instanceId);
        const attachmentGetting = CommitStateBuilder.state(db, db.lastCommitId()).attachmentGetting();
        const doc = DocumentNode.createDocuments(key, attachmentGetting);

        const keyNamer = new KeyNamer(definitions);
        const node = findNode(nodeUuid, doc);
        const renderer = node
            ? new HtmlDocumentsRenderer(doc, abstractionRuntimeId, keyNamer, attachmentGetting, node.path())
            : new HtmlDocumentsRenderer(doc, abstractionRuntimeId, keyNamer, attachmentGetting);
        res.send(documentsPage(abstractionRuntimeId.encoded(), renderer.html()));
    } finally { db.close(); }
});

app.post('/update', (req, res) => {
    const abstractionRuntimeId = ValueUUId.create(req.body.abstraction_runtime_id);
    const conceptRuntimeId = ValueUUId.create(req.body.concept_runtime_id);
    const instanceId = ValueUUId.create(req.body.instance_id);
    const nodeUuid = ValueUUId.create(req.body.node_uuid);

    const db = CommitDatabase.open(FILENAME);
    try {
        const definitions = db.definitions();
        const concept = definitions.checkConcept(conceptRuntimeId);
        const key = ValueKey.create(concept, instanceId);
        const attachmentGetting = CommitStateBuilder.state(db, db.lastCommitId()).attachmentGetting();
        const doc = DocumentNode.createDocuments(key, attachmentGetting);

        const node = findNode(nodeUuid, doc);
        if (node) {
            const value = valueToNative(node, req.body.value);
            const state = CommitStateBuilder.state(db, db.lastCommitId());
            const mutableState = new CommitMutableState(state);
            mutableState.attachmentMutating().update(
                node.attachment(), node.key(), node.path().regularized().const(), value);
            db.commitMutations('Update From The Web', mutableState);
            return res.redirect(urls.documentsNode(
                abstractionRuntimeId.encoded(), conceptRuntimeId.encoded(),
                instanceId.encoded(), node.uuid().encoded()));
        }
        res.redirect(urls.documents(
            abstractionRuntimeId.encoded(), conceptRuntimeId.encoded(), instanceId.encoded()));
    } finally { db.close(); }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(` * Serving on http://localhost:${PORT}`));

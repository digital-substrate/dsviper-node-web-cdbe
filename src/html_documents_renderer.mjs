// Renders a list of DocumentNode into the collapsible HTML tree — the Node twin of
// html_documents_renderer.py. Exercises the dsviper read surface end to end: DocumentNode
// traversal + predicates, value casts (ValueBool/ValueEnumeration/ValueKey), Html.type(),
// KeyNamer.smartName(), and the Path prefix test.
import * as R from './html_renderer.mjs';
import { urls } from './urls.mjs';
import dsviper from './dsviper.mjs';

/** @import * as V from '@digitalsubstrate/dsviper' */

const { Html, ValueKey, ValueEnumeration, ValueBool } = dsviper;

export class HtmlDocumentsRenderer {
    /**
     * @param {V.DocumentNode[]} documentNodes
     * @param {V.ValueUUId} abstractionRuntimeId
     * @param {V.KeyNamer} keyNamer
     * @param {V.AttachmentGetting} attachmentGetting
     * @param {V.PathConst | null} [path]
     * @param {boolean} [showType]
     */
    constructor(documentNodes, abstractionRuntimeId, keyNamer, attachmentGetting, path = null, showType = false) {
        this.documentNodes = documentNodes;
        this.abstractionRuntimeId = abstractionRuntimeId;
        this.keyNamer = keyNamer;
        this.attachmentGetting = attachmentGetting;
        this.path = path;
        this.showType = showType;
        /** @type {string[]} */
        this._io = [];
    }

    /** @returns {string} */
    html() {
        for (const node of this.documentNodes) this.renderNode(node, 0);
        return this._io.join('');
    }

    /** @param {string} content */
    write(content) { this._io.push(content); }

    /**
     * @param {V.DocumentNode} node
     * @param {number} level
     */
    renderDetails(node, level) {
        const open = this.isOpen(node, level) ? 'open' : '';
        this.write(`<details ${open} id="${node.uuid().encoded()}">`);

        this.write(`<summary>${node.stringComponent()}`);
        if (this.showType) this.renderType(node);

        if (node.isCollection()) {
            this.write(R.sp());
            this.write(`[${node.stringValue()}]`);
        }
        this.write('</summary>');

        this.write('<div class="details_indent">');
        for (const child of node.children()) this.renderNode(child, level + 1);
        this.write('</div>');

        this.write('</details>');
    }

    /**
     * @param {V.DocumentNode} node
     * @param {number} level
     */
    renderNode(node, level) {
        if (node.isExpandable()) this.renderDetails(node, level);
        else this.renderValue(node);
    }

    /** @param {V.DocumentNode} node */
    renderValue(node) {
        this.write('<div>');
        this.write(`${node.stringComponent()}`);

        if (node.isCollection()) {
            this.write(R.sp());
            this.write(`[${node.stringValue()}]`);
        } else {
            this.write(R.sp());
            const editable = node.isEditable() && !node.isBlobId();
            if (editable) {
                this.write(`<form method="post" action="${urls.update()}" autocomplete="off">`);
                this.write(`<button type="submit" disabled style="display:none" ></button>`);
                this.write(`<input type="hidden" name="abstraction_runtime_id" value="${this.abstractionRuntimeId.encoded()}"/>`);
                this.write(`<input type="hidden" name="concept_runtime_id" value="${node.key().typeConcept().runtimeId().encoded()}"/>`);
                this.write(`<input type="hidden" name="instance_id" value="${node.key().instanceId().encoded()}"/>`);
                this.write(`<input type="hidden" name="node_uuid" value="${node.uuid().encoded()}"/>`);

                if (node.isBoolean()) this.renderValueBoolean(node);
                else if (node.isInteger()) this.renderValueInteger(node);
                else if (node.isReal()) this.renderValueReal(node);
                else if (node.isString()) this.renderValueString(node);
                else if (node.isEnumeration()) this.renderValueEnumeration(node);
                if (this.showType) this.renderType(node);

                this.write("<button type='submit' class='update'>Update</button>");
                this.write('</form>');
            } else {
                this.renderAssignment();
                this.write(this.renderRepresentation(node));
                if (this.showType) this.renderType(node);
            }
        }
        this.write('</div>');
    }

    /** @param {V.DocumentNode} node */
    renderValueBoolean(node) {
        const checked = ValueBool.cast(node.value()).encoded() ? 'checked' : '';
        this.write(`<input id="${node.uuid().encoded()}" name="value" type="checkbox" ${checked}/>`);
    }

    /** @param {V.DocumentNode} node */
    renderValueEnumeration(node) {
        const v = ValueEnumeration.cast(node.value());
        this.renderAssignment();
        this.write(`<select id="${node.uuid().encoded()}" name="value">`);
        for (const elt of v.typeEnumeration().cases()) {
            const selected = elt.name() === v.name() ? 'selected' : '';
            this.write(`<option name="value" value=".${elt.name()}" ${selected}>${elt.name()}</option>`);
        }
        this.write('</select>');
    }

    renderAssignment() {
        this.write(R.op('='));
        this.write(R.sp());
    }

    /**
     * @param {V.DocumentNode} node
     * @param {number | bigint} rMin
     * @param {number | bigint} rMax
     */
    renderValueIntegerWithRange(node, rMin, rMax) {
        this.write(`<input id="${node.uuid().encoded()}" type="number" name="value" value="${node.stringValue()}" class="numeric" min="${rMin}"  max="${rMax}" required/>`);
    }

    /** @param {V.DocumentNode} node */
    renderValueInteger(node) {
        if (node.isUint8()) this.renderValueIntegerWithRange(node, 0, 255);
        else if (node.isUint16()) this.renderValueIntegerWithRange(node, 0, 65536);
        else if (node.isUint32()) this.renderValueIntegerWithRange(node, 0, 4294967296);
        else if (node.isUint64()) this.renderValueIntegerWithRange(node, 0, 18446744073709551616n);
        else if (node.isInt8()) this.renderValueIntegerWithRange(node, -128, 127);
        else if (node.isInt16()) this.renderValueIntegerWithRange(node, -32668, 32767);
        else if (node.isInt32()) this.renderValueIntegerWithRange(node, -2147483648, 2147483647);
        else if (node.isInt64()) this.renderValueIntegerWithRange(node, -9223372036854775808n, 9223372036854775807n);
    }

    /** @param {V.DocumentNode} node */
    renderValueReal(node) {
        this.renderAssignment();
        this.write(`<input id="${node.uuid().encoded()}" type="text" name="value" value="${node.stringValue()}" required class="numeric"/>`);
    }

    /** @param {V.DocumentNode} node */
    renderValueString(node) {
        this.renderAssignment();
        this.write(`<input id="${node.uuid().encoded()}" type="text" name="value" value="${node.stringValue()}" required class="string"/>`);
    }

    /**
     * @param {V.DocumentNode} node
     * @returns {string}
     */
    renderRepresentation(node) {
        const v = node.value();
        if (node.isBoolean()) return R.keyword(v.representation());
        if (node.isString()) return R.string(v.representation());
        if (node.isUuid()) return R.uuid(v.representation());
        if (node.isBlobId()) return R.uuid(v.representation());
        if (node.isEnumeration()) return R.userType(v.representation());
        if (node.isKey()) return this.renderKey(node);
        if (node.isNumeric()) return R.number(v.representation());
        return node.stringValue();
    }

    /**
     * @param {V.DocumentNode} node
     * @returns {string}
     */
    renderKey(node) {
        const key = ValueKey.cast(node.value());
        const url = urls.documents(
            this.abstractionRuntimeId.encoded(),
            key.typeConcept().runtimeId().encoded(),
            key.instanceId().encoded());

        let result = `<a href="${url}">${R.uuid(node.stringValue())}</a>`;
        const name = this.keyNamer.smartName(key, this.attachmentGetting);
        if (name) result += ` [${name}]`;
        return result;
    }

    /** @param {V.DocumentNode} node */
    renderType(node) {
        this.write(R.op(':'));
        this.write(R.sp());
        this.write(Html.type(node.value().type()));
    }

    /**
     * @param {V.DocumentNode} node
     * @param {number} level
     * @returns {boolean}
     */
    isOpen(node, level) {
        if (level === 0) return true;
        if (this.path) return this.path.hasPrefix(node.path());
        return false;
    }
}

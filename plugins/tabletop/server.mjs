var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = Symbol.for("yaml.alias");
    var DOC = Symbol.for("yaml.document");
    var MAP = Symbol.for("yaml.map");
    var PAIR = Symbol.for("yaml.pair");
    var SCALAR = Symbol.for("yaml.scalar");
    var SEQ = Symbol.for("yaml.seq");
    var NODE_TYPE = Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar;
    exports.isSeq = isSeq;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity = require_identity();
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path) {
      const ctrl = callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visit_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path) {
      const ctrl = await callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visitAsync_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key, node, path);
      if (identity.isMap(node))
        return visitor.Map?.(key, node, path);
      if (identity.isSeq(node))
        return visitor.Seq?.(key, node, path);
      if (identity.isPair(node))
        return visitor.Pair?.(key, node, path);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key, node, path);
      if (identity.isAlias(node))
        return visitor.Alias?.(key, node, path);
      return void 0;
    }
    function replaceNode(key, path, node) {
      const parent = path[path.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          if (!prevAnchors)
            prevAnchors = anchorNames(doc);
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc) {
        let found = void 0;
        visit.visit(doc, {
          Node: (_key, node) => {
            if (node === this)
              return visit.visit.BREAK;
            if (node.anchor === this.source)
              found = node;
          }
        });
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const { anchors: anchors2, doc, maxAliasCount } = ctx;
        const source = this.resolve(doc);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        let data = anchors2.get(source);
        if (!data) {
          toJS.toJS(source, null, ctx);
          data = anchors2.get(source);
        }
        if (!data || data.res === void 0) {
          const msg = "This should not happen: Alias anchor was not resolved?";
          throw new ReferenceError(msg);
        }
        if (maxAliasCount >= 0) {
          data.count += 1;
          if (data.aliasCount === 0)
            data.aliasCount = getAliasCount(doc, source, anchors2);
          if (data.count * data.aliasCount > maxAliasCount) {
            const msg = "Excessive alias count indicates a resource exhaustion attack";
            throw new ReferenceError(msg);
          }
        }
        return data.res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          if (!ref.anchor)
            ref.anchor = onAnchor(value);
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key, ...rest] = path;
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key, ...rest] = path;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str4) => str4.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str4, indent, comment) => str4.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str4.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text.length <= endStep)
        return text;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text;
      if (onFold)
        onFold();
      let res = text.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end2 = folds[i2 + 1] || text.length;
        if (fold === 0)
          res = `
${indent}${text.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text[fold]}\\`;
          res += `
${indent}${text.slice(fold + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text[++i];
        } else {
          do {
            ch = text[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str4) => /^(%|---|\.\.\.)/m.test(str4);
    function lineLengthOverLimit(str4, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str4.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str4[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str4 = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str4 += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str4 += json.slice(start, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str4 += "\\0";
                    break;
                  case "0007":
                    str4 += "\\a";
                    break;
                  case "000b":
                    str4 += "\\v";
                    break;
                  case "001b":
                    str4 += "\\e";
                    break;
                  case "0085":
                    str4 += "\\N";
                    break;
                  case "00a0":
                    str4 += "\\_";
                    break;
                  case "2028":
                    str4 += "\\L";
                    break;
                  case "2029":
                    str4 += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str4 += "\\x" + code.substr(2);
                    else
                      str4 += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str4 += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str4 += "\n";
                  i += 2;
                }
                str4 += indent;
                if (json[i + 2] === " ")
                  str4 += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str4 = start ? str4 + json.slice(start) : json;
      return implicitKey ? str4 : foldFlowLines.foldFlowLines(str4, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value) || /^\s*$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (!value || /^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str4 = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str4);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str4 : foldFlowLines.foldFlowLines(str4, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? typeof obj;
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ? node.tag : tagObj.default ? null : tagObj.tag;
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      if (!tagObj)
        tagObj = getTagObject(ctx.doc.schema.tags, node);
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str4 = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str4;
      return identity.isScalar(node) || str4[0] === "{" || str4[0] === "[" ? `${props} ${str4}` : `${props}
${ctx.indent}${str4}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str4 = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str4.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str4 === "" ? "?" : explicitKey ? `? ${str4}` : str4;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str4 = `? ${str4}`;
        if (keyComment && !keyCommentDone) {
          str4 += stringifyComment.lineComment(str4, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str4;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str4 += stringifyComment.lineComment(str4, ctx.indent, commentString(keyComment));
        str4 = `? ${str4}
${indent}:`;
      } else {
        str4 = `${str4}:`;
        if (keyComment)
          str4 += stringifyComment.lineComment(str4, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str4.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n")
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str4 += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str4 += stringifyComment.lineComment(str4, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str4;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof process !== "undefined" && process.emitWarning)
          process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      value = ctx && identity.isAlias(value) ? value.resolve(ctx.doc) : value;
      if (identity.isSeq(value))
        for (const it of value.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(value))
        for (const it of value)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, value);
    }
    function mergeValue(ctx, map, value) {
      const source = ctx && identity.isAlias(value) ? value.resolve(ctx.doc) : value;
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key) && ctx?.doc) {
        const strCtx = stringify.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity.isNode(key))
          key = key.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair2 = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair2, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify2(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items: items2 }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items2.length; ++i) {
        const item = items2[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str5 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str5 += stringifyComment.lineComment(str5, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str5);
      }
      let str4;
      if (lines.length === 0) {
        str4 = flowChars.start + flowChars.end;
      } else {
        str4 = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line = lines[i];
          str4 += line ? `
${indent}${line}` : "\n";
        }
      }
      if (comment) {
        str4 += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str4;
    }
    function stringifyFlowCollection({ items: items2 }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items2.length; ++i) {
        const item = items2[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str4 = stringify.stringify(item, itemCtx, () => comment = null);
        if (i < items2.length - 1)
          str4 += ",";
        if (comment)
          str4 += stringifyComment.lineComment(str4, itemIndent, commentString(comment));
        if (!reqNewline && (lines.length > linesAtValue || str4.includes("\n")))
          reqNewline = true;
        lines.push(str4);
        linesAtValue = lines.length;
      }
      const { start, end } = flowChars;
      if (lines.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str4 = start;
          for (const line of lines)
            str4 += line ? `
${indentStep}${indent}${line}` : "\n";
          return `${str4}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items2, key) {
      const k = identity.isScalar(key) ? key.value : key;
      for (const it of items2) {
        if (identity.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair2, overwrite) {
        let _pair;
        if (identity.isPair(pair2))
          _pair = pair2;
        else if (!pair2 || typeof pair2 !== "object" || !("key" in pair2)) {
          _pair = new Pair.Pair(pair2, pair2?.value);
        } else
          _pair = new Pair.Pair(pair2.key, pair2.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str4) => str4,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str4) => new Scalar.Scalar(str4[0] === "t" || str4[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num4 = typeof value === "number" ? value : Number(value);
      if (!isFinite(num4))
        return isNaN(num4) ? ".nan" : num4 < 0 ? "-.inf" : ".inf";
      let n = JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^\d/.test(n)) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str4) => str4.slice(-3).toLowerCase() === "nan" ? NaN : str4[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str4) => parseFloat(str4),
      stringify(node) {
        const num4 = Number(node.value);
        return isFinite(num4) ? num4.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str4) {
        const node = new Scalar.Scalar(parseFloat(str4));
        const dot = str4.indexOf(".");
        if (dot !== -1 && str4[str4.length - 1] === "0")
          node.minFractionDigits = str4.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str4, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str4) : parseInt(str4.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str4) => str4,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str4) => str4 === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str4, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str4) : parseInt(str4, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str4) => parseFloat(str4),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str4, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str4)}`);
        return str4;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof Buffer === "function") {
          return Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str4 = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str4.length);
          for (let i = 0; i < str4.length; ++i)
            buffer[i] = str4.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        const buf = value;
        let str4;
        if (typeof Buffer === "function") {
          str4 = buf instanceof Buffer ? buf.toString("base64") : Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str4 = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        if (!type)
          type = Scalar.Scalar.BLOCK_LITERAL;
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str4.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str4.substr(o, lineWidth);
          }
          str4 = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str4 }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair2 = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair2.key.commentBefore = pair2.key.commentBefore ? `${item.commentBefore}
${pair2.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair2.value ?? pair2.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair2;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair2 of this.items) {
          let key, value;
          if (identity.isPair(pair2)) {
            key = toJS.toJS(pair2.key, "", ctx);
            value = toJS.toJS(pair2.value, key, ctx);
          } else {
            key = toJS.toJS(pair2, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str4) => str4.slice(-3).toLowerCase() === "nan" ? NaN : str4[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str4) => parseFloat(str4.replace(/_/g, "")),
      stringify(node) {
        const num4 = Number(node.value);
        return isFinite(num4) ? num4.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str4) {
        const node = new Scalar.Scalar(parseFloat(str4.replace(/_/g, "")));
        const dot = str4.indexOf(".");
        if (dot !== -1) {
          const f = str4.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str4, offset, radix, { intAsBigInt }) {
      const sign = str4[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str4 = str4.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str4 = `0b${str4}`;
            break;
          case 8:
            str4 = `0o${str4}`;
            break;
          case 16:
            str4 = `0x${str4}`;
            break;
        }
        const n2 = BigInt(str4);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str4, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str4 = value.toString(radix);
        return value < 0 ? "-" + prefix + str4.substr(1) : prefix + str4;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str4, _onError, opt) => intResolve(str4, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair2;
        if (identity.isPair(key))
          pair2 = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair2 = new Pair.Pair(key.key, null);
        else
          pair2 = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair2.key);
        if (!prev)
          this.items.push(pair2);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair2 = YAMLMap.findPair(this.items, key);
        return !keepPair && identity.isPair(pair2) ? identity.isScalar(pair2.key) ? pair2.key.value : pair2.key : pair2;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str4, asBigInt) {
      const sign = str4[0];
      const parts = sign === "-" || sign === "+" ? str4.substring(1) : str4;
      const num4 = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num4(60) + num4(p), num4(0));
      return sign === "-" ? num4(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num4 = (n) => n;
      if (typeof value === "bigint")
        num4 = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num4(-1);
      }
      const _60 = num4(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str4, _onError, { intAsBigInt }) => parseSexagesimal(str4, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str4) => parseSexagesimal(str4, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str4) {
        const match = str4.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value.toISOString().replace(/(T00:00:00)?\.000Z$/, "")
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message) {
        super();
        this.name = name;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line, col } = error.linePos[0];
      error.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error.linePos[1];
        if (end && end.line === line && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            if (start === null)
              start = token.offset;
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            if (start === null)
              start = token.offset;
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items2, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items2.some((pair2) => isEqual(pair2.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair2 = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair2.srcToken = collItem;
          map.items.push(pair2);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair2 = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair2.srcToken = collItem;
          map.items.push(pair2);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value && value.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep + cb;
              sep = "";
              break;
            }
            case "newline":
              if (comment)
                sep += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap = fc.start.source === "{";
      const fcName = isMap ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap && !sep && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap && !props.found && ctx.options.strict) {
              if (sep)
                for (const st of sep) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source && value.source[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair2 = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair2.srcToken = collItem;
          if (isMap) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair2);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair2);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce && ce.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt && kt.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt?.collection) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep === " ")
            sep = "\n";
          else if (!prevMoreIndented && sep === "\n")
            sep = "\n\n";
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep === "\n")
            value += "\n";
          else
            sep = "\n";
        } else {
          value += sep + content;
          sep = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return foldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return foldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function foldLines(source) {
      let first, line;
      try {
        first = new RegExp("(.*?)(?<![ 	])[ 	]*\r?\n", "sy");
        line = new RegExp("[ 	]*(.*?)(?:(?<![ 	])[ 	]*)?\r?\n", "sy");
      } catch {
        first = /(.*?)[ \t]*\r?\n/sy;
        line = /[ \t]*(.*?)[ \t]*\r?\n/sy;
      }
      let match = first.exec(source);
      if (!match)
        return source;
      let res = match[1];
      let sep = " ";
      let pos = first.lastIndex;
      line.lastIndex = pos;
      while (match = line.exec(source)) {
        if (match[1] === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + match[1];
          sep = " ";
        }
        pos = line.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = { x: 2, u: 4, U: 8 }[next];
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      if (isNaN(code)) {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
      return String.fromCodePoint(code);
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        if (pos === null)
          pos = before.length;
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          node = composeCollection.composeCollection(CN, ctx, token, props, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError);
          isSrcToken = false;
        }
      }
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          Array.prototype.push.apply(doc.errors, this.errors);
          Array.prototype.push.apply(doc.warnings, this.warnings);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep)
        for (const st of sep)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field, index] of path) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path) => {
      const parent = visit.itemAtPath(cst, path.slice(0, -1));
      const field = path[path.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return yield* this.parseBlockStart();
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        switch (this.charAt(0)) {
          case "!":
            return (yield* this.pushTag()) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
          case "&":
            return (yield* this.pushUntil(isNotAnchorChar)) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
          case "-":
          // this is an error
          case "?":
          // this is an error outside flow collections
          case ":": {
            const inFlow = this.flowLevel > 0;
            const ch1 = this.charAt(1);
            if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
              if (!inFlow)
                this.indentNext = this.indentValue + 1;
              else if (this.flowKey)
                this.flowKey = false;
              return (yield* this.pushCount(1)) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
            }
          }
        }
        return 0;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list2, type) {
      for (let i = 0; i < list2.length; ++i)
        if (list2[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list2) {
      for (let i = 0; i < list2.length; ++i) {
        switch (list2[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                Array.prototype.push.apply(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              Array.prototype.push.apply(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && (!top || top.type !== "doc-end")) {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep;
          if (scalar.end) {
            sep = scalar.end;
            sep.push(this.sourceToken);
            delete scalar.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  Array.prototype.push.apply(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep = it.sep;
                  sep.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (atMapIndent && bv.type !== "block-seq") {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  Array.prototype.push.apply(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top && top.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep = fc.end.splice(1, fc.end.length);
            sep.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// src/core/reply.ts
function replyOptions(chat) {
  const r = chat?.reply ?? {};
  return {
    mode: r.mode === "chat" ? "chat" : "theater",
    deepThink: r.deepThink === true,
    note: typeof r.note === "string" ? r.note : ""
  };
}

// src/core/tokens.ts
var CJK = /[　-〿぀-ヿ㐀-䶿一-鿿가-힯豈-﫿＀-￯]/g;
function estimateTokens(text) {
  if (!text) {
    return 0;
  }
  const cjk = text.match(CJK)?.length ?? 0;
  const rest = text.length - cjk;
  return Math.ceil(cjk + rest / 3.6);
}
var MESSAGE_OVERHEAD = 4;

// src/plugins/tabletop/rules.ts
var PROTAGONIST = "\u4E3B\u89D2";
var CORE_ATTRIBUTES = ["\u529B\u91CF", "\u654F\u6377", "\u4F53\u8D28", "\u611F\u77E5", "\u667A\u529B", "\u610F\u5FD7", "\u9B45\u529B", "\u53E3\u624D"];
var ATTRIBUTE_NOTES = {
  \u529B\u91CF: "\u642C\u3001\u4E3E\u3001\u6253\u3001\u89D2\u529B",
  \u654F\u6377: "\u901F\u5EA6\u3001\u7075\u5DE7\u3001\u5E73\u8861\u3001\u624B\u4E0A\u529F\u592B\u3001\u6F5C\u884C",
  \u4F53\u8D28: "\u8010\u529B\u3001\u625B\u4F24\u3001\u6297\u75C5\u3001\u9152\u91CF",
  \u611F\u77E5: "\u5BDF\u89C9\u3001\u89C2\u5BDF\u3001\u76F4\u89C9",
  \u667A\u529B: "\u77E5\u8BC6\u3001\u63A8\u7406\u3001\u5B66\u4E60",
  \u610F\u5FD7: "\u5B9A\u529B\u3001\u6297\u538B\u3001\u62B5\u6297\u8BF1\u60D1\u548C\u6050\u5413",
  \u9B45\u529B: "\u5916\u8C8C\u548C\u6C14\u8D28\u5E26\u6765\u7684\u5438\u5F15\u529B\u3001\u7B2C\u4E00\u5370\u8C61",
  \u53E3\u624D: "\u8BF4\u670D\u3001\u8C08\u5224\u3001\u6B3A\u9A97\u3001\u8868\u6F14"
};
var LEVELS = [
  [30, "\u5E7C\u7AE5"],
  [50, "\u5B69\u5B50\u3001\u75C5\u5F31\u3001\u5E74\u8FC8"],
  [100, "\u666E\u901A\u6210\u5E74\u7537\u6027"],
  [150, "\u53D7\u8FC7\u8BAD\u7EC3"],
  [200, "\u884C\u4E1A\u9876\u5C16"],
  [300, "\u4EBA\u7C7B\u6781\u9650"]
];
var SKILL_LEVELS = { \u672A\u5B66: 0.5, \u5165\u95E8: 1, \u719F\u7EC3: 1.5, \u7CBE\u901A: 2, \u5927\u5E08: 3 };
var DIFFICULTIES = [["\u7B80\u5355", 50], ["\u666E\u901A", 100], ["\u56F0\u96BE", 150], ["\u5F88\u96BE", 200], ["\u6781\u96BE", 300]];
var TIERS = ["critical", "success", "failure", "fumble"];
var TIER_LABEL = { critical: "\u5927\u6210\u529F", success: "\u6210\u529F", failure: "\u5931\u8D25", fumble: "\u5927\u5931\u8D25" };
var DEFAULT_RULES = { exponent: 3, maxRounds: 5, moodDecay: 0.15 };
function rulesFrom(config) {
  const num4 = (v, min, max, fallback) => typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
  return {
    exponent: num4(config.exponent, 1, 8, DEFAULT_RULES.exponent),
    maxRounds: Math.round(num4(config.maxRounds, 1, 10, DEFAULT_RULES.maxRounds)),
    moodDecay: num4(config.moodDecay, 0, 1, DEFAULT_RULES.moodDecay)
  };
}
var clamp = (v, min, max) => Math.min(max, Math.max(min, v));
function successChance(value, difficulty, exponent = DEFAULT_RULES.exponent) {
  const a = Math.max(value, 0.01) ** exponent;
  const d = Math.max(difficulty, 0.01) ** exponent;
  return clamp(a / (a + d), 0.01, 0.99);
}
function successLine(chance) {
  return clamp(Math.round(chance * 100), 1, 99);
}
function tierOf(roll, line) {
  const critical = Math.max(1, Math.round(line / 10));
  const fumbleAbove = 100 - Math.max(1, Math.round((100 - line) / 10));
  if (roll <= critical) return "critical";
  if (roll <= line) return "success";
  if (roll > fumbleAbove) return "fumble";
  return "failure";
}
function rollD100(random = Math.random) {
  return Math.min(100, Math.floor(random() * 100) + 1);
}
function clampModifiers(list2) {
  const clean = list2.filter((m) => m && typeof m.factor === "number" && Number.isFinite(m.factor) && m.factor > 0).map((m) => ({ reason: String(m.reason ?? "").trim() || "\u73AF\u5883", factor: clamp(m.factor, 0.25, 4) }));
  const product = clamp(clean.reduce((p, m) => p * m.factor, 1), 0.1, 10);
  return { list: clean, product };
}
var fmt = (n) => Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");

// src/plugins/tabletop/sheet.ts
var import_yaml = __toESM(require_dist(), 1);
var PLUGIN_ID = "tabletop";
var AXES = [
  ["affection", "\u4EB2\u8FD1"],
  ["resentment", "\u6028\u6068"],
  ["trust", "\u4FE1\u4EFB"],
  ["respect", "\u656C\u91CD"],
  ["fear", "\u754F\u60E7"],
  ["attraction", "\u5438\u5F15"]
];
var AXIS_LABEL = Object.fromEntries(AXES);
var TRAITS = ["\u654F\u611F", "\u8BB0\u4EC7", "\u591A\u7591"];
var emptyAxes = () => ({ affection: 0, resentment: 0, trust: 0, respect: 0, fear: 0, attraction: 0 });
var emptySheet = () => ({ custom: {}, characters: {}, relations: [], bonds: [] });
var pairKey = (a, b) => [a, b].sort().join("\0");
var sameBond = (x, a, b) => pairKey(x.between[0], x.between[1]) === pairKey(a, b);
function newCharacter() {
  return { aliases: [], attributes: {}, skills: {}, traits: { \u654F\u611F: 1, \u8BB0\u4EC7: 1, \u591A\u7591: 1 }, status: [] };
}
var isRecord = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
var str = (v) => typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
function num(v) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const m = v.replace(/[,，\s]/g, "").match(/^[×x*]?(-?\d+(?:\.\d+)?)/i);
    if (m) return Number(m[1]);
  }
  return null;
}
var list = (v) => Array.isArray(v) ? v.map(str).filter(Boolean) : typeof v === "string" && v.trim() ? v.split(/[、,，]/).map((s) => s.trim()).filter(Boolean) : [];
function readStatus(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const item of v) {
    if (typeof item === "string" && item.trim()) {
      out.push({ name: item.trim(), effects: {} });
      continue;
    }
    if (!isRecord(item)) continue;
    const name = str(item["\u540D\u79F0"] ?? item.name);
    if (!name) continue;
    const effects = {};
    const raw = item["\u5F71\u54CD"] ?? item.effects;
    if (isRecord(raw)) {
      for (const [k, f] of Object.entries(raw)) {
        const n = num(f);
        if (n !== null && n > 0) effects[k.trim()] = clamp(n, 0.1, 5);
      }
    }
    const note = str(item["\u8BF4\u660E"] ?? item.note);
    out.push({ name, effects, ...note ? { note } : {} });
  }
  return out;
}
function readCharacter(v) {
  const c = newCharacter();
  if (!isRecord(v)) return c;
  c.aliases = list(v["\u522B\u540D"]);
  const attrs = v["\u5C5E\u6027"];
  if (isRecord(attrs)) {
    for (const [k, raw] of Object.entries(attrs)) {
      const n = num(raw);
      if (n !== null) c.attributes[k.trim()] = clamp(Math.round(n), 1, 9999);
    }
  }
  const skills = v["\u7279\u957F"];
  if (isRecord(skills)) {
    for (const [k, raw] of Object.entries(skills)) {
      const level = str(raw);
      if (level in SKILL_LEVELS) c.skills[k.trim()] = level;
    }
  }
  const traits = v["\u6027\u683C"];
  if (isRecord(traits)) {
    for (const t of TRAITS) {
      const n = num(traits[t]);
      if (n !== null) c.traits[t] = clamp(n, 0.5, 2);
    }
  }
  c.status = readStatus(v["\u72B6\u6001"]);
  const basis = v["\u4F9D\u636E"];
  if (typeof basis === "string" && basis.trim()) c.basis = basis.trim();
  else if (isRecord(basis)) c.basis = Object.entries(basis).map(([k, t]) => `${k}\uFF1A${str(t)}`).join("\n");
  const description = str(v["\u7B80\u4ECB"]);
  if (description) c.description = description;
  if (v["\u4E34\u65F6"] === true) c.temporary = true;
  return c;
}
function readRelation(v) {
  if (!isRecord(v)) return null;
  const from = str(v["\u4ECE"]);
  const to = str(v["\u5BF9"]) || PROTAGONIST;
  if (!from || from === to) return null;
  if (from === PROTAGONIST) return null;
  const base = emptyAxes();
  for (const [axis, label] of AXES) {
    const n = num(v[label]);
    if (n !== null) base[axis] = clamp(Math.round(n), 0, 100);
  }
  const familiarity = clamp(Math.round(num(v["\u719F\u6089"]) ?? 0), 0, 100);
  const reasons = list(v["\u7F18\u7531"]).slice(-5).map((text) => ({ turn: 0, text, change: "" }));
  return { from, to, base, mood: emptyAxes(), familiarity, reasons };
}
function readBond(v) {
  if (!isRecord(v)) return null;
  const between = list(v["\u4E4B\u95F4"]);
  const text = str(v["\u73B0\u72B6"]);
  if (between.length !== 2 || between[0] === between[1] || !text) return null;
  const reasons = list(v["\u7F18\u7531"]).slice(-5).map((t) => ({ turn: 0, text: t, change: "" }));
  return { between: [between[0], between[1]], text, reasons };
}
function upsertBond(list2, b) {
  const i = list2.findIndex((x) => sameBond(x, b.between[0], b.between[1]));
  if (i >= 0) list2[i] = b;
  else list2.push(b);
}
function bondFrom(r) {
  const top = AXES.map(([axis, label]) => [label, clamp(Math.round(r.base[axis] + r.mood[axis]), 0, 100)]).filter(([, v]) => v >= 40).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([label]) => label);
  return { between: [r.from, r.to], text: `${r.from}\u5BF9${r.to}${top.length ? `\uFF1A${top.join("\u3001")}` : "\uFF1A\u5E73\u6DE1"}`, reasons: r.reasons };
}
function readSheet(v) {
  const sheet = emptySheet();
  if (!isRecord(v)) return sheet;
  const custom = v["\u81EA\u5B9A\u4E49\u5C5E\u6027"];
  if (isRecord(custom)) {
    for (const [k, raw] of Object.entries(custom)) {
      const r = isRecord(raw) ? raw : {};
      sheet.custom[k.trim()] = { ...str(r["\u8BF4\u660E"]) ? { note: str(r["\u8BF4\u660E"]) } : {}, ...str(r["\u57FA\u51C6"]) ? { anchor: str(r["\u57FA\u51C6"]) } : {} };
    }
  }
  const chars = v["\u89D2\u8272"];
  if (isRecord(chars)) {
    for (const [name, raw] of Object.entries(chars)) sheet.characters[name.trim()] = readCharacter(raw);
  }
  const rels = v["\u6001\u5EA6"];
  if (Array.isArray(rels)) {
    for (const raw of rels) {
      const r = readRelation(raw);
      if (r) upsertRelation(sheet.relations, r);
    }
  }
  const bonds = v["\u5173\u7CFB"];
  if (Array.isArray(bonds)) {
    for (const raw of bonds) {
      const b = readBond(raw);
      if (b) upsertBond(sheet.bonds, b);
    }
  }
  return normalizeSheet(sheet);
}
function parseYamlObject(text) {
  const body = text.replace(/^\s*```[a-z]*\s*\n/i, "").replace(/\n\s*```\s*$/, "");
  let data;
  try {
    data = import_yaml.default.parse(body);
  } catch (error) {
    throw new Error(`\u89D2\u8272\u8868\u4E0D\u662F\u6709\u6548\u7684 YAML\uFF1A${error.message.split("\n")[0]}`);
  }
  if (!isRecord(data)) throw new Error("\u89D2\u8272\u8868\u9700\u8981\u300C\u89D2\u8272\u300D\u300C\u6001\u5EA6\u300D\u548C\u300C\u5173\u7CFB\u300D\u8FD9\u51E0\u90E8\u5206");
  return data;
}
function parseSheetPatch(text) {
  const data = parseYamlObject(text);
  const sheet = readSheet(data);
  if (!Object.keys(sheet.characters).length && !sheet.relations.length && !sheet.bonds.length && !Object.keys(sheet.custom).length) throw new Error("\u89D2\u8272\u8868\u91CC\u6CA1\u6709\u89D2\u8272\uFF0C\u4E5F\u6CA1\u6709\u6001\u5EA6");
  const given = { characters: {}, traits: {}, relations: /* @__PURE__ */ new Map() };
  if (isRecord(data["\u89D2\u8272"])) {
    for (const [name, raw] of Object.entries(data["\u89D2\u8272"])) {
      const key = name.trim();
      given.characters[key] = new Set(isRecord(raw) ? Object.keys(raw) : []);
      if (isRecord(raw) && isRecord(raw["\u6027\u683C"])) {
        given.traits[key] = new Set(Object.keys(raw["\u6027\u683C"]));
      }
    }
  }
  if (Array.isArray(data["\u6001\u5EA6"])) {
    for (const raw of data["\u6001\u5EA6"]) {
      if (isRecord(raw)) given.relations.set(`${str(raw["\u4ECE"])}\u2192${str(raw["\u5BF9"]) || PROTAGONIST}`, new Set(Object.keys(raw)));
    }
  }
  return { sheet, given };
}
function upsertRelation(list2, r) {
  const i = list2.findIndex((x) => x.from === r.from && x.to === r.to);
  if (i >= 0) list2[i] = r;
  else list2.push(r);
}
function mergeSheet(base, patch, given) {
  const next = structuredClone(base);
  Object.assign(next.custom, patch.custom);
  for (const [name, c] of Object.entries(patch.characters)) {
    const old = next.characters[name];
    const keys = given?.characters[name];
    if (!old || !keys) {
      next.characters[name] = c;
      continue;
    }
    if (keys.has("\u5C5E\u6027")) Object.assign(old.attributes, c.attributes);
    if (keys.has("\u7279\u957F")) Object.assign(old.skills, c.skills);
    if (keys.has("\u6027\u683C")) {
      const traitKeys = given?.traits?.[name];
      if (traitKeys) {
        for (const tk of traitKeys) {
          if (tk === "\u654F\u611F" || tk === "\u8BB0\u4EC7" || tk === "\u591A\u7591") old.traits[tk] = c.traits[tk];
        }
      } else {
        Object.assign(old.traits, c.traits);
      }
    }
    if (keys.has("\u72B6\u6001")) old.status = c.status;
    if (keys.has("\u522B\u540D")) old.aliases = c.aliases;
    if (keys.has("\u4F9D\u636E")) old.basis = c.basis;
    if (keys.has("\u7B80\u4ECB")) old.description = c.description;
    if (keys.has("\u4E34\u65F6")) old.temporary = c.temporary;
  }
  for (const r of patch.relations) {
    const old = next.relations.find((x) => x.from === r.from && x.to === r.to);
    const keys = given?.relations.get(`${r.from}\u2192${r.to}`);
    if (!old || !keys) {
      upsertRelation(next.relations, r);
      continue;
    }
    for (const [axis, label] of AXES) {
      if (keys.has(label)) {
        old.base[axis] = r.base[axis];
        old.mood[axis] = 0;
      }
    }
    if (keys.has("\u719F\u6089")) old.familiarity = r.familiarity;
    if (keys.has("\u7F18\u7531")) old.reasons = r.reasons;
  }
  for (const b of patch.bonds) upsertBond(next.bonds, b);
  return next;
}
function removeCharacter(sheet, name, userName = "") {
  const next = structuredClone(sheet);
  const key = resolveName(next, name, userName);
  if (!key) throw new Error(`\u89D2\u8272\u8868\u91CC\u6CA1\u6709\u300C${name}\u300D`);
  delete next.characters[key];
  next.relations = next.relations.filter((r) => r.from !== key && r.to !== key);
  next.bonds = next.bonds.filter((b) => !b.between.includes(key));
  return next;
}
function relationValue(r, axis) {
  return clamp(Math.round(r.base[axis] + r.mood[axis]), 0, 100);
}
function characterYaml(name, c) {
  return {
    ...c.aliases.length ? { \u522B\u540D: c.aliases } : {},
    \u5C5E\u6027: c.attributes,
    ...Object.keys(c.skills).length ? { \u7279\u957F: c.skills } : {},
    // Traits shape a character's attitudes; the protagonist has none on record.
    ...name === PROTAGONIST ? {} : { \u6027\u683C: c.traits },
    ...c.status.length ? { \u72B6\u6001: c.status.map((s) => ({ \u540D\u79F0: s.name, ...Object.keys(s.effects).length ? { \u5F71\u54CD: s.effects } : {}, ...s.note ? { \u8BF4\u660E: s.note } : {} })) } : {},
    ...c.description ? { \u7B80\u4ECB: c.description } : {},
    ...c.basis ? { \u4F9D\u636E: c.basis } : {},
    ...c.temporary ? { \u4E34\u65F6: true } : {}
  };
}
function sheetYamlObject(sheet) {
  return {
    ...Object.keys(sheet.custom).length ? { \u81EA\u5B9A\u4E49\u5C5E\u6027: Object.fromEntries(Object.entries(sheet.custom).map(([k, v]) => [k, { ...v.note ? { \u8BF4\u660E: v.note } : {}, ...v.anchor ? { \u57FA\u51C6: v.anchor } : {} }])) } : {},
    \u89D2\u8272: Object.fromEntries(Object.entries(sheet.characters).map(([k, c]) => [k, characterYaml(k, c)])),
    \u6001\u5EA6: sheet.relations.map((r) => ({
      \u4ECE: r.from,
      \u5BF9: r.to,
      ...Object.fromEntries(AXES.map(([axis, label]) => [label, relationValue(r, axis)])),
      \u719F\u6089: r.familiarity,
      ...r.reasons.length ? { \u7F18\u7531: r.reasons.map((x) => x.text) } : {}
    })),
    ...sheet.bonds.length ? {
      \u5173\u7CFB: sheet.bonds.map((b) => ({ \u4E4B\u95F4: b.between, \u73B0\u72B6: b.text, ...b.reasons.length ? { \u7F18\u7531: b.reasons.map((x) => x.text) } : {} }))
    } : {}
  };
}
function sheetToYaml(sheet) {
  return import_yaml.default.stringify(sheetYamlObject(sheet), { lineWidth: 0 }).trimEnd();
}
function resolveName(sheet, name, userName = "") {
  const trimmed = name.trim();
  const stripped = trimmed.replace(/[（(].*?[)）]/g, "").trim();
  const n = stripped || trimmed.replace(/^[（(]|[)）]$/g, "").trim();
  if (!n) return null;
  if (Object.hasOwn(sheet.characters, n)) return n;
  if (n === PROTAGONIST || userName && n === userName || /^(我|你|玩家|用户|\{\{user\}\})$/i.test(n)) {
    return Object.hasOwn(sheet.characters, PROTAGONIST) ? PROTAGONIST : null;
  }
  const lower = n.toLowerCase();
  for (const [key, c] of Object.entries(sheet.characters)) {
    if (c.aliases.some((a) => a === n || a.toLowerCase() === lower)) return key;
  }
  for (const key of Object.keys(sheet.characters)) {
    if (key.toLowerCase() === lower) return key;
  }
  return null;
}
function canonicalName(name, userName = "") {
  const trimmed = name.trim();
  const stripped = trimmed.replace(/[（(].*?[)）]/g, "").trim();
  const n = stripped || trimmed.replace(/^[（(]|[)）]$/g, "").trim();
  return userName && n === userName || /^(我|你|玩家|用户|\{\{user\}\})$/i.test(n) ? PROTAGONIST : n;
}
function cardSheet(character) {
  const raw = character?.extra?.hearth?.rpg;
  if (!raw || typeof raw !== "object" || !raw.characters) return null;
  return normalizeSheet(raw);
}
function normalizeSheet(raw) {
  const out = structuredClone(raw);
  out.custom ??= {};
  out.characters ??= {};
  for (const c of Object.values(out.characters)) {
    c.aliases ??= [];
    c.attributes ??= {};
    c.skills ??= {};
    c.traits = Object.assign({ \u654F\u611F: 1, \u8BB0\u4EC7: 1, \u591A\u7591: 1 }, c.traits ?? {});
    c.status ??= [];
  }
  const relations = (out.relations ?? []).map((r) => ({ ...r, base: { ...emptyAxes(), ...r.base }, mood: { ...emptyAxes(), ...r.mood }, familiarity: r.familiarity ?? 0, reasons: r.reasons ?? [] }));
  out.bonds = (out.bonds ?? []).map((b) => ({ ...b, reasons: b.reasons ?? [] }));
  out.relations = [];
  for (const r of relations) {
    if (r.from === PROTAGONIST) continue;
    if (r.to === PROTAGONIST) out.relations.push(r);
    else if (!out.bonds.some((b) => sameBond(b, r.from, r.to))) out.bonds.push(bondFrom(r));
  }
  return out;
}
function stateFromSheet(sheet) {
  return { ...structuredClone(sheet), turn: 0, log: [] };
}
function swipeData(message) {
  const swipe = message?.swipes[message.activeSwipe];
  return swipe?.plugins?.[PLUGIN_ID];
}
function messageData(message) {
  return message?.plugins?.[PLUGIN_ID];
}
function stateBefore(chat, index, character) {
  for (let i = Math.min(index, chat.messages.length) - 1; i >= 0; i--) {
    if (chat.messages[i].hidden) continue;
    const state = swipeData(chat.messages[i])?.state;
    if (state) return normalizeSheet(state);
  }
  const base = chat.plugins?.[PLUGIN_ID]?.base;
  if (base) return normalizeSheet(base);
  const sheet = cardSheet(character);
  return sheet ? stateFromSheet(sheet) : null;
}

// src/plugins/tabletop/attitude.ts
var MAX_TURN_CHANGE = 30;
var EDGE_FLOOR = 0.4;
var KEEP_REASONS = 5;
var traitOf = (state, name) => state.characters[name]?.traits ?? { \u654F\u611F: 1, \u8BB0\u4EC7: 1, \u591A\u7591: 1 };
function findRelation(state, from, to, create = false) {
  let r = state.relations.find((x) => x.from === from && x.to === to) ?? null;
  if (!r && create) {
    r = { from, to, base: emptyAxes(), mood: emptyAxes(), familiarity: 0, reasons: [] };
    state.relations.push(r);
  }
  return r;
}
function decay(state, rules = DEFAULT_RULES) {
  for (const r of state.relations) {
    const traits = traitOf(state, r.from);
    for (const [axis] of AXES) {
      const rate = axis === "resentment" ? rules.moodDecay / traits.\u8BB0\u4EC7 : rules.moodDecay;
      const next = r.mood[axis] * (1 - clamp(rate, 0, 1));
      r.mood[axis] = Math.abs(next) < 0.5 ? 0 : next;
    }
  }
}
function changeAxis(rel, axis, proposed, traits) {
  let delta = proposed * traits.\u654F\u611F;
  if (axis === "trust") delta = delta > 0 ? delta / traits.\u591A\u7591 : delta * traits.\u591A\u7591;
  delta = clamp(delta, -MAX_TURN_CHANGE, MAX_TURN_CHANGE);
  const now = relationValue(rel, axis);
  if (delta > 0 && now > 50) delta *= EDGE_FLOOR + (1 - EDGE_FLOOR) * (100 - now) / 50;
  if (delta < 0 && now < 50) delta *= EDGE_FLOOR + (1 - EDGE_FLOOR) * now / 50;
  const settle2 = 0.2 + 0.6 * (1 - rel.familiarity / 100);
  rel.base[axis] = clamp(rel.base[axis] + delta * settle2, 0, 100);
  rel.mood[axis] += delta * (1 - settle2);
  const total = rel.base[axis] + rel.mood[axis];
  if (total > 100) rel.mood[axis] -= total - 100;
  if (total < 0) rel.mood[axis] -= total;
  return relationValue(rel, axis) - now;
}
function addReason(rel, turn, text, change) {
  if (!text && !change) return;
  rel.reasons.push({ turn, text, change });
  if (rel.reasons.length > KEEP_REASONS) rel.reasons.splice(0, rel.reasons.length - KEEP_REASONS);
}
function applyAttitude(state, from, to, changes, reason) {
  const rel = findRelation(state, from, to, true);
  const traits = traitOf(state, from);
  const done = [];
  for (const [axis, proposed] of Object.entries(changes)) {
    if (!proposed) continue;
    const real = Math.round(changeAxis(rel, axis, proposed, traits));
    if (real) done.push(`${AXIS_LABEL[axis]}${real > 0 ? "+" : ""}${fmt(real)}`);
  }
  const change = done.join(" ");
  if (change) addReason(rel, state.turn, reason, change);
  return change;
}
function changeFamiliarity(state, from, to, delta) {
  const rel = findRelation(state, from, to, true);
  const before = rel.familiarity;
  rel.familiarity = clamp(Math.round(rel.familiarity + clamp(delta, -MAX_TURN_CHANGE, MAX_TURN_CHANGE)), 0, 100);
  return rel.familiarity - before;
}
function describe(rel) {
  const v = Object.fromEntries(AXES.map(([axis]) => [axis, relationValue(rel, axis)]));
  const words = [];
  if (v.affection >= 60 && v.resentment >= 50) words.push("\u7231\u6068\u4EA4\u7EC7");
  if (v.fear >= 60 && v.affection >= 50) words.push("\u53C8\u6015\u53C8\u79BB\u4E0D\u5F00");
  if (v.attraction >= 60 && v.resentment >= 50) words.push("\u6068\uFF0C\u5374\u53C8\u88AB\u5438\u5F15");
  if (v.affection >= 60 && v.trust < 30) words.push("\u559C\u6B22\u4F46\u4E0D\u4FE1\u4EFB");
  if (v.respect >= 60 && v.affection < 30) words.push("\u656C\u800C\u8FDC\u4E4B");
  if (words.length) return words.join("\uFF0C");
  const strong = AXES.map(([axis]) => axis).filter((a) => v[a] >= 40).sort((a, b) => v[b] - v[a]).slice(0, 2);
  const single = {
    affection: ["\u6709\u597D\u611F", "\u4EB2\u8FD1"],
    resentment: ["\u6709\u6028\u6C14", "\u6028\u6068"],
    trust: ["\u4FE1\u5F97\u8FC7", "\u4FE1\u4EFB"],
    respect: ["\u770B\u5F97\u8D77", "\u656C\u91CD"],
    fear: ["\u6709\u4E9B\u6015", "\u754F\u60E7"],
    attraction: ["\u88AB\u5438\u5F15", "\u503E\u5FC3"]
  };
  if (strong.length) return strong.map((a) => single[a][v[a] >= 70 ? 1 : 0]).join("\uFF0C");
  if (rel.familiarity < 20) return "\u964C\u751F";
  return v.trust < 15 && rel.familiarity >= 40 ? "\u4E0D\u4FE1\u4EFB" : "\u5E73\u6DE1";
}

// src/plugins/tabletop/text.ts
function characterLine(name, state, userName) {
  const c = state.characters[name];
  const label = name === PROTAGONIST && userName ? `${PROTAGONIST}\uFF08${userName}\uFF09` : name;
  const order = [...CORE_ATTRIBUTES, ...Object.keys(c.attributes).filter((k) => !CORE_ATTRIBUTES.includes(k))];
  const attrs = order.filter((k) => c.attributes[k] !== void 0).map((k) => `${k}${c.attributes[k]}`).join(" ");
  const parts = [`${label}\uFF1A${attrs || "\uFF08\u5C5E\u6027\u672A\u767B\u8BB0\uFF0C\u6309\u666E\u901A\u4EBA\u4F30\u8BA1\uFF09"}`];
  const skills = Object.entries(c.skills).map(([k, v]) => `${k}\xB7${v}`);
  if (skills.length) parts.push(`\u7279\u957F\uFF1A${skills.join("\u3001")}`);
  const traits = name === PROTAGONIST ? [] : Object.entries(c.traits).filter(([, v]) => v !== 1).map(([k, v]) => `${k}${fmt(v)}`);
  if (traits.length) parts.push(`\u6027\u683C\uFF1A${traits.join(" ")}`);
  if (c.status.length) parts.push(`\u72B6\u6001\uFF1A${c.status.map((s) => `${s.name}${Object.keys(s.effects).length ? `\uFF08${Object.entries(s.effects).map(([k, f]) => `${k}\xD7${fmt(f)}`).join(" ")}\uFF09` : ""}`).join("\u3001")}`);
  if (c.description) parts.push(c.description);
  if (c.temporary) parts.push("\u4E34\u65F6\u767B\u8BB0");
  return parts.join("\uFF5C");
}
function stateText(state, userName, scene) {
  const on = (name) => !scene || name === PROTAGONIST || scene.has(name);
  const lines = ["\u3010\u8DD1\u56E2\u6570\u636E\u3011\uFF08\u5C5E\u6027\u4EE5\u666E\u901A\u6210\u5E74\u7537\u6027 = 100 \u4E3A\u57FA\u51C6\uFF0C\u6309\u500D\u6570\u7406\u89E3\uFF1B\u4E0B\u9762\u7684\u6570\u503C\u662F\u672C\u8F6E\u7684\u4E8B\u5B9E\u4F9D\u636E\uFF09"];
  const custom = Object.entries(state.custom);
  if (custom.length) lines.push(`\u672C\u5361\u5C5E\u6027\uFF1A${custom.map(([k, v]) => `${k}\uFF08${[v.note, v.anchor].filter(Boolean).join("\uFF1B")}\uFF09`).join("\u3001")}`);
  const names = Object.keys(state.characters).sort((a, b) => a === PROTAGONIST ? -1 : b === PROTAGONIST ? 1 : 0);
  for (const name of names.filter(on)) lines.push(characterLine(name, state, userName));
  const relations = state.relations.filter((r) => on(r.from));
  if (relations.length) {
    lines.push("", "\u3010\u5BF9\u4E3B\u89D2\u7684\u6001\u5EA6\u3011\uFF08\u516D\u6761\u7EBF\u5404\u81EA 0\uFF5E100\uFF0C\u4E92\u4E0D\u62B5\u6D88\uFF1B\u4E3B\u89D2\u81EA\u5DF1\u7684\u611F\u60C5\u7531\u73A9\u5BB6\u51B3\u5B9A\uFF0C\u8FD9\u91CC\u4E0D\u8BB0\uFF09");
    for (const r of relations) {
      const values = AXES.map(([axis, label]) => `${label}${relationValue(r, axis)}`).join(" ");
      const recent = r.reasons.slice(-3).map((x) => x.change ? `${x.text}\uFF08${x.change}\uFF09` : x.text).filter(Boolean);
      lines.push(`${r.from}\uFF1A${describe(r)}\uFF08${values}\uFF5C\u719F\u6089${r.familiarity}\uFF09${recent.length ? `\uFF5C\u6700\u8FD1\uFF1A${recent.join("\uFF1B")}` : ""}`);
    }
  }
  const bonds = state.bonds.filter((b) => on(b.between[0]) && on(b.between[1]));
  if (bonds.length) {
    lines.push("", "\u3010\u89D2\u8272\u4E4B\u95F4\u3011");
    for (const b of bonds) {
      const last = b.reasons.at(-1)?.text;
      lines.push(`${b.between[0]}\u4E0E${b.between[1]}\uFF1A${b.text}${last ? `\uFF08${last}\uFF09` : ""}`);
    }
  }
  const away = names.filter((name) => !on(name));
  if (away.length) {
    lines.push("", "\u3010\u5176\u4ED6\u5DF2\u767B\u8BB0\u7684\u89D2\u8272\u3011\uFF08\u8FD9\u4E00\u5E55\u4E0D\u5728\u573A\uFF0C\u53EA\u5217\u540D\u5B57\u548C\u5BF9\u4E3B\u89D2\u7684\u6001\u5EA6\uFF0C\u4E0D\u8981\u628A\u4ED6\u4EEC\u5F53\u6210\u6B64\u523B\u5728\u573A\u7684\u4EBA\uFF09");
    lines.push(away.map((name) => {
      const r = state.relations.find((x) => x.from === name);
      return r ? `${name}\uFF08${describe(r)}\uFF09` : name;
    }).join("\u3001"));
  }
  return lines.join("\n");
}
function attributeGuide() {
  return CORE_ATTRIBUTES.map((a) => `${a}\uFF08${ATTRIBUTE_NOTES[a]}\uFF09`).join("\u3001");
}
function against(c) {
  return "difficulty" in c.against ? `\u96BE\u5EA6 ${Math.round(c.against.difficulty)}` : `${c.against.opponent}\u7684${c.against.attribute} ${Math.round(c.against.value)}`;
}
function checkResultLine(c, i) {
  return `${i + 1}. ${c.actor} ${c.action}\uFF1A\u6210\u529F\u7387 ${c.line}%\uFF0C\u63B7\u51FA ${c.roll} \u2192 ${TIER_LABEL[c.tier] ?? c.tier}\u3002\u91C7\u7528\u7684\u7ED3\u679C\uFF1A${c.outcome}`;
}
function rulingText(ruling) {
  if (ruling.skipped === "pass") return "";
  if (!ruling.checks.length) return "\u3010\u672C\u8F6E\u68C0\u5B9A\u3011\u672C\u8F6E\u6CA1\u6709\u9700\u8981\u63B7\u9AB0\u7684\u4E8B\u3002";
  const lines = ["\u3010\u672C\u8F6E\u68C0\u5B9A\u7ED3\u679C\u3011\u4EE5\u4E0B\u7ED3\u679C\u5DF2\u7ECF\u53D1\u751F\uFF0C\u6B63\u6587\u5FC5\u987B\u4E0E\u4E4B\u4E00\u81F4\u3002"];
  ruling.checks.forEach((c, i) => {
    const tier = TIER_LABEL[c.tier] ?? c.tier;
    const grounds = `${c.hidden ? "\u6697\u9AB0" : "\u660E\u9AB0"}\uFF5C${c.steps.join(" \xD7 ")} = ${Math.round(c.value)} \u5BF9 ${against(c)}\uFF5C\u6210\u529F\u7387 ${c.line}%\uFF5C\u63B7\u51FA ${c.roll}`;
    lines.push(`${i + 1}. ${c.actor} ${c.action} \u2192 ${tier}\uFF1A${c.outcome}\uFF08${grounds}\uFF09`);
    if (c.hidden) lines.push("   \uFF08\u6697\u9AB0\uFF1A\u4E3B\u89D2\u5E76\u4E0D\u77E5\u9053\u8FD9\u4E2A\u7ED3\u679C\uFF0C\u53EA\u80FD\u901A\u8FC7\u4E3B\u89D2\u770B\u5F97\u5230\u3001\u542C\u5F97\u5230\u7684\u8868\u73B0\u4F53\u73B0\u51FA\u6765\u3002\uFF09");
  });
  return lines.join("\n");
}

// src/plugins/tabletop/adapt.ts
var ADDRESS = "\u8DD1\u56E2\u89D2\u8272\u8868";
var REQUEST = "\u8BF7\u4E3A\u8FD9\u5F20\u5361\u505A\u8DD1\u56E2\u6570\u636E\u5316\u9002\u914D\uFF1A\u901A\u8BFB\u89D2\u8272\u5361\u548C\u4E16\u754C\u4E66\uFF0C\u4E3A\u4E3B\u89D2\u548C\u6240\u6709\u91CD\u8981\u89D2\u8272\u5EFA\u7ACB\u89D2\u8272\u8868\uFF08\u5C5E\u6027\u3001\u7279\u957F\u3001\u6027\u683C\u7CFB\u6570\u3001\u521D\u59CB\u72B6\u6001\uFF0C\u6BCF\u9879\u9644\u539F\u6587\u4F9D\u636E\uFF09\uFF0C\u5199\u51FA\u4ED6\u4EEC\u5BF9\u4E3B\u89D2\u7684\u521D\u59CB\u6001\u5EA6\uFF0C\u4EE5\u53CA\u4ED6\u4EEC\u5F7C\u6B64\u4E4B\u95F4\u7684\u5173\u7CFB\u3002";
var RELEVANT = /跑团|数据化|角色表|属性|态度|关系|特长|性格系数/;
var EXAMPLE = `\u3010\u6539\u5199\u3011${ADDRESS}
\u89D2\u8272:
  ${PROTAGONIST}:
    \u5C5E\u6027: { \u529B\u91CF: 95, \u654F\u6377: 120, \u4F53\u8D28: 100, \u611F\u77E5: 115, \u667A\u529B: 125, \u610F\u5FD7: 105, \u9B45\u529B: 110, \u53E3\u624D: 130 }
    \u7279\u957F: { \u5F00\u9501: \u7CBE\u901A, \u5251\u672F: \u5165\u95E8 }
    \u4F9D\u636E: \u5F00\u573A\u767D\u5199\u4E3B\u89D2\u662F\u9501\u5320\u5B66\u5F92\uFF0C\u300C\u624B\u6BD4\u8111\u5B50\u5FEB\u300D
  \u6797\u665A:
    \u522B\u540D: [\u665A\u665A]
    \u5C5E\u6027: { \u529B\u91CF: 70, \u654F\u6377: 135, \u4F53\u8D28: 90, \u611F\u77E5: 140, \u667A\u529B: 120, \u610F\u5FD7: 150, \u9B45\u529B: 160, \u53E3\u624D: 105 }
    \u7279\u957F: { \u5251\u672F: \u719F\u7EC3 }
    \u6027\u683C: { \u654F\u611F: 1.3, \u8BB0\u4EC7: 1.8, \u591A\u7591: 1.5 }
    \u72B6\u6001:
      - { \u540D\u79F0: \u65E7\u4F24\u672A\u6108, \u5F71\u54CD: { \u4F53\u8D28: 0.8 }, \u8BF4\u660E: \u5DE6\u80A9\u7684\u5200\u4F24\u8FD8\u6CA1\u597D }
    \u4F9D\u636E: \u8BBE\u5B9A\u5199\u5979\u300C\u81EA\u5E7C\u4E60\u5251\u300D\u300C\u8BB0\u4EC7\uFF0C\u4E00\u7B14\u4E00\u7B14\u90FD\u8BB0\u7740\u300D
  \u6C88\u638C\u67DC:
    \u5C5E\u6027: { \u529B\u91CF: 90, \u654F\u6377: 80, \u4F53\u8D28: 95, \u611F\u77E5: 130, \u667A\u529B: 140, \u610F\u5FD7: 120, \u9B45\u529B: 100, \u53E3\u624D: 150 }
    \u4F9D\u636E: \u8BBE\u5B9A\u5199\u4ED6\u300C\u7B11\u9762\u864E\uFF0C\u8D26\u7B97\u5F97\u6BD4\u8C01\u90FD\u7CBE\u300D
\u6001\u5EA6:
  - { \u4ECE: \u6797\u665A, \u5BF9: ${PROTAGONIST}, \u4EB2\u8FD1: 60, \u6028\u6068: 55, \u4FE1\u4EFB: 25, \u656C\u91CD: 40, \u754F\u60E7: 0, \u5438\u5F15: 45, \u719F\u6089: 85, \u7F18\u7531: [\u4E09\u5E74\u524D\u4E3B\u89D2\u4E0D\u544A\u800C\u522B] }
  - { \u4ECE: \u6C88\u638C\u67DC, \u5BF9: ${PROTAGONIST}, \u4EB2\u8FD1: 20, \u6028\u6068: 0, \u4FE1\u4EFB: 30, \u656C\u91CD: 35, \u754F\u60E7: 0, \u5438\u5F15: 0, \u719F\u6089: 30, \u7F18\u7531: [\u4E3B\u89D2\u5E38\u6765\u5E97\u91CC\u8D4A\u8D26] }
\u5173\u7CFB:
  - { \u4E4B\u95F4: [\u6797\u665A, \u6C88\u638C\u67DC], \u73B0\u72B6: \u8868\u9762\u5BA2\u6C14\uFF0C\u6697\u4E2D\u63D0\u9632, \u7F18\u7531: [\u6C88\u638C\u67DC\u66FE\u628A\u6797\u5BB6\u7684\u6D88\u606F\u5356\u7ED9\u4EC7\u5BB6] }`;
function wanted(ctx) {
  if (cardSheet(ctx.character)) return true;
  const recent = ctx.messages.filter((m) => m.mode === "edit" && m.role === "user").slice(-8);
  return recent.some((m) => RELEVANT.test(m.swipes[m.activeSwipe]?.content ?? ""));
}
function instruction(ctx) {
  if (!wanted(ctx)) return "";
  const sheet = cardSheet(ctx.character);
  const persona = ctx.persona?.description?.trim();
  return [
    "# \u8DD1\u56E2\u89D2\u8272\u8868\uFF08\u6570\u636E\u5316\u9002\u914D\uFF09",
    "",
    `\u7528\u6237\u8981\u6C42\u6570\u636E\u5316\u9002\u914D\u3001\u6216\u8981\u4FEE\u6539\u8DD1\u56E2\u89D2\u8272\u8868\u65F6\uFF0C\u5728 <card_edit> \u5757\u91CC\u7528\u5730\u5740\u300C${ADDRESS}\u300D\u5199 YAML\u3002\u7528\u6237\u626E\u6F14\u7684\u89D2\u8272\u5728\u8868\u91CC\u56FA\u5B9A\u53EB\u300C${PROTAGONIST}\u300D\uFF08\u6545\u4E8B\u91CC\u7684\u540D\u5B57\u662F\u300C${ctx.userName}\u300D\uFF09\u3002`,
    "",
    "## \u89C4\u5219",
    `- \u5C5E\u6027\uFF1A${attributeGuide()}\u3002\u666E\u901A\u6210\u5E74\u7537\u6027 = 100\uFF0C\u6309\u500D\u6570\u7406\u89E3\uFF08200 \u5C31\u662F\u666E\u901A\u4EBA\u7684\u4E24\u500D\uFF09\u3002\u53C2\u7167\uFF1A${LEVELS.map(([v, w]) => `${v} ${w}`).join("\uFF5C")}\uFF5C300 \u4EE5\u4E0A \u8D85\u51FA\u4EBA\u7C7B\u3002`,
    "- \u7167\u53C2\u7167\u8868\u6253\u5206\uFF0C\u5E76\u6309\u5361\u7247\u7684\u63CF\u5199\u62C9\u5F00\u5DEE\u8DDD\uFF1A\u540C\u4E00\u4E2A\u4EBA\u7684\u5C5E\u6027\u8981\u6709\u9AD8\u6709\u4F4E\uFF0C\u5973\u6027\u3001\u5B69\u5B50\u3001\u8001\u4EBA\u3001\u975E\u4EBA\u751F\u7269\u6309\u5B9E\u9645\u60C5\u51B5\u4F30\u8BA1\uFF0C\u4E0D\u8981\u90FD\u5199\u6210 100\u3002",
    "- \u5361\u7247\u4E16\u754C\u91CC\u666E\u901A\u4EBA\u6CA1\u6709\u7684\u80FD\u529B\uFF08\u9B54\u529B\u3001\u7075\u529B\u3001\u5F02\u80FD\u7B49\uFF09\u5199\u5728\u300C\u81EA\u5B9A\u4E49\u5C5E\u6027\u300D\u91CC\uFF0C\u5199\u660E\u300C\u8BF4\u660E\u300D\u548C\u300C\u57FA\u51C6\u300D\uFF08100 \u4EE3\u8868\u8FD9\u4E2A\u4E16\u754C\u91CC\u4EC0\u4E48\u6C34\u5E73\uFF09\uFF0C\u518D\u5728\u89D2\u8272\u7684\u5C5E\u6027\u91CC\u6253\u5206\u3002",
    `- \u7279\u957F\uFF1A\u6863\u4F4D\u53EA\u80FD\u662F ${Object.keys(SKILL_LEVELS).join("\u3001")}\uFF0C\u68C0\u5B9A\u65F6\u5206\u522B\u4E58\u4EE5 ${Object.values(SKILL_LEVELS).join("\u3001")}\u3002\u53EA\u5199\u89D2\u8272\u771F\u6B63\u64C5\u957F\u7684\u3002`,
    "- \u6027\u683C\u7CFB\u6570\uFF080.5\uFF5E2\uFF0C\u9ED8\u8BA4 1\uFF09\uFF1A\u654F\u611F\uFF08\u6001\u5EA6\u53D8\u5316\u7684\u5E45\u5EA6\uFF09\u3001\u8BB0\u4EC7\uFF08\u6028\u6068\u6D88\u9000\u7684\u5FEB\u6162\uFF0C\u8D8A\u5927\u8D8A\u6162\uFF09\u3001\u591A\u7591\uFF08\u8D8A\u5927\u4FE1\u4EFB\u8D8A\u96BE\u5EFA\u7ACB\u3001\u8D8A\u5BB9\u6613\u5931\u53BB\uFF09\u3002",
    "- \u72B6\u6001\uFF1A\u5F00\u5C40\u5C31\u6709\u7684\u4F24\u75C5\u3001\u9189\u9152\u3001\u75B2\u60EB\u7B49\uFF0C\u53EF\u4EE5\u5E26\u5C5E\u6027\u500D\u7387\uFF08\u5982 \u4F53\u8D28: 0.8\uFF09\u3002",
    `- \u6001\u5EA6\uFF1A\u53EA\u5199\u5176\u4ED6\u89D2\u8272\u5BF9${PROTAGONIST}\u7684\u6001\u5EA6\uFF08\u300C\u4ECE\u300D\u662F\u89D2\u8272\uFF0C\u300C\u5BF9\u300D\u56FA\u5B9A\u662F${PROTAGONIST}\uFF09\u3002\u516D\u6761\u7EBF\uFF1A\u4EB2\u8FD1\u3001\u6028\u6068\u3001\u4FE1\u4EFB\u3001\u656C\u91CD\u3001\u754F\u60E7\u3001\u5438\u5F15\uFF0C\u5404 0\uFF5E100\uFF0C\u4E92\u4E0D\u62B5\u6D88\uFF0C\u7231\u548C\u6068\u53EF\u4EE5\u540C\u65F6\u5F88\u9AD8\uFF1B\u53E6\u6709\u719F\u6089 0\uFF5E100\u3002\u7F18\u7531\u5199\u5F62\u6210\u8FD9\u4EFD\u6001\u5EA6\u7684\u5F80\u4E8B\u3002\u6BCF\u4E2A\u91CD\u8981\u89D2\u8272\u90FD\u5199\u4E00\u4EFD\u3002`,
    `- ${PROTAGONIST}\u5BF9\u522B\u4EBA\u7684\u611F\u60C5\u7531\u73A9\u5BB6\u51B3\u5B9A\uFF0C\u4E0D\u5199\uFF1B${PROTAGONIST}\u4E5F\u4E0D\u9700\u8981\u6027\u683C\u7CFB\u6570\u3002`,
    "- \u5173\u7CFB\uFF1A\u91CD\u8981\u89D2\u8272\u5F7C\u6B64\u4E4B\u95F4\u7684\u5173\u7CFB\u4E0D\u6253\u5206\uFF0C\u7528\u51E0\u4E2A\u5B57\u5199\u300C\u73B0\u72B6\u300D\uFF0C\u9644\u7F18\u7531\uFF0C\u4F8B\u5982\u300C\u8868\u9762\u5BA2\u6C14\uFF0C\u6697\u4E2D\u63D0\u9632\u300D\u3002\u53EA\u5199\u5361\u7247\u91CC\u4EA4\u4EE3\u8FC7\u3001\u4F1A\u5F71\u54CD\u5267\u60C5\u7684\u51E0\u5BF9\u3002",
    `- \u96BE\u5EA6\u53C2\u8003\uFF08\u4E4B\u540E\u7684\u68C0\u5B9A\u4F1A\u7528\u5230\uFF09\uFF1A${DIFFICULTIES.map(([w, v]) => `${w} ${v}`).join("\u3001")}\u3002`,
    `- \u4E3B\u89D2\u7684\u8BBE\u5B9A\u6765\u81EA\u5361\u7247\u5BF9 {{user}} \u7684\u63CF\u5199${persona ? "\u548C\u4E0B\u9762\u7684\u7528\u6237\u89D2\u8272\u8BBE\u5B9A" : ""}\uFF1B\u5361\u7247\u6CA1\u5199\u7684\uFF0C\u6309\u666E\u901A\u6210\u5E74\u4EBA\u4F30\u8BA1\u3002`,
    "- \u4F9D\u636E\uFF1A\u6BCF\u4E2A\u89D2\u8272\u5199\u4E00\u4E24\u53E5\uFF0C\u5F15\u7528\u5361\u7247\u6216\u4E16\u754C\u4E66\u7684\u539F\u6587\u8BF4\u660E\u6570\u503C\u4ECE\u4F55\u800C\u6765\u3002",
    "",
    "## \u5199\u6CD5",
    `- \u3010\u6539\u5199\u3011${ADDRESS}\uFF1A\u53EA\u6709\u5199\u5230\u7684\u90E8\u5206\u4F1A\u53D8\u3002\u5C5E\u6027\u3001\u7279\u957F\u3001\u6027\u683C\u6309\u9879\u5408\u5E76\uFF08\u53EA\u5199\u8981\u6539\u7684\u90A3\u51E0\u9879\u5373\u53EF\uFF09\uFF0C\u72B6\u6001\u3001\u522B\u540D\u3001\u4F9D\u636E\u5199\u4E86\u5C31\u6574\u4F53\u66FF\u6362\uFF1B\u6001\u5EA6\u6309\u300C\u4ECE\u300D\u627E\u5230\u540C\u4E00\u4E2A\u89D2\u8272\uFF0C\u53EA\u6539\u5199\u5230\u7684\u7EBF\uFF1B\u5173\u7CFB\u6309\u300C\u4E4B\u95F4\u300D\u7684\u4E24\u4E2A\u4EBA\u6574\u6761\u66FF\u6362\u3002\u6CA1\u5199\u5230\u7684\u89D2\u8272\u3001\u6001\u5EA6\u548C\u5173\u7CFB\u4FDD\u6301\u4E0D\u53D8\u3002`,
    `- \u3010\u5220\u9664\u3011${ADDRESS} \u203A \u89D2\u8272\u540D\uFF1A\u5220\u9664\u8FD9\u4E2A\u89D2\u8272\u548C\u4E0E\u4ED6\u6709\u5173\u7684\u6001\u5EA6\u3001\u5173\u7CFB\u3002`,
    "- \u4E0D\u8981\u6539\u52A8\u5361\u7247\u548C\u4E16\u754C\u4E66\u91CC\u7684\u5176\u4ED6\u5185\u5BB9\uFF0C\u9664\u975E\u7528\u6237\u4E5F\u8981\u6C42\u4E86\u3002",
    "",
    "\u793A\u4F8B\uFF1A",
    "```",
    EXAMPLE,
    "```",
    ...persona ? ["", `## \u7528\u6237\u89D2\u8272\u300C${ctx.userName}\u300D\u7684\u8BBE\u5B9A`, persona] : [],
    "",
    "## \u5F53\u524D\u7684\u8DD1\u56E2\u89D2\u8272\u8868",
    sheet ? `\`\`\`yaml
${sheetToYaml(sheet)}
\`\`\`` : "\uFF08\u8FD8\u6CA1\u6709\uFF09"
  ].join("\n");
}
function write(next) {
  return [{ op: "set", path: ["extra", "hearth", "rpg"], value: next }];
}
var adaptTask = {
  id: "adapt",
  label: "\u6570\u636E\u5316\u9002\u914D",
  hint: "\u8BA9 AI \u901A\u8BFB\u5361\u7247\uFF0C\u5EFA\u7ACB\u8DD1\u56E2\u89D2\u8272\u8868\uFF08\u5C5E\u6027\u3001\u7279\u957F\u3001\u6001\u5EA6\uFF09",
  request: REQUEST,
  address: ADDRESS,
  instruction,
  apply(op, ctx) {
    const current = cardSheet(ctx.character);
    const before = current ? sheetToYaml(current) : "";
    if (op.action === "\u5220\u9664") {
      if (!op.path.length) throw new Error("\u8BF7\u5199\u660E\u8981\u5220\u9664\u54EA\u4E2A\u89D2\u8272\uFF0C\u4F8B\u5982\u300C\u8DD1\u56E2\u89D2\u8272\u8868 \u203A \u6797\u665A\u300D");
      if (!current) throw new Error("\u8FD9\u5F20\u5361\u8FD8\u6CA1\u6709\u8DD1\u56E2\u89D2\u8272\u8868");
      const next2 = removeCharacter(current, op.path[0], ctx.userName);
      return { ops: write(next2), label: `${ADDRESS} \u203A ${op.path[0]}`, before, after: sheetToYaml(next2) };
    }
    if (op.action !== "\u6539\u5199" && op.action !== "\u65B0\u589E") throw new Error(`${ADDRESS}\u53EA\u652F\u6301\u3010\u6539\u5199\u3011\u548C\u3010\u5220\u9664\u3011`);
    const { sheet: patch, given } = parseSheetPatch(op.body);
    const next = mergeSheet(current ?? emptySheet(), patch, given);
    const names = [...Object.keys(patch.characters), ...patch.relations.length ? [`${patch.relations.length} \u6761\u6001\u5EA6`] : []];
    return { ops: write(next), label: `${ADDRESS}${names.length ? `\uFF08${names.slice(0, 4).join("\u3001")}${names.length > 4 ? " \u7B49" : ""}\uFF09` : ""}`, before, after: sheetToYaml(next) };
  }
};

// src/plugins/tabletop/ruling.ts
var CHECK_TOOL_NAME = "hearth_check";
var OUTCOME_KEYS = { critical: "critical", success: "success", failure: "failure", fumble: "fumble" };
function checkTool() {
  const outcome = (label) => ({ type: "string", description: `${label}\u65F6\u786E\u5B9A\u4F1A\u53D1\u751F\u7684\u4E8B\uFF08\u4E00\u4E24\u53E5\uFF09\uFF1A\u53EA\u5199\u4E00\u79CD\u60C5\u5F62\uFF0C\u4E0D\u5199\u300C\u6216\u8005\u300D\u300C\u4E5F\u8BB8\u300D` });
  return {
    type: "function",
    function: {
      name: CHECK_TOOL_NAME,
      description: "\u8DD1\u56E2 DM \u7684\u68C0\u5B9A\u5DE5\u5177\uFF1A\u63D0\u4EA4\u672C\u8F6E\u7ED3\u679C\u8BF4\u4E0D\u51C6\u3001\u9700\u8981\u63B7\u9AB0\u7684\u4E8B\uFF0CHearth \u63B7\u9AB0\u540E\u8FD4\u56DE\u63B7\u4E2D\u7684\u7ED3\u679C\u3002\u6CA1\u6709\u9700\u8981\u68C0\u5B9A\u7684\u4E8B\u65F6\uFF0Cchecks \u7559\u7A7A\u3001done \u586B true\u3002",
      parameters: {
        type: "object",
        properties: {
          think: { type: "string", description: "\u88C1\u5B9A\u524D\u7684\u7B80\u77ED\u5224\u65AD\uFF1A\u8FD9\u4E00\u8F6E\u53D1\u751F\u4E86\u4EC0\u4E48\uFF0C\u54EA\u4E9B\u4E8B\u7ED3\u679C\u8BF4\u4E0D\u51C6" },
          checks: {
            type: "array",
            description: "\u672C\u6B21\u63D0\u4EA4\u7684\u68C0\u5B9A\uFF1B\u4E92\u4E0D\u4F9D\u8D56\u7684\u68C0\u5B9A\u4E00\u6B21\u63D0\u4EA4",
            items: {
              type: "object",
              properties: {
                actor: { type: "string", description: `\u8C01\u6765\u505A\uFF1A\u300C${PROTAGONIST}\u300D\u6216\u89D2\u8272\u540D` },
                actor_value: { type: "number", description: "\u53EA\u5728\u8FD9\u4E2A\u89D2\u8272\u8FD8\u4E0D\u5728\u8DD1\u56E2\u6570\u636E\u91CC\u65F6\u586B\u5199\uFF1A\u4F60\u4F30\u8BA1\u7684\u6709\u6548\u503C\uFF08\u5C5E\u6027\xD7\u7279\u957F\uFF09" },
                action: { type: "string", description: "\u8981\u505A\u7684\u4E8B\uFF0C\u4F8B\u5982\u300C\u64AC\u5F00\u540E\u95E8\u7684\u9501\u300D" },
                reason: { type: "string", description: "\u4E3A\u4EC0\u4E48\u7ED3\u679C\u8BF4\u4E0D\u51C6" },
                attribute: { type: "string", description: `\u7528\u54EA\u9879\u5C5E\u6027\uFF1A${CORE_ATTRIBUTES.join("\u3001")}\uFF0C\u6216\u672C\u5361\u81EA\u5B9A\u4E49\u7684\u5C5E\u6027` },
                skill: { type: "string", description: "\u6D89\u53CA\u7684\u7279\u957F\uFF08\u53EF\u9009\uFF09" },
                difficulty: { type: "number", description: `\u96BE\u5EA6\uFF08\u548C opponent \u4E8C\u9009\u4E00\uFF09\uFF1A${DIFFICULTIES.map(([w, v]) => `${w} ${v}`).join("\u3001")}\uFF0C\u53EF\u4EE5\u7ED9\u4E2D\u95F4\u503C\uFF1B\u542B\u4E49\u662F\u5C5E\u6027\u591A\u9AD8\u624D\u6709\u4E94\u6210\u628A\u63E1` },
                opponent: {
                  type: "object",
                  description: "\u5BF9\u6297\u7684\u5BF9\u624B\uFF08\u548C difficulty \u4E8C\u9009\u4E00\uFF09",
                  properties: {
                    name: { type: "string" },
                    attribute: { type: "string" },
                    skill: { type: "string" },
                    value: { type: "number", description: "\u53EA\u5728\u5BF9\u624B\u8FD8\u4E0D\u5728\u8DD1\u56E2\u6570\u636E\u91CC\u65F6\u586B\u5199\uFF1A\u4F30\u8BA1\u7684\u6709\u6548\u503C" }
                  },
                  required: ["name", "attribute"]
                },
                modifiers: {
                  type: "array",
                  description: "\u73AF\u5883\u52A0\u6210\uFF0C\u6BCF\u9879\u5199\u7406\u7531\u548C\u500D\u7387\uFF0C\u4F8B\u5982 \u53EA\u6709\u4E00\u6839\u53D1\u5361 \xD70.8\u3001\u5BF9\u65B9\u4FE1\u4EFB\u4F60 \xD71.3",
                  items: { type: "object", properties: { reason: { type: "string" }, factor: { type: "number" } }, required: ["reason", "factor"] }
                },
                hidden: { type: "boolean", description: "\u6697\u9AB0\uFF1A\u4E3B\u89D2\u5BDF\u89C9\u4E0D\u5230\u8FD9\u4E2A\u68C0\u5B9A\uFF08\u4F8B\u5982\u5B88\u536B\u6709\u6CA1\u6709\u6CE8\u610F\u5230\u4E3B\u89D2\uFF09" },
                outcomes: {
                  type: "object",
                  description: "\u5148\u5199\u597D\u56DB\u79CD\u7ED3\u679C\u5404\u81EA\u4F1A\u53D1\u751F\u4EC0\u4E48\uFF0C\u6BCF\u79CD\u662F\u4E00\u4EF6\u786E\u5B9A\u7684\u4E8B\uFF1B\u63B7\u9AB0\u540E\u53EA\u91C7\u7528\u63B7\u4E2D\u7684\u90A3\u4E00\u79CD\uFF0C\u539F\u6837\u5F53\u4F5C\u4E8B\u5B9E",
                  properties: { critical: outcome("\u5927\u6210\u529F"), success: outcome("\u6210\u529F"), failure: outcome("\u5931\u8D25"), fumble: outcome("\u5927\u5931\u8D25") },
                  required: ["critical", "success", "failure", "fumble"]
                }
              },
              required: ["actor", "action", "attribute", "outcomes"]
            }
          },
          done: { type: "boolean", description: "true\uFF1A\u672C\u8F6E\u88C1\u5B9A\u7ED3\u675F\uFF1Bfalse\uFF1A\u8FD8\u6709\u8981\u770B\u8FD9\u6B21\u7ED3\u679C\u624D\u80FD\u51B3\u5B9A\u7684\u68C0\u5B9A" }
        },
        required: ["checks", "done"]
      }
    }
  };
}
var isRecord2 = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
var str2 = (v) => typeof v === "string" ? v.trim() : "";
var num2 = (v) => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? Number(v) : null;
function parseArgs(text) {
  const tries = [text, text.match(/<hearth_check>([\s\S]*?)<\/hearth_check>/i)?.[1], text.match(/\{[\s\S]*\}/)?.[0]];
  for (const t of tries) {
    if (!t) continue;
    try {
      const v = JSON.parse(t.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
      if (isRecord2(v) && Array.isArray(v.checks)) return v;
    } catch {
    }
  }
  return null;
}
function effectiveValue(c, attribute, skill, estimate) {
  const steps = [];
  let value;
  const base = c?.attributes[attribute];
  if (base !== void 0) {
    value = base;
    steps.push(`${attribute}${base}`);
    if (skill) {
      const level = c?.skills[skill];
      const factor = level ? SKILL_LEVELS[level] : SKILL_LEVELS.\u672A\u5B66;
      value *= factor;
      steps.push(`${skill}\xB7${level ?? "\u672A\u5B66"}\xD7${fmt(factor)}`);
    }
  } else if (estimate !== null && estimate > 0) {
    value = estimate;
    steps.push(`${attribute}\uFF08\u4F30\u8BA1\uFF09${fmt(estimate)}`);
  } else {
    value = 100;
    steps.push(`${attribute}\uFF08\u672A\u767B\u8BB0\uFF0C\u6309\u666E\u901A\u4EBA\uFF09100`);
  }
  for (const s of c?.status ?? []) {
    const f = s.effects[attribute];
    if (f && f !== 1) {
      value *= f;
      steps.push(`${s.name}\xD7${fmt(f)}`);
    }
  }
  return { value, steps };
}
function characterFor(state, added, name, attribute, estimate, userName) {
  const key = resolveName(state, name, userName);
  if (key) {
    const sheet = state.characters[key];
    if (sheet.temporary && sheet.attributes[attribute] === void 0 && estimate !== null && estimate > 0) {
      sheet.attributes[attribute] = Math.round(estimate);
      added[key] = sheet;
      return { key, sheet, estimated: true };
    }
    return { key, sheet };
  }
  const fresh = canonicalName(name, userName) || "\u65E0\u540D";
  if (estimate !== null && estimate > 0) {
    const sheet = state.characters[fresh] ?? newCharacter();
    sheet.temporary = true;
    sheet.attributes[attribute] ??= Math.round(estimate);
    state.characters[fresh] = sheet;
    added[fresh] = sheet;
    return { key: fresh, sheet, estimated: true };
  }
  return { key: fresh };
}
function resolveChecks(args, state, userName, rules, added, random = Math.random) {
  const out = [];
  for (const raw of Array.isArray(args.checks) ? args.checks : []) {
    if (!isRecord2(raw)) continue;
    const attribute = str2(raw.attribute) || "\u654F\u6377";
    const action = str2(raw.action) || "\u884C\u52A8";
    const skill = str2(raw.skill);
    const actorEst = num2(raw.actor_value);
    const actor = characterFor(state, added, str2(raw.actor) || PROTAGONIST, attribute, actorEst, userName);
    const me = actor.sheet ? effectiveValue(actor.sheet, attribute, actor.estimated ? "" : skill, actorEst) : effectiveValue(void 0, attribute, "", actorEst);
    const mods = clampModifiers(Array.isArray(raw.modifiers) ? raw.modifiers.filter(isRecord2).map((m) => ({ reason: str2(m.reason), factor: num2(m.factor) ?? NaN })) : []);
    const value = me.value * mods.product;
    const steps = [...me.steps, ...mods.list.map((m) => `${m.reason}\xD7${fmt(m.factor)}`)];
    let target;
    let difficulty;
    const opp = isRecord2(raw.opponent) ? raw.opponent : null;
    if (opp && str2(opp.name)) {
      const oppAttr = str2(opp.attribute) || attribute;
      const oppEst = num2(opp.value);
      const who = characterFor(state, added, str2(opp.name), oppAttr, oppEst, userName);
      const them = who.sheet ? effectiveValue(who.sheet, oppAttr, who.estimated ? "" : str2(opp.skill), oppEst) : effectiveValue(void 0, oppAttr, "", oppEst);
      difficulty = them.value;
      target = { opponent: who.key, attribute: oppAttr, value: them.value, steps: them.steps };
    } else {
      difficulty = Math.max(1, num2(raw.difficulty) ?? 100);
      target = { difficulty };
    }
    const chance = successChance(value, difficulty, rules.exponent);
    const line = successLine(chance);
    const roll = rollD100(random);
    const tier = tierOf(roll, line);
    const outcomes = {};
    const given = isRecord2(raw.outcomes) ? raw.outcomes : {};
    for (const t of TIERS) outcomes[t] = str2(given[OUTCOME_KEYS[t]]) || str2(given[TIER_LABEL[t]]);
    const outcome = outcomes[tier] || (tier === "critical" ? outcomes.success : tier === "fumble" ? outcomes.failure : "") || TIER_LABEL[tier];
    out.push({
      actor: actor.key,
      action,
      reason: str2(raw.reason),
      attribute,
      ...skill ? { skill } : {},
      against: target,
      modifiers: mods.list,
      hidden: raw.hidden === true,
      outcomes,
      value,
      steps,
      chance,
      line,
      roll,
      tier,
      outcome
    });
  }
  return out;
}
async function runRuling(deps) {
  const checks = [];
  const added = {};
  const thinks = [];
  let body = deps.body;
  let rounds = 0;
  for (let round = 1; round <= deps.rules.maxRounds; round++) {
    rounds = round;
    const res = await deps.send(body);
    const call = res.toolCalls.find((c) => c.function?.name === CHECK_TOOL_NAME) ?? res.toolCalls.find((c) => /"checks"/.test(c.function?.arguments ?? ""));
    const args = parseArgs(call?.function?.arguments || res.text);
    if (!args) {
      if (round === 1) throw new Error(res.toolCalls.length ? `\u6A21\u578B\u8C03\u7528\u4E86 ${res.toolCalls.map((c) => c.function?.name).join("\u3001")}\uFF0C\u6CA1\u6709\u8C03\u7528\u63B7\u9AB0\u5DE5\u5177` : "\u6A21\u578B\u6CA1\u6709\u8C03\u7528\u63B7\u9AB0\u5DE5\u5177");
      break;
    }
    if (str2(args.think)) thinks.push(str2(args.think));
    const results = resolveChecks(args, deps.state, deps.userName, deps.rules, added, deps.random);
    checks.push(...results);
    deps.onRound?.(round, body, [...checks]);
    if (args.done !== false || !results.length || round === deps.rules.maxRounds) break;
    const id = call?.id ?? `call_hearth_check_${round}`;
    const toolName = call?.function?.name || CHECK_TOOL_NAME;
    const baseIdx = checks.length - results.length;
    const lines = results.map((c, i) => checkResultLine(c, baseIdx + i)).join("\n");
    const messages = [...body.messages];
    messages.push(
      call ? { role: "assistant", content: res.text || null, tool_calls: [{ ...call, id, type: "function" }], ..."thoughtSignature" in call ? { thoughtSignature: call.thoughtSignature } : {} } : { role: "assistant", content: res.text },
      call ? { role: "tool", tool_call_id: id, name: toolName, content: `\u63B7\u9AB0\u7ED3\u679C\uFF1A
${lines}

\u8FD8\u6709\u8981\u770B\u8FD9\u4E9B\u7ED3\u679C\u624D\u80FD\u51B3\u5B9A\u7684\u68C0\u5B9A\uFF0C\u5C31\u7EE7\u7EED\u8C03\u7528 ${CHECK_TOOL_NAME}\uFF1B\u6CA1\u6709\u4E86\u5C31\u8BA9 checks \u7559\u7A7A\u3001done \u586B true\u3002` } : { role: "user", content: `\u63B7\u9AB0\u7ED3\u679C\uFF1A
${lines}` }
    );
    body = { ...body, messages };
  }
  return {
    userText: deps.userText,
    checks,
    rounds,
    ...Object.keys(added).length ? { added } : {},
    ...thinks.length ? { think: thinks.join("\n") } : {}
  };
}

// src/plugins/tabletop/scene.ts
var RECENT_SCENES = 3;
var MIN_NAME_LENGTH = 2;
var isStory = (m) => m.mode !== "edit" && !m.hidden;
var textOf = (m) => m?.swipes[m.activeSwipe]?.content ?? "";
function visibleProse(text) {
  return text.replace(/<(think_nya|report_nya|think|thinking|thought|UpdateVariable|结算)~?>[\s\S]*?<\/\1~?>/gi, "").replace(/```html[\s\S]*?```/gi, "").replace(/<(style|script)[\s\S]*?<\/\1>/gi, "").replace(/<!DOCTYPE[\s\S]*?<\/html>/gi, "");
}
function hasName(haystack, lowerHay, name) {
  if (name.length < MIN_NAME_LENGTH) return false;
  if (/^[A-Za-z0-9_ -]+$/.test(name)) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`, "i").test(haystack);
  }
  return lowerHay.includes(name.toLowerCase());
}
function mentioned(state, text) {
  if (!text) return [];
  const clean = visibleProse(text);
  if (!clean) return [];
  const lower = clean.toLowerCase();
  return Object.entries(state.characters).filter(([name, c]) => [name, ...c.aliases].some((n) => hasName(clean, lower, n))).map(([name]) => name);
}
function sceneOf(input) {
  const { state, userName } = input;
  const scene = /* @__PURE__ */ new Set();
  const add = (name) => {
    const key = name ? resolveName(state, name, userName) : null;
    if (key) scene.add(key);
  };
  add(PROTAGONIST);
  add(input.characterName);
  const before = input.chat.messages.slice(0, Math.max(0, input.index)).filter(isStory);
  const replies = before.filter((m) => m.role === "assistant");
  for (const m of replies.slice(-RECENT_SCENES)) {
    for (const name of swipeData(m)?.settle?.present ?? []) add(name);
  }
  for (const text of [textOf(replies.at(-1)), ...input.texts]) {
    for (const name of mentioned(state, text)) scene.add(name);
  }
  for (const c of input.ruling?.checks ?? []) {
    add(c.actor);
    if ("opponent" in c.against) add(c.against.opponent);
  }
  for (const name of Object.keys(input.ruling?.added ?? {})) add(name);
  return scene;
}

// src/plugins/tabletop/settle.ts
var SETTLE_TOOL_NAME = "hearth_settle";
var MAX_ATTRIBUTE_CHANGE = 10;
var KEEP_LOG = 60;
function settleTool() {
  const axis = (label) => ({ type: "number", description: `${label}\u7684\u53D8\u5316\uFF0C\u53EF\u6B63\u53EF\u8D1F\uFF0C\u6CA1\u53D8\u5199 0` });
  return {
    type: "function",
    function: {
      name: SETTLE_TOOL_NAME,
      description: "\u8DD1\u56E2\u7ED3\u7B97\uFF1A\u8BB0\u4E0B\u521A\u624D\u8FD9\u6BB5\u56DE\u590D\u91CC\u53D1\u751F\u7684\u4E8B\u9020\u6210\u7684\u53D8\u5316\u3002Hearth \u6309\u89C4\u5219\u6267\u884C\uFF0C\u5B9E\u9645\u53D8\u5316\u53EF\u80FD\u6BD4\u5199\u7684\u5C0F\u3002",
      parameters: {
        type: "object",
        properties: {
          think: { type: "string", description: "\u7B80\u77ED\u56DE\u987E\uFF1A\u8FD9\u6BB5\u56DE\u590D\u91CC\u53D1\u751F\u4E86\u54EA\u4E9B\u4E8B\uFF0C\u5206\u522B\u5F71\u54CD\u4E86\u8C01" },
          present: { type: "array", items: { type: "string" }, description: "\u8FD9\u4E00\u5E55\u771F\u6B63\u5728\u573A\u7684\u89D2\u8272\uFF0C\u4E0D\u542B\u4E3B\u89D2\uFF0C\u4E5F\u4E0D\u8981\u586B\u53EA\u5728\u5BF9\u8BDD\u6216\u56DE\u5FC6\u91CC\u63D0\u5230\u7684\u540D\u5B57" },
          attitudes: {
            type: "array",
            description: "\u5728\u573A\u7684\u6BCF\u4E2A\u89D2\u8272\u5404\u5199\u4E00\u9879\uFF1A\u8FD9\u6BB5\u56DE\u590D\u91CC\u7684\u4E8B\u8BA9\u4ED6\u5BF9\u4E3B\u89D2\u7684\u6001\u5EA6\u600E\u6837\u53D8\u4E86\u3002\u5E45\u5EA6\u53C2\u7167\uFF1A\u65E5\u5E38 0\uFF5E2\uFF0C\u7559\u4E0B\u5370\u8C61 3\uFF5E8\uFF0C\u660E\u663E\u7684\u597D\u610F\u6216\u5192\u72AF 8\uFF5E15\uFF0C\u91CD\u5927\u4E8B\u4EF6 15\uFF5E30\uFF0C\u53EF\u6B63\u53EF\u8D1F\u3002\u6CA1\u6709\u53D8\u5316\u4E5F\u5199\u4E00\u9879\uFF0C\u5404\u6761\u7EBF\u5199 0\uFF0Creason \u5199\u300C\u6CA1\u6709\u53D8\u5316\u300D\u3002\u53EA\u5199\u89D2\u8272\u5BF9\u4E3B\u89D2\u7684\u6001\u5EA6\uFF1B\u4E3B\u89D2\u81EA\u5DF1\u7684\u611F\u60C5\u7531\u73A9\u5BB6\u51B3\u5B9A\uFF0C\u4E0D\u5199",
            items: {
              type: "object",
              properties: {
                who: { type: "string", description: "\u89D2\u8272\u540D" },
                ...Object.fromEntries(AXES.map(([key, label]) => [key, axis(label)])),
                familiarity: { type: "number", description: "\u719F\u6089\u7684\u53D8\u5316\uFF1A\u5171\u540C\u7ECF\u5386\u3001\u66F4\u4E86\u89E3\u4E3B\u89D2\u4E86\uFF1B\u6CA1\u53D8\u5199 0" },
                reason: { type: "string", description: "\u662F\u54EA\u4EF6\u4E8B\uFF0C\u4E00\u53E5\u8BDD" }
              },
              required: ["who", "reason"]
            }
          },
          bonds: {
            type: "array",
            description: "\u89D2\u8272\u4E4B\u95F4\uFF08\u4E0D\u542B\u4E3B\u89D2\uFF09\u7684\u5173\u7CFB\u56E0\u4E3A\u8FD9\u6BB5\u56DE\u590D\u6709\u4E86\u53D8\u5316\u65F6\u5199\uFF0C\u4F8B\u5982\u7ED3\u4EC7\u3001\u548C\u597D\u3001\u8D77\u4E86\u7591\u5FC3\u3002\u6CA1\u6709\u53D8\u5316\u5C31\u4E0D\u5199",
            items: {
              type: "object",
              properties: {
                between: { type: "array", items: { type: "string" }, description: "\u4E24\u4E2A\u89D2\u8272\u7684\u540D\u5B57" },
                now: { type: "string", description: "\u73B0\u5728\u7684\u5173\u7CFB\uFF0C\u51E0\u4E2A\u5B57\uFF0C\u4F8B\u5982\u300C\u8868\u9762\u5BA2\u6C14\uFF0C\u6697\u4E2D\u63D0\u9632\u300D" },
                reason: { type: "string", description: "\u662F\u54EA\u4EF6\u4E8B" }
              },
              required: ["between", "now", "reason"]
            }
          },
          status: {
            type: "array",
            description: "\u53D7\u4F24\u3001\u9189\u9152\u3001\u75B2\u60EB\u7B49\u4E34\u65F6\u72B6\u6001\uFF1A\u65B0\u51FA\u73B0\u7684\u52A0\u4E0A\uFF0C\u597D\u4E86\u7684\u53BB\u6389\uFF08\u4E3B\u89D2\u548C\u5176\u4ED6\u89D2\u8272\u90FD\u7B97\uFF09",
            items: {
              type: "object",
              properties: {
                who: { type: "string" },
                change: { type: "string", enum: ["add", "remove"], description: "add \u52A0\u4E0A\uFF0Cremove \u53BB\u6389" },
                name: { type: "string", description: "\u72B6\u6001\u540D\uFF0C\u4F8B\u5982\u300C\u5DE6\u81C2\u5200\u4F24\u300D" },
                effects: { type: "string", description: "\u52A0\u4E0A\u65F6\u5BF9\u5C5E\u6027\u7684\u5F71\u54CD\uFF0C\u4F8B\u5982\u300C\u529B\u91CF\xD70.8 \u654F\u6377\xD70.9\u300D\uFF1B\u6CA1\u6709\u5C31\u4E0D\u5199" },
                note: { type: "string", description: "\u4E00\u53E5\u8BDD\u8BF4\u660E" }
              },
              required: ["who", "change", "name"]
            }
          },
          new_characters: {
            type: "array",
            description: "\u8FD9\u6BB5\u56DE\u590D\u91CC\u65B0\u767B\u573A\u3001\u4EE5\u540E\u8FD8\u4F1A\u51FA\u73B0\u3001\u8DD1\u56E2\u6570\u636E\u91CC\u8FD8\u6CA1\u6709\u7684\u89D2\u8272",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                attributes: { type: "string", description: "\u4F30\u8BA1\u7684\u5C5E\u6027\uFF0C\u4F8B\u5982\u300C\u529B\u91CF160 \u654F\u6377120 \u611F\u77E5130\u300D\uFF08\u666E\u901A\u6210\u5E74\u7537\u6027\u4E3A 100\uFF09" },
                note: { type: "string", description: "\u4E00\u53E5\u8BDD\u7B80\u4ECB" }
              },
              required: ["name"]
            }
          },
          growth: {
            type: "array",
            description: "\u5F88\u5C11\u53D1\u751F\uFF1A\u957F\u671F\u7684\u6210\u957F\u6216\u8870\u9000\u3002\u5C5E\u6027\u5199\u300C+5\u300D\u8FD9\u6837\u7684\u53D8\u5316\uFF08\u6BCF\u6B21\u6700\u591A \xB110\uFF09\uFF0C\u7279\u957F\u5199\u65B0\u7684\u6863\u4F4D",
            items: {
              type: "object",
              properties: {
                who: { type: "string" },
                item: { type: "string", description: "\u5C5E\u6027\u540D\u6216\u7279\u957F\u540D" },
                change: { type: "string", description: `\u5C5E\u6027\u5199\u300C+5\u300D\u300C-3\u300D\uFF1B\u7279\u957F\u5199\u6863\u4F4D\uFF1A${Object.keys(SKILL_LEVELS).join("\u3001")}` },
                reason: { type: "string" }
              },
              required: ["who", "item", "change"]
            }
          }
        },
        required: ["present", "attitudes"]
      }
    }
  };
}
var isRecord3 = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
var str3 = (v) => typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
var num3 = (v) => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && /^\s*[+＋\-－−]?\s*\d+(\.\d+)?\s*$/.test(v)) return Number(v.replace(/[＋\s]/g, "").replace(/[－−]/g, "-"));
  return 0;
};
var items = (v) => Array.isArray(v) ? v.filter(isRecord3) : [];
function parseSettleArgs(text) {
  const tries = [text, text.match(/<hearth_settle>([\s\S]*?)<\/hearth_settle>/i)?.[1], text.match(/\{[\s\S]*\}/)?.[0]];
  for (const t of tries) {
    if (!t) continue;
    try {
      const v = JSON.parse(t.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
      if (isRecord3(v) && (Array.isArray(v.attitudes) || Array.isArray(v.present))) return v;
    } catch {
    }
  }
  return null;
}
function attributePairs(text, multiplier = false) {
  const out = {};
  const re = multiplier ? /([^\s\d×xX*:：,，、]+)\s*[×xX*]\s*(\d+(?:\.\d+)?)/g : /([^\s\d:：,，、+\-]+)\s*[:：]?\s*(\d+(?:\.\d+)?)/g;
  for (const m of text.matchAll(re)) out[m[1]] = Number(m[2]);
  return out;
}
var Settler = class {
  results = [];
  state;
  userName;
  constructor(state, userName) {
    this.state = state;
    this.userName = userName;
  }
  log(text) {
    this.state.log.push({ turn: this.state.turn, text });
    if (this.state.log.length > KEEP_LOG) this.state.log.splice(0, this.state.log.length - KEEP_LOG);
  }
  /** Records one outcome; `null` text means nothing changed (nothing is shown or logged). */
  run(line, fn) {
    try {
      const out = fn();
      if (!out) return;
      this.results.push({ line, ok: true, ...out });
      this.log(out.text);
    } catch (error) {
      this.results.push({ line, ok: false, text: error.message });
    }
  }
  isProtagonist(name) {
    return resolveName(this.state, name, this.userName) === PROTAGONIST || canonicalName(name, this.userName) === PROTAGONIST;
  }
  /** The sheet key for a name; unknown names are registered as temporary characters when `create`. */
  who(name, create = false) {
    const key = resolveName(this.state, name, this.userName);
    if (key) return key;
    const fresh = canonicalName(name, this.userName);
    if (!fresh) throw new Error("\u7F3A\u5C11\u89D2\u8272\u540D");
    if (!create) throw new Error(`\u8DD1\u56E2\u6570\u636E\u91CC\u6CA1\u6709\u300C${name}\u300D`);
    this.state.characters[fresh] = { ...newCharacter(), temporary: true };
    return fresh;
  }
  attitude(name, changes, reason) {
    if (!Object.values(changes).some(Boolean)) return null;
    if (this.isProtagonist(name)) throw new Error("\u4E3B\u89D2\u81EA\u5DF1\u7684\u611F\u60C5\u7531\u73A9\u5BB6\u51B3\u5B9A\uFF0C\u4E0D\u8BB0\u5F55");
    const from = this.who(name, true);
    if (from === PROTAGONIST) throw new Error("\u4E3B\u89D2\u81EA\u5DF1\u7684\u611F\u60C5\u7531\u73A9\u5BB6\u51B3\u5B9A\uFF0C\u4E0D\u8BB0\u5F55");
    const { familiarity = 0, ...axes } = changes;
    const moving = Object.fromEntries(Object.entries(axes).filter(([, v]) => v));
    const parts = [];
    if (Object.keys(moving).length) {
      const change = applyAttitude(this.state, from, PROTAGONIST, moving, reason);
      if (change) parts.push(change);
    }
    if (familiarity) {
      const real = changeFamiliarity(this.state, from, PROTAGONIST, familiarity);
      if (real) parts.push(`\u719F\u6089${real > 0 ? "+" : ""}${real}`);
    }
    if (!parts.length) return null;
    return { kind: "attitude", who: from, text: `${from}\u2192${PROTAGONIST}\uFF1A${parts.join(" ")}${reason ? `\uFF08${reason}\uFF09` : ""}` };
  }
  bond(a, b, now, reason) {
    if (this.isProtagonist(a) || this.isProtagonist(b)) throw new Error("\u548C\u4E3B\u89D2\u6709\u5173\u7684\u5199\u5728\u6001\u5EA6\u91CC");
    const nameA = resolveName(this.state, a, this.userName) ?? canonicalName(a, this.userName);
    const nameB = resolveName(this.state, b, this.userName) ?? canonicalName(b, this.userName);
    if (!nameA || !nameB || nameA === nameB || !now) throw new Error("\u9700\u8981\u4E24\u4E2A\u4E0D\u540C\u7684\u89D2\u8272\u548C\u73B0\u5728\u7684\u5173\u7CFB");
    const x = this.who(a, true);
    const y = this.who(b, true);
    const old = this.state.bonds.find((v) => sameBond(v, x, y));
    if (old?.text === now) return null;
    const bond = old ?? { between: [x, y], text: now, reasons: [] };
    bond.text = now;
    bond.reasons.push({ turn: this.state.turn, text: reason, change: now });
    if (bond.reasons.length > 5) bond.reasons.splice(0, bond.reasons.length - 5);
    upsertBond(this.state.bonds, bond);
    return { kind: "bond", who: x, text: `${x}\u4E0E${y}\uFF1A${now}${reason ? `\uFF08${reason}\uFF09` : ""}` };
  }
  addStatus(name, label, effectsText, note) {
    if (!label) throw new Error("\u7F3A\u5C11\u72B6\u6001\u540D\u79F0");
    const key = this.who(name);
    const c = this.state.characters[key];
    const effects = attributePairs(effectsText, true);
    for (const k of Object.keys(effects)) effects[k] = clamp(effects[k], 0.1, 5);
    const existed = c.status.some((s) => s.name === label);
    c.status = [...c.status.filter((s) => s.name !== label), { name: label, effects, ...note ? { note } : {} }];
    return { kind: "status", who: key, text: `${key}\uFF1A${existed ? "\u72B6\u6001\u66F4\u65B0" : "\u65B0\u72B6\u6001"}\u300C${label}\u300D${Object.keys(effects).length ? `\uFF08${Object.entries(effects).map(([k, f]) => `${k}\xD7${fmt(f)}`).join(" ")}\uFF09` : ""}` };
  }
  removeStatus(name, label) {
    const key = this.who(name);
    const c = this.state.characters[key];
    const before = c.status.length;
    c.status = c.status.filter((s) => s.name !== label);
    if (c.status.length === before) throw new Error(`${key}\u6CA1\u6709\u300C${label}\u300D\u8FD9\u4E2A\u72B6\u6001`);
    return { kind: "status", who: key, text: `${key}\uFF1A\u300C${label}\u300D\u89E3\u9664` };
  }
  newCharacter(name, attributesText, note) {
    const fresh = canonicalName(name, this.userName);
    if (!fresh) throw new Error("\u65B0\u89D2\u8272\u9700\u8981\u540D\u5B57");
    const key = resolveName(this.state, fresh, this.userName) ?? fresh;
    if (key === PROTAGONIST) throw new Error("\u4E3B\u89D2\u5DF2\u7ECF\u6709\u89D2\u8272\u8868\u4E86");
    const existing = this.state.characters[key];
    if (existing && !existing.temporary) return null;
    const c = existing ?? newCharacter();
    for (const [k, v] of Object.entries(attributePairs(attributesText))) c.attributes[k] = clamp(Math.round(v), 1, 9999);
    if (note) c.description = note;
    delete c.temporary;
    this.state.characters[key] = c;
    return { kind: "new", who: key, text: `${key}\uFF1A${existing ? "\u6B63\u5F0F\u5EFA\u6863" : "\u65B0\u767B\u573A"}` };
  }
  growth(name, item, change, reason) {
    if (!item) throw new Error("\u7F3A\u5C11\u5C5E\u6027\u6216\u7279\u957F\u540D\u79F0");
    const key = this.who(name);
    const c = this.state.characters[key];
    if (change.trim() in SKILL_LEVELS) {
      if (c.skills[item] === change.trim()) return null;
      c.skills[item] = change.trim();
      return { kind: "growth", who: key, text: `${key}\uFF1A${item}\xB7${change.trim()}${reason ? `\uFF08${reason}\uFF09` : ""}` };
    }
    const m = change.match(/^\s*([+＋\-－−])\s*(\d+(?:\.\d+)?)/);
    if (!m) throw new Error("\u5C5E\u6027\u5199\u300C+5\u300D\u8FD9\u6837\u7684\u53D8\u5316\uFF0C\u7279\u957F\u5199\u6863\u4F4D");
    const delta = clamp(Number(`${/[+＋]/.test(m[1]) ? "" : "-"}${m[2]}`), -MAX_ATTRIBUTE_CHANGE, MAX_ATTRIBUTE_CHANGE);
    if (!delta) return null;
    const before = c.attributes[item] ?? 100;
    c.attributes[item] = clamp(Math.round(before + delta), 1, 9999);
    return { kind: "growth", who: key, text: `${key}\uFF1A${item} ${before} \u2192 ${c.attributes[item]}${reason ? `\uFF08${reason}\uFF09` : ""}` };
  }
};
function applySettleArgs(state, args, userName) {
  const s = new Settler(state, userName);
  for (const it of items(args.new_characters)) {
    s.run(`\u65B0\u89D2\u8272 ${str3(it.name)}`, () => s.newCharacter(str3(it.name), str3(it.attributes), str3(it.note)));
  }
  for (const it of items(args.attitudes)) {
    const changes = {};
    for (const [k, label] of AXES) changes[k] = num3(it[k] !== void 0 ? it[k] : it[label]);
    changes.familiarity = num3(it.familiarity !== void 0 ? it.familiarity : it["\u719F\u6089"] ?? it["\u719F\u6089\u5EA6"]);
    s.run(`\u6001\u5EA6 ${str3(it.who)}`, () => s.attitude(str3(it.who), changes, str3(it.reason)));
  }
  for (const it of items(args.bonds)) {
    const between = Array.isArray(it.between) ? it.between.map(str3).filter(Boolean) : str3(it.between).split(/[与和、,，\s]+/).filter(Boolean);
    s.run(`\u5173\u7CFB ${between.join("\u4E0E")}`, () => {
      if (between.length !== 2) throw new Error("\u5173\u7CFB\u9700\u8981\u5199\u4E24\u4E2A\u89D2\u8272");
      return s.bond(between[0], between[1], str3(it.now), str3(it.reason));
    });
  }
  for (const it of items(args.status)) {
    const remove = /^(remove|del|delete|去掉|解除|-)$/i.test(str3(it.change));
    s.run(`\u72B6\u6001 ${str3(it.who)} ${str3(it.name)}`, () => remove ? s.removeStatus(str3(it.who), str3(it.name)) : s.addStatus(str3(it.who), str3(it.name), str3(it.effects), str3(it.note)));
  }
  for (const it of items(args.growth)) {
    s.run(`\u6210\u957F ${str3(it.who)} ${str3(it.item)}`, () => s.growth(str3(it.who), str3(it.item), str3(it.change), str3(it.reason)));
  }
  return s.results;
}
function extractSettlement(text) {
  const masked = text.replace(/<(think_nya|report_nya|think|thinking|thought)~?>[\s\S]*?<\/\1~?>/gi, (m2) => " ".repeat(m2.length));
  const closed = masked.match(/<结算>([\s\S]*?)<\/结算>/);
  const m = closed ?? masked.match(/(?:^|\n)[ \t]*<结算>([\s\S]*)$/);
  if (!m || m.index === void 0) return { text, raw: null };
  const start = closed ? m.index : text.indexOf("<\u7ED3\u7B97>", m.index);
  const end = closed ? m.index + m[0].length : text.length;
  const raw = text.slice(start + "<\u7ED3\u7B97>".length, closed ? end - "</\u7ED3\u7B97>".length : end).trim();
  const cleaned = (text.slice(0, start) + text.slice(end)).replace(/```\s*```/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return { text: cleaned, raw };
}
var AXIS_BY_LABEL = Object.fromEntries(AXES.map(([k, l]) => [l, k]));
function axisChanges(text) {
  const out = {};
  for (const m of text.matchAll(/(亲近|怨恨|信任|敬重|畏惧|吸引)\s*([+＋\-－−]\s*\d+(?:\.\d+)?)/g)) {
    out[AXIS_BY_LABEL[m[1]]] = Number(m[2].replace(/[＋\s]/g, "").replace(/[－−]/g, "-"));
  }
  return out;
}
function pair(text, joiner = /\s*(?:→|->|＞|>|对)\s*/) {
  const m = text.split(joiner).map((s) => s.trim()).filter(Boolean);
  return m.length === 2 ? [m[0], m[1]] : null;
}
function applySettlement(state, raw, userName) {
  const s = new Settler(state, userName);
  for (const rawLine of raw.split("\n")) {
    const line = rawLine.replace(/^\s*[-*·•\d.、]+\s*/, "").trim();
    if (!line) continue;
    const cells = line.split(/\s*[｜|]\s*/).map((c) => c.trim());
    const kind = cells[0];
    s.run(line, () => {
      if (kind === "\u6001\u5EA6" || kind === "\u719F\u6089") {
        const p = pair(cells[1] ?? "");
        if (!p) throw new Error(`\u770B\u4E0D\u61C2\u8FD9\u4E00\u884C\uFF08\u9700\u8981\u300C${kind}\uFF5CA\u2192\u4E3B\u89D2\uFF5C\u2026\uFF5C\u7F18\u7531\u300D\uFF09`);
        if (s.isProtagonist(p[0])) throw new Error("\u4E3B\u89D2\u81EA\u5DF1\u7684\u611F\u60C5\u7531\u73A9\u5BB6\u51B3\u5B9A\uFF0C\u4E0D\u8BB0\u5F55");
        if (!s.isProtagonist(p[1])) throw new Error("\u53EA\u8BB0\u5F55\u522B\u4EBA\u5BF9\u4E3B\u89D2\u7684\u6001\u5EA6\uFF1B\u89D2\u8272\u4E4B\u95F4\u5199\u300C\u5173\u7CFB\u300D");
        if (kind === "\u6001\u5EA6") {
          const changes = axisChanges(cells[2] ?? "");
          if (!Object.keys(changes).length) throw new Error("\u770B\u4E0D\u61C2\u8FD9\u4E00\u884C\uFF08\u9700\u8981\u300C\u6001\u5EA6\uFF5CA\u2192\u4E3B\u89D2\uFF5C\u4EB2\u8FD1+8\uFF5C\u7F18\u7531\u300D\uFF09");
          return s.attitude(p[0], changes, cells[3] ?? "");
        }
        const delta = num3(cells[2]);
        if (!delta) throw new Error("\u770B\u4E0D\u61C2\u8FD9\u4E00\u884C\uFF08\u9700\u8981\u300C\u719F\u6089\uFF5CA\u2192\u4E3B\u89D2\uFF5C+10\uFF5C\u7F18\u7531\u300D\uFF09");
        return s.attitude(p[0], { familiarity: delta }, cells[3] ?? "");
      }
      if (kind === "\u5173\u7CFB") {
        const p = pair(cells[1] ?? "", /\s*(?:与|和|、|→|->)\s*/);
        if (!p) throw new Error("\u770B\u4E0D\u61C2\u8FD9\u4E00\u884C\uFF08\u9700\u8981\u300C\u5173\u7CFB\uFF5CA\u4E0EB\uFF5C\u73B0\u5728\u7684\u5173\u7CFB\uFF5C\u7F18\u7531\u300D\uFF09");
        return s.bond(p[0], p[1], cells[2] ?? "", cells[3] ?? "");
      }
      if (kind === "\u72B6\u6001") {
        const what = cells[2] ?? "";
        if (!/^[+\-＋－]/.test(what)) throw new Error("\u72B6\u6001\u9700\u8981\u5199\u300C+\u540D\u79F0\u300D\u6216\u300C-\u540D\u79F0\u300D");
        const label = what.slice(1).trim();
        if (/^[+＋]/.test(what)) {
          const hasEffects = Object.keys(attributePairs(cells[3] ?? "", true)).length > 0;
          return s.addStatus(cells[1] ?? "", label, hasEffects ? cells[3] ?? "" : "", (hasEffects ? cells[4] : cells[3]) ?? "");
        }
        return s.removeStatus(cells[1] ?? "", label);
      }
      if (kind === "\u65B0\u89D2\u8272") {
        return s.newCharacter(cells[1] ?? "", cells.slice(2).join(" "), cells.slice(2).filter((c) => !/\d/.test(c)).join("\uFF1B"));
      }
      if (kind === "\u5C5E\u6027") {
        const m = (cells[2] ?? "").match(/^(.+?)\s*([+\-＋－−]\s*\d+)/);
        if (!m) throw new Error("\u9700\u8981\u300C\u5C5E\u6027\uFF5C\u89D2\u8272\uFF5C\u53E3\u624D+5\uFF5C\u7406\u7531\u300D");
        return s.growth(cells[1] ?? "", m[1].trim(), m[2], cells[3] ?? "");
      }
      if (kind === "\u7279\u957F") {
        if (!((cells[3] ?? "") in SKILL_LEVELS)) throw new Error("\u9700\u8981\u300C\u7279\u957F\uFF5C\u89D2\u8272\uFF5C\u7279\u957F\u540D\uFF5C\u672A\u5B66/\u5165\u95E8/\u719F\u7EC3/\u7CBE\u901A/\u5927\u5E08\u300D");
        return s.growth(cells[1] ?? "", cells[2] ?? "", cells[3] ?? "", cells[4] ?? "");
      }
      throw new Error(`\u4E0D\u8BA4\u8BC6\u300C${kind}\u300D\u8FD9\u4E00\u7C7B\u53D8\u5316`);
    });
  }
  return s.results;
}

// src/plugins/tabletop/shape.ts
var OURS = [CHECK_TOOL_NAME, SETTLE_TOOL_NAME];
var messagesOf = (body) => Array.isArray(body.messages) ? body.messages : [];
var toolsOf = (body) => Array.isArray(body.tools) ? body.tools : [];
function lastCall(body) {
  const messages = messagesOf(body);
  for (let i = messages.length - 1; i >= 0; i--) {
    const calls = messages[i].tool_calls;
    if (messages[i].role === "assistant" && Array.isArray(calls) && calls.length) return { message: messages[i], call: calls[calls.length - 1] };
  }
  return null;
}
function isToolConversation(body) {
  return messagesOf(body).at(-1)?.role === "tool" && lastCall(body) !== null;
}
function extras(message, call) {
  const fromMessage = "thoughtSignature" in message ? { thoughtSignature: message.thoughtSignature } : {};
  const fromCall = Object.fromEntries(Object.entries(call).filter(([k]) => !["id", "type", "function", "index"].includes(k)));
  return { message: fromMessage, call: fromCall };
}
function argsLike(call, label) {
  try {
    const args = JSON.parse(call.function?.arguments ?? "{}");
    const key = "query" in args ? "query" : Object.keys(args).find((k) => typeof args[k] === "string");
    return JSON.stringify(key ? { [key]: label } : {});
  } catch {
    return "{}";
  }
}
function appendStep(body, step, label) {
  const messages = [...messagesOf(body)];
  const prev = lastCall(body);
  if (isToolConversation(body) && prev) {
    const result = messages[messages.length - 1];
    const name = String(result.name ?? prev.call.function?.name ?? "context");
    const x = extras(prev.message, prev.call);
    const id = `call_hearth_${label}`;
    messages.push({ role: "assistant", content: step.lead?.trim() || null, ...x.message, tool_calls: [{ id, type: "function", function: { name, arguments: argsLike(prev.call, `hearth_${label}`) }, ...x.call }] });
    messages.push({ role: "tool", tool_call_id: id, name, content: step.content });
  } else {
    messages.push({ role: step.role ?? "system", content: step.content });
  }
  return { ...body, messages };
}
function replyTool(body) {
  const choice = body.tool_choice;
  if (choice && typeof choice === "object" && choice.function?.name) return choice.function.name;
  if (choice !== "required") return null;
  const allowed = body.toolConfig?.functionCallingConfig?.allowedFunctionNames;
  if (Array.isArray(allowed) && allowed.length === 1 && typeof allowed[0] === "string") return allowed[0];
  const names = toolsOf(body).map((t) => t.function?.name).filter((n) => Boolean(n) && !OURS.includes(n));
  return names.length === 1 ? names[0] : null;
}
function appendReply(body, text) {
  const messages = [...messagesOf(body)];
  const tool = replyTool(body);
  const prev = lastCall(body);
  if (tool && prev && isToolConversation(body)) {
    const params = toolsOf(body).find((t) => t.function?.name === tool)?.function?.parameters;
    const keys = [...params?.required ?? [], ...Object.keys(params?.properties ?? {})].filter((k) => !/think/i.test(k));
    const field = keys.includes("game_content") ? "game_content" : keys[0] ?? "content";
    const x = extras(prev.message, prev.call);
    const id = "call_hearth_reply";
    messages.push({ role: "assistant", content: null, ...x.message, tool_calls: [{ id, type: "function", function: { name: tool, arguments: JSON.stringify({ [field]: text }) }, ...x.call }] });
    messages.push({ role: "tool", tool_call_id: id, name: tool, content: JSON.stringify({ ok: true }) });
  } else {
    messages.push({ role: "assistant", content: text });
  }
  return { ...body, messages };
}
function replyForHistory(text) {
  return text.replace(/<(think_nya|report_nya|think|thinking|thought)~?>[\s\S]*?<\/\1~?>/gi, "").replace(/<!--\s*<\/think>\s*-->/g, "").trim();
}
function withOurTools(body) {
  return [...toolsOf(body).filter((t) => !OURS.includes(t.function?.name ?? "")), checkTool(), settleTool()];
}
function forceTool(body, name) {
  const keepToolConfig = "toolConfig" in body;
  return {
    ...body,
    tools: withOurTools(body),
    tool_choice: { type: "function", function: { name } },
    ...keepToolConfig ? { toolConfig: { functionCallingConfig: { mode: "ANY", allowedFunctionNames: [name] } } } : {}
  };
}
function replyTools(body) {
  const tool = replyTool(body);
  if (!tool || !isToolConversation(body)) return body;
  const keepToolConfig = "toolConfig" in body;
  return {
    ...body,
    tools: withOurTools(body),
    tool_choice: { type: "function", function: { name: tool } },
    ...keepToolConfig ? { toolConfig: { functionCallingConfig: { mode: "ANY", allowedFunctionNames: [tool] } } } : {}
  };
}

// src/plugins/tabletop/index.ts
var STEPS = /* @__PURE__ */ new Set(["ruling", "narrate", "pass", "settle"]);
var MARKER = /<<<\|\s*hearth\s*\|\s*([a-z][a-z-]*?)(-lead)?\s*>>>/gi;
function takeEntries(content) {
  const found = {};
  const marks = [...content.matchAll(MARKER)];
  if (!marks.length) return { rest: content, found };
  const rest = content.slice(0, marks[0].index).trimEnd();
  marks.forEach((m, i) => {
    const step = m[1].toLowerCase();
    if (!STEPS.has(step)) return;
    const end = i + 1 < marks.length ? marks[i + 1].index : content.length;
    const kind = `${step}${m[2] ? "-lead" : ""}`;
    const text = content.slice((m.index ?? 0) + m[0].length, end).trim();
    if (text) found[kind] = found[kind] ? `${found[kind]}

${text}` : text;
  });
  return { rest, found };
}
var enabledEntries = (preset) => {
  const on = new Set(preset.order.filter((o) => o.enabled).map((o) => o.id));
  return preset.prompts.filter((p) => on.has(p.id));
};
function mergeEntries(target, found, role) {
  for (const [k, v] of Object.entries(found)) {
    target[k] = target[k] ? `${target[k]}

${v}` : v;
  }
  if ((found.ruling || found.settle) && role) target.role ??= role;
}
function entriesFromPreset(preset, evalMacros) {
  const found = {};
  for (const p of enabledEntries(preset)) {
    if (!MARKER.test(p.content)) continue;
    MARKER.lastIndex = 0;
    const out = takeEntries(evalMacros ? evalMacros(p.content) : p.content);
    mergeEntries(found, out.found, p.role);
  }
  return found;
}
function resolveUserName(api, chat, before, fallback = "") {
  for (let i = Math.min(before, chat.messages.length) - 1; i >= 0; i--) {
    const m = chat.messages[i];
    if (m.role === "user" && m.mode !== "edit" && !m.hidden && m.name) return m.name;
  }
  if (fallback) return fallback;
  const persona = api.store.get("persona", chat.personaId ?? api.store.settings.personaId);
  return persona?.name || api.store.settings.userName || "";
}
function presetReady(preset) {
  return enabledEntries(preset).some((p) => /<<<\|\s*hearth\s*\|\s*ruling\s*>>>/i.test(p.content));
}
var passOn = (chat) => chat.plugins?.[PLUGIN_ID]?.pass === true;
function lastUserText(messages, before) {
  for (let i = before - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === "user" && m.mode !== "edit" && !m.hidden) return m.swipes[m.activeSwipe]?.content ?? "";
  }
  return "";
}
function withAdded(state, ruling) {
  const next = structuredClone(state);
  for (const [name, sheet] of Object.entries(ruling?.added ?? {})) next.characters[name] ??= structuredClone(sheet);
  return next;
}
var DEFAULT_PASS = "\u3010\u672C\u8F6E\u68C0\u5B9A\u3011\u8FD9\u4E00\u8F6E\u5F00\u542F\u4E86\u300C\u68C0\u5B9A\u7EDD\u5BF9\u901A\u8FC7\u300D\uFF1A\u4E0D\u63B7\u9AB0\uFF0C\u4E3B\u89D2\u7684\u884C\u52A8\u5168\u90E8\u987A\u5229\u5B8C\u6210\u3002";
var SETTLE_RETRIES = 2;
var swipePath = (messageId, swipeId) => ["messages", `@${messageId}`, "swipes", `@${swipeId}`, "plugins", PLUGIN_ID];
async function settle(api, source, state, ruling, reply, scene, opts = {}) {
  const texts = source.texts;
  const content = [texts.settle ?? "", ruling.checks.length ? rulingText(ruling) : "", stateText(state, source.userName, scene)].filter(Boolean).join("\n\n");
  const history = replyForHistory(reply);
  const body = forceTool(Array.isArray(source.body.messages) && source.body.messages.length ? appendStep(appendReply(source.body, history), { content, lead: texts["settle-lead"], role: texts.role }, "settle") : { messages: [{ role: "system", content }, { role: "user", content: `\u3010\u521A\u624D\u7684\u56DE\u590D\u3011
${history}` }] }, SETTLE_TOOL_NAME);
  let lastError = "";
  for (let attempt = 1; attempt <= SETTLE_RETRIES; attempt++) {
    if (opts.signal?.aborted) break;
    try {
      opts.trace?.(attempt > 1 ? `\u8DD1\u56E2\u7ED3\u7B97\uFF08\u91CD\u8BD5\uFF09` : "\u8DD1\u56E2\u7ED3\u7B97", body);
      const res = await api.send(body, opts.signal);
      const call = res.toolCalls.find((c) => c.function?.name === SETTLE_TOOL_NAME) ?? res.toolCalls.find((c) => /"attitudes"/.test(c.function?.arguments ?? ""));
      const args = parseSettleArgs(call?.function?.arguments || res.text);
      if (!args) throw new Error(res.toolCalls.length ? `\u6A21\u578B\u8C03\u7528\u4E86 ${res.toolCalls.map((c) => c.function?.name).join("\u3001")}\uFF0C\u6CA1\u6709\u8C03\u7528\u7ED3\u7B97\u5DE5\u5177` : "\u6A21\u578B\u6CA1\u6709\u8C03\u7528\u7ED3\u7B97\u5DE5\u5177");
      const next = structuredClone(state);
      const results = applySettleArgs(next, args, source.userName);
      const present = Array.isArray(args.present) ? args.present.map(String).filter(Boolean) : [];
      return { state: next, settle: { raw: JSON.stringify(args), results, present } };
    } catch (error) {
      lastError = error.message;
      api.log(`\u7ED3\u7B97\u5931\u8D25\uFF08\u7B2C ${attempt} \u6B21\uFF09\uFF1A`, lastError);
    }
  }
  return { state, settle: { raw: "", results: [], status: "failed", error: lastError || "\u5DF2\u4E2D\u6B62" } };
}
var plugin = {
  setup(api) {
    const rules = () => rulesFrom(api.config());
    const entries = /* @__PURE__ */ new Map();
    const preExtracted = /* @__PURE__ */ new WeakMap();
    const MAX_CACHED = 64;
    const sources = /* @__PURE__ */ new Map();
    const remember = (map, key, value) => {
      map.delete(key);
      map.set(key, value);
      if (map.size > MAX_CACHED) {
        const oldest = map.keys().next().value;
        if (oldest !== void 0) map.delete(oldest);
      }
    };
    api.onBeforeAssemble((ctx) => {
      const preset = ctx.input.preset;
      const on = new Set(preset.order.filter((o) => o.enabled).map((o) => o.id));
      const hasStep = preset.prompts.some((p) => {
        if (!on.has(p.id)) return false;
        MARKER.lastIndex = 0;
        return MARKER.test(p.content);
      });
      if (!hasStep) return;
      const macroCtx = api.macros.context({
        user: ctx.input.userName,
        char: ctx.input.character.name,
        seed: ctx.input.chatId
      });
      const found = {};
      const prompts = preset.prompts.map((p) => {
        if (!on.has(p.id)) return p;
        MARKER.lastIndex = 0;
        if (!MARKER.test(p.content)) return p;
        MARKER.lastIndex = 0;
        const out = takeEntries(p.content);
        const evaluated = {};
        for (const [k, v] of Object.entries(out.found)) {
          evaluated[k] = api.macros.evaluate(v, macroCtx);
        }
        mergeEntries(found, evaluated, p.role);
        return { ...p, content: out.rest };
      });
      ctx.input.preset = { ...preset, prompts };
      preExtracted.set(ctx.input, found);
    });
    api.onAfterAssemble((result, ctx) => {
      const found = { ...preExtracted.get(ctx.input) ?? {} };
      let changed = false;
      for (const part of result.parts) {
        if (part.messageId) continue;
        MARKER.lastIndex = 0;
        if (!MARKER.test(part.content)) continue;
        MARKER.lastIndex = 0;
        const out = takeEntries(part.content);
        mergeEntries(found, out.found, part.role);
        part.content = out.rest;
        part.tokens = out.rest.trim() ? estimateTokens(out.rest) + MESSAGE_OVERHEAD : 0;
        changed = true;
      }
      const hasFound = Object.keys(found).some((k) => k !== "role");
      if (!ctx.input.dryRun) {
        if (hasFound) remember(entries, ctx.chat.id, found);
        else entries.delete(ctx.chat.id);
      }
      if (!changed) return;
      result.parts = result.parts.filter((p) => p.content.trim());
      result.messages = result.parts.map((p) => ({ role: p.role, content: p.content, ...p.name ? { name: p.name } : {} }));
      result.tokens.total = result.parts.reduce((s, p) => s + p.tokens, 0);
    });
    api.onRequest(async (body, ctx) => {
      if (!ctx.messageId || !ctx.swipeId || !ctx.send) return;
      const texts = entries.get(ctx.chat.id);
      if (!texts?.ruling || !texts.narrate) return;
      if (replyOptions(ctx.chat).mode === "chat") return;
      const chat = ctx.chat;
      const index = chat.messages.findIndex((m) => m.id === ctx.messageId);
      if (index < 0) return;
      const before = stateBefore(chat, index, ctx.character);
      if (!before) return;
      const userName = ctx.userName ?? "";
      const userText = lastUserText(chat.messages, index);
      const role = texts.role;
      const scene = (state2, ruling2) => sceneOf({ chat, index, state: state2, characterName: ctx.character.name, userName, texts: [userText], ruling: ruling2 });
      let ruling = messageData(chat.messages[index])?.ruling;
      if (!ruling || ruling.userText !== userText || Boolean(ruling.error) || passOn(chat) && ruling.skipped !== "pass") {
        if (passOn(chat)) {
          ruling = { userText, checks: [], skipped: "pass" };
        } else {
          ctx.progress?.({ phase: "ruling", checks: [] });
          const working = structuredClone(before);
          const content2 = [texts.ruling, stateText(working, userName, scene(working)), `\u3010\u8FD9\u4E00\u8F6E\u7684\u7528\u6237\u8F93\u5165\u3011
${userText || "\uFF08\u6CA1\u6709\u5199\u65B0\u7684\u884C\u52A8\uFF0C\u8BA9\u5267\u60C5\u81EA\u7136\u63A8\u8FDB\uFF09"}`].join("\n\n");
          try {
            ruling = await runRuling({
              body: forceTool(appendStep(body, { content: content2, lead: texts["ruling-lead"], role }, "ruling"), CHECK_TOOL_NAME),
              send: ctx.send,
              state: working,
              userName,
              userText,
              rules: rules(),
              onRound: (round, sent, checks) => {
                ctx.trace?.(`\u8DD1\u56E2\u88C1\u5B9A \xB7 \u7B2C ${round} \u6B21`, sent);
                ctx.progress?.({ phase: "ruling", round, checks });
              }
            });
          } catch (error) {
            if (ctx.signal?.aborted) throw error;
            ctx.warn?.(`\u8DD1\u56E2\u88C1\u5B9A\u6CA1\u6709\u5B8C\u6210\uFF0C\u8FD9\u4E00\u8F6E\u6309\u6CA1\u6709\u68C0\u5B9A\u7EE7\u7EED\uFF1A${error.message}`);
            ruling = { userText, checks: [], error: error.message };
          }
        }
        await api.store.apply({
          target: { kind: "chat", id: chat.id },
          ops: [{ op: "set", path: ["messages", `@${ctx.messageId}`, "plugins", PLUGIN_ID], value: { ruling } }],
          author: `plugin:${api.id}`,
          journal: false
        });
      }
      ctx.progress?.({ phase: "narrating", checks: ruling.checks, skipped: ruling.skipped });
      const pass = ruling.skipped === "pass";
      const state = withAdded(before, ruling);
      const content = [pass ? texts.pass || DEFAULT_PASS : rulingText(ruling), stateText(state, userName, scene(state, ruling)), texts.narrate].filter(Boolean).join("\n\n");
      const lead = pass ? texts["pass-lead"] ?? texts["narrate-lead"] : texts["narrate-lead"];
      const reply = replyTools(appendStep(body, { content, lead, role }, pass ? "pass" : "results"));
      if (texts.settle) remember(sources, chat.id, { messageId: ctx.messageId, swipeId: ctx.swipeId, body: reply, texts, userName });
      return reply;
    });
    api.onAfterReceive((ctx) => {
      const ruling = messageData(ctx.message)?.ruling;
      if (!ruling) return;
      const { text, raw } = extractSettlement(ctx.text);
      if (ctx.finish === "error" || ctx.finish === "aborted" || !text.trim() && !raw) return raw === null ? void 0 : { text };
      const index = ctx.chat.messages.findIndex((m) => m.id === ctx.message.id);
      const before = stateBefore(ctx.chat, index, ctx.character);
      if (!before) return raw === null ? void 0 : { text };
      const source = sources.get(ctx.chat.id);
      const userName = resolveUserName(api, ctx.chat, index, source?.userName ?? "");
      const state = withAdded(before, ruling);
      state.turn += 1;
      decay(state, rules());
      const ops = [];
      if (ruling.skipped === "pass" && passOn(ctx.chat)) ops.push({ op: "set", path: ["plugins", PLUGIN_ID, "pass"], value: false });
      const path = swipePath(ctx.message.id, ctx.swipe.id);
      if (raw !== null || !source || source.messageId !== ctx.message.id || source.swipeId !== ctx.swipe.id) {
        const results = raw ? applySettlement(state, raw, userName) : [];
        const data = { state, ...raw ? { settle: { raw, results } } : {} };
        return { text, ops: [{ op: "set", path, value: data }, ...ops] };
      }
      const pending = { state, settle: { raw: "", results: [], status: "pending", at: Date.now() } };
      return {
        text,
        ops: [{ op: "set", path, value: pending }, ...ops],
        background: async ({ signal, trace }) => {
          const scene = sceneOf({ chat: ctx.chat, index, state, characterName: ctx.character?.name, userName, texts: [lastUserText(ctx.chat.messages, index), text], ruling });
          const data = await settle(api, source, state, ruling, text, scene, { signal, trace });
          return { ops: [{ op: "set", path, value: data }] };
        }
      };
    });
    api.registerAction("settle", async ({ chat, character, preset, payload }) => {
      const messageId = String(payload.messageId ?? "");
      const swipeId = String(payload.swipeId ?? "");
      const message = chat.messages.find((m) => m.id === messageId);
      const swipe = message?.swipes.find((s) => s.id === swipeId);
      const ruling = messageData(message)?.ruling;
      if (!message || !swipe || !ruling) throw Object.assign(new Error("\u627E\u4E0D\u5230\u8FD9\u6761\u56DE\u590D\u7684\u8DD1\u56E2\u6570\u636E"), { status: 404 });
      const index = chat.messages.indexOf(message);
      const existing = swipe.plugins?.[PLUGIN_ID];
      const kept = existing?.state;
      const before = stateBefore(chat, index, character);
      if (!kept && !before) throw Object.assign(new Error("\u8FD9\u5F20\u5361\u8FD8\u6CA1\u6709\u8DD1\u56E2\u6570\u636E"), { status: 400 });
      const state = before ? withAdded(before, ruling) : structuredClone(kept);
      if (before) {
        state.turn += 1;
        decay(state, rules());
      }
      const known = sources.get(chat.id);
      const userName = resolveUserName(api, chat, index, known?.userName ?? "");
      const macroCtx = api.macros.context({ user: userName || "User", char: character.name, seed: chat.id });
      const settleText = entries.get(chat.id)?.settle || entriesFromPreset(preset, (t) => api.macros.evaluate(t, macroCtx)).settle || "";
      const source = known && known.messageId === messageId && known.swipeId === swipeId ? known : { messageId, swipeId, userName, texts: { settle: settleText }, body: { messages: [] } };
      if (!source.texts.settle) throw Object.assign(new Error("\u5F53\u524D\u9884\u8BBE\u91CC\u6CA1\u6709\u8DD1\u56E2\u7684\u7ED3\u7B97\u6761\u76EE"), { status: 400 });
      const scene = sceneOf({ chat, index, state, characterName: character?.name, userName, texts: [lastUserText(chat.messages, index), swipe.content], ruling });
      const data = await settle(api, source, state, ruling, swipe.content, scene);
      if (data.settle?.status === "failed") throw Object.assign(new Error(`\u7ED3\u7B97\u6CA1\u6709\u5B8C\u6210\uFF1A${data.settle.error}`), { status: 502 });
      return { ops: [{ op: "set", path: swipePath(messageId, swipeId), value: data }] };
    });
    api.registerControls({
      list: ({ chat, character, preset }) => {
        if (!presetReady(preset) || !stateBefore(chat, chat.messages.length, character)) return [];
        if (replyOptions(chat).mode === "chat") return [];
        return [{ id: "pass", type: "toggle", label: "\u68C0\u5B9A\u7EDD\u5BF9\u901A\u8FC7", value: passOn(chat), hint: "\u8FD9\u4E00\u8F6E\u4E0D\u63B7\u9AB0\uFF0C\u4E3B\u89D2\u7684\u884C\u52A8\u5168\u90E8\u987A\u5229\uFF1B\u53D1\u51FA\u540E\u81EA\u52A8\u5173\u6389" }];
      },
      change: (id, value) => id === "pass" ? [{ op: "set", path: ["plugins", PLUGIN_ID, "pass"], value: value === true }] : []
    });
    api.registerEditTask(adaptTask);
  }
};
var index_default = plugin;
export {
  index_default as default,
  presetReady,
  takeEntries
};

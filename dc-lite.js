/* dc-lite: runtime mínimo para as páginas do site São Pietro Sênior */
(function () {
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var FULL = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  function val(p, scope) {
    p = p.trim();
    if (p === 'true') return true;
    if (p === 'false') return false;
    if (p === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(p)) return +p;
    if (/^'.*'$|^".*"$/.test(p)) return p.slice(1, -1);
    var v = scope, ks = p.split('.');
    for (var i = 0; i < ks.length; i++) { if (v == null) return undefined; v = v[ks[i]]; }
    return v;
  }
  function inner(a) { var m = FULL.exec(a || ''); return m ? m[1] : (a || ''); }
  var EVENTS = {};
  function proc(node, scope, out) {
    if (node.nodeType === 3) {
      out.appendChild(document.createTextNode(node.nodeValue.replace(HOLE, function (m, p) { var v = val(p, scope); return v == null ? '' : String(v); })));
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    var kids = node.content ? node.content.childNodes : node.childNodes;
    if (tag === 'sc-if') {
      if (val(inner(node.getAttribute('value')), scope)) for (var i = 0; i < kids.length; i++) proc(kids[i], scope, out);
      return;
    }
    if (tag === 'sc-for') {
      var list = val(inner(node.getAttribute('list')), scope) || [];
      var as = node.getAttribute('as') || 'item';
      list.forEach(function (it, idx) {
        var s = Object.create(scope); s[as] = it; s.$index = idx;
        for (var j = 0; j < kids.length; j++) proc(kids[j], s, out);
      });
      return;
    }
    var el = document.importNode(node, false);
    var attrs = Array.prototype.slice.call(node.attributes);
    attrs.forEach(function (a) {
      var name = a.name, v = a.value;
      if (name.indexOf('hint-') === 0) { el.removeAttribute(name); return; }
      if (name.indexOf('on') === 0 && FULL.test(v)) {
        el.removeAttribute(name);
        var fn = val(FULL.exec(v)[1], scope), type = name.slice(2).toLowerCase();
        if (typeof fn === 'function') { (el.__dcH = el.__dcH || {})[type] = fn; EVENTS[type] = 1; }
        return;
      }
      if (v.indexOf('{{') < 0) return;
      var r = FULL.test(v) ? val(FULL.exec(v)[1], scope) : v.replace(HOLE, function (m, p) { var x = val(p, scope); return x == null ? '' : String(x); });
      if (r === false || r == null) el.removeAttribute(name); else el.setAttribute(name, String(r));
    });
    for (var k = 0; k < kids.length; k++) proc(kids[k], scope, el);
    out.appendChild(el);
  }
  function morph(o, n) {
    if (o.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    if (o.hasAttribute('data-dc-keep')) return;
    var oa = Array.prototype.slice.call(o.attributes);
    oa.forEach(function (a) { if (!n.hasAttribute(a.name)) o.removeAttribute(a.name); });
    Array.prototype.forEach.call(n.attributes, function (a) { if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); });
    o.__dcH = n.__dcH;
    kidsMorph(o, n);
  }
  function kidsMorph(o, n) {
    var oc = Array.prototype.slice.call(o.childNodes), nc = Array.prototype.slice.call(n.childNodes);
    for (var i = 0; i < nc.length; i++) {
      var a = oc[i], b = nc[i];
      if (!a) o.appendChild(b);
      else if (a.nodeType === b.nodeType && a.nodeName === b.nodeName) morph(a, b);
      else o.replaceChild(b, a);
    }
    for (var j = nc.length; j < oc.length; j++) o.removeChild(oc[j]);
  }
  var comp, tpl, root, queued = false, mounted = false;
  function render() {
    queued = false;
    var vals = comp.renderVals ? comp.renderVals() : {};
    var frag = document.createElement('div');
    for (var i = 0; i < tpl.content.childNodes.length; i++) proc(tpl.content.childNodes[i], vals, frag);
    if (!mounted) { while (frag.firstChild) root.appendChild(frag.firstChild); }
    else kidsMorph(root, frag);
    Object.keys(EVENTS).forEach(function (t) {
      if (root['__dcL' + t]) return;
      root['__dcL' + t] = 1;
      root.addEventListener(t, function (e) {
        var n = e.target;
        while (n && n !== root) { if (n.__dcH && n.__dcH[t]) { n.__dcH[t](e); return; } n = n.parentNode; }
      });
    });
  }
  window.DCLogic = function (props) { this.props = props || {}; this.state = {}; };
  window.DCLogic.prototype.setState = function (p) {
    Object.assign(this.state, typeof p === 'function' ? p(this.state) : p);
    if (!queued) { queued = true; requestAnimationFrame(render); }
  };
  window.DCLogic.prototype.forceUpdate = function () { this.setState({}); };
  window.DCStart = function (Component) {
    tpl = document.getElementById('dc-tpl');
    root = document.getElementById('dc-root');
    comp = new Component({});
    render(); mounted = true;
    if (comp.componentDidMount) comp.componentDidMount();
    if (location.hash) { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(function () { t.scrollIntoView(); }, 60); }
  };
})();

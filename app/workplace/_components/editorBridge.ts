export interface SelectedElement {
  tagName: string;
  textContent: string;
  fontSize: string;
  color: string;
  backgroundColor: string;
  fontWeight: string;
  fontStyle: string;
  textDecoration: string;
  textAlign: string;
  borderColor: string;
  selector: string;
  // spacing
  paddingTop: string;
  paddingRight: string;
  paddingBottom: string;
  paddingLeft: string;
  marginTop: string;
  marginRight: string;
  marginBottom: string;
  marginLeft: string;
  // image
  imageSrc: string | null;
}

export type EditorCommand =
  | { type: 'SET_FONT_SIZE'; value: string }
  | { type: 'SET_COLOR'; value: string }
  | { type: 'SET_BG_COLOR'; value: string }
  | { type: 'SET_BOLD'; value: boolean }
  | { type: 'SET_ITALIC'; value: boolean }
  | { type: 'SET_UNDERLINE'; value: boolean }
  | { type: 'SET_ALIGN'; value: 'left' | 'center' | 'right' }
  | { type: 'SET_BORDER_COLOR'; value: string }
  | { type: 'SET_PADDING'; side: 'top' | 'right' | 'bottom' | 'left' | 'all'; value: string }
  | { type: 'SET_MARGIN'; side: 'top' | 'right' | 'bottom' | 'left' | 'all'; value: string }
  | { type: 'SET_IMAGE_SRC'; value: string }
  | { type: 'APPLY_CSS'; selector: string; css: string }
  | { type: 'SELECT_PARENT' }
  | { type: 'GET_HTML' };

export function buildEditorScript(): string {
  return `
<script>
(function() {
  var selected = null;
  var editingEl = null;
  var OUTLINE = '2px solid #6366f1';
  var EDIT_OUTLINE = '2px dashed #f59e0b';

  function getSelector(el) {
    if (!el || el === document.body) return 'body';
    var parts = [];
    var cur = el;
    while (cur && cur !== document.body) {
      var seg = cur.tagName.toLowerCase();
      if (cur.id) { seg += '#' + cur.id; parts.unshift(seg); break; }
      var siblings = Array.from(cur.parentNode ? cur.parentNode.children : []).filter(function(c) { return c.tagName === cur.tagName; });
      if (siblings.length > 1) seg += ':nth-of-type(' + (siblings.indexOf(cur) + 1) + ')';
      parts.unshift(seg);
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  function rgb2hex(rgb) {
    var m = rgb.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);
    if (!m) return rgb;
    return '#' + [m[1],m[2],m[3]].map(function(x) { return parseInt(x).toString(16).padStart(2,'0'); }).join('');
  }

  function pxVal(v) { return Math.round(parseFloat(v) || 0); }

  function postHtmlUpdate() {
    var hadOutline = '';
    if (selected) { hadOutline = selected.style.outline; selected.style.outline = ''; }
    if (editingEl) { editingEl.contentEditable = 'false'; editingEl.style.outline = ''; }
    var html = document.documentElement.outerHTML;
    if (selected) { selected.style.outline = hadOutline; }
    if (editingEl) { editingEl.contentEditable = 'true'; editingEl.style.outline = EDIT_OUTLINE; }
    window.parent.postMessage({ type: 'HTML_UPDATED', html: html }, '*');
  }

  function reportSelected(el) {
    if (!el) return;
    var cs = window.getComputedStyle(el);
    window.parent.postMessage({
      type: 'ELEMENT_SELECTED',
      payload: {
        tagName: el.tagName,
        textContent: (el.textContent || '').trim().slice(0, 80),
        fontSize: cs.fontSize,
        color: rgb2hex(cs.color),
        backgroundColor: rgb2hex(cs.backgroundColor),
        fontWeight: cs.fontWeight,
        fontStyle: cs.fontStyle,
        textDecoration: cs.textDecorationLine,
        textAlign: cs.textAlign,
        borderColor: rgb2hex(cs.borderColor),
        selector: getSelector(el),
        paddingTop: String(pxVal(cs.paddingTop)),
        paddingRight: String(pxVal(cs.paddingRight)),
        paddingBottom: String(pxVal(cs.paddingBottom)),
        paddingLeft: String(pxVal(cs.paddingLeft)),
        marginTop: String(pxVal(cs.marginTop)),
        marginRight: String(pxVal(cs.marginRight)),
        marginBottom: String(pxVal(cs.marginBottom)),
        marginLeft: String(pxVal(cs.marginLeft)),
        imageSrc: el.tagName === 'IMG' ? (el.src || null) : null,
      }
    }, '*');
  }

  function selectEl(el) {
    if (selected) selected.style.outline = '';
    selected = el;
    if (!el) return;
    el.style.outline = OUTLINE;
    reportSelected(el);
  }

  function enterEditMode(el) {
    if (!el) return;
    if (editingEl === el) return;
    if (editingEl) exitEditMode();
    editingEl = el;
    el.contentEditable = 'true';
    el.style.outline = EDIT_OUTLINE;
    el.focus();
    try {
      var range = document.createRange();
      var sel = window.getSelection();
      range.selectNodeContents(el);
      range.collapse(false);
      if (sel) { sel.removeAllRanges(); sel.addRange(range); }
    } catch(e) {}
  }

  function exitEditMode() {
    if (!editingEl) return;
    var el = editingEl;
    editingEl = null;
    el.contentEditable = 'false';
    el.style.outline = (selected === el) ? OUTLINE : '';
    postHtmlUpdate();
    if (selected === el) reportSelected(el);
  }

  document.addEventListener('click', function(e) {
    var target = e.target;
    if (editingEl && (editingEl === target || editingEl.contains(target))) return;
    if (editingEl) { exitEditMode(); return; }
    e.preventDefault();
    e.stopPropagation();
    selectEl(target);
  }, true);

  document.addEventListener('dblclick', function(e) {
    e.preventDefault();
    e.stopPropagation();
    var target = e.target;
    selectEl(target);
    enterEditMode(target);
  }, true);

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && editingEl) exitEditMode();
  }, true);

  document.addEventListener('blur', function(e) {
    if (editingEl && e.target === editingEl) exitEditMode();
  }, true);

  window.addEventListener('message', function(e) {
    var data = e.data || {};
    var type = data.type;
    var value = data.value;
    var selector = data.selector;
    var css = data.css;
    var side = data.side;

    if (type === 'SELECT_PARENT') {
      if (selected && selected.parentElement && selected.parentElement.tagName !== 'HTML') {
        selectEl(selected.parentElement);
      }
      return;
    }

    if (type === 'GET_HTML') {
      var hadSel = selected ? selected.style.outline : '';
      if (selected) selected.style.outline = '';
      if (editingEl) { editingEl.contentEditable = 'false'; editingEl.style.outline = ''; }
      window.parent.postMessage({ type: 'EXPORT_HTML', html: document.documentElement.outerHTML }, '*');
      if (selected) selected.style.outline = hadSel;
      if (editingEl) { editingEl.contentEditable = 'true'; editingEl.style.outline = EDIT_OUTLINE; }
      return;
    }

    if (!selected && type !== 'APPLY_CSS') return;

    if (type === 'SET_FONT_SIZE') selected.style.fontSize = value;
    else if (type === 'SET_COLOR') selected.style.color = value;
    else if (type === 'SET_BG_COLOR') selected.style.backgroundColor = value;
    else if (type === 'SET_BOLD') selected.style.fontWeight = value ? 'bold' : 'normal';
    else if (type === 'SET_ITALIC') selected.style.fontStyle = value ? 'italic' : 'normal';
    else if (type === 'SET_UNDERLINE') selected.style.textDecoration = value ? 'underline' : 'none';
    else if (type === 'SET_ALIGN') selected.style.textAlign = value;
    else if (type === 'SET_BORDER_COLOR') selected.style.borderColor = value;
    else if (type === 'SET_IMAGE_SRC') {
      if (selected.tagName === 'IMG') {
        selected.src = value;
        selected.removeAttribute('srcset');
      }
    }
    else if (type === 'SET_PADDING') {
      var px = value + 'px';
      if (side === 'all') { selected.style.padding = px; }
      else if (side === 'top') selected.style.paddingTop = px;
      else if (side === 'right') selected.style.paddingRight = px;
      else if (side === 'bottom') selected.style.paddingBottom = px;
      else if (side === 'left') selected.style.paddingLeft = px;
    }
    else if (type === 'SET_MARGIN') {
      var mpx = value + 'px';
      if (side === 'all') { selected.style.margin = mpx; }
      else if (side === 'top') selected.style.marginTop = mpx;
      else if (side === 'right') selected.style.marginRight = mpx;
      else if (side === 'bottom') selected.style.marginBottom = mpx;
      else if (side === 'left') selected.style.marginLeft = mpx;
    }
    else if (type === 'APPLY_CSS') {
      try {
        var target2 = selector ? document.querySelector(selector) : selected;
        if (target2 && css) {
          var pairs = css.split(';').map(function(s) { return s.trim(); }).filter(Boolean);
          pairs.forEach(function(pair) {
            var idx = pair.indexOf(':');
            if (idx === -1) return;
            var prop = pair.slice(0, idx).trim();
            var val = pair.slice(idx + 1).trim();
            if (prop && val) target2.style.setProperty(prop, val);
          });
        }
      } catch(err) { console.warn('APPLY_CSS error', err); }
    }

    postHtmlUpdate();
  });
})();
</script>
`;
}

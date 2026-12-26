// Every plain `cursor: pointer` in the app's style sheets becomes `cursor: <the picture shown now> pointer`.
// ui/questCursor.js fills those names: --gcq-cursor-now around the mouse while the cursor is not the arrow,
// --gcq-cursor-rest (the arrow) everywhere else. So in the instant before it has marked an element, the
// browser keeps the present picture there: never the system's, and never the next form ahead of its change. Without it (touch, switched off) nothing changes.
const FORMS = ['default', 'pointer', 'text', 'wait', 'progress', 'grab', 'grabbing', 'not-allowed', 'help', 'crosshair', 'move', 'zoom-in', 'zoom-out'];

module.exports = () => ({
  postcssPlugin: 'gcq-quest-cursor',
  OnceExit(root) {
    root.walkDecls('cursor', decl => {
      if (FORMS.includes(decl.value)) decl.value = `var(--gcq-cursor-now, var(--gcq-cursor-rest,)) ${decl.value}`;
    });
  },
});
module.exports.postcss = true;
module.exports.FORMS = FORMS;

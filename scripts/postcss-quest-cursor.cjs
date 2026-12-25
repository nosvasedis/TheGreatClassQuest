// Every plain `cursor: pointer` in the app's style sheets becomes `cursor: var(--gcq-cursor-pointer, pointer)`.
// ui/questCursor.js fills those names with its pictures, so even in the instant before it has marked an
// element the browser shows a Quest picture there. Without it (touch, switched off) nothing changes.
const FORMS = ['default', 'pointer', 'text', 'wait', 'progress', 'grab', 'grabbing', 'not-allowed', 'help', 'crosshair', 'move', 'zoom-in', 'zoom-out'];

module.exports = () => ({
  postcssPlugin: 'gcq-quest-cursor',
  OnceExit(root) {
    root.walkDecls('cursor', decl => {
      if (FORMS.includes(decl.value)) decl.value = `var(--gcq-cursor-${decl.value}, ${decl.value})`;
    });
  },
});
module.exports.postcss = true;
module.exports.FORMS = FORMS;

/* Run from the repo root, with workspace dependencies installed:
   node scripts/inventory-frontend.cjs
   Static JSX inventory: occurrences in source, not rendered row counts. */
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const root = process.cwd();
const ts = createRequire(path.join(root, 'frontend/package.json'))('typescript');
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const name = path.join(dir, e.name);
    return e.isDirectory() ? files(name) : name.endsWith('.tsx') && !name.endsWith('.test.tsx') ? [name] : [];
  });
}
const inventory = files(path.join(root, 'frontend/src')).sort().map(file => {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const imports = {};
  for (const node of source.statements) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      if (clause?.name) imports[clause.name.text] = node.moduleSpecifier.text;
      if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
        for (const item of clause.namedBindings.elements) imports[item.name.text] = node.moduleSpecifier.text;
      }
    }
  }
  const elements = [];
  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attrs = {};
      for (const attr of node.attributes.properties) {
        if (ts.isJsxAttribute(attr)) attrs[attr.name.getText(source)] = attr.initializer?.getText(source) ?? 'true';
      }
      const tag = node.tagName.getText(source);
      elements.push({tag, origin: imports[tag] ?? (/^[a-z]/.test(tag) ? 'HTML/SVG' : 'local'), line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, attrs});
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return { file: path.relative(root, file), elements };
});
const dir = path.join(root, 'docs/front/audit-dsfr');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'inventaire-jsx.json'), JSON.stringify(inventory, null, 2) + '\n');
const quote = s => '"' + String(s).replaceAll('"', '""') + '"';
const rows = [['fichier','ligne','element','origine','attributs']];
for (const file of inventory) for (const el of file.elements) rows.push([file.file, el.line, el.tag, el.origin, JSON.stringify(el.attrs)]);
fs.writeFileSync(path.join(dir, 'inventaire-jsx.csv'), rows.map(row => row.map(quote).join(';')).join('\n') + '\n');
const counts = {};
for (const file of inventory) for (const el of file.elements) if (el.origin === '@mui/material') counts[el.tag] = (counts[el.tag] ?? 0) + 1;
console.log(JSON.stringify({files: inventory.length, occurrences: rows.length - 1, mui: counts}, null, 2));

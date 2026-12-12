import test from 'node:test';
import assert from 'node:assert/strict';
import { getDisplayLanguage, highlightCode, sanitizeMermaidChart } from './codeHighlight';

test('highlightCode tokenizes TypeScript, Rust, Python, Bash, JSON, and TOML cleanly', () => {
  const ts = highlightCode('export const count: number = 42;', 'ts');
  assert.equal(ts.displayLabel, 'TypeScript');
  assert.match(ts.html, /hljs-keyword/);
  assert.match(ts.html, /hljs-number/);

  const rs = highlightCode('pub fn main() { println!("hello"); }', 'rust');
  assert.equal(rs.displayLabel, 'Rust');
  assert.match(rs.html, /hljs-keyword/);
  assert.match(rs.html, /hljs-string/);

  const py = highlightCode('def compute(x):\n    return x * 2', 'python');
  assert.equal(py.displayLabel, 'Python');
  assert.match(py.html, /hljs-keyword/);

  const jsonc = highlightCode('// comment\n{ "key": "val" }', 'jsonc');
  assert.equal(jsonc.displayLabel, 'JSONC');
  assert.match(jsonc.html, /hljs-comment/);

  const toml = highlightCode('[package]\nname = "zerowhats"', 'toml');
  assert.equal(toml.displayLabel, 'TOML');
  assert.match(toml.html, /hljs-section|hljs-attr|hljs-string/);
});

test('highlightCode escapes HTML safely for plain text fallback', () => {
  const plain = highlightCode('<script>alert(1)</script>', 'text');
  assert.equal(plain.displayLabel, 'Plain Text');
  assert.equal(plain.html, '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(getDisplayLanguage('tsx'), 'TSX');
});

test('sanitizeMermaidChart repairs malformed entities, escaped newlines, and adapts themes', () => {
  const raw = [
    'flowchart TD',
    '  FTS["article_fts: [contentless\\n FTS5 content=&quot&quot; \\n detail=column]"]',
    '  classDef step fill:#1e293b,stroke:#6366f1,color:#e2e8f0;',
  ].join('\n');

  const darkChart = sanitizeMermaidChart(raw, 'dark');
  assert.ok(!darkChart.includes('&quot&quot;'));
  assert.ok(darkChart.includes("content=''"));
  assert.ok(darkChart.includes('<br/>'));
  assert.ok(darkChart.includes('#18181C'));

  const lightChart = sanitizeMermaidChart(raw, 'light');
  assert.ok(lightChart.includes('#FFFFFF'));
  assert.ok(lightChart.includes('#141414'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterArticles,
  formatComandaNumber,
  getExperienceYears,
  nextComandaStatus,
  normalizeMealStation,
  parseMarkdownBlocks,
  parseRecipeMarkdown,
  scaleIngredientLine,
} from './portfolioLogic';

test('normalizeMealStation maps both PT and EN mealType labels reliably', () => {
  assert.equal(normalizeMealStation('salgado'), 'savory');
  assert.equal(normalizeMealStation('savory'), 'savory');
  assert.equal(normalizeMealStation('doce'), 'sweet');
  assert.equal(normalizeMealStation('sweet'), 'sweet');
  assert.equal(normalizeMealStation('Pastry'), 'sweet');
});

test('getExperienceYears computes dynamic years since 2017', () => {
  assert.equal(getExperienceYears(2017, 2026), 9);
  assert.equal(getExperienceYears(2017, 2027), 10);
});

test('nextComandaStatus cycles cleanly through kitchen workflow states', () => {
  assert.equal(nextComandaStatus('aguardando'), 'em-preparo');
  assert.equal(nextComandaStatus('em-preparo'), 'pronto');
  assert.equal(nextComandaStatus('pronto'), 'aguardando');
  assert.equal(formatComandaNumber(0), '#001');
  assert.equal(formatComandaNumber(11), '#012');
});

test('scaleIngredientLine scales whole, decimal, and fractional amounts', () => {
  assert.equal(scaleIngredientLine('500ml de leite integral', 2), '1000ml de leite integral');
  assert.equal(scaleIngredientLine('2 ovos', 1.5), '3 ovos');
  assert.equal(scaleIngredientLine('1/2 colher de sal', 2), '1 colher de sal');
  assert.equal(scaleIngredientLine('Sal a gosto', 2), 'Sal a gosto');
});

test('parseRecipeMarkdown extracts intro, ingredient groups, and steps', () => {
  const sample = `# Molho Branco
Um molho clássico.

## Ingredientes
### Base
- 500ml de leite
- 30g de manteiga

## Modo de Preparo
1. Derreta a manteiga.
2. Adicione o leite aos poucos.
`;
  const parsed = parseRecipeMarkdown(sample);
  assert.equal(parsed.intro, 'Um molho clássico.');
  assert.equal(parsed.ingredientGroups.length, 1);
  assert.equal(parsed.ingredientGroups[0].items.length, 2);
  assert.equal(parsed.steps[0].items.length, 2);
});

test('parseMarkdownBlocks handles headings, code blocks, lists, and quotes', () => {
  const md = `# Title
## Seção Um
Texto de exemplo.

> Citação importante

\`\`\`ts
const x = 1;
\`\`\`
- Item A
- Item B
`;
  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks[0].type, 'h2');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'quote');
  assert.equal(blocks[3].type, 'code');
  assert.equal(blocks[4].type, 'list');
});

test('filterArticles sorts newest first and filters by query, desk, and tag', () => {
  const items = [
    {
      slug: 'a',
      title: 'Rust Tauri',
      description: 'Desktop',
      tags: ['Rust'],
      desks: ['arquitetura', 'guias'],
      date: '2026-07-09',
    },
    {
      slug: 'b',
      title: 'SOM Python',
      description: 'AI',
      tags: ['Python'],
      desks: ['ciencia'],
      date: '2026-06-13',
    },
  ];
  assert.equal(filterArticles(items, '', null)[0].slug, 'a');
  assert.equal(filterArticles(items, 'python', null).length, 1);
  assert.equal(filterArticles(items, '', 'Rust').length, 1);
  assert.equal(filterArticles(items, '', 'arquitetura').length, 1);
  assert.equal(filterArticles(items, '', 'ciencia')[0].slug, 'b');
});

test('parseMarkdownBlocks parses MDX tables, ImageCarousel, UpdateLog, ScaffoldBox, Mermaid, and strips nav TOC', () => {
  const mdx = `# Title
<br />
<nav className="article-toc" aria-label="Contents">
  <a href="#intro">Intro</a>
</nav>

<ScaffoldBox projectName="my-app" />

<ImageCarousel>
  <img src="https://example.com/a.jpg" alt="Tela A" />
  <img src="https://example.com/b.jpg" alt="Tela B" />
</ImageCarousel>

| Col A | Col B |
| ----- | ----- |
| **Val 1** | \`code_1\` |

<UpdateLog>
  <Update date="2026-07-14">Release 1.4 com \`adaptive_lr\`</Update>
</UpdateLog>

\`\`\`mermaid
flowchart TD
  A["Files"] --> B["Site"]
\`\`\`
`;
  const blocks = parseMarkdownBlocks(mdx);
  assert.equal(blocks.some((b) => b.type === 'scaffold' && b.projectName === 'my-app'), true);
  assert.equal(blocks.some((b) => b.type === 'carousel' && b.images.length === 2), true);
  assert.equal(blocks.some((b) => b.type === 'table' && b.rows.length === 1), true);
  assert.equal(blocks.some((b) => b.type === 'updatelog' && b.items.length === 1), true);
  assert.equal(blocks.some((b) => b.type === 'mermaid'), true);
  assert.equal(
    blocks.some((b) => b.type === 'paragraph' && b.text.includes('article-toc')),
    false
  );
});

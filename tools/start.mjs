#!/usr/bin/env node
// Lays the first folders of a new project: node tools/start.mjs <small|agent|product> [name]
// The name is taken from the project's name on GitHub: "My-Shop" is my-shop. It is given only where that does not fit.
// Used once, by the skill start-project, after the owner has chosen. It writes the choice into CLAUDE.md,
// makes the project's checks run, and then takes the starters and itself away.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NODE = {
  steps: ['npm install --no-audit --no-fund'],
  checks: ['npm run types --silent', 'npm test --silent'],
};
export const KINDS = {
  small: {
    type: 'small app',
    shape: '`index.ts`',
    layout: [
      '- `src/*`: one folder a feature, each reached only through its `index.ts`. `src/index.ts` is what runs.',
      '- `tests/`: the checks.',
    ],
    commands: { 'Targeted checks for one change': '`npm run types`, then `node --test "tests/<name>.test.ts"`', 'Try it': '`npm start`' },
    ...NODE,
  },
  product: {
    type: 'product of several parts',
    shape: '`CLAUDE.md`, `package.json`, `src/`, `test/`',
    layout: [
      '- `packages/*`: one job a part, used by others only by its name, through `src/index.ts`.',
      '- `apps/*`: what a person or a machine runs (a page, a server, a phone app). It puts packages together.',
      "- Each part's own `CLAUDE.md` holds the rules for that part alone. It is read when the part is worked on.",
      '- `docs/reference/`: the details, one page a subject. A page is opened only when the work needs it (the skill `reference-pages`).',
    ],
    commands: { 'Targeted checks for one change': '`npm run types`, then `node --test "<part>/test/*.test.ts"`', 'Try it': '`npm start`' },
    ...NODE,
  },
  agent: {
    type: 'agent',
    shape: '(none: one agent)',
    layout: [
      '- `agent.py`: starts the agent and says what it may do.',
      '- `agent/`: what the agent knows, as a Claude plugin: `instructions.md`, `skills/`, and `agents/` for its helpers.',
      '- `requirements.txt`: the Agent SDK, at the versions it was tried with.',
      "- `.claude/` is for building the agent. It is never the agent's own, and the agent does not read it.",
      '- What is handed over to run the agent: `agent.py`, `requirements.txt` and `agent/`. Nothing else.',
    ],
    commands: { 'Targeted checks for one change': '`node tools/python.mjs agent.py --check`', 'Try it': '`node tools/python.mjs agent.py "your question"`' },
    steps: ['node tools/python.mjs -m pip install -q --disable-pip-version-check -r requirements.txt'],
    checks: ['node tools/python.mjs agent.py --check'],
  },
};
// The rule on the language, for a project of product code. The shape check holds it. An agent project is Python as it is laid.
const LANGUAGE = "- Language: all product code is TypeScript, an agent's is Python. Another one only on the owner's yes: its paths then stand on this line.";
const NOTE = '> Not set up yet.';

function files(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p, base) : [path.relative(base, p)];
  });
}
// One exact place in a file is changed, or nothing is: a file that no longer looks as expected is said, not guessed at.
function swap(text, from, to, where) {
  if (text.split(from).length !== 2) throw new Error(`${where}: "${from}" was expected once. Nothing was written.`);
  return text.replace(from, () => to);
}
const list = (items) => `[${items.map((i) => `'${i.replace(/'/g, "\\'")}'`).join(', ')}]`;

export function start(root, kind, name) {
  const at = (...p) => path.join(root, ...p);
  const choice = Object.hasOwn(KINDS, kind) ? KINDS[kind] : null;
  if (!choice) throw new Error(`Say what is being built: ${Object.keys(KINDS).join(', ')}.`);
  const remote = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' }).stdout ?? '';
  name ??= (/([^/:]+?)(?:\.git)?\/?\s*$/.exec(remote)?.[1] ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) throw new Error('Give the project a short name in small letters, with dashes between words, for example my-project.');
  if (/\/madav-project-template(\.git)?\/?\s*$/.test(remote)) throw new Error('This is the template itself. It stays blank.');

  let claude = fs.readFileSync(at('CLAUDE.md'), 'utf8').replace(/\r\n/g, '\n');
  if (!claude.includes(NOTE)) throw new Error('This project is set up already. Its folders are changed with the skill add-feature.');
  const from = at('tools', 'starters', kind);
  const names = files(from);
  const taken = names.filter((f) => fs.existsSync(at(f)));
  if (taken.length) throw new Error(`Already here, and never written over: ${taken.join(', ')}`);

  // Everything is worked out first, so a fault leaves the project as it was.
  claude = swap(claude, '- Project type: (not set)', `- Project type: ${choice.type}${kind === 'agent' ? '' : `\n${LANGUAGE}`}`, 'CLAUDE.md');
  claude = swap(claude, "- A part's shape: (not set)", `- A part's shape: ${choice.shape}`, 'CLAUDE.md');
  claude = swap(claude, '- Targeted checks for one change: (not set)',
    Object.entries(choice.commands).map(([k, v]) => `- ${k}: ${v}`).join('\n'), 'CLAUDE.md');
  const head = '## Where things are\n';
  const cut = claude.indexOf(head);
  if (cut < 0) throw new Error('CLAUDE.md: "## Where things are" is missing. Nothing was written.');
  claude = claude.slice(0, cut) + swap(claude.slice(cut), '\n(not set)\n', `\n${choice.layout.join('\n')}\n`, 'CLAUDE.md, "Where things are"');
  const gate = swap(fs.readFileSync(at('tools', 'gate.mjs'), 'utf8'), 'export const CHECKS = [];', `export const CHECKS = ${list(choice.checks)};`, 'tools/gate.mjs');
  const setup = swap(fs.readFileSync(at('tools', 'setup.mjs'), 'utf8'), 'export const STEPS = [];', `export const STEPS = ${list(choice.steps)};`, 'tools/setup.mjs');

  for (const f of names) {
    fs.mkdirSync(path.dirname(at(f)), { recursive: true });
    fs.writeFileSync(at(f), fs.readFileSync(path.join(from, f), 'utf8').replaceAll('__NAME__', name));
  }
  fs.writeFileSync(at('CLAUDE.md'), claude);
  fs.writeFileSync(at('tools', 'gate.mjs'), gate);
  fs.writeFileSync(at('tools', 'setup.mjs'), setup);
  // The template's own page and its onboarding kit stay with the template.
  fs.copyFileSync(at('tools', 'starters', 'README.md'), at('README.md'));
  for (const gone of ['tools/starters', 'tools/start.mjs', 'tools/start.test.mjs', 'tools/onboarding-kit.test.mjs', 'docs/onboarding-kit.html', 'docs/readme', 'docs/.nojekyll']) fs.rmSync(at(gone), { recursive: true, force: true });
  // Pages of details are for a product of several parts alone.
  if (kind !== 'product') fs.rmSync(at('.claude', 'skills', 'reference-pages'), { recursive: true, force: true });
  return names;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const made = start(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), process.argv[2], process.argv[3]);
    console.log(`Laid down:\n${made.map((f) => `  ${f}`).join('\n')}\nNow: node tools/setup.mjs, then node tools/gate.mjs --ci`);
  } catch (error) { console.error(error.message); process.exit(1); }
}

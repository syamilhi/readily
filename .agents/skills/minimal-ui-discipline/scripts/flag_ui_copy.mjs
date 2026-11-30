#!/usr/bin/env node
/**
 * flag_ui_copy.mjs
 * AST-powered TSX/JSX scanner that flags:
 *   1. Over-explaining UI copy ([OE-1]..[OE-7]) where layout, shape, placement, or state communicates intent
 *   2. Hardcoded hex color literals in TSX/JSX component files ([TOK-1])
 *
 * Exits with code 1 when any violation is detected so it can gate builds and CI.
 *
 * Usage:
 *   node .agents/skills/minimal-ui-discipline/scripts/flag_ui_copy.mjs [targetDirOrFile]
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let ts = null;
try {
  ts = require('typescript');
} catch {
  // Handled below
}

const target = process.argv[2] || 'src';

const EXPLAINER_PATTERNS = [
  {
    code: 'OE-2',
    label: 'Manifesto / Pitch Copy',
    regex:
      /\b(no swiping|no chaotic|high-trust|seamlessly|working seamlessly|designed for|signal-to-noise|built for builders)\b/i,
  },
  {
    code: 'OE-3',
    label: 'Tutorial / Mechanical Narration',
    regex:
      /\b(you cannot|once the|once a|once all|automatically (unlocked|generates|generated|attached|locked)|switch personas|use the .* to|paste verifiable|click to confirm|if a member (misses|disappears))\b/i,
  },
  {
    code: 'OE-5',
    label: 'Policy / Guardrail Callout',
    regex:
      /\b(remain hidden until|hidden from the public|shared only after|logged transparently|two-sided fairness|attached automatically whenever|required for every)\b/i,
  },
  {
    code: 'OE-7',
    label: 'Verbose Empty / Meta Narration',
    regex:
      /\b(demonstrates|signed in as|demo data|demo:|100% eligible|test host|you are not hosting|you haven't locked|you haven&apos;t locked|explore open slots to join)\b/i,
  },
];

const LONG_PROSE_THRESHOLD = 60;
const PLACEHOLDER_THRESHOLD = 45;
const HEX_COLOR_REGEX = /#[0-9a-fA-F]{3,8}\b/;

function walk(entryPath, files = []) {
  if (!fs.existsSync(entryPath)) return files;
  const stat = fs.statSync(entryPath);
  if (stat.isFile()) {
    if (/\.(tsx|jsx)$/.test(entryPath)) files.push(entryPath);
    return files;
  }
  for (const name of fs.readdirSync(entryPath)) {
    if (name === 'node_modules' || name === '.next' || name === 'dist') continue;
    walk(path.join(entryPath, name), files);
  }
  return files;
}

function evaluateText(clean, parentTag) {
  const matchedRules = [];
  for (const rule of EXPLAINER_PATTERNS) {
    if (rule.regex.test(clean)) {
      matchedRules.push(`[${rule.code}] ${rule.label}`);
    }
  }

  const sentenceCount = (clean.match(/[.!?](\s|$)/g) || []).length;
  const isLongProse =
    clean.length >= LONG_PROSE_THRESHOLD || sentenceCount >= 2;

  if (matchedRules.length === 0 && isLongProse) {
    if (parentTag === 'p' || parentTag === 'span' || parentTag === 'div') {
      matchedRules.push('[OE-4] Long Explanatory Prose');
    } else {
      matchedRules.push('[OE-4] Verbose UI Copy');
    }
  }

  return matchedRules;
}

function getTagName(node) {
  if (!node) return '';
  if (ts.isJsxElement(node)) return node.openingElement.tagName.getText();
  if (ts.isJsxSelfClosingElement(node)) return node.tagName.getText();
  return '';
}

function getClassName(node) {
  if (!ts.isJsxElement(node)) return '';
  for (const prop of node.openingElement.attributes.properties) {
    if (
      ts.isJsxAttribute(prop) &&
      prop.name.getText() === 'className' &&
      prop.initializer
    ) {
      return prop.initializer.getText();
    }
  }
  return '';
}

function scanWithTypeScript(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const sf = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.JSX
  );

  const findings = [];
  const seenKeys = new Set();

  function addFinding(pos, rules, text) {
    const { line } = sf.getLineAndCharacterOfPosition(pos);
    const lineNum = line + 1;
    const normalized = text.toLowerCase().slice(0, 60);
    const key = `${lineNum}:${rules.join(',')}:${normalized}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    findings.push({
      line: lineNum,
      rules,
      text: text.length > 110 ? `${text.slice(0, 107)}...` : text,
    });
  }

  function extractStaticString(node) {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      return node.text;
    }
    if (ts.isJsxExpression(node) && node.expression) {
      return extractStaticString(node.expression);
    }
    return '';
  }

  function visit(node) {
    // 1. Inspect combined text inside JSX elements
    if (ts.isJsxElement(node)) {
      const tag = getTagName(node);

      // Check for decorative rounded-full eyebrow pill directly preceding an <h1>
      const children = node.children.filter(
        (c) => !(ts.isJsxText(c) && !c.getText(sf).trim())
      );
      for (let i = 0; i < children.length - 1; i++) {
        const curr = children[i];
        const next = children[i + 1];
        if (
          ts.isJsxElement(curr) &&
          ts.isJsxElement(next) &&
          getTagName(next) === 'h1' &&
          getClassName(curr).includes('rounded-full')
        ) {
          const pillText = curr
            .getText(sf)
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          addFinding(
            curr.getStart(sf),
            ['[OE-1] Eyebrow Badge Bloat (pill directly above <h1>)'],
            pillText
          );
        }
      }

      const directTextParts = [];
      for (const child of node.children) {
        if (ts.isJsxText(child)) {
          const t = child.getText(sf).replace(/\s+/g, ' ').trim();
          if (t) directTextParts.push(t);
        } else if (ts.isJsxExpression(child)) {
          const exprText = extractStaticString(child).replace(/\s+/g, ' ').trim();
          if (exprText) directTextParts.push(exprText);
        } else if (
          ts.isJsxElement(child) &&
          ['strong', 'em', 'b', 'span'].includes(getTagName(child)) &&
          !getClassName(child).includes('visually-hidden')
        ) {
          const nested = child.children
            .filter((c) => ts.isJsxText(c))
            .map((c) => c.getText(sf).replace(/\s+/g, ' ').trim())
            .filter(Boolean)
            .join(' ');
          if (nested) directTextParts.push(nested);
        }
      }

      const isScreenReaderOnly = getClassName(node).includes('visually-hidden');
      const combined = directTextParts.join(' ').replace(/\s+/g, ' ').trim();
      if (!isScreenReaderOnly && combined.length >= 14 && !['option', 'script', 'style'].includes(tag)) {
        const rules = evaluateText(combined, tag);
        if (rules.length > 0) {
          addFinding(node.getStart(sf), rules, combined);
        }
      }
    }

    // 2. Check verbose placeholders (>= 45 chars per SKILL.md Copy Budget)
    if (
      ts.isJsxAttribute(node) &&
      node.name.getText(sf) === 'placeholder' &&
      node.initializer
    ) {
      const val = extractStaticString(node.initializer).trim();
      if (val.length >= PLACEHOLDER_THRESHOLD) {
        addFinding(
          node.getStart(sf),
          [`[OE-6] Verbose Placeholder (${val.length} chars >= ${PLACEHOLDER_THRESHOLD}; keep placeholders concise)`],
          val
        );
      }
    }

    // 3. Check hardcoded hex colors in string literals / JSX attributes (excluding href="#anchor")
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const parent = node.parent;
      const isHrefAnchor =
        parent &&
        ts.isJsxAttribute(parent) &&
        parent.name.getText(sf) === 'href' &&
        node.text.startsWith('#');
      if (!isHrefAnchor && HEX_COLOR_REGEX.test(node.text)) {
        addFinding(
          node.getStart(sf),
          ['[TOK-1] Hardcoded Hex Color (use CSS custom properties var(--*) instead)'],
          node.text
        );
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);
  return findings.sort((a, b) => a.line - b.line);
}

const files = walk(target);
if (!ts) {
  console.error(
    'TypeScript package not found in node_modules. Run inside a workspace with `typescript` installed.'
  );
  process.exit(1);
}

let totalFlags = 0;
for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  const findings = scanWithTypeScript(file);
  if (findings.length === 0) continue;

  console.log(
    `\n${rel} (${findings.length} flag${findings.length > 1 ? 's' : ''})`
  );
  for (const f of findings) {
    totalFlags += 1;
    console.log(`  L${f.line}  ${f.rules.join(' | ')}`);
    console.log(`       "${f.text}"`);
  }
}

console.log(
  `\nAudit complete: ${totalFlags} UI discipline flag(s) across ${files.length} TSX/JSX file(s).`
);

if (totalFlags > 0) {
  process.exitCode = 1;
}

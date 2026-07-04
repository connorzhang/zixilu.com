#!/usr/bin/env node
/**
 * CoolLearn build — 编译 src/ 下的课件到 courseware/ 并生成清单
 *
 *   src/<id>/{course.json,index.html,*.css,*.js,...}
 *     └─ minify ─▶ courseware/<id>/...  +  courseware/index.json
 */
import { transform } from 'esbuild';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'courseware');

const CATEGORIES = ['featured', 'math', 'physics', 'chemistry', 'programming', 'science', 'logic'];
const LEVELS = ['primary', 'junior', 'senior'];

const fail = (msg) => { console.error(`\x1b[31m✗ ${msg}\x1b[0m`); process.exitCode = 1; };
const ok = (msg) => console.log(`\x1b[32m✓\x1b[0m ${msg}`);

function validate(id, meta) {
  const errs = [];
  const isPair = (v) => v && typeof v.zh === 'string' && v.zh && typeof v.en === 'string' && v.en;
  if (meta.id !== id) errs.push(`id "${meta.id}" 与目录名 "${id}" 不一致`);
  if (!isPair(meta.title)) errs.push('title 需要 {zh, en}');
  if (!isPair(meta.description)) errs.push('description 需要 {zh, en}');
  if (!CATEGORIES.includes(meta.category)) errs.push(`category 必须是 ${CATEGORIES.join('|')}`);
  if (!Array.isArray(meta.levels) || !meta.levels.length || meta.levels.some((l) => !LEVELS.includes(l)))
    errs.push(`levels 必须是 ${LEVELS.join('|')} 的非空子集`);
  if (!Array.isArray(meta.tags)) errs.push('tags 必须是数组');
  if (typeof meta.icon !== 'string' || !meta.icon) errs.push('icon 必填 (emoji)');
  return errs;
}

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

async function buildCourse(id) {
  const srcDir = path.join(SRC, id);
  const outDir = path.join(OUT, id);
  let saved = 0, total = 0;
  for await (const file of walk(srcDir)) {
    const rel = path.relative(srcDir, file);
    if (rel === '.DS_Store' || rel.endsWith('.DS_Store')) continue;
    const dest = path.join(outDir, rel);
    await mkdir(path.dirname(dest), { recursive: true });
    const ext = path.extname(file);
    const minifiable = (ext === '.js' || ext === '.mjs' || ext === '.css') && !file.endsWith('.min.js') && !file.endsWith('.min.css');
    if (minifiable) {
      const code = await readFile(file, 'utf8');
      const { code: min } = await transform(code, {
        loader: ext === '.css' ? 'css' : 'js',
        minify: true,
        charset: 'utf8',
      });
      await writeFile(dest, min);
      saved += code.length - min.length;
      total += min.length;
    } else {
      await cp(file, dest);
      total += (await stat(file)).size;
    }
  }
  return { total, saved };
}

async function main() {
  const dirs = (await readdir(SRC, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

  const courses = [];
  const seen = new Set();
  for (const id of dirs) {
    let meta;
    try {
      meta = JSON.parse(await readFile(path.join(SRC, id, 'course.json'), 'utf8'));
    } catch {
      console.log(`\x1b[33m∅ src/${id}: 无 course.json，跳过\x1b[0m`);
      continue;
    }
    const errs = validate(id, meta);
    if (seen.has(meta.id)) errs.push(`id "${meta.id}" 重复`);
    if (errs.length) { errs.forEach((e) => fail(`src/${id}: ${e}`)); continue; }
    seen.add(meta.id);
    courses.push(meta);
  }
  if (process.exitCode) throw new Error('course.json 校验未通过');
  if (courses.filter((c) => c.pinned).length > 1) throw new Error('pinned 课件只能有一个');

  courses.sort((a, b) =>
    (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
    (a.order ?? 999) - (b.order ?? 999) ||
    a.id.localeCompare(b.id));

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  for (const c of courses) {
    const { total, saved } = await buildCourse(c.id);
    ok(`courseware/${c.id}  ${(total / 1024).toFixed(1)} KB（压缩节省 ${(saved / 1024).toFixed(1)} KB）`);
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    courses: courses.map((c) => ({ ...c, path: `courseware/${c.id}/index.html` })),
  };
  await writeFile(path.join(OUT, 'index.json'), JSON.stringify(manifest, null, 2) + '\n');
  ok(`courseware/index.json  共 ${courses.length} 个课件`);
}

main().catch((e) => { fail(e.message); process.exit(1); });

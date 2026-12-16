import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

// Why this test exists: Windows ignores capital letters in file names, but Vercel (Linux) does not,
// and Git only deploys files that were committed. Either problem makes "works on my PC" fail
// on Vercel with "Could not resolve ...". This test finds both BEFORE you push.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(root, 'src')

function walk(dir) {
  return readdirSync(dir).flatMap(name => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return walk(full)
    return /\.(js|jsx)$/.test(name) ? [full] : []
  })
}

// Exact-case existence check (a plain existsSync would say yes to the wrong capitals on Windows).
function existsExact(path) {
  const parent = dirname(path)
  if (!existsSync(parent)) return false
  const name = path.split(sep).pop()
  return readdirSync(parent).includes(name)
}

function resolveImport(fromFile, specifier) {
  const base = resolve(dirname(fromFile), specifier)
  const candidates = [base, `${base}.js`, `${base}.jsx`, `${base}.css`, join(base, 'index.js'), join(base, 'index.jsx')]
  return { candidates, found: candidates.find(existsExact) }
}

function trackedFiles() {
  try {
    const output = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '--', 'src'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    return new Set(output.split('\n').filter(Boolean).map(line => join(root, line)))
  } catch {
    return null // git not available: skip only the "is it committed" check
  }
}

const importPattern = /(?:from\s+|import\s*\(\s*|import\s+)['"](\.{1,2}\/[^'"]+)['"]/g

test('every relative import points to a file with exactly the same capital letters', () => {
  const problems = []

  for (const file of walk(srcDir)) {
    const code = readFileSync(file, 'utf8')
    for (const match of code.matchAll(importPattern)) {
      const { candidates, found } = resolveImport(file, match[1])
      if (!found) {
        const lowerHit = candidates.find(existsSync)
        problems.push(`${relative(root, file)} imports "${match[1]}" but no file matches exactly${lowerHit ? ` (found "${relative(root, lowerHit)}" with different capitals)` : ' (file is missing)'}`)
      }
    }
  }

  assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`)
})

test('every imported file is known to Git (so Vercel will receive it)', t => {
  const tracked = trackedFiles()
  if (!tracked) {
    t.skip('git is not available here')
    return
  }

  const missing = []
  for (const file of walk(srcDir)) {
    const code = readFileSync(file, 'utf8')
    for (const match of code.matchAll(importPattern)) {
      const { found } = resolveImport(file, match[1])
      if (found && !tracked.has(found)) missing.push(`${relative(root, found)} (imported by ${relative(root, file)}) is not in Git. Run: git add ${relative(root, found).split(sep).join('/')}`)
    }
  }

  assert.deepEqual([...new Set(missing)], [], `\n${[...new Set(missing)].join('\n')}\n`)
})
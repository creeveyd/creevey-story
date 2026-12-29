import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { chapters, highlights, locations, mysteries } from '../src/data/editorial.js'
import { createAppServer } from '../server.mjs'
import { readApprovedUpdates } from './sync-memory.mjs'

const load = async name => JSON.parse(await readFile(new URL('../src/data/' + name + '.json', import.meta.url)))
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'creevey-check-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test('the archive’s 12 scans and eight new census entries are complete and deduplicated', async () => {
  const records = await load('records')
  const ids = new Set(records.map(r => r.id))
  assert.equal(ids.size, 71)
  assert.equal(records.length, 71)
  assert.equal(records.filter(r => /^N0[1-8]$/.test(r.id)).length, 8)
  assert.equal(records.filter(r => r.source.includes('cide-6837607')).length, 1)
  assert.ok(records.find(r => r.id === 'D19').image)
  for (const id of ['D06', 'D17', 'D18', 'D30']) assert.equal(records.find(r => r.id === id).status, 'Strong Lead')
  assert.equal(records.filter(r => r.image).length, 12)
  for (const r of records.filter(r => r.image)) {
    const bytes = await readFile(new URL('../public/' + r.image, import.meta.url))
    assert.equal(bytes.readUInt32BE(16), 1400)
    assert.equal(new URL(r.source).hostname, 'www.irishgenealogy.ie')
    assert.doesNotMatch(r.image, /6837607-a/)
  }
  for (const page of [...chapters, ...mysteries]) for (const id of page.records) assert.ok(ids.has(id), id)
  for (const { record } of locations) if (record) assert.ok(ids.has(record), record)
  for (const chapter of chapters) assert.ok(chapter.evidence.length)
  const targets = new Set([...chapters.map(chapter => 'chapter-' + chapter.id), ...mysteries.map((_, i) => 'mystery-' + (i + 1))])
  for (const item of highlights) assert.ok(targets.has(item.target))
  const deathCase = mysteries.findIndex(mystery => mystery.records.includes('D12'))
  assert.ok(deathCase >= 0)
  assert.doesNotMatch(mysteries[deathCase].title, /father/)
  assert.ok(highlights.some(item => item.target === 'mystery-' + (deathCase + 1)))
})

test('Lawlor and Hunt records distinguish verified sources from leads without publishing relatives from the notice', async () => {
  const records = new Map((await load('records')).map(r => [r.id, r]))
  const profiles = new Map((await load('people')).map(p => [p.id, p]))
  for (const id of ['N09', 'N10', 'N11']) assert.equal(records.get(id).status, 'Confirmed')
  for (const id of ['N13', 'N14']) assert.equal(records.get(id).status, 'Strong Lead')
  for (const id of ['N15', 'N16', 'N17']) {
    assert.equal(records.get(id).status, 'Unlinked')
    assert.equal(records.get(id).kind, 'Directory')
  }
  assert.match(profiles.get('P05').aliases, /Sonny/)
  assert.ok(profiles.get('P06').documents.includes('N09'))
  assert.doesNotMatch(records.get('N09').summary, /mother|children|sisters|hospital/i)
  assert.equal(profiles.get('P11').status, 'Unknown')
  assert.equal(profiles.get('P12').name, 'Maisie O’Driscoll')
  assert.equal(profiles.get('P12').status, 'Family Account')
  assert.ok(profiles.get('P05').parents.includes('P12'))
  assert.deepEqual(profiles.get('P12').documents, [])
  const parents = mysteries.find(mystery => mystery.records.includes('N15'))
  assert.match(parents.next, /1915–1936.*O’Driscoll/)
  assert.match(parents.next, /GRO Research Room.*1936.*1960/)
})

test('profile relationships resolve without cycles and do not infer James’s parents', async () => {
  const people = await load('people')
  const profiles = new Map(people.map(p => [p.id, p]))
  const records = new Set((await load('records')).map(r => r.id))
  function walk(id, seen = []) {
    assert.ok(!seen.includes(id) && profiles.has(id), id)
    for (const parent of profiles.get(id).parents) walk(parent, [...seen, id])
  }
  assert.ok(people.length >= 55)
  for (const p of people) {
    walk(p.id)
    for (const id of p.siblings) assert.ok(profiles.has(id) && id !== p.id, id)
    for (const id of p.associatedPeople ?? []) assert.ok(profiles.has(id) && !p.parents.includes(id), id)
    for (const id of p.provisionalParents) assert.ok(p.parents.includes(id), id)
    for (const id of p.documents) assert.ok(records.has(id), id)
  }
  assert.deepEqual(profiles.get('P37').parents, [])
  assert.deepEqual(profiles.get('P58').provisionalParents, ['P37'])
  assert.equal(profiles.get('P31').status, 'Strong Lead')
  assert.deepEqual(profiles.get('P09').associatedPeople, ['P56'])
  assert.equal(people.filter(p => p.parents.includes('P37')).length, 12)
  assert.equal(people.filter(p => p.parents.includes('P37') && p.parents.includes('P45')).length, 10)
  for (const id of ['P00', 'P01', 'P02', 'P32']) assert.equal(profiles.get(id).dates, 'Private')
})

test('the CF01 Hunt candidate is confined to the archive and an open mystery', async () => {
  const records = new Map((await load('records')).map(r => [r.id, r]))
  const people = await load('people')
  const ids = Array.from({ length: 7 }, (_, i) => 'N' + (18 + i))
  for (const id of ids) assert.equal(records.get(id).status, 'Unlinked')
  const mystery = mysteries.find(m => m.records.includes('N23'))
  assert.deepEqual(mystery.records, ids)
  assert.match(mystery.text, /unproved candidate \(CF01\)/i)
  assert.match(mystery.next, /Ask the family this Christmas/)
  assert.ok(people.every(p => p.id !== 'CF01' && p.documents.every(id => !ids.includes(id))))
  assert.ok(chapters.every(c => c.records.every(id => !ids.includes(id))))
  assert.ok(!records.has('D03'))
  assert.equal(records.get('N21').additionalSources.length, 1)
  assert.equal(records.get('N22').additionalSources.length, 4)
  assert.match(records.get('N23').summary, /formerly of Liberty House/)
  assert.doesNotMatch(records.get('N23').summary, /hospital|children|grandchildren|funeral/i)
})

test('sync reads approved Markdown, JSON and CSV recursively, not unreviewed research', async t => {
  const dir = await fixture(t)
  await mkdir(join(dir, 'batch'))
  await Promise.all([
    writeFile(join(dir, 'batch', 'note.md'), '---\npublish: true\n---\n# New evidence\nA baptism.'),
    writeFile(join(dir, 'table.csv'), '# publish: true\nid,note\nA02,lead'),
    writeFile(join(dir, 'note.json'), JSON.stringify({ publish: true, title: 'Census', content: 'Transcription' })),
    writeFile(join(dir, 'private.md'), '# Do not publish'),
    writeFile(join(dir, 'unlisted.json'), JSON.stringify({ content: 'Do not publish' })),
  ])
  const updates = await readApprovedUpdates(dir)
  assert.deepEqual(updates.map(u => u.title).sort(), ['Census', 'New evidence', 'table'])
  assert.ok(updates.every(u => !isNaN(Date.parse(u.timestamp)) && u.filename && u.content))
  assert.equal(updates.find(u => u.title === 'New evidence').filename, 'batch/note.md')
})

test('sync handles empty or missing directories and invalid files', async t => {
  const dir = await fixture(t)
  assert.deepEqual(await readApprovedUpdates(dir), [])
  assert.deepEqual(await readApprovedUpdates(join(dir, 'missing')), [])
  await writeFile(join(dir, 'broken.json'), '{invalid')
  const warnings = []
  assert.deepEqual(await readApprovedUpdates(dir, msg => warnings.push(msg)), [])
  assert.deepEqual(warnings, ['Skipped unreadable or invalid research note: broken.json'])
})

test('production serves the app, SPA fallback, HEAD and meaningful error statuses', async t => {
  const dir = await fixture(t)
  await Promise.all([
    writeFile(join(dir, 'index.html'), '<title>Creevey Story</title>'),
    writeFile(join(dir, 'icon.svg'), '<svg/>'),
    writeFile(join(dir, 'chapter.jpg'), 'photo'),
  ])
  const server = createAppServer(dir)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const base = 'http://127.0.0.1:' + server.address().port
  const home = await fetch(base)
  assert.equal(await home.text(), '<title>Creevey Story</title>')
  assert.equal(home.headers.get('x-robots-tag'), 'noindex, nofollow')
  const fallback = await fetch(base + '/story', { headers: { Accept: 'text/html' } })
  assert.equal(await fallback.text(), '<title>Creevey Story</title>')
  const head = await fetch(base + '/icon.svg', { method: 'HEAD' })
  assert.equal(head.headers.get('content-type'), 'image/svg+xml')
  assert.equal(await head.text(), '')
  assert.equal((await fetch(base + '/chapter.jpg', { method: 'HEAD' })).headers.get('content-type'), 'image/jpeg')
  assert.equal((await fetch(base + '/missing.png')).status, 404)
  assert.equal((await fetch(base + '/%ZZ')).status, 400)
  assert.equal((await fetch(base, { method: 'POST' })).status, 405)
})

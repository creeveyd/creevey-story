import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Compass, FileText, GitFork, Menu, Search, X, ZoomIn, ZoomOut } from 'lucide-react'
import { MigrationMap } from './Map'
import { chapters, mysteries } from './data/editorial'
import people from './data/people.json'
import records from './data/records.json'
import './style.css'

const updates = Object.values(import.meta.glob('./data/memoryUpdates.json', { eager: true, import: 'default' }))[0] ?? []

const byPerson = Object.fromEntries(people.map(person => [person.id, person]))
const byRecord = Object.fromEntries(records.map(record => [record.id, record]))
const nav = [['story', 'The story'], ['tree', 'Family tree'], ['map', 'Migration map'], ['archive', 'Original records'], ['research', 'Open mysteries']]
const crest = <img width="40" height="40" src="/icon.svg" alt="" />
const contact = 'https://app.devin.ai/sessions/4d63d18ac2c247fda6a3d1c0fbc47de4'
const branches = ['All', 'Creevey', 'Byrne–Fleming', 'Lawlor', 'Hunt']
const branchRoots = { All: 'P00', Creevey: 'P03', 'Byrne–Fleming': 'P04', Lawlor: 'P05', Hunt: 'P06' }
const branchNames = { 'Byrne–Fleming': ['Byrne', 'Fleming'] }
const archiveFilters = [
  ['Original scans', r => r.image],
  ['All records', () => true],
  ['Church records', r => r.source.includes('registers.nli.ie')],
  ['Civil records', r => r.source.includes('irishgenealogy.ie')],
  ['Census & land', r => ['Census', 'Land valuation'].includes(r.kind)],
]

function Evidence({ status }) {
  return <span className={'evidence evidence-' + status.toLowerCase().replaceAll(' ', '-').replace('+', 'and')}>{status}</span>
}

function Heading({ number, icon: Icon, title, children }) {
  return <header className="section-heading">
    <div className="eyebrow"><Icon size={15} /> {number}</div>
    <h2>{title}</h2><p>{children}</p>
  </header>
}

function RecordLinks({ ids, openRecord }) {
  return ids.length > 0 && <ul className="record-links" aria-label="Related records">{ids.map(id => (
    <li key={id}><button onClick={() => openRecord(id)}><FileText size={13} /> <b>{id}</b> {byRecord[id].title}</button></li>
  ))}</ul>
}

function Hero() {
  return <div className="hero-wrap">
    <div className="container hero">
      <div className="hero-copy">
        <div className="eyebrow hero-kicker"><span /> An Irish family archive</div>
        <h1>The Creevey<br /><em>Story</em></h1>
        <p className="hero-deck">From the Boglands of Co. Kildare to the Heart of Dublin, <span>1788–2026</span>.</p>
        <p className="hero-intro">Follow six generations through parish books, Dublin census returns and the memories that bring them to life.</p>
        <div className="hero-actions">
          <a className="button primary" href="#story">Read the Story <ArrowDown size={16} /></a>
          <a className="button" href="#tree">Explore the Tree <ArrowRight size={16} /></a>
          <a className="hero-records" href="#archive"><FileText size={15} /> View Original Records</a>
        </div>
      </div>
      <figure className="hero-art">
        <img src="/journey.svg" alt="Illustrated journey from Gilltown and Coolearagh in Kildare to Marrowbone Lane in Dublin" width="626" height="570" />
        <figcaption className="art-caption"><span>Plate 01</span> The road from Kildare to Dublin <Compass size={15} /></figcaption>
      </figure>
    </div>
    <dl className="container metrics">
      {[[6, 'Generations traced'], ['55+', 'Family profiles'], [records.length, 'Primary records'], [238, 'Years of history']].map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </div>
}

function Story({ openRecord }) {
  return <section id="story" className="section container story-section">
    <Heading number="01 / The narrative" icon={BookOpen} title="From the first line in the register">Five chapters follow the family from rural Kildare to Dublin, and from documents to living memory.</Heading>
    <nav className="chapter-nav" aria-label="Chapters">
      {chapters.map(({ id, title }) => <a href={'#chapter-' + id} key={id}><b>{id}</b>{title}</a>)}
    </nav>
    <div className="chapters">
      {chapters.map(ch => <article id={'chapter-' + ch.id} className="chapter" key={ch.id}>
        <div className="chapter-index"><span>{ch.id}</span><span className="eyebrow">{ch.date}</span></div>
        <div className="chapter-copy">
          <p className="eyebrow">{ch.place}</p>
          <h3>{ch.title}</h3><p className="chapter-subtitle">{ch.subtitle}</p>
          {ch.text.map(p => <p key={p}>{p}</p>)}
          {ch.note && <aside>{ch.note}</aside>}
          <RecordLinks ids={ch.records} openRecord={openRecord} />
        </div>
        {ch.image && <figure className="chapter-figure">
          <button onClick={() => openRecord(ch.image)} aria-label={'View scan: ' + byRecord[ch.image].title}><img src={'/' + byRecord[ch.image].image} alt="Handwritten civil marriage register, 1873" loading="lazy" /><ZoomIn size={18} /></button>
          <figcaption>Fig. 02 · Clane civil marriage register · 1873</figcaption>
        </figure>}
      </article>)}
    </div>
  </section>
}

function generations(rootId) {
  let groups = [{ for: null, people: [byPerson[rootId]] }]
  const rows = []
  while (groups.length) {
    rows.push(groups)
    groups = groups.flatMap(group => group.people.filter(p => p.parents.length).map(p => ({
      for: p, people: p.parents.map(id => byPerson[id]),
    })))
  }
  return rows
}

function PersonCard({ person, openPerson, provisional = false }) {
  return <button className="person-card" onClick={() => openPerson(person.id)}>
    <span className="person-branch">{person.branch === 'Both' ? 'Starting person' : person.branch}</span>
    <strong>{person.name}</strong>
    <span className="person-dates">{person.dates}</span>
    {provisional && <span className="person-dates">Provisional parent link</span>}
    <Evidence status={person.status} />
  </button>
}

function Tree({ openPerson }) {
  const [branch, setBranch] = useState('All')
  const [query, setQuery] = useState('')
  const rows = generations(branchRoots[branch])
  const matches = people.filter(p => (branch === 'All' || (branchNames[branch] || [branch]).includes(p.branch))
    && [p.name, p.aliases, p.relation].some(field => field.toLowerCase().includes(query.trim().toLowerCase())))
  return <section id="tree" className="section tinted"><div className="container">
    <Heading number="02 / The family tree" icon={GitFork} title="See how we’re connected">Start with a branch, then select a person to see their story, relatives and the documents behind their place in the tree.</Heading>
    <div className="filters" aria-label="Family branches">{branches.map(b => <button key={b} aria-pressed={branch === b} onClick={() => setBranch(b)}>{b}</button>)}</div>
    <div className="pedigree" tabIndex="0" role="region" aria-label="Pedigree, scroll horizontally for earlier generations">
      {rows.map((groups, row) => <div className="pedigree-generation" key={row}>
        <span className="eyebrow">{row === 0 ? 'Starting profile' : `Generation ${row + 1}`}</span>
        {groups.map(group => <div className="pedigree-group" key={group.for?.id || 'root'}>
          {group.for && <span className="pedigree-parent-label">Parents of {group.for.name}</span>}
          {group.people.map(p => <PersonCard key={p.id} person={p} openPerson={openPerson} provisional={group.for?.provisionalParents.includes(p.id)} />)}
        </div>)}
      </div>)}
    </div>
    <p className="map-note">A strong lead is not a proven relationship. James Creevy’s parents are unknown.</p>
    <details className="directory" open={query.length > 0 || undefined}>
      <summary>Browse all profiles in this branch</summary>
      <label className="search"><Search size={17} /><input aria-label="Search people or nicknames" type="search" placeholder="Search people or nicknames" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <p className="result-count" role="status">{matches.length} {matches.length === 1 ? 'profile' : 'profiles'}</p>
      <div className="result-grid">{matches.map(p => <PersonCard key={p.id} person={p} openPerson={openPerson} />)}</div>
    </details>
  </div></section>
}

function Archive({ openRecord }) {
  const [filter, setFilter] = useState(0)
  const [query, setQuery] = useState('')
  const displayed = records.filter(r => archiveFilters[filter][1](r)
    && [r.id, r.title, r.date, r.summary].some(s => s.toLowerCase().includes(query.trim().toLowerCase())))
  return <section id="archive" className="section tinted"><div className="container">
    <Heading number="04 / The original records" icon={FileText} title="Look over the clerk’s shoulder">Explore the handwritten scans and follow the catalogue out to the archives. Each entry separates what the document says from what it might mean for the family.</Heading>
    <div className="archive-controls">
      <div className="filters" aria-label="Record types">{archiveFilters.map(([name], i) => <button key={name} aria-pressed={filter === i} onClick={() => setFilter(i)}>{name}</button>)}</div>
      <label className="search"><Search size={17} /><input aria-label="Search the archive" type="search" placeholder="Search the archive" value={query} onChange={e => setQuery(e.target.value)} /></label>
    </div>
    <p className="result-count" role="status">{displayed.length} {displayed.length === 1 ? 'record' : 'records'} · {archiveFilters[filter][0]}</p>
    <div className="record-grid">{displayed.map(record => <article className="record-card" key={record.id}>
      {record.image && <button className="scan-preview" onClick={() => openRecord(record.id)} aria-label={'Zoom scan: ' + record.title}>
        <img src={'/' + record.image} alt="" loading="lazy" /><ZoomIn size={17} />
      </button>}
      <div className="record-body">
        <div className="record-meta"><span>{record.id} / {record.kind}</span><Evidence status={record.status} /></div>
        <h3>{record.title}</h3><p className="mono">{record.date}</p><p>{record.summary}</p>
        <button className="text-button" onClick={() => openRecord(record.id)}>Open record <ArrowRight size={15} /></button>
      </div>
    </article>)}</div>
  </div></section>
}

function Research({ openRecord }) {
  return <section id="research" className="section container">
    <Heading number="05 / Work in progress" icon={Search} title="What we still don’t know">These are open cases, not missing pieces filled in by guesswork. One family memory or another original record could change the picture.</Heading>
    <div className="mysteries">
      {mysteries.map((m, i) => <details key={m.title} open={i === 0 || undefined}>
        <summary><span className="mono">0{i + 1}</span>{m.title}</summary>
        <p>{m.text}</p><p><strong>Next step:</strong> {m.next}</p>
        <RecordLinks ids={m.records} openRecord={openRecord} />
      </details>)}
    </div>
    <div className="research-feed">
      <div><span className="eyebrow">Research notebook</span><h3>Latest research updates</h3></div>
      {updates.length ? <div className="update-list">{updates.map(item => <details key={item.filename}>
        <summary>{item.title}</summary><p className="mono"><time dateTime={item.timestamp}>{item.timestamp.slice(0, 10)}</time> · {item.filename}</p><div className="update-content">{item.content}</div>
      </details>)}</div> : <p>No new notes have been published since the archive’s 24 December 2026 research snapshot.</p>}
    </div>
  </section>
}

function Dialog({ selection, close, openPerson, openRecord }) {
  const modal = useRef(null)
  const top = useRef(null)
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    const el = modal.current
    if (!el.open) el.showModal()
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = old; if (el.open) el.close() }
  }, [])
  useEffect(() => { setZoom(1); top.current?.focus(); modal.current.scrollTop = 0 }, [selection])
  const { type, id } = selection
  const p = type === 'person' ? byPerson[id] : null
  const r = type === 'record' ? byRecord[id] : null
  const relations = (label, ids) => <div><h3>{label}</h3>{ids.length
    ? <ul className="record-links">{ids.map(key => <li key={key}><button onClick={() => openPerson(key)}>{byPerson[key].name}{label === 'Parents' && p.provisionalParents.includes(key) && ' (provisional)'}<ArrowRight size={13} /></button></li>)}</ul>
    : <p>{label === 'Parents' ? 'No parents identified in this edition.' : 'No siblings listed in this edition.'}</p>}</div>
  return <dialog ref={modal} className={'detail-dialog ' + (p ? 'person-dialog' : '')} aria-labelledby="detail-title"
    onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="dialog-content">
      <button className="dialog-close" onClick={close} aria-label="Close details"><X size={22} /></button>
      <div className="eyebrow">{id} / {p ? 'Family profile' : r.kind}</div>
      <h2 id="detail-title" tabIndex={-1} ref={top}>{p ? p.name : r.title}</h2>
      <div className="detail-meta"><Evidence status={p?.status ?? r.status} /><span>{p ? p.dates + ' · ' + p.relation : r.date}</span></div>
      {p && <>
        {p.aliases && <p className="map-note">Also known as: {p.aliases}</p>}
        <p>{p.bio}</p>
        {p.status === 'Strong Lead' && <p className="map-note">Parent and sibling links for this profile are provisional.</p>}
        {relations('Parents', p.parents)}{relations('Siblings', p.siblings)}
        {p.documents.length > 0 && <div><h3>Linked records</h3><RecordLinks ids={p.documents} openRecord={openRecord} /></div>}
      </>}
      {r && <>
        <p>{r.summary}</p>
        <a className="text-button" href={r.source} target="_blank" rel="noreferrer">{r.id === 'D36' ? 'Search IrishGenealogy.ie for this entry' : r.source.includes('irishgenealogy.ie') ? 'Open on IrishGenealogy.ie' : 'Open archive source'} <ArrowUpRight size={16} /></a>
        {r.image && <div className="zoom">
          <div className="zoom-controls" aria-label="Scan zoom">
            <button type="button" onClick={() => setZoom(z => z - 0.5)} disabled={zoom <= 1} aria-label="Zoom out"><ZoomOut size={17} /></button>
            <output aria-live="polite">{zoom * 100}%</output>
            <button type="button" onClick={() => setZoom(z => z + 0.5)} disabled={zoom >= 3} aria-label="Zoom in"><ZoomIn size={17} /></button>
            <a href={'/' + r.image} target="_blank" rel="noreferrer">Full-size scan <ArrowUpRight size={14} /></a>
          </div>
          <div key={id} className="zoom-window" tabIndex="0" role="region" aria-label="Scrollable record scan"><img src={'/' + r.image} alt={'Original civil register for ' + r.title} style={{ width: (zoom * 100) + '%' }} /></div>
        </div>}
      </>}
    </div>
  </dialog>
}

function App() {
  const [selection, setSelection] = useState(null)
  const [menu, setMenu] = useState(false)
  const opener = useRef(null)
  function show(type, id) {
    if (!selection) opener.current = document.activeElement
    setSelection({ type, id })
  }
  function close() {
    setSelection(null)
    requestAnimationFrame(() => opener.current?.focus())
  }
  const openRecord = id => show('record', id)
  const openPerson = id => show('person', id)
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="site-header"><div className="container top-nav">
      <a className="brand" href="#top" onClick={() => setMenu(false)}>{crest}<span>The Creevey Story<small>Family archive</small></span></a>
      <button className="menu-toggle" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="site-nav">{menu ? <X size={21} /> : <Menu size={21} />}<span>Menu</span></button>
      <nav id="site-nav" className={menu ? 'menu-open' : ''} aria-label="Site navigation">{nav.map(([id, title]) => <a key={id} href={'#' + id} onClick={() => setMenu(false)}>{title}</a>)}</nav>
    </div></header>
    <main id="main">
      <div id="top"><Hero /></div>
      <Story openRecord={openRecord} />
      <Tree openPerson={openPerson} />
      <section id="map" className="section container">
        <Heading number="03 / The migration map" icon={Compass} title="From the boglands to Dublin">Walk the trail from the Kildare townlands to the Liberties, then north to Cabra, Glasnevin and Whitehall.</Heading>
        <MigrationMap openRecord={openRecord} />
      </section>
      <Archive openRecord={openRecord} />
      <Research openRecord={openRecord} />
    </main>
    <footer><div className="container footer-layout">
      <div className="brand">{crest}<span>The Creevey Story<small>Made for the family</small></span></div>
      <a href={contact} target="_blank" rel="noreferrer">Request changes or add family memories <ArrowUpRight size={14} /></a>
      <span className="mono">Kildare · Dublin · 1788–2026</span>
    </div></footer>
    {selection && <Dialog selection={selection} close={close} openPerson={openPerson} openRecord={openRecord} />}
  </>
}

createRoot(document.getElementById('root')).render(<App />)

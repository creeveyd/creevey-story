import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Compass, FileText, GitFork, Menu, Search, X, ZoomIn, ZoomOut } from 'lucide-react'
import { MigrationMap } from './Map'
import { chapters, highlights, mysteries } from './data/editorial'
import people from './data/people.json'
import records from './data/records.json'
import './style.css'

const updates = Object.values(import.meta.glob('./data/memoryUpdates.json', { eager: true, import: 'default' }))[0] ?? []

const byPerson = Object.fromEntries(people.map(person => [person.id, person]))
const byRecord = Object.fromEntries(records.map(record => [record.id, record]))
const nav = [['story', 'The story'], ['tree', 'Family tree'], ['map', 'Migration map'], ['archive', 'Original records'], ['research', 'Open mysteries']]
const assetUrl = path => import.meta.env.BASE_URL + path
const crest = <img width="40" height="40" src={assetUrl('icon.svg')} alt="" />
const photos = {
  I: ['bog-of-allen.jpg', 'Bog of Allen, looking towards Croghan Hill', 'Sarah · Public domain', 'Bog_of_Allen_-_Croghan_Hill.jpg'],
  III: ['thomas-street.jpg', 'Thomas Street in the Liberties today', 'Wikimedia Commons · CC0', 'Fades_and_Blades._130_Thomas_Street,_Dublin,_Ireland._The_oldest_house_in_Dublin.jpg'],
  IV: ['aer-lingus.jpg', 'Aer Lingus DC-3 at Manchester, 1949', 'RuthAS · CC BY 3.0', 'Aer_Lingus_DC-3_Manchester_1949.jpg'],
}
const censusHousehold = [
  ['Michael', '36 years'], ['Bridget', '34 years'], ['Teresa', '14 years'], ['Michael', '12 years'],
  ['Margaret', '11 years'], ['Robert', '9 years'], ['James', '6 years'], ['Patrick (“Paddy”)', '4 years'],
]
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
const featuredScans = ['A05', 'A07', 'A08', 'A02']
const scanOrder = new Map(featuredScans.map((id, index) => [id, index]))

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
        <p className="hero-deck">From the Boglands of Co. Kildare to the Heart of Dublin, <span>1832–2026</span>.</p>
        <p className="hero-intro">On the last line of a Dublin census page is a four-month-old baby. We knew him as Christy. Follow that one line back to a wedding in Clane.</p>
        <div className="hero-actions">
          <a className="button primary" href="#story">Read the Story <ArrowDown size={16} /></a>
          <a className="button" href="#tree">Explore the Tree <ArrowRight size={16} /></a>
          <a className="hero-records" href="#archive"><FileText size={15} /> View Original Records</a>
        </div>
      </div>
      <figure className="hero-art">
        <img src={assetUrl('journey.svg')} alt="Illustrated journey from Gilltown and Coolearagh in Kildare to Marrowbone Lane in Dublin" width="626" height="570" />
        <figcaption className="art-caption"><span>Plate 01</span> The road from Kildare to Dublin <Compass size={15} /></figcaption>
      </figure>
    </div>
    <dl className="container metrics">
      {[[6, 'Generations traced'], [people.length, 'Family profiles'], [records.length, 'Primary records'], [194, 'Years documented']].map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </div>
}

function Highlights() {
  return <aside className="container highlights" aria-labelledby="highlights-title">
    <div className="eyebrow">Four moments to share</div><h2 id="highlights-title">Start with a story that grabs you</h2>
    <div className="highlights-grid">{highlights.map(item => <a href={'#' + item.target} key={item.target} className="highlight" onClick={() => {
      const target = document.getElementById(item.target)
      if (target instanceof HTMLDetailsElement) target.open = true
    }}>
      <span className="eyebrow">{item.label}<ArrowUpRight size={16} /></span><h3>{item.title}</h3><p>{item.text}</p>
    </a>)}</div>
  </aside>
}

function ChapterPhoto({ photo }) {
  const [file, caption, credit, source] = photo
  return <figure className="chapter-figure photo">
    <img src={assetUrl('photos/' + file)} alt={caption} loading="lazy" />
    <figcaption>{caption} · <a href={'https://commons.wikimedia.org/wiki/File:' + source} target="_blank" rel="noreferrer">{credit}</a>
      {file === 'aer-lingus.jpg' && <> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">License</a></>}
    </figcaption>
  </figure>
}

function CensusCallout({ openRecord }) {
  return <aside className="census-card" aria-label="1926 Creevey household transcription">
    <div className="eyebrow">Census transcription · 1926</div><h3>Nine people on Marrowbone Lane</h3>
    <ol>{censusHousehold.map(([name, age], i) => <li key={i}><span>{name}</span><span>{age}</span></li>)}</ol>
    <div className="christy-line"><span className="eyebrow">Line 9</span><strong>Christopher “Christy”</strong><b>4 months old</b><span>Born 21 December 1925</span></div>
    <button className="text-button" onClick={() => openRecord('D00')}>Read the census source <ArrowRight size={15} /></button>
  </aside>
}

function Story({ openRecord, shareMemory }) {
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
          <details className="chapter-evidence">
            <summary>Sources &amp; evidence notes</summary>
            <ul>{ch.evidence.map(note => <li key={note}>{note}</li>)}</ul>
            <RecordLinks ids={ch.records} openRecord={openRecord} />
          </details>
        </div>
        <div className="chapter-media">
        {ch.id === 'III' && <CensusCallout openRecord={openRecord} />}
        {photos[ch.id] && <ChapterPhoto photo={photos[ch.id]} />}
        {ch.id === 'V' && <aside className="memory-card"><div className="eyebrow">From your family table</div><h3>Add a family photo or memory</h3>
          <p>Write a note to send Daniel. You can attach a photo in the app you use to send it.</p>
          <button className="button primary" onClick={shareMemory}>Share a memory with Daniel</button>
        </aside>}
        {ch.image && <figure className="chapter-figure">
          <button onClick={() => openRecord(ch.image)} aria-label={'View scan: ' + byRecord[ch.image].title}><img src={assetUrl(byRecord[ch.image].image)} alt="Handwritten civil marriage register, 1873" loading="lazy" /><ZoomIn size={18} /></button>
          <figcaption>Fig. 02 · Clane civil marriage register · 1873</figcaption>
        </figure>}
        </div>
      </article>)}
    </div>
    <aside className="story-end"><div className="eyebrow">End of the Story</div><h3>There’s more to explore</h3>
      <div className="hero-actions"><a className="button" href="#tree">Family tree</a><a className="button" href="#map">Migration map</a><a className="button" href="#archive">Original records</a></div>
    </aside>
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
  const term = query.trim()
  const rows = generations(branchRoots[branch])
  const matches = people.filter(p => (branch === 'All' || (branchNames[branch] || [branch]).includes(p.branch))
    && [p.name, p.aliases, p.relation].some(field => field.toLowerCase().includes(query.trim().toLowerCase())))
  return <section id="tree" className="section tinted"><div className="container">
    <Heading number="02 / The family tree" icon={GitFork} title="See how we’re connected">Start with a branch, then select a person to see their story, relatives and the documents behind their place in the tree.</Heading>
    <label className="search tree-search"><Search size={17} /><input aria-label="Search people or nicknames" type="search" placeholder="Search people or nicknames" value={query} onChange={e => setQuery(e.target.value)} /></label>
    <div className="filters" aria-label="Family branches">{branches.map(b => <button key={b} aria-pressed={branch === b} onClick={() => setBranch(b)}>{b}</button>)}</div>
    {term ? <><p className="result-count" role="status">{matches.length} {matches.length === 1 ? 'profile' : 'profiles'}</p>
      <div className="result-grid">{matches.map(p => <PersonCard key={p.id} person={p} openPerson={openPerson} />)}</div></> : <>
    <p className="swipe-cue">← Swipe sideways to explore generations →</p>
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
    <details className="directory">
      <summary>Browse all profiles in this branch</summary>
      <p className="result-count" role="status">{matches.length} {matches.length === 1 ? 'profile' : 'profiles'}</p>
      <div className="result-grid">{matches.map(p => <PersonCard key={p.id} person={p} openPerson={openPerson} />)}</div>
    </details></>}
  </div></section>
}

function Archive({ openRecord }) {
  const [filter, setFilter] = useState(0)
  const [query, setQuery] = useState('')
  const [showAllScans, setShowAllScans] = useState(false)
  const term = query.trim().toLowerCase()
  const originalScans = filter === 0
  const matches = records.filter(r => archiveFilters[filter][1](r)
    && [r.id, r.title, r.date, r.summary].some(s => s.toLowerCase().includes(term)))
  if (originalScans) matches.sort((a, b) => (scanOrder.get(a.id) ?? Infinity) - (scanOrder.get(b.id) ?? Infinity))
  const displayed = originalScans && !showAllScans && !term ? matches.slice(0, featuredScans.length) : matches
  return <section id="archive" className="section tinted"><div className="container">
    <Heading number="04 / The original records" icon={FileText} title="Look over the clerk’s shoulder">Explore the handwritten scans and follow the catalogue out to the archives. Each entry separates what the document says from what it might mean for the family.</Heading>
    <div className="archive-controls">
      <div className="filters" aria-label="Record types">{archiveFilters.map(([name], i) => <button key={name} aria-pressed={filter === i} onClick={() => setFilter(i)}>{name}</button>)}</div>
      <label className="search"><Search size={17} /><input aria-label="Search the archive" type="search" placeholder="Search the archive" value={query} onChange={e => setQuery(e.target.value)} /></label>
    </div>
    <p className="result-count" role="status">{displayed.length !== matches.length ? `${displayed.length} of ${matches.length} records` : `${matches.length} ${matches.length === 1 ? 'record' : 'records'}`} · {archiveFilters[filter][0]}</p>
    <div id="archive-results" className={'record-grid' + (originalScans ? ' scan-grid' : '')}>{displayed.map(record => <article className="record-card" key={record.id}>
      {record.image && <button className="scan-preview" onClick={() => openRecord(record.id)} aria-label={'Zoom scan: ' + record.title}>
        <img src={assetUrl(record.image)} alt="" loading="lazy" /><ZoomIn size={17} />
      </button>}
      <div className="record-body">
        <div className="record-meta"><span>{record.id} / {record.kind}</span><Evidence status={record.status} /></div>
        <h3>{record.title}</h3><p className="mono">{record.date}</p><p className="record-summary">{record.summary}</p>
        <button className="text-button" onClick={() => openRecord(record.id)}>Open record <ArrowRight size={15} /></button>
      </div>
    </article>)}</div>
    {originalScans && !term && matches.length > featuredScans.length && <button className="button archive-more" aria-controls="archive-results" aria-expanded={showAllScans} onClick={() => setShowAllScans(!showAllScans)}>
      {showAllScans ? 'Show featured original scans' : `Show all ${matches.length} original scans`}
    </button>}
  </div></section>
}

function Research({ openRecord }) {
  return <section id="research" className="section container">
    <Heading number="05 / Work in progress" icon={Search} title="What we still don’t know">These are open cases, not missing pieces filled in by guesswork. One family memory or another original record could change the picture.</Heading>
    <div className="mysteries">
      {mysteries.map((m, i) => <details id={'mystery-' + (i + 1)} key={m.title} open={i === 0 || undefined}>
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

function ScanViewer({ record }) {
  const [zoom, setZoom] = useState(1)
  const windowRef = useRef(null)
  const points = useRef(new Map())
  const changeZoom = value => setZoom(Math.min(3, Math.max(1, value)))
  useLayoutEffect(() => {
    const pane = windowRef.current
    if (zoom === 1) pane.scrollTo(0, 0)
    else pane.scrollTo((pane.scrollWidth - pane.clientWidth) / 2, (pane.scrollHeight - pane.clientHeight) / 2)
  }, [zoom])
  function move(event) {
    const prior = points.current.get(event.pointerId)
    if (!prior) return
    const next = [event.clientX, event.clientY]
    const other = [...points.current].find(([id]) => id !== event.pointerId)?.[1]
    points.current.set(event.pointerId, next)
    if (other) {
      const before = Math.hypot(prior[0] - other[0], prior[1] - other[1])
      const after = Math.hypot(next[0] - other[0], next[1] - other[1])
      if (before) setZoom(z => Math.min(3, Math.max(1, z * after / before)))
    } else if (zoom > 1) {
      windowRef.current.scrollBy(prior[0] - next[0], prior[1] - next[1])
    }
  }
  return <div className="zoom">
    <div className="zoom-controls" aria-label="Scan zoom">
      <button type="button" onClick={() => changeZoom(zoom - 0.5)} disabled={zoom <= 1} aria-label="Zoom out"><ZoomOut size={17} /></button>
      <output aria-live="polite">{Math.round(zoom * 100)}%</output>
      <button type="button" onClick={() => changeZoom(zoom + 0.5)} disabled={zoom >= 3} aria-label="Zoom in"><ZoomIn size={17} /></button>
      <button type="button" className="zoom-reset" onClick={() => changeZoom(1)}>Reset</button>
      <a href={assetUrl(record.image)} target="_blank" rel="noreferrer">Full-size scan <ArrowUpRight size={14} /></a>
    </div>
    <div ref={windowRef} className="zoom-window" tabIndex="0" role="region" aria-label="Scrollable record scan; pinch to zoom"
      onPointerDown={event => {
        points.current.set(event.pointerId, [event.clientX, event.clientY])
        event.currentTarget.setPointerCapture(event.pointerId)
      }} onPointerMove={move} onLostPointerCapture={event => points.current.delete(event.pointerId)}>
      <img src={assetUrl(record.image)} draggable={false} alt={'Original civil register for ' + record.title} style={{ width: (zoom * 100) + '%' }} />
    </div>
  </div>
}

function MemoryComposer() {
  const [note, setNote] = useState('')
  const [feedback, setFeedback] = useState('')
  const field = useRef(null)
  async function copy() {
    try { await navigator.clipboard.writeText(note.trim()); setFeedback('Copied. Paste it into a message to Daniel.') }
    catch { field.current.select(); setFeedback('Your note is selected. Use your device’s Copy command, then paste it into a message to Daniel.') }
  }
  async function share() {
    try { await navigator.share({ title: 'Creevey family memory', text: note.trim() }) }
    catch (error) { if (error.name !== 'AbortError') await copy() }
  }
  return <div className="memory-composer">
    <p>Your note stays on this device until you send it. Choose Daniel in your usual messaging app, and attach a photo there if you like.</p>
    <label htmlFor="memory-note">Your memory</label>
    <textarea id="memory-note" ref={field} rows="5" value={note} onChange={event => { setNote(event.target.value); setFeedback('') }} />
    <div className="hero-actions">
      {typeof navigator.share === 'function' && <button className="button primary" disabled={!note.trim()} onClick={share}>Open sharing options</button>}
      <button className="button" disabled={!note.trim()} onClick={copy}>Copy note to send Daniel</button>
    </div>
    <p role="status">{feedback}</p>
  </div>
}

function Dialog({ selection, previous, goBack, close, openPerson, openRecord }) {
  const modal = useRef(null)
  const top = useRef(null)
  useEffect(() => {
    const el = modal.current
    if (!el.open) el.showModal()
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = old; if (el.open) el.close() }
  }, [])
  useEffect(() => { top.current?.focus(); modal.current.scrollTop = 0 }, [selection])
  const { type, id } = selection
  const p = type === 'person' ? byPerson[id] : null
  const r = type === 'record' ? byRecord[id] : null
  const externalLabel = id === 'D36' ? 'Search IrishGenealogy' : r?.source.includes('dctrust.ie') ? 'Search Dublin Cemeteries Trust' : r?.source.includes('irishgenealogy.ie') ? 'Open on IrishGenealogy.ie' : 'Open archive source'
  const relations = (label, ids) => <div><h3>{label}</h3>{ids.length
    ? <ul className="record-links">{ids.map(key => <li key={key}><button onClick={() => openPerson(key)}>{byPerson[key].name}{label === 'Parents' && p.provisionalParents.includes(key) && ' (provisional)'}<ArrowRight size={13} /></button></li>)}</ul>
    : <p>{label === 'Parents' ? 'No parents identified in this edition.' : 'No siblings listed in this edition.'}</p>}</div>
  return <dialog ref={modal} className={'detail-dialog ' + (p ? 'person-dialog' : '')} aria-labelledby="detail-title"
    onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="dialog-content">
      <button className="dialog-close" onClick={close} aria-label="Close details"><X size={22} /></button>
      {previous && <button className="text-button profile-back" onClick={goBack}>← Back to {previous.type === 'person' ? byPerson[previous.id].name : byRecord[previous.id].title}</button>}
      <div className="eyebrow">{p ? id + ' / Family profile' : r ? id + ' / ' + r.kind : 'Family memories'}</div>
      <h2 id="detail-title" tabIndex={-1} ref={top}>{p?.name ?? r?.title ?? 'Share a memory with Daniel'}</h2>
      {(p || r) && <div className="detail-meta"><Evidence status={p?.status ?? r.status} /><span>{p ? p.dates + ' · ' + p.relation : r.date}</span></div>}
      {type === 'memory' && <MemoryComposer />}
      {p && <>
        {p.aliases && <p className="map-note">Also known as: {p.aliases}</p>}
        <p>{p.bio}</p>
        {p.status === 'Strong Lead' && <p className="map-note">Parent and sibling links for this profile are provisional.</p>}
        {relations('Parents', p.parents)}{relations('Siblings', p.siblings)}
        {p.associatedPeople?.length > 0 && relations('Possible connections', p.associatedPeople)}
        {p.documents.length > 0 && <div><h3>Linked records</h3><RecordLinks ids={p.documents} openRecord={openRecord} /></div>}
      </>}
      {r && <>
        <p>{r.summary}</p>
        {r.image && <ScanViewer key={id} record={r} />}
        <a className="text-button external-record" href={r.source} target="_blank" rel="noreferrer">{externalLabel} <ArrowUpRight size={16} /></a>
        {r.additionalSources?.map(({ label, url }) => <div key={url}>
          <a className="text-button external-record" href={url} target="_blank" rel="noreferrer">{label} <ArrowUpRight size={16} /></a>
        </div>)}
        <p className="map-note">Opens external archive</p>
      </>}
    </div>
  </dialog>
}

function App() {
  const [history, setHistory] = useState([])
  const selection = history.at(-1)
  const [menu, setMenu] = useState(false)
  const [tv, setTv] = useState(false)
  const opener = useRef(null)
  function show(type, id) {
    if (!selection) opener.current = document.activeElement
    if (selection?.type !== type || selection?.id !== id) setHistory(stack => [...stack, { type, id }])
  }
  function close() {
    setHistory([])
    requestAnimationFrame(() => opener.current?.focus())
  }
  const openRecord = id => show('record', id)
  const openPerson = id => show('person', id)
  const shareMemory = () => show('memory')
  return <div className={tv ? 'tv-mode' : undefined}>
    <a className="skip" href="#main">Skip to content</a>
    <header className="site-header"><div className="container top-nav">
      <a className="brand" href="#top" onClick={() => setMenu(false)}>{crest}<span>The Creevey Story<small>Family archive</small></span></a>
      <button className="menu-toggle" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="site-nav">{menu ? <X size={21} /> : <Menu size={21} />}<span>Menu</span></button>
      <nav id="site-nav" className={menu ? 'menu-open' : ''} aria-label="Site navigation">{nav.map(([id, title]) => <a key={id} href={'#' + id} onClick={() => setMenu(false)}>{title}</a>)}</nav>
      <button className="button tv-toggle" aria-pressed={tv} onClick={() => setTv(!tv)}>TV Mode</button>
    </div></header>
    <main id="main">
      <div id="top"><Hero /></div>
      <Highlights />
      <Story openRecord={openRecord} shareMemory={shareMemory} />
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
      <button className="text-button" onClick={shareMemory}>Share a memory with Daniel <ArrowRight size={14} /></button>
      <span className="mono">Kildare · Dublin · 1832–2026</span>
    </div></footer>
    {selection && <Dialog selection={selection} previous={history.at(-2)} goBack={() => setHistory(stack => stack.slice(0, -1))} close={close} openPerson={openPerson} openRecord={openRecord} />}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)

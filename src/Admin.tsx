import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { NavLink, Navigate, useNavigate } from 'react-router-dom'
import { CrossIcon } from './icons'
import { getContent, getStoredContent, isChurchContent, saveContent } from './contentStore'
import type { EventItem, Service, Sermon, Leader, Announcement } from './contentStore'

type AdminTab = 'events' | 'announcements' | 'services' | 'sermons' | 'leaders' | 'contact' | 'account'

export function AdminLogin() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ username: username.trim(), password }),
      })
      if (response.ok) {
        navigate('/admin', { replace: true })
      } else if (response.status === 401) {
        setError('Username or password is incorrect.')
      } else {
        setError('Admin sign-in is unavailable. Check the server configuration and try again.')
      }
    } catch {
      setError('Unable to reach the admin service. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login__card" onSubmit={submit}>
        <div className="admin-login__brand"><CrossIcon /> MBHC Admin</div>
        <h1>Admin sign in</h1>
        <p>Sign in to manage parish website content.</p>
        <label className="admin-field"><span>Username</span><input type="text" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
        <label className="admin-field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        {error && <div className="admin-error" role="alert">{error}</div>}
        <button className="admin-primary" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
        <NavLink className="admin-login__back" to="/">View public website</NavLink>
      </form>
    </div>
  )
}

export function AdminApp() {
  const [tab, setTab] = useState<AdminTab>('events')
  const [content, setContent] = useState(getContent)
  const navigate = useNavigate()
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)
  const [authError, setAuthError] = useState('')
  const [signOutError, setSignOutError] = useState('')
  const [contentLoading, setContentLoading] = useState(true)
  const [contentLoadError, setContentLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saveNotice, setSaveNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [needsImport, setNeedsImport] = useState(false)

  useEffect(() => {
    let active = true
    async function checkSession() {
      try {
        const response = await fetch('/api/admin/session', { credentials: 'same-origin' })
        if (!active) return
        if (response.status === 401) {
          setAuthenticated(false)
          return
        }
        if (!response.ok) {
          setAuthError('The admin service could not verify your session. Check the server configuration.')
          setAuthenticated(false)
          return
        }
        const session = await response.json()
        if (active) setAuthenticated(session.authenticated === true)
      } catch {
        if (active) {
          setAuthError('Unable to reach the admin service. Please try again.')
          setAuthenticated(false)
        }
      }
    }
    void checkSession()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (authenticated !== true) return
    let active = true
    async function loadContent() {
      try {
        const response = await fetch('/api/content', { cache: 'no-store', credentials: 'same-origin' })
        if (!response.ok) throw new Error('Shared content could not be loaded.')
        const result = await response.json() as { content?: unknown; initialized?: boolean }
        if (!isChurchContent(result.content) || typeof result.initialized !== 'boolean') {
          throw new Error('Shared content response is invalid.')
        }
        const savedBrowserContent = result.initialized ? null : getStoredContent()
        if (active) {
          setContent(savedBrowserContent ?? result.content)
          setNeedsImport(Boolean(savedBrowserContent))
          setContentLoading(false)
        }
      } catch {
        if (active) {
          setContentLoadError('Shared content could not be loaded. Check the DATABASE_URL environment variable and try again.')
          setContentLoading(false)
        }
      }
    }
    void loadContent()
    return () => { active = false }
  }, [authenticated])

  if (authError) {
    return <div className="admin-auth-status" role="alert"><h1>Unable to verify admin session</h1><p>{authError}</p><NavLink to="/admin/login">Return to admin sign in</NavLink></div>
  }
  if (authenticated === null) return <div className="admin-auth-status">Checking admin session…</div>
  if (!authenticated) return <Navigate to="/admin/login" replace />
  if (contentLoading) return <div className="admin-auth-status">Loading shared parish content…</div>
  if (contentLoadError) return <div className="admin-auth-status" role="alert"><h1>Shared content unavailable</h1><p>{contentLoadError}</p><NavLink to="/admin/login">Return to admin sign in</NavLink></div>

  async function updateContent(nextContent: typeof content): Promise<boolean> {
    setSaving(true)
    setSaveError('')
    setSaveNotice('')
    try {
      const response = await fetch('/api/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(nextContent),
      })
      if (response.status === 401) {
        setAuthenticated(false)
        return false
      }
      if (!response.ok) {
        setSaveError('Changes could not be saved to the shared site. Please try again.')
        return false
      }
      const result = await response.json() as { content?: unknown }
      if (!isChurchContent(result.content)) {
        setSaveError('The server returned invalid content. Your changes were not confirmed.')
        return false
      }
      setContent(result.content)
      saveContent(result.content)
      setNeedsImport(false)
      setSaveNotice('Changes saved to the shared site.')
      return true
    } catch {
      setSaveError('Unable to reach shared content storage. Your changes were not saved.')
      return false
    } finally {
      setSaving(false)
    }
  }

  const tabs: [AdminTab, string][] = [
    ['events', 'Events'],
    ['announcements', 'Announcements'],
    ['services', 'Services'],
    ['sermons', 'Sermons'],
    ['leaders', 'Leadership'],
    ['contact', 'Contact & About'],
    ['account', 'Admin Account'],
  ]

  async function logout() {
    setSignOutError('')
    try {
      const response = await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' })
      if (!response.ok) {
        setSignOutError('Sign out failed. Please try again.')
        return
      }
      setAuthenticated(false)
      navigate('/admin/login', { replace: true })
    } catch {
      setSignOutError('Unable to reach the admin service. Please try again.')
    }
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand"><CrossIcon /> MBHC</div>
        <nav aria-label="Admin sections">
          {tabs.map(([id, label]) => (
            <button key={id} className={tab === id ? 'admin-nav active' : 'admin-nav'} onClick={() => setTab(id)} type="button">{label}</button>
          ))}
        </nav>
        <button className="admin-nav admin-nav--logout" onClick={logout} type="button">Sign out</button>
      </aside>
      <main className="admin-main">
        <header className="admin-header">
          <div><span className="admin-eyebrow">Admin · secure session</span><h1>{tabs.find(([id]) => id === tab)?.[1]}</h1></div>
          <NavLink className="admin-view-site" to="/">View website</NavLink>
        </header>
        {signOutError && <div className="admin-error" role="alert">{signOutError}</div>}
        {saveError && <div className="admin-error" role="alert">{saveError}</div>}
        {saving && <p role="status">Saving changes…</p>}
        {saveNotice && <p role="status">{saveNotice}</p>}
        {needsImport && <div className="admin-panel" role="status"><h2>Existing browser edits found</h2><p className="admin-muted">These edits are only in this browser so far. Publish them once to copy them into the shared database for all visitors.</p><button className="admin-primary" type="button" disabled={saving} onClick={() => { void updateContent(content) }}>Publish existing browser edits</button></div>}
        {tab === 'events' && <EventsEditor content={content} updateContent={updateContent} />}
        {tab === 'announcements' && <AnnouncementsEditor content={content} updateContent={updateContent} />}
        {tab === 'services' && <ServicesEditor content={content} updateContent={updateContent} />}
        {tab === 'sermons' && <SermonsEditor content={content} updateContent={updateContent} />}
        {tab === 'leaders' && <LeadersEditor content={content} updateContent={updateContent} />}
        {tab === 'contact' && <ContactEditor content={content} updateContent={updateContent} />}
        {tab === 'account' && <AccountPanel />}
      </main>
    </div>
  )
}

type EditorProps = {
  content: ReturnType<typeof getContent>
  updateContent: (content: ReturnType<typeof getContent>) => Promise<boolean>
}

function EventsEditor({ content, updateContent }: EditorProps) {
  const empty: EventItem = { id: '', title: '', date: '', time: '', location: '', category: 'Parish', language: 'Malayalam', status: 'Upcoming' }
  const [draft, setDraft] = useState<EventItem>(empty)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = { ...draft, id: draft.id || crypto.randomUUID() }
    const events = draft.id ? content.events.map((item) => item.id === draft.id ? saved : item) : [...content.events, saved]
    if (await updateContent({ ...content, events })) setDraft(empty)
  }

  return (
    <div className="admin-grid">
      <form className="admin-panel" onSubmit={submit}>
        <h2>{draft.id ? 'Edit event' : 'Add event'}</h2>
        <AdminFields>
          <label className="admin-field"><span>Title</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required /></label>
          <label className="admin-field"><span>Date</span><input type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} required /></label>
          <label className="admin-field"><span>Time</span><input value={draft.time} onChange={(event) => setDraft({ ...draft, time: event.target.value })} required /></label>
          <label className="admin-field"><span>Location</span><input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} required /></label>
          <label className="admin-field"><span>Category</span><input value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} /></label>
          <label className="admin-field"><span>Language</span><select value={draft.language} onChange={(event) => setDraft({ ...draft, language: event.target.value })}><option>Malayalam</option><option>English</option></select></label>
          <label className="admin-field"><span>Status</span><select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as EventItem['status'] })}><option>Upcoming</option><option>Confirmed</option><option>Active</option></select></label>
        </AdminFields>
        <div className="admin-actions"><button className="admin-primary" type="submit">{draft.id ? 'Save changes' : 'Add event'}</button>{draft.id && <button className="admin-secondary" type="button" onClick={() => setDraft(empty)}>Cancel</button>}</div>
      </form>
      <AdminTable items={content.events} onEdit={setDraft} onDelete={(id) => { void updateContent({ ...content, events: content.events.filter((item) => item.id !== id) }) }} />
    </div>
  )
}

function AnnouncementsEditor({ content, updateContent }: EditorProps) {
  const empty: Announcement = { id: '', title: '', body: '', date: '', published: true }
  const [draft, setDraft] = useState<Announcement>(empty)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = { ...draft, id: draft.id || crypto.randomUUID() }
    const announcements = draft.id ? content.announcements.map((item) => item.id === draft.id ? saved : item) : [...content.announcements, saved]
    if (await updateContent({ ...content, announcements })) setDraft(empty)
  }
  return <div className="admin-grid"><form className="admin-panel" onSubmit={submit}><h2>{draft.id ? 'Edit announcement' : 'Add announcement'}</h2><AdminFields>
    <label className="admin-field"><span>Title</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required /></label>
    <label className="admin-field"><span>Date</span><input type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} required /></label>
    <label className="admin-field admin-field--wide"><span>Message</span><textarea value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} required /></label>
    <label className="admin-check"><input type="checkbox" checked={draft.published} onChange={(event) => setDraft({ ...draft, published: event.target.checked })} /> Published</label>
  </AdminFields><div className="admin-actions"><button className="admin-primary" type="submit">Save announcement</button>{draft.id && <button className="admin-secondary" type="button" onClick={() => setDraft(empty)}>Cancel</button>}</div></form>
  <AdminTable items={content.announcements} onEdit={setDraft} onDelete={(id) => { void updateContent({ ...content, announcements: content.announcements.filter((item) => item.id !== id) }) }} /></div>
}

function ServicesEditor({ content, updateContent }: EditorProps) {
  const empty: Service = { id: '', name: '', time: '', language: 'Malayalam', location: 'Main Church' }
  const [draft, setDraft] = useState<Service>(empty)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = { ...draft, id: draft.id || crypto.randomUUID() }
    const services = draft.id ? content.services.map((item) => item.id === draft.id ? saved : item) : [...content.services, saved]
    if (await updateContent({ ...content, services })) setDraft(empty)
  }
  return <div className="admin-grid"><form className="admin-panel" onSubmit={submit}><h2>{draft.id ? 'Edit service' : 'Add service'}</h2><AdminFields>
    <label className="admin-field"><span>Service</span><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
    <label className="admin-field"><span>Time</span><input value={draft.time} onChange={(event) => setDraft({ ...draft, time: event.target.value })} required /></label>
    <label className="admin-field"><span>Language</span><select value={draft.language} onChange={(event) => setDraft({ ...draft, language: event.target.value })}><option>Malayalam</option><option>English</option></select></label>
    <label className="admin-field"><span>Location</span><input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} required /></label>
  </AdminFields><div className="admin-actions"><button className="admin-primary" type="submit">Save service</button>{draft.id && <button className="admin-secondary" type="button" onClick={() => setDraft(empty)}>Cancel</button>}</div></form>
  <AdminTable items={content.services} onEdit={setDraft} onDelete={(id) => { void updateContent({ ...content, services: content.services.filter((item) => item.id !== id) }) }} /></div>
}

function SermonsEditor({ content, updateContent }: EditorProps) {
  const empty: Sermon = { id: '', title: '', speaker: '', date: '', language: 'Malayalam', url: '' }
  const [draft, setDraft] = useState<Sermon>(empty)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = { ...draft, id: draft.id || crypto.randomUUID() }
    const sermons = draft.id ? content.sermons.map((item) => item.id === draft.id ? saved : item) : [...content.sermons, saved]
    if (await updateContent({ ...content, sermons })) setDraft(empty)
  }
  return <div className="admin-grid"><form className="admin-panel" onSubmit={submit}><h2>{draft.id ? 'Edit sermon' : 'Add sermon'}</h2><AdminFields>
    <label className="admin-field"><span>Title</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required /></label>
    <label className="admin-field"><span>Speaker</span><input value={draft.speaker} onChange={(event) => setDraft({ ...draft, speaker: event.target.value })} required /></label>
    <label className="admin-field"><span>Date</span><input type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} required /></label>
    <label className="admin-field"><span>Language</span><select value={draft.language} onChange={(event) => setDraft({ ...draft, language: event.target.value })}><option>Malayalam</option><option>English</option></select></label>
    <label className="admin-field admin-field--wide"><span>Media URL</span><input type="url" value={draft.url} onChange={(event) => setDraft({ ...draft, url: event.target.value })} placeholder="https://" /></label>
  </AdminFields><div className="admin-actions"><button className="admin-primary" type="submit">Save sermon</button>{draft.id && <button className="admin-secondary" type="button" onClick={() => setDraft(empty)}>Cancel</button>}</div></form>
  <AdminTable items={content.sermons} onEdit={setDraft} onDelete={(id) => { void updateContent({ ...content, sermons: content.sermons.filter((item) => item.id !== id) }) }} /></div>
}

function LeadersEditor({ content, updateContent }: EditorProps) {
  const empty: Leader = { id: '', name: '', role: '' }
  const [draft, setDraft] = useState<Leader>(empty)
  async function submit(event: FormEvent) {
    event.preventDefault()
    const saved = { ...draft, id: draft.id || crypto.randomUUID() }
    const leaders = draft.id ? content.leaders.map((item) => item.id === draft.id ? saved : item) : [...content.leaders, saved]
    if (await updateContent({ ...content, leaders })) setDraft(empty)
  }
  return <div className="admin-grid"><form className="admin-panel" onSubmit={submit}><h2>{draft.id ? 'Edit leader' : 'Add leader'}</h2><AdminFields>
    <label className="admin-field"><span>Name</span><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
    <label className="admin-field"><span>Role</span><input value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })} required /></label>
  </AdminFields><div className="admin-actions"><button className="admin-primary" type="submit">Save leader</button>{draft.id && <button className="admin-secondary" type="button" onClick={() => setDraft(empty)}>Cancel</button>}</div></form>
  <AdminTable items={content.leaders} onEdit={setDraft} onDelete={(id) => { void updateContent({ ...content, leaders: content.leaders.filter((item) => item.id !== id) }) }} /></div>
}

function ContactEditor({ content, updateContent }: EditorProps) {
  const [contact, setContact] = useState(content.contact)
  const [about, setAbout] = useState(content.about)
  async function submit(event: FormEvent) {
    event.preventDefault()
    await updateContent({ ...content, contact, about })
  }
  return <form className="admin-panel" onSubmit={submit}><h2>Public contact and about details</h2><AdminFields>
    <label className="admin-field admin-field--wide"><span>Address</span><input value={contact.address} onChange={(event) => setContact({ ...contact, address: event.target.value })} /></label>
    <label className="admin-field"><span>Phone</span><input value={contact.phone} onChange={(event) => setContact({ ...contact, phone: event.target.value })} /></label>
    <label className="admin-field"><span>Email</span><input type="email" value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} /></label>
    <label className="admin-field admin-field--wide"><span>Office hours</span><input value={contact.officeHours} onChange={(event) => setContact({ ...contact, officeHours: event.target.value })} /></label>
    <label className="admin-field admin-field--wide"><span>Mission</span><textarea value={about.mission} onChange={(event) => setAbout({ mission: event.target.value })} /></label>
  </AdminFields><div className="admin-actions"><button className="admin-primary" type="submit">Save details</button></div></form>
}

function AccountPanel() {
  return <div className="admin-panel"><h2>Server-side authentication</h2><p className="admin-muted">The admin password is stored as a server environment variable and is never sent to the browser. Sessions use an HttpOnly cookie.</p><p className="admin-muted">Parish content is saved to the shared database and is visible to visitors on every device.</p></div>
}

function AdminFields({ children }: { children: ReactNode }) {
  return <div className="admin-fields">{children}</div>
}

function AdminTable<T extends { id: string; title?: string; name?: string }>({ items, onEdit, onDelete }: { items: T[], onEdit: (item: T) => void, onDelete: (id: string) => void }) {
  return <div className="admin-panel"><h2>Published items</h2><div className="admin-table">{items.map((item) => <div className="admin-table__row" key={item.id}><div><strong>{item.title || item.name}</strong></div><div className="admin-row-actions"><button type="button" onClick={() => onEdit(item)}>Edit</button><button className="danger" type="button" onClick={() => onDelete(item.id)}>Delete</button></div></div>)}</div></div>
}

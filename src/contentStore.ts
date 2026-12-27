import React from 'react'
import defaultContentJson from '../shared/defaultContent.json'

export type EventItem = {
  id: string
  title: string
  date: string
  time: string
  location: string
  category: string
  language: string
  status: 'Upcoming' | 'Confirmed' | 'Active'
}

export type Announcement = {
  id: string
  title: string
  body: string
  date: string
  published: boolean
}

export type Service = {
  id: string
  name: string
  time: string
  language: string
  location: string
}

export type Sermon = {
  id: string
  title: string
  speaker: string
  date: string
  language: string
  url: string
}

export type Leader = {
  id: string
  name: string
  role: string
}

export type ChurchContent = {
  events: EventItem[]
  announcements: Announcement[]
  services: Service[]
  sermons: Sermon[]
  leaders: Leader[]
  contact: {
    address: string
    phone: string
    email: string
    officeHours: string
  }
  about: {
    mission: string
  }
}

const STORAGE_KEY = 'mbhc-admin-content'

const defaultContent = defaultContentJson as ChurchContent

export function isChurchContent(value: unknown): value is ChurchContent {
  if (!value || typeof value !== 'object') return false
  const content = value as Record<string, unknown>
  const contact = content.contact as Record<string, unknown> | undefined
  const about = content.about as Record<string, unknown> | undefined
  return ['events', 'announcements', 'services', 'sermons', 'leaders'].every((key) => Array.isArray(content[key])) &&
    Boolean(contact) && ['address', 'phone', 'email', 'officeHours'].every((key) => typeof contact?.[key] === 'string') &&
    Boolean(about) && typeof about?.mission === 'string'
}

export function getStoredContent(): ChurchContent | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    const stored = JSON.parse(saved) as Partial<ChurchContent>
    const content = {
      ...defaultContent,
      ...stored,
      contact: { ...defaultContent.contact, ...stored.contact },
      about: { ...defaultContent.about, ...stored.about },
    }
    return isChurchContent(content) ? content : null
  } catch {
    return null
  }
}

export function getContent(): ChurchContent {
  return getStoredContent() ?? defaultContent
}

export function saveContent(content: ChurchContent) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(content))
  } catch (error) {
    console.warn('Shared content was saved remotely but could not be cached in this browser.', error)
  }
  window.dispatchEvent(new CustomEvent('church-content-updated'))
}

type ChurchContentContextValue = {
  content: ChurchContent
  error: string
}

const ChurchContentContext = React.createContext<ChurchContentContextValue>({
  content: defaultContent,
  error: '',
})

export function ChurchContentProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = React.useState(getContent)
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    let active = true
    let loading = false
    const refresh = async () => {
      if (loading) return
      loading = true
      try {
        const response = await fetch('/api/content', { cache: 'no-store' })
        if (!response.ok) throw new Error('Shared content request failed.')
        const result = await response.json() as { content?: unknown }
        if (!isChurchContent(result.content)) throw new Error('Shared content response is invalid.')
        if (active) {
          setContent(result.content)
          setError('')
        }
      } catch {
        if (active) setError('Shared church content is unavailable. Displayed information may be outdated.')
      } finally {
        loading = false
      }
    }
    const update = () => setContent(getContent())
    void refresh()
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, 30_000)
    window.addEventListener('focus', refresh)
    window.addEventListener('church-content-updated', update)
    window.addEventListener('storage', update)
    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('church-content-updated', update)
      window.removeEventListener('storage', update)
    }
  }, [])

  return React.createElement(ChurchContentContext.Provider, { value: { content, error } }, children)
}

export function useChurchContent() {
  return React.useContext(ChurchContentContext).content
}

export function useChurchContentError() {
  return React.useContext(ChurchContentContext).error
}

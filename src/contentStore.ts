import React from 'react'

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

const defaultContent: ChurchContent = {
  events: [
    { id: '1', title: 'Youth Fellowship', date: '2026-12-31', time: '5:00 PM', location: 'Community Hall', category: 'Youth', language: 'Malayalam', status: 'Upcoming' },
    { id: '2', title: 'Sunday School', date: '2027-01-03', time: '9:30 AM', location: 'Parish Hall', category: 'Formation', language: 'English', status: 'Active' },
    { id: '3', title: 'Parish Day Celebration', date: '2026-12-29', time: '10:30 AM', location: 'Church Grounds', category: 'Celebration', language: 'Malayalam', status: 'Confirmed' },
  ],
  announcements: [
    { id: '1', title: 'Welcome to our parish', body: 'Everyone is welcome to worship and fellowship with us.', date: '2026-12-20', published: true },
  ],
  services: [
    { id: '1', name: 'Saturday Evening Prayer', time: '6:00 PM', language: 'Malayalam', location: 'Main Church' },
    { id: '2', name: 'Sunday Holy Qurbana', time: '10:30 AM', language: 'Malayalam', location: 'Main Church' },
    { id: '3', name: 'Wednesday Evening Prayer', time: '6:30 PM', language: 'English', location: 'Chapel' },
  ],
  sermons: [
    { id: '1', title: 'Walking in Grace', speaker: 'Parish Vicar', date: '2026-12-20', language: 'English', url: '' },
    { id: '2', title: 'പ്രകാശത്തിൻ്റെയും പ്രത്യാശയുടെയും ദൂതൻ', speaker: 'Parish Vicar', date: '2026-12-13', language: 'Malayalam', url: '' },
    { id: '3', title: 'Advent Hope', speaker: 'Assistant Vicar', date: '2026-12-06', language: 'English', url: '' },
  ],
  leaders: [
    { id: '1', name: 'Rev. Fr. [Name]', role: 'Vicar' },
    { id: '2', name: '[Name]', role: 'Church Secretary' },
    { id: '3', name: '[Name]', role: 'Church Trustee' },
  ],
  contact: {
    address: 'Makkulam, Pathanapuram, Kerala, India',
    phone: 'To be confirmed',
    email: 'To be confirmed',
    officeHours: 'To be confirmed',
  },
  about: {
    mission: 'We nurture Christ-centred life through Orthodox liturgy, formation, pastoral care, and service across every generation.',
  },
}

export function getContent(): ChurchContent {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...defaultContent, ...JSON.parse(saved) } : defaultContent
  } catch {
    return defaultContent
  }
}

export function saveContent(content: ChurchContent) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(content))
  window.dispatchEvent(new CustomEvent('church-content-updated'))
}

export function useChurchContent() {
  const [content, setContent] = React.useState(getContent)

  React.useEffect(() => {
    const update = () => setContent(getContent())
    window.addEventListener('church-content-updated', update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener('church-content-updated', update)
      window.removeEventListener('storage', update)
    }
  }, [])

  return content
}

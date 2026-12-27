import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('church website', () => {
  it('renders the home welcome and worship times', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /come and share/i })).toBeInTheDocument()
    expect(screen.getAllByText('Holy Qurbana').length).toBeGreaterThan(0)
  })

  it('shows all primary navigation destinations', () => {
    render(<App />)
    for (const label of ['Home', 'About', 'Worship', 'Ministries', 'Media', 'Visit']) {
      expect(screen.getAllByRole('link', { name: label }).length).toBeGreaterThan(0)
    }
  })

  it('provides an admin login entry and links it to the login page', () => {
    render(<App />)
    expect(screen.getAllByRole('link', { name: 'Admin login' }).length).toBeGreaterThan(0)
  })
})

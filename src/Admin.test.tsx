import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminApp, AdminLogin } from './Admin'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('admin authentication', () => {
  it('shows the sign-in form without making an API request until submission', () => {
    render(<MemoryRouter><AdminLogin /></MemoryRouter>)
    expect(screen.getByLabelText('Username')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Username')).toHaveValue('admin')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('opens the dashboard after the server accepts the credentials and session', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({ ok: true, status: 200 } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ authenticated: true }) } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          initialized: true,
          content: {
            events: [], announcements: [], services: [], sermons: [], leaders: [],
            contact: { address: '', phone: '', email: '', officeHours: '' },
            about: { mission: '' },
          },
        }),
      } as Response)

    render(<MemoryRouter initialEntries={['/admin/login']}><Routes><Route path="/admin" element={<AdminApp />} /><Route path="/admin/login" element={<AdminLogin />} /></Routes></MemoryRouter>)

    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'configured-password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Events' })).toBeInTheDocument()
    expect(fetch).toHaveBeenNthCalledWith(1, '/api/admin/login', expect.objectContaining({ method: 'POST' }))
    expect(fetch).toHaveBeenNthCalledWith(2, '/api/admin/session', { credentials: 'same-origin' })
    expect(fetch).toHaveBeenNthCalledWith(3, '/api/content', { cache: 'no-store', credentials: 'same-origin' })
  })

  it('shows an error when the server rejects the credentials', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false, status: 401 } as Response)

    render(<MemoryRouter><AdminLogin /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'incorrect' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Username or password is incorrect.')
  })
})

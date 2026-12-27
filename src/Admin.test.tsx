import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminApp, AdminLogin } from './Admin'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('admin authentication', () => {
  it('provides an email and password sign-in form', () => {
    render(<MemoryRouter><AdminLogin /></MemoryRouter>)
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  })

  it('redirects to login when the API reports no valid admin session', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      status: 401,
      ok: false,
    }))

    render(<MemoryRouter initialEntries={['/admin']}><Routes><Route path="/admin" element={<AdminApp />} /><Route path="/admin/login" element={<AdminLogin />} /></Routes></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument()
  })

  it('allows an active admin session to open the dashboard', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ email: 'admin@example.org' }),
    }))

    render(<MemoryRouter initialEntries={['/admin']}><Routes><Route path="/admin" element={<AdminApp />} /><Route path="/admin/login" element={<AdminLogin />} /></Routes></MemoryRouter>)

    expect(await screen.findByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })
})

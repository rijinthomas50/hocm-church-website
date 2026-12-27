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
  it('provides the local demo sign-in form without an API request', () => {
    render(<MemoryRouter><AdminLogin /></MemoryRouter>)
    expect(screen.getByLabelText('Username')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Username')).toHaveValue('admin')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('opens the local demo dashboard with the fixed admin credentials', async () => {
    sessionStorage.clear()

    render(<MemoryRouter initialEntries={['/admin/login']}><Routes><Route path="/admin" element={<AdminApp />} /><Route path="/admin/login" element={<AdminLogin />} /></Routes></MemoryRouter>)

    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'admin@123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Events' })).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('rejects a wrong password in the local demo', () => {
    sessionStorage.clear()

    render(<MemoryRouter><AdminLogin /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Username or password is incorrect.')
    expect(fetch).not.toHaveBeenCalled()
  })
})

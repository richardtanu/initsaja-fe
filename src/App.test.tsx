import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from './App'
import { MOCK_PASSWORD } from './api/mockData'
import { AuthProvider } from './auth/AuthContext'

describe('app', () => {
  it('signs in and shows the dashboard', async () => {
    localStorage.clear()
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/']}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    )
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Password'), MOCK_PASSWORD)
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Today across the business', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(await screen.findByText(/Sales were 6% lower/)).toBeInTheDocument()
  })
})

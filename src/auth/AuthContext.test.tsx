import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {AuthProvider, useAuth} from './AuthContext'
import {gatewayAuth, httpClient} from './authTransport'
import {authorizationFixture, identityFixture} from '../test/permissionFixtures'
const Probe = () => {
  const auth = useAuth()
  return <><p>{auth.loading ? 'loading' : auth.bootstrap?.user.identitySub ?? 'logged-out'}</p>
    <button onClick={() => void auth.logout()}>logout</button></>
}
beforeEach(() => {
  vi.stubEnv('VITE_PERMISSION_NAMESPACE', 'default')
  vi.stubEnv('VITE_PERMISSION_ENVIRONMENT', 'test')
  vi.spyOn(gatewayAuth, 'identity').mockResolvedValue(identityFixture())
  vi.spyOn(httpClient, 'request').mockResolvedValue({success: true, data: authorizationFixture().snapshot})
  vi.spyOn(gatewayAuth, 'logout').mockImplementation(() => gatewayAuth.context.invalidate())
})
afterEach(() => {cleanup(); vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.useRealTimers()})
const renderProbe = () => render(<QueryClientProvider client={new QueryClient()}>
  <AuthProvider><Probe /></AuthProvider>
</QueryClientProvider>)

describe('identity-bound permission hydration', () => {
  it('loads the verified identity before accepting the canonical application snapshot', async () => {
    renderProbe()
    await screen.findByText('admin-sub')
    expect(httpClient.request).toHaveBeenCalledWith('/api/v1/authorization/effective-permissions', expect.objectContaining({signal: expect.any(AbortSignal)}))
  })
  it.each(['tenant', 'application', 'environment'])('rejects another %s context', async field => {
    const snapshot = authorizationFixture().snapshot
    vi.mocked(httpClient.request).mockResolvedValue({success: true, data: {...snapshot, catalogScope: {...snapshot.catalogScope,
      ...(field === 'tenant' ? {tenantId: '2'} : field === 'application' ? {applicationCode: 'tianquan-jianshen'} : {environment: 'dev'})}}})
    renderProbe()
    await screen.findByText('logged-out')
  })
  it('clears local state immediately and rejects a late result after logout', async () => {
    let finish: (value: unknown) => void = () => {}
    vi.mocked(httpClient.request).mockImplementation(() => new Promise(resolve => {finish = resolve}))
    renderProbe()
    await waitFor(() => expect(httpClient.request).toHaveBeenCalledOnce())
    fireEvent.click(screen.getByText('logout'))
    await act(async () => finish({success: true, data: authorizationFixture().snapshot}))
    expect(screen.getByText('logged-out')).toBeTruthy()
  })
  it('does not reuse permissions after the shared context is invalidated', async () => {
    renderProbe()
    await screen.findByText('admin-sub')
    act(() => gatewayAuth.context.invalidate())
    expect(screen.getByText('logged-out')).toBeTruthy()
  })
  it('automatically replaces an expired embedded permission view while keeping the OAuth session', async () => {
    vi.useFakeTimers()
    vi.spyOn(gatewayAuth, 'isEmbedded').mockReturnValue(true)
    const snapshot = authorizationFixture().snapshot
    const expiry = Date.now() + 30_000
    vi.mocked(httpClient.request).mockResolvedValueOnce({success: true, data: {...snapshot,
      snapshotExpiresAt: new Date(expiry).toISOString()}})
    vi.mocked(httpClient.request).mockImplementation(async () => ({success: true, data: {...snapshot,
      snapshotExpiresAt: new Date(Date.now() + 30_000).toISOString()}}))
    let finishRenewal!: (value: ReturnType<typeof identityFixture>) => void
    vi.mocked(gatewayAuth.identity).mockImplementation(() => new Promise(resolve => { finishRenewal = resolve }))
      .mockResolvedValueOnce(identityFixture())
      .mockImplementationOnce(() => new Promise(() => {}))
    await act(async () => { renderProbe() })
    expect(screen.getByText('admin-sub')).toBeInTheDocument()

    await act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
    expect(gatewayAuth.identity).toHaveBeenCalledTimes(3)
    expect(screen.getByText('loading')).toBeInTheDocument()
    await act(async () => finishRenewal(identityFixture()))
    expect(screen.getByText('admin-sub')).toBeInTheDocument()
    expect(gatewayAuth.logout).not.toHaveBeenCalled()
    expect(httpClient.request).toHaveBeenCalledTimes(2)
  })
})

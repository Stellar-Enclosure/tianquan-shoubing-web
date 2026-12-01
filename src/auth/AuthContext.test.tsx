import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {AuthProvider, useAuth} from './AuthContext'
import {gatewayAuth, httpClient} from './authTransport'
import {authorizationFixture, identityFixture} from '../test/permissionFixtures'
import {CentralLoginPage} from './CentralLoginPage'
const Probe = () => {
  const auth = useAuth()
  return <><p>{auth.loading ? 'loading' : auth.bootstrap?.user.identitySub ?? 'logged-out'}</p>
    <button onClick={() => void auth.logout()}>logout</button></>
}
const RecoveryProbe = () => {
  const auth = useAuth()
  return !auth.loading && !auth.bootstrap ? <CentralLoginPage /> : <Probe />
}
beforeEach(() => {
  vi.stubEnv('VITE_PERMISSION_NAMESPACE', 'default')
  vi.stubEnv('VITE_PERMISSION_ENVIRONMENT', 'test')
  vi.spyOn(gatewayAuth, 'identity').mockResolvedValue(identityFixture())
  vi.spyOn(httpClient, 'request').mockResolvedValue({success: true, data: authorizationFixture().snapshot})
  vi.spyOn(gatewayAuth, 'logout').mockImplementation(() => gatewayAuth.context.invalidate())
})
afterEach(() => {cleanup(); vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.useRealTimers()})
const renderProbe = (child = <Probe />) => {
  const queryClient = new QueryClient()
  return {...render(<QueryClientProvider client={queryClient}>
    <AuthProvider>{child}</AuthProvider>
  </QueryClientProvider>), queryClient}
}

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
  it('expires an embedded permission view locally and reloads only on explicit refresh', async () => {
    vi.useFakeTimers()
    vi.spyOn(gatewayAuth, 'isEmbedded').mockReturnValue(true)
    const snapshot = authorizationFixture().snapshot
    const expiry = Date.now() + 30_000
    vi.mocked(httpClient.request).mockResolvedValueOnce({success: true, data: {...snapshot,
      snapshotExpiresAt: new Date(expiry).toISOString()}})
    vi.mocked(httpClient.request).mockImplementation(async () => ({success: true, data: {...snapshot,
      snapshotExpiresAt: new Date(Date.now() + 30_000).toISOString()}}))
    let queryClient!: QueryClient
    await act(async () => { ({queryClient} = renderProbe(<RecoveryProbe />)) })
    expect(screen.getByText('admin-sub')).toBeInTheDocument()
    queryClient.setQueryData(['cached-private-data'], 'private')

    await act(async () => { await vi.advanceTimersByTimeAsync(29_999) })
    expect(screen.getByText('admin-sub')).toBeInTheDocument()
    expect(httpClient.request).toHaveBeenCalledOnce()

    await act(async () => { await vi.advanceTimersByTimeAsync(1) })
    expect(screen.getByText('页面权限已过期')).toBeInTheDocument()
    expect(queryClient.getQueryData(['cached-private-data'])).toBeUndefined()
    expect(gatewayAuth.identity).toHaveBeenCalledOnce()
    expect(httpClient.request).toHaveBeenCalledOnce()
    await act(async () => { fireEvent.click(screen.getByRole('button', {name: '刷新权限'})) })
    expect(screen.getByText('admin-sub')).toBeInTheDocument()
    expect(gatewayAuth.logout).not.toHaveBeenCalled()
    expect(httpClient.request).toHaveBeenCalledTimes(2)
  })
})

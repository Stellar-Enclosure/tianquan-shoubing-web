import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createElement, type ReactElement, type ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  EmbeddedWorkbench,
  validatePageDescriptor,
  validateRelativeRoutePath,
  type WorkbenchHost,
  type WorkbenchPort,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import {
  allowsSnapshotRequirement,
  snapshotContext,
} from '@stellar-enclosure/stellar-enclosure-web-shared/permissions'
import { authorizationFixture } from '../test/permissionFixtures'

const mockState = vi.hoisted(() => ({
  bootstrap: null as unknown,
  request: vi.fn(),
}))

vi.mock('../auth/AuthContext', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => ({
    loading: false,
    bootstrap: mockState.bootstrap,
    error: undefined,
    login: vi.fn(),
    logout: vi.fn(),
    refreshAuthorization: vi.fn(),
  }),
  httpClient: { request: mockState.request },
}))

vi.mock('../permissions/FieldCatalog', async (importOriginal) => ({
  ...await importOriginal<typeof import('../permissions/FieldCatalog')>(),
  FieldCatalogProvider: ({ children }: { children: ReactNode }) => children,
  useWritableFields: () => true,
}))

import { OverviewPage } from '../features/overview/OverviewPage'
import { UserListPage } from '../features/users/UserListPage'
import { ClientListPage } from '../features/clients/ClientListPage'
import { TenantListPage } from '../features/tenants/TenantListPage'
import { ResourceServerListPage } from '../features/resource-servers/ResourceServerListPage'
import { SigningKeyPage } from '../features/keys/SigningKeyPage'
import { DeviceSessionPage } from '../features/sessions/DeviceSessionPage'
import { AuditLogPage } from '../features/audits/AuditLogPage'
import { ClientResourceGrantPage } from '../features/resource-grants/ClientResourceGrantPage'
import {
  buildShoubingCatalogPages,
  canAccessShoubingRoute,
  matchShoubingRoute,
  shoubingWorkbenchRoutes,
} from './routes'

const SPEC_SHOUBING_PATTERNS = [
  '/overview',
  '/users',
  '/clients',
  '/tenants',
  '/clients/:clientId/resource-grants',
  '/resource-servers',
  '/keys',
  '/sessions',
  '/audits',
] as const

const makeChecker = (codes: readonly string[]) => {
  const { snapshot, binding } = authorizationFixture(codes)
  return {
    allows: (requirement: unknown) => allowsSnapshotRequirement(snapshot, binding, requirement),
  }
}

describe('shoubingWorkbenchRoutes', () => {
  it('registers all 9 Spec §12.1 routes as valid relative routes and excludes login/callbacks', () => {
    const patterns = shoubingWorkbenchRoutes.map((route) => route.pattern)
    expect(patterns).toEqual([...SPEC_SHOUBING_PATTERNS])

    const pageIds = new Set<string>()
    for (const route of shoubingWorkbenchRoutes) {
      expect(pageIds.has(route.pageId)).toBe(false)
      pageIds.add(route.pageId)
      expect(validateRelativeRoutePath(route.pattern)).toBe(route.pattern)
    }

    const full = makeChecker([
      'tianquan-shoubing:identity-user:read',
      'tianquan-shoubing:oauth-client:read',
      'tianquan-shoubing:tenant:read',
      'tianquan-shoubing:resource-server:read',
      'tianquan-shoubing:resource-server:grant',
      'tianquan-shoubing:signing-key:read',
      'tianquan-shoubing:session:read',
      'tianquan-shoubing:audit:read',
    ])
    const descriptors = buildShoubingCatalogPages(full)
    for (const descriptor of descriptors) {
      expect(validatePageDescriptor(descriptor)).toBe(true)
    }
    expect(patterns).not.toContain('/login')
    expect(patterns.some((pattern) => pattern.includes('oidc/'))).toBe(false)
  })

  it('matches static and dynamic routes cleanly and preserves string clientId', () => {
    expect(matchShoubingRoute('/clients')?.route.pageId).toBe('tianquan-shoubing.page.clients')
    const grantMatch = matchShoubingRoute('/clients/9007199254740993/resource-grants')
    expect(grantMatch?.route.pageId).toBe('tianquan-shoubing.page.clients.clientId.resource.grants')
    expect(grantMatch?.params).toEqual({ clientId: '9007199254740993' })

    expect(matchShoubingRoute('/login')).toBeNull()
    expect(matchShoubingRoute('/auth/oidc/callback/shoubing')).toBeNull()
    expect(matchShoubingRoute('/auth/oidc/popup/shoubing')).toBeNull()
    expect(matchShoubingRoute('/missing-route')).toBeNull()
  })

  it('filters catalog pages by group & menu permissions and never elevates page permissions', () => {
    const usersOnly = makeChecker(['tianquan-shoubing:identity-user:read'])
    const userCatalog = buildShoubingCatalogPages(usersOnly)
    expect(userCatalog.map((p) => p.pattern)).toEqual(['/overview', '/users'])

    const grantsRoute = matchShoubingRoute('/clients/c-1/resource-grants')!.route
    expect(canAccessShoubingRoute(usersOnly, grantsRoute)).toBe(false)
    expect(canAccessShoubingRoute(makeChecker(['tianquan-shoubing:resource-server:grant']), grantsRoute)).toBe(true)

    const { snapshot } = authorizationFixture([])
    const expiredChecker = {
      allows: (requirement: unknown) =>
        allowsSnapshotRequirement(
          { ...snapshot, snapshotExpiresAt: new Date(Date.now() - 10_000).toISOString() },
          snapshotContext(snapshot, 0),
          requirement,
        ),
    }
    expect(buildShoubingCatalogPages(expiredChecker)).toEqual([])
  })

  it('declares supported queryKeys on list, key, grant, and audit routes', () => {
    const full = makeChecker([
      'tianquan-shoubing:identity-user:read',
      'tianquan-shoubing:oauth-client:read',
      'tianquan-shoubing:tenant:read',
      'tianquan-shoubing:resource-server:read',
      'tianquan-shoubing:signing-key:read',
      'tianquan-shoubing:session:read',
      'tianquan-shoubing:audit:read',
    ])
    const pages = buildShoubingCatalogPages(full)
    expect(pages.find((p) => p.pattern === '/users')?.queryKeys).toEqual(['page', 'size', 'query', 'status'])
    expect(pages.find((p) => p.pattern === '/clients')?.queryKeys).toEqual(['page', 'size', 'query', 'status', 'realm'])
    expect(pages.find((p) => p.pattern === '/keys')?.queryKeys).toEqual(['realm'])
    expect(pages.find((p) => p.pattern === '/audits')?.queryKeys).toEqual([
      'page',
      'size',
      'actorSub',
      'eventType',
      'result',
      'from',
      'to',
      'traceId',
    ])
  })
})

describe('shoubing identity workbench views', () => {
  beforeEach(() => {
    mockState.bootstrap = authorizationFixture([
      'tianquan-shoubing:identity-user:read',
      'tianquan-shoubing:oauth-client:read',
      'tianquan-shoubing:tenant:read',
      'tianquan-shoubing:resource-server:read',
      'tianquan-shoubing:resource-server:grant',
      'tianquan-shoubing:signing-key:read',
      'tianquan-shoubing:session:read',
      'tianquan-shoubing:audit:read',
    ], { tenantId: '1001', subject: 'alice-sub' })
    mockState.request.mockReset().mockImplementation((path: string) => {
      if (path.includes('/me/sessions')) return Promise.resolve([])
      if (path.includes('/me')) return Promise.resolve({ subject: 'alice-sub', tenantId: '1001' })
      if (path.includes('/signing-keys')) return Promise.resolve([])
      if (path.includes('/resource-servers')) {
        return Promise.resolve({
          content: [{
            resourceServerId: 'rs-1',
            displayName: 'Orders RS',
            bizCode: 'xingyuan',
            appCode: 'orders',
            environment: 'dev',
            status: 'ACTIVE',
            version: 1,
          }],
          page: 0,
          size: 20,
          totalElements: 1,
          totalPages: 1,
        })
      }
      if (path.includes('/resources')) return Promise.resolve({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 })
      return Promise.resolve({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 })
    })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  const renderInShoubingWorkbench = (path: string, routePattern: string, element: ReactElement) => {
    const capturedPorts: WorkbenchPort[] = []
    const host: WorkbenchHost = {
      attach: (port) => {
        capturedPorts.push(port)
        return { ok: true }
      },
      reportCatalog: () => ({ ok: true }),
      requestNavigation: () => ({ ok: true }),
    }
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const result = render(
      createElement(
        QueryClientProvider,
        { client: queryClient },
        createElement(
          MemoryRouter,
          { initialEntries: [path] },
          createElement(EmbeddedWorkbench, {
            host,
            status: 'ready',
            pages: [],
            onPresent: async () => ({ ok: true as const }),
            children: createElement(Routes, null, createElement(Route, { path: routePattern, element })),
          }),
        ),
      ),
    )
    return { ...result, port: () => capturedPorts[0] }
  }

  it('renders all 8 list views inside WorkspaceList regions when embedded and renders OverviewPage cleanly', async () => {
    const overview = renderInShoubingWorkbench('/overview', '/overview', createElement(OverviewPage))
    await waitFor(() => expect(overview.container.querySelector('.ant-card')).toBeInTheDocument())
    cleanup()

    const listCases = [
      { path: '/users', pattern: '/users', element: createElement(UserListPage), hasFilters: true },
      { path: '/clients', pattern: '/clients', element: createElement(ClientListPage), hasFilters: true },
      { path: '/tenants', pattern: '/tenants', element: createElement(TenantListPage), hasFilters: false },
      { path: '/resource-servers', pattern: '/resource-servers', element: createElement(ResourceServerListPage), hasFilters: true },
      { path: '/keys', pattern: '/keys', element: createElement(SigningKeyPage), hasFilters: false },
      { path: '/sessions', pattern: '/sessions', element: createElement(DeviceSessionPage), hasFilters: false },
      { path: '/audits', pattern: '/audits', element: createElement(AuditLogPage), hasFilters: true },
      { path: '/clients/c-1/resource-grants', pattern: '/clients/:clientId/resource-grants', element: createElement(ClientResourceGrantPage), hasFilters: false },
    ]
    for (const item of listCases) {
      const { container } = renderInShoubingWorkbench(item.path, item.pattern, item.element)
      await waitFor(() => expect(container.querySelector('[data-region="table"]')).toBeInTheDocument())
      if (item.hasFilters) {
        expect(container.querySelector('[data-region="query"]')).toBeInTheDocument()
      }
      cleanup()
    }
  })

  it('registers leave guard on ClientResourceGrantPage when opening grant editor modal', async () => {
    const tabKey = '["tianquan-shoubing","tianquan-shoubing.page.clients.clientId.resource.grants","c-9"]'
    const { port } = renderInShoubingWorkbench(
      '/clients/c-9/resource-grants',
      '/clients/:clientId/resource-grants',
      createElement(ClientResourceGrantPage),
    )
    await port()?.present({
      mode: 'show',
      navigationId: 1,
      tabKey,
      target: { path: '/clients/c-9/resource-grants', search: '' },
      signal: new AbortController().signal,
    })
    await waitFor(() => expect(screen.getByText('Orders RS')).toBeInTheDocument())
    expect(port()!.checkLeave({ reason: 'close', tabKey })).toEqual(
      expect.objectContaining({ ok: true, dirty: false }),
    )
    fireEvent.click(screen.getByRole('button', { name: /新建\/更新 Grant/ }))
    expect(port()!.checkLeave({ reason: 'close', tabKey })).toEqual(
      expect.objectContaining({ ok: true, dirty: true }),
    )
  })
})

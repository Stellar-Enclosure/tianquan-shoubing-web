import { describe, expect, it } from 'vitest'
import {
  validatePageDescriptor,
  validateRelativeRoutePath,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import {
  allowsSnapshotRequirement,
  snapshotContext,
} from '@stellar-enclosure/stellar-enclosure-web-shared/permissions'
import { authorizationFixture } from '../test/permissionFixtures'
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

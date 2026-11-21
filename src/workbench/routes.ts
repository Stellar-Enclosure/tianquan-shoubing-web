import {
  validateRelativeRoutePath,
  type AppPageDescriptor,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { resources } from '../permissions/resources'

export interface ShoubingPermissionChecker {
  readonly allows: (requirement: unknown) => boolean
}

export type ShoubingMenuGroupKey =
  | 'tianquan-shoubing.menu.identity'
  | 'tianquan-shoubing.menu.oauth'
  | 'tianquan-shoubing.menu.security'

export interface ShoubingRouteDefinition {
  readonly pageId: string
  readonly pattern: string
  readonly pageResourceKey: string
  readonly menuResourceKey?: string
  readonly label: string
  readonly groupKey?: ShoubingMenuGroupKey
  readonly groupLabel?: string
  readonly identityParams?: readonly string[]
  readonly queryKeys?: readonly string[]
}

const GROUP_LABELS: Readonly<Record<ShoubingMenuGroupKey, string>> = {
  'tianquan-shoubing.menu.identity': '身份目录',
  'tianquan-shoubing.menu.oauth': 'OAuth 与资源',
  'tianquan-shoubing.menu.security': '安全治理',
}

export const shoubingWorkbenchRoutes: readonly ShoubingRouteDefinition[] = [
  {
    pageId: 'tianquan-shoubing.page.overview',
    pattern: '/overview',
    pageResourceKey: 'tianquan-shoubing.page.overview',
    menuResourceKey: 'tianquan-shoubing.menu.overview',
    label: '身份概览',
  },
  {
    pageId: 'tianquan-shoubing.page.users',
    pattern: '/users',
    pageResourceKey: 'tianquan-shoubing.page.users',
    menuResourceKey: 'tianquan-shoubing.menu.users',
    label: '全局用户',
    groupKey: 'tianquan-shoubing.menu.identity',
    groupLabel: GROUP_LABELS['tianquan-shoubing.menu.identity'],
    queryKeys: ['page', 'size', 'query', 'status'],
  },
  {
    pageId: 'tianquan-shoubing.page.clients',
    pattern: '/clients',
    pageResourceKey: 'tianquan-shoubing.page.clients',
    menuResourceKey: 'tianquan-shoubing.menu.clients',
    label: 'OAuth 客户端',
    groupKey: 'tianquan-shoubing.menu.oauth',
    groupLabel: GROUP_LABELS['tianquan-shoubing.menu.oauth'],
    queryKeys: ['page', 'size', 'query', 'status', 'realm'],
  },
  {
    pageId: 'tianquan-shoubing.page.tenants',
    pattern: '/tenants',
    pageResourceKey: 'tianquan-shoubing.page.tenants',
    menuResourceKey: 'tianquan-shoubing.menu.tenants',
    label: '租户目录',
    groupKey: 'tianquan-shoubing.menu.identity',
    groupLabel: GROUP_LABELS['tianquan-shoubing.menu.identity'],
    queryKeys: ['page', 'size', 'query', 'status'],
  },
  {
    pageId: 'tianquan-shoubing.page.clients.clientId.resource.grants',
    pattern: '/clients/:clientId/resource-grants',
    pageResourceKey: 'tianquan-shoubing.page.clients.clientId.resource.grants',
    label: 'Resource Grant',
    identityParams: ['clientId'],
    queryKeys: ['realm'],
  },
  {
    pageId: 'tianquan-shoubing.page.resource.servers',
    pattern: '/resource-servers',
    pageResourceKey: 'tianquan-shoubing.page.resource.servers',
    menuResourceKey: 'tianquan-shoubing.menu.resource-servers',
    label: 'Resource Server',
    groupKey: 'tianquan-shoubing.menu.oauth',
    groupLabel: GROUP_LABELS['tianquan-shoubing.menu.oauth'],
    queryKeys: ['page', 'size', 'query', 'status', 'realm'],
  },
  {
    pageId: 'tianquan-shoubing.page.keys',
    pattern: '/keys',
    pageResourceKey: 'tianquan-shoubing.page.keys',
    menuResourceKey: 'tianquan-shoubing.menu.keys',
    label: '签名密钥',
    groupKey: 'tianquan-shoubing.menu.security',
    groupLabel: GROUP_LABELS['tianquan-shoubing.menu.security'],
    queryKeys: ['realm'],
  },
  {
    pageId: 'tianquan-shoubing.page.sessions',
    pattern: '/sessions',
    pageResourceKey: 'tianquan-shoubing.page.sessions',
    menuResourceKey: 'tianquan-shoubing.menu.sessions',
    label: '登录设备',
    groupKey: 'tianquan-shoubing.menu.security',
    groupLabel: GROUP_LABELS['tianquan-shoubing.menu.security'],
  },
  {
    pageId: 'tianquan-shoubing.page.audits',
    pattern: '/audits',
    pageResourceKey: 'tianquan-shoubing.page.audits',
    menuResourceKey: 'tianquan-shoubing.menu.audits',
    label: '安全审计',
    groupKey: 'tianquan-shoubing.menu.security',
    groupLabel: GROUP_LABELS['tianquan-shoubing.menu.security'],
    queryKeys: ['page', 'size', 'actorSub', 'eventType', 'result', 'from', 'to', 'traceId'],
  },
] as const

const resourceByKey = new Map(resources.map((resource) => [resource.key as string, resource]))

const allowsResourceKey = (permission: ShoubingPermissionChecker, key: string): boolean => {
  const resource = resourceByKey.get(key)
  if (!resource) return false
  return permission.allows('requirement' in resource ? resource.requirement : { access: resource.access })
}

export const canAccessShoubingRoute = (
  permission: ShoubingPermissionChecker,
  route: ShoubingRouteDefinition,
): boolean => allowsResourceKey(permission, route.pageResourceKey)

export const buildShoubingCatalogPages = (
  permission: ShoubingPermissionChecker,
): AppPageDescriptor[] => {
  const descriptors: AppPageDescriptor[] = []
  for (const route of shoubingWorkbenchRoutes) {
    if (!route.menuResourceKey) continue
    if (route.groupKey && !allowsResourceKey(permission, route.groupKey)) continue
    if (!allowsResourceKey(permission, route.menuResourceKey)) continue
    if (!canAccessShoubingRoute(permission, route)) continue
    descriptors.push({
      pageId: route.pageId,
      pattern: route.pattern,
      label: route.label,
      ...(route.groupKey ? { groupKey: route.groupKey, groupLabel: route.groupLabel } : {}),
      identityParams: route.identityParams ?? [],
      queryKeys: route.queryKeys ?? [],
    })
  }
  return descriptors
}

const scorePattern = (pattern: string): number =>
  pattern
    .split('/')
    .filter(Boolean)
    .reduce((score, segment) => score * 10 + (segment.startsWith(':') ? 1 : 2), 0)

const sortedRoutes = [...shoubingWorkbenchRoutes].sort(
  (left, right) => scorePattern(right.pattern) - scorePattern(left.pattern),
)

export interface ShoubingRouteMatch {
  readonly route: ShoubingRouteDefinition
  readonly params: Record<string, string>
}

export const matchShoubingRoute = (pathname: string): ShoubingRouteMatch | null => {
  if (!validateRelativeRoutePath(pathname)) return null
  const pathSegments = pathname.split('/').filter(Boolean)

  for (const route of sortedRoutes) {
    const patternSegments = route.pattern.split('/').filter(Boolean)
    if (patternSegments.length !== pathSegments.length) continue
    const params: Record<string, string> = {}
    let matched = true
    for (let i = 0; i < patternSegments.length; i += 1) {
      const patternSegment = patternSegments[i]!
      const actualSegment = pathSegments[i]!
      if (patternSegment.startsWith(':')) {
        try {
          params[patternSegment.slice(1)] = decodeURIComponent(actualSegment)
        } catch {
          matched = false
          break
        }
      } else if (patternSegment !== actualSegment) {
        matched = false
        break
      }
    }
    if (matched) {
      return { route, params }
    }
  }
  return null
}

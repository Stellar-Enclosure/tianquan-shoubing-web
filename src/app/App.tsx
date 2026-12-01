import {
  EmbeddedWorkbench,
  useEmbeddedWorkbench,
  type AppCatalogStatus,
  type BridgeResult,
  type Presentation,
  type RouteTarget,
  type WorkbenchHost,
} from '@stellar-enclosure/stellar-enclosure-web-shared'
import { usePermission } from '@stellar-enclosure/stellar-enclosure-web-shared/react-permissions'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Result } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { LOGIN_CALLBACK, POPUP_CALLBACK, STANDALONE_LOGIN } from '../auth/authTransport'
import {
  buildShoubingCatalogPages,
  canAccessShoubingRoute,
  matchShoubingRoute,
} from '../workbench/routes'
import {
  AppRouter,
  AuthorizationHost,
  ConsoleGuard,
  LoginRoute,
  OAuthCallback,
  shoubingBusinessRoutes,
  StandaloneLogin,
  wrapRouterBoundary,
} from './router'

const configuredBase: string = import.meta.env.VITE_BASE_PATH ?? '/'
if (!configuredBase.startsWith('/') || configuredBase.startsWith('//')
  || /[\\?#%]/.test(configuredBase) || Array.from(configuredBase).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) || /\/{2,}/.test(configuredBase)
  || configuredBase.split('/').some((segment) => segment === '.' || segment === '..')) {
  throw new Error('Invalid VITE_BASE_PATH')
}
const basePath = configuredBase === '/' ? '/' : configuredBase.replace(/\/?$/, '/')

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, refetchOnReconnect: false, retry: false, staleTime: 20_000 },
    mutations: { retry: false },
  },
})

interface WujieRuntimeWindow extends Window {
  $wujie?: {
    props?: {
      embedded?: boolean
      workbenchHost?: WorkbenchHost
    }
  }
}

type NavigationRequestFn = (mode: 'push' | 'replace', target: RouteTarget) => BridgeResult

function WorkbenchNavigationSync({
  requestNavRef,
}: {
  requestNavRef: { current: NavigationRequestFn | null }
}) {
  const { requestNavigation } = useEmbeddedWorkbench()
  useEffect(() => {
    requestNavRef.current = requestNavigation
    return () => {
      if (requestNavRef.current === requestNavigation) {
        requestNavRef.current = null
      }
    }
  }, [requestNavRef, requestNavigation])
  return null
}

function ShoubingWorkbenchBridge({
  workbenchHost,
  onPresent,
  requestNavRef,
}: {
  workbenchHost: WorkbenchHost
  onPresent: (
    presentation: Presentation,
    permission: ReturnType<typeof usePermission>,
    authorized: boolean,
  ) => Promise<BridgeResult> | BridgeResult
  requestNavRef: { current: NavigationRequestFn | null }
}) {
  const { loading, bootstrap, error, permissionExpired } = useAuth()
  const permission = usePermission(bootstrap?.snapshot ?? null, bootstrap?.binding ?? null)
  const authorized = bootstrap?.snapshot.catalogScope.applicationCode === 'tianquan-shoubing'

  const status: AppCatalogStatus = loading || permissionExpired
    ? 'authorizing'
    : authorized
      ? 'ready'
      : error
        ? 'failed'
        : 'denied'

  const pages = useMemo(() => {
    if (status !== 'ready') return []
    return buildShoubingCatalogPages(permission)
  }, [permission, status])

  const handlePresent = useCallback(
    (presentation: Presentation) => onPresent(presentation, permission, authorized),
    [authorized, onPresent, permission],
  )

  return (
    <EmbeddedWorkbench host={workbenchHost} status={status} pages={pages} onPresent={handlePresent}>
      <WorkbenchNavigationSync requestNavRef={requestNavRef} />
      <Outlet />
    </EmbeddedWorkbench>
  )
}

const createWorkbenchRoutes = (
  workbenchHost: WorkbenchHost,
  onPresent: (
    presentation: Presentation,
    permission: ReturnType<typeof usePermission>,
    authorized: boolean,
  ) => Promise<BridgeResult> | BridgeResult,
  requestNavRef: { current: NavigationRequestFn | null },
) => [
  { path: LOGIN_CALLBACK, caseSensitive: true, element: wrapRouterBoundary(<OAuthCallback />) },
  { path: POPUP_CALLBACK, caseSensitive: true, element: wrapRouterBoundary(<OAuthCallback popup />) },
  { path: STANDALONE_LOGIN, caseSensitive: true, element: wrapRouterBoundary(<StandaloneLogin />) },
  {
    element: wrapRouterBoundary(<AuthorizationHost />),
    children: [
      {
        element: (
          <ShoubingWorkbenchBridge
            workbenchHost={workbenchHost}
            onPresent={onPresent}
            requestNavRef={requestNavRef}
          />
        ),
        children: [
          { path: '/login', element: <LoginRoute /> },
          {
            path: '/',
            element: <ConsoleGuard embedded />,
            children: [
              { path: '__workbench/idle', element: null },
              ...shoubingBusinessRoutes,
              { path: '*', element: <Result status="404" title="404" subTitle="页面不存在" /> },
            ],
          },
        ],
      },
    ],
  },
]

export const App = ({ embedded = false }: { readonly embedded?: boolean }) => {
  const [workbenchRouter, setWorkbenchRouter] = useState<ReturnType<typeof createMemoryRouter> | null>(null)
  const isHostNavigationRef = useRef(false)
  const lastHostUrlRef = useRef('/__workbench/idle')
  const requestNavRef = useRef<NavigationRequestFn | null>(null)

  const workbenchHost = (window as WujieRuntimeWindow).$wujie?.props?.workbenchHost

  useEffect(() => {
    if (!workbenchHost) return
    let active = true
    let currentRouter: ReturnType<typeof createMemoryRouter> | undefined
    let unsubscribe: (() => void) | undefined

    queueMicrotask(() => {
      if (!active) return
      const navigateFromHost = async (nextUrl: string) => {
        if (!currentRouter) return
        lastHostUrlRef.current = nextUrl
        isHostNavigationRef.current = true
        try {
          await currentRouter.navigate(nextUrl, { replace: true })
        } finally {
          isHostNavigationRef.current = false
        }
      }

      const memRouter = createMemoryRouter(
        createWorkbenchRoutes(
          workbenchHost,
          async (presentation, permission, authorized): Promise<BridgeResult> => {
            if (presentation.signal.aborted) {
              return { ok: false, code: 'SUPERSEDED' }
            }
            if (presentation.mode === 'suspend') {
              return { ok: true }
            }
            if (presentation.mode === 'close') {
              const currentPath = currentRouter?.state.location.pathname ?? '/__workbench/idle'
              if (currentPath !== '/__workbench/idle') {
                const matchedCurrent = matchShoubingRoute(currentPath)
                if (matchedCurrent && presentation.tabKey.includes(matchedCurrent.route.pageId)) {
                  await navigateFromHost('/__workbench/idle')
                }
              }
              return { ok: true }
            }
            const matched = matchShoubingRoute(presentation.target.path)
            if (!matched) {
              return { ok: false, code: 'NOT_FOUND' }
            }
            if (!authorized || !canAccessShoubingRoute(permission, matched.route)) {
              return { ok: false, code: 'DENIED' }
            }
            await navigateFromHost(`${presentation.target.path}${presentation.target.search}`)
            return { ok: true }
          },
          requestNavRef,
        ),
        { initialEntries: ['/__workbench/idle'] },
      )

      unsubscribe = memRouter.subscribe((state) => {
        if (isHostNavigationRef.current) return
        if (state.location.pathname === '/__workbench/idle') return
        if (!matchShoubingRoute(state.location.pathname)) return
        const mode = state.historyAction === 'REPLACE' ? 'replace' : 'push'
        const target: RouteTarget = {
          path: state.location.pathname,
          search: state.location.search,
        }
        isHostNavigationRef.current = true
        void memRouter.navigate(lastHostUrlRef.current, { replace: true }).finally(() => {
          isHostNavigationRef.current = false
          requestNavRef.current?.(mode, target)
        })
      })

      currentRouter = memRouter
      setWorkbenchRouter(memRouter)
    })

    return () => {
      active = false
      unsubscribe?.()
      currentRouter?.dispose()
      setWorkbenchRouter(null)
    }
  }, [workbenchHost])

  if (workbenchHost) {
    if (!workbenchRouter) return null
    return (
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={workbenchRouter} />
      </QueryClientProvider>
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={basePath}>
        <AppRouter embedded={embedded} />
      </BrowserRouter>
    </QueryClientProvider>
  )
}

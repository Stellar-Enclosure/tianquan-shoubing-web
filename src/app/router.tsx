import {FieldCatalogProvider} from '../permissions/FieldCatalog'
import {RequireResource} from '../permissions/RequireResource'
import {Button, Result, Spin} from 'antd'
import {lazy, Suspense, useEffect, useState} from 'react'
import {Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams, useSearchParams} from 'react-router-dom'
import {AppErrorBoundary} from '@stellar-enclosure/stellar-enclosure-web-shared'
import {AuthProvider, useAuth} from '../auth/AuthContext'
import {gatewayAuth, LOGIN_CALLBACK, POPUP_CALLBACK, STANDALONE_LOGIN} from '../auth/authTransport'
import {AdminLayout} from './AdminLayout'

const CentralLoginPage = lazy(() => import('../auth/CentralLoginPage').then(m => ({ default: m.CentralLoginPage })))
const OverviewPage = lazy(() => import('../features/overview/OverviewPage').then(m => ({ default: m.OverviewPage })))
const UserListPage = lazy(() => import('../features/users/UserListPage').then(m => ({ default: m.UserListPage })))
const ClientListPage = lazy(() => import('../features/clients/ClientListPage').then(m => ({ default: m.ClientListPage })))
const TenantListPage = lazy(() => import('../features/tenants/TenantListPage').then(m => ({default: m.TenantListPage})))
const ResourceServerListPage = lazy(() => import('../features/resource-servers/ResourceServerListPage').then(m => ({default: m.ResourceServerListPage})))
const ClientResourceGrantPage = lazy(() => import('../features/resource-grants/ClientResourceGrantPage').then(m => ({default: m.ClientResourceGrantPage})))
const SigningKeyPage = lazy(() => import('../features/keys/SigningKeyPage').then(m => ({ default: m.SigningKeyPage })))
const DeviceSessionPage = lazy(() => import('../features/sessions/DeviceSessionPage').then(m => ({ default: m.DeviceSessionPage })))
const AuditLogPage = lazy(() => import('../features/audits/AuditLogPage').then(m => ({ default: m.AuditLogPage })))

const PageFallback = () => <Spin style={{ display: 'grid', placeItems: 'center', minHeight: 200 }} />

const LoginRoute = () => {
  const auth = useAuth()
  const {state} = useLocation()
  const returnTo = typeof state?.from === 'string' && state.from.startsWith('/') && !state.from.startsWith('//')
    ? state.from : '/overview'
  if (auth.loading) return <Spin fullscreen description="校验统一登录态" />
  if (auth.bootstrap) return <Navigate to={returnTo} replace />
  return <CentralLoginPage returnTo={returnTo} />
}

const ConsoleGuard = ({ embedded }: { readonly embedded: boolean }) => {
  const auth = useAuth()
  const {pathname} = useLocation()
  if (auth.loading) return <Spin fullscreen description="校验统一登录态" />
  if (!auth.bootstrap) return <Navigate to="/login" state={{from: pathname}} replace />
  return <AdminLayout embedded={embedded}><Outlet /></AdminLayout>
}

function OAuthCallback({popup = false}: {readonly popup?: boolean}) {
  const [url] = useState(() => window.location.href)
  const [status, setStatus] = useState<'pending' | 'done' | 'failed'>('pending')
  const navigate = useNavigate()
  useEffect(() => {
    let active = true
    void gatewayAuth.completeCallback(url, popup).then(returnTo => {
      if (!active) return
      if (returnTo) void navigate(returnTo, {replace: true})
      else setStatus('done')
    }, () => { if (active) setStatus('failed') })
    return () => { active = false }
  }, [url, popup, navigate])
  const title = status === 'failed' ? '统一身份回调失败' : status === 'done' ? '授权完成，可以关闭此窗口' : '正在完成统一身份授权'
  return <Result status={status === 'failed' ? 'error' : 'info'} title={title}
    extra={status === 'failed' && !popup ? <Link to="/login">返回授柄</Link> : undefined} />
}

function StandaloneLogin() {
  const {registrationId = ''} = useParams()
  const [params] = useSearchParams()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const start = async () => {
    setPending(true)
    setFailed(false)
    try {
      await gatewayAuth.loginStandalone(registrationId, params.get('reauthenticate') === '1')
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }
  return <Result status={failed ? 'error' : 'info'} title={failed ? '统一身份登录失败' : '登录授柄管理控制台'}
    extra={<Button type="primary" loading={pending} onClick={() => void start()}>使用统一身份登录</Button>} />
}

const AuthorizationHost = () => <AuthProvider><FieldCatalogProvider><Outlet /></FieldCatalogProvider></AuthProvider>

export const AppRouter = ({ embedded = false }: { readonly embedded?: boolean }) => (
  <AppErrorBoundary>
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route caseSensitive path={LOGIN_CALLBACK} element={<OAuthCallback />} />
        <Route caseSensitive path={POPUP_CALLBACK} element={<OAuthCallback popup />} />
        <Route caseSensitive path={STANDALONE_LOGIN} element={<StandaloneLogin />} />
        <Route element={<AuthorizationHost />}>
          <Route path="/login" element={<LoginRoute />} />
          <Route element={<ConsoleGuard embedded={embedded} />}>
            <Route index element={<Navigate to="/overview" replace />} />
            <Route path="/overview" element={<RequireResource resourceKey="tianquan-shoubing.page.overview"><OverviewPage /></RequireResource>} />
            <Route path="/users" element={<RequireResource resourceKey="tianquan-shoubing.page.users"><UserListPage /></RequireResource>} />
            <Route path="/clients" element={<RequireResource resourceKey="tianquan-shoubing.page.clients"><ClientListPage /></RequireResource>} />
            <Route path="/tenants" element={<RequireResource resourceKey="tianquan-shoubing.page.tenants"><TenantListPage /></RequireResource>} />
            <Route path="/clients/:clientId/resource-grants" element={<RequireResource resourceKey="tianquan-shoubing.page.clients.clientId.resource.grants"><ClientResourceGrantPage /></RequireResource>}/>
            <Route path="/resource-servers" element={<RequireResource resourceKey="tianquan-shoubing.page.resource.servers"><ResourceServerListPage /></RequireResource>}/>
            <Route path="/keys" element={<RequireResource resourceKey="tianquan-shoubing.page.keys"><SigningKeyPage /></RequireResource>} />
            <Route path="/sessions" element={<RequireResource resourceKey="tianquan-shoubing.page.sessions"><DeviceSessionPage /></RequireResource>} />
            <Route path="/audits" element={<RequireResource resourceKey="tianquan-shoubing.page.audits"><AuditLogPage /></RequireResource>} />
          </Route>
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Route>
      </Routes>
    </Suspense>
  </AppErrorBoundary>
)

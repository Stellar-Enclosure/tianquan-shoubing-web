import {runtimePermissionScope} from '../runtimeConfig'
import {createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react'
import type {PublicOAuthIdentity} from '@stellar-enclosure/stellar-enclosure-web-shared'
import {useQueryClient} from '@tanstack/react-query'
import {isPermissionSnapshot, snapshotContext, type PermissionSnapshot, type PermissionSnapshotContext} from '@stellar-enclosure/stellar-enclosure-web-shared/permissions'
import {gatewayAuth, httpClient, subscribeAuthorizationFailure} from './authTransport'

export {gatewayAuth, httpClient}
export interface IdentityAuthorization {
  readonly identity: PublicOAuthIdentity
  readonly snapshot: PermissionSnapshot
  readonly binding: PermissionSnapshotContext
  readonly user: {readonly id: string; readonly tenantId: string; readonly identitySub: string}
}
type AuthState = {
  loading: boolean
  bootstrap?: IdentityAuthorization
  error?: string
  login: (returnTo?: string) => Promise<void>
  logout: (sso?: boolean) => Promise<void>
  refreshAuthorization: () => Promise<void>
}
const AuthContext = createContext<AuthState | undefined>(undefined)

export const AuthProvider = ({children}: PropsWithChildren) => {
  const authClient = gatewayAuth
  const [loading, setLoading] = useState(true)
  const [authorization, setAuthorization] = useState<IdentityAuthorization>()
  const [error, setError] = useState<string>()
  const generation = useRef(0)
  const pending = useRef<AbortController | null>(null)
  const pendingLogin = useRef<AbortController | null>(null)
  const queryClient = useQueryClient()
  const clearAuthorization = useCallback(() => {
    generation.current += 1
    pending.current?.abort()
    queryClient.clear()
    setAuthorization(undefined)
    setLoading(false)
    return generation.current
  }, [queryClient])
  const refreshAuthorization = useCallback(async (background = false) => {
    if (background && pending.current) return
    const serial = background ? generation.current : clearAuthorization()
    const controller = new AbortController()
    pending.current = controller
    if (!background) {
      setLoading(true)
      setError(undefined)
    }
    const capture = authClient.context.capture(controller.signal)
    try {
      const identity = await authClient.identity(capture.signal)
      capture.assertCurrent()
      if (serial !== generation.current || !identity) return
      const envelope = await httpClient.request<unknown>('/api/v1/authorization/effective-permissions', {signal: capture.signal})
      capture.assertCurrent()
      const snapshot = typeof envelope === 'object' && envelope !== null && 'success' in envelope
        ? (envelope as {success: unknown; data?: unknown}).success === true ? (envelope as {data?: unknown}).data : null : envelope
      const scope = runtimePermissionScope(import.meta.env.VITE_PERMISSION_NAMESPACE, import.meta.env.VITE_PERMISSION_ENVIRONMENT)
      if (!isPermissionSnapshot(snapshot) || snapshot.issuer !== identity.issuer || snapshot.subject !== identity.subject
        || snapshot.catalogScope.tenantId !== identity.tenantId || snapshot.catalogScope.businessCode !== 'xingyuan'
        || snapshot.catalogScope.applicationCode !== 'tianquan-shoubing'
        || snapshot.catalogScope.namespaceCode !== scope.namespace
        || snapshot.catalogScope.environment !== scope.environment
        || !(Date.parse(snapshot.snapshotExpiresAt) > Date.now())) throw new Error('当前权限快照与应用身份或部署范围不一致')
      if (serial !== generation.current) return
      setAuthorization({identity, snapshot, binding: snapshotContext(snapshot, capture.epoch),
        user: {id: identity.subject, tenantId: identity.tenantId, identitySub: identity.subject}})
    } catch (failure) {
      if (serial === generation.current && !background) {
        setAuthorization(undefined)
        setError(failure instanceof Error ? failure.message : '权限视图不可用')
      }
      throw failure
    } finally {
      if (pending.current === controller) pending.current = null
      if (serial === generation.current && !background) setLoading(false)
    }
  }, [authClient, clearAuthorization])
  const login = useCallback(async (returnTo = '/overview') => {
    if (pendingLogin.current) return
    const operation = new AbortController()
    pendingLogin.current = operation
    clearAuthorization()
    setError(undefined)
    try {
      if (await authClient.login(returnTo, {signal: operation.signal})) await refreshAuthorization()
    } catch (failure) {
      if (!operation.signal.aborted) setError(failure instanceof Error ? failure.message : '登录失败')
    } finally {
      if (pendingLogin.current === operation) pendingLogin.current = null
    }
  }, [authClient, clearAuthorization, refreshAuthorization])
  const logout = useCallback(async (sso = false) => {
    const serial = clearAuthorization()
    pendingLogin.current?.abort()
    setError(undefined)
    try {
      authClient.logout(sso)
    } catch (failure) {
      if (serial === generation.current) setError(failure instanceof Error ? failure.message : '统一身份退出失败')
    }
  }, [authClient, clearAuthorization])
  useEffect(() => {
    const unsubscribeFailure = subscribeAuthorizationFailure(status => {
      clearAuthorization()
      setError(status === 403 ? '当前身份无权访问授柄管理资源' : undefined)
    })
    const unsubscribeEpoch = authClient.context.subscribe(() => {
      clearAuthorization()
      setError(undefined)
    })
    let active = true
    queueMicrotask(() => { if (active) void refreshAuthorization().catch(() => undefined) })
    return () => {
      active = false
      unsubscribeFailure()
      unsubscribeEpoch()
      generation.current += 1
      pending.current?.abort()
      pendingLogin.current?.abort()
      queryClient.clear()
    }
  }, [refreshAuthorization, clearAuthorization, authClient, queryClient])
  useEffect(() => {
    if (!authorization) return
    const remaining = Date.parse(authorization.snapshot.snapshotExpiresAt) - Date.now()
    const embedded = authClient.isEmbedded()
    const deadline = setTimeout(embedded ? () => void refreshAuthorization().catch(() => undefined) : clearAuthorization,
      Math.max(1, Math.min(remaining, 2_147_483_647)))
    const renewal = embedded && remaining > 5_000
      ? setTimeout(() => void refreshAuthorization(true).catch(() => undefined), Math.max(5_000, remaining - 20_000))
      : undefined
    return () => { clearTimeout(deadline); clearTimeout(renewal) }
  }, [authorization, authClient, clearAuthorization, refreshAuthorization])
  const value = useMemo(() => ({loading, bootstrap: authorization, error, login, logout, refreshAuthorization}),
    [loading, authorization, error, login, logout, refreshAuthorization])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export const useAuth = (): AuthState => {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is required')
  return value
}

import {ArrowRightOutlined, LockOutlined, UserOutlined} from '@ant-design/icons'
import {Alert, Button, Input, message} from 'antd'
import {useEffect, useRef, useState, type SubmitEvent} from 'react'
import {ClickSpark} from './reactbits/LoginEffects'
import {StellarLoginShell} from './StellarLoginShell'

export interface TenantLoginContext {
  readonly action: string
  readonly csrfToken: string
  readonly tenantId: string
  readonly error: 'invalid_credentials' | null
  readonly loggedOut?: boolean
}

export function readTenantLoginContext(raw: string, currentPath: string): TenantLoginContext | null {
  try {
    const context = JSON.parse(raw)
    if (typeof context?.tenantId !== 'string' || !/^[1-9][0-9]{0,18}$/.test(context.tenantId)
      || context.action !== currentPath
      || (context.action !== '/login' && context.action !== '/tenants/' + context.tenantId + '/login')
      || typeof context.csrfToken !== 'string' || !context.csrfToken
      || (context.error !== null && context.error !== 'invalid_credentials')
      || (context.loggedOut !== undefined && typeof context.loggedOut !== 'boolean')) {
      return null
    }
    return context
  } catch {
    return null
  }
}

export function TenantLoginPage({context, onReady}: {
  readonly context: TenantLoginContext
  readonly onReady?: () => void
}) {
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [notices, noticeHolder] = message.useMessage()

  useEffect(() => {
    onReady?.()
    const resetOnReturn = (event: PageTransitionEvent) => {
      if (event.persisted) {
        submitting.current = false
        setPending(false)
      }
    }
    window.addEventListener('pageshow', resetOnReturn)
    return () => window.removeEventListener('pageshow', resetOnReturn)
  }, [onReady])

  useEffect(() => {
    if (context.loggedOut) void notices.success({content: '已退出登录', key: 'portal-logged-out', duration: 3})
  }, [context.loggedOut, notices])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    if (submitting.current) {
      event.preventDefault()
      return
    }
    submitting.current = true
    setPending(true)
  }

  return (
    <StellarLoginShell tenantId={context.tenantId}>
      {(copy) => (
        <>
          {noticeHolder}
          <h1>{copy.title}</h1>
          <p className="stellar-login-description">{copy.description}</p>
          {context.error && <Alert type="error" showIcon title={copy.invalidCredentials} />}
          <form method="post" action={context.action} encType="application/x-www-form-urlencoded" onSubmit={submit}>
            <div className="stellar-login-field">
              <label htmlFor="stellar-username">{copy.username}</label>
              <Input id="stellar-username" name="username" autoComplete="username" required
                maxLength={128} size="large" prefix={<UserOutlined aria-hidden="true" />} />
            </div>
            <div className="stellar-login-field">
              <label htmlFor="stellar-password">{copy.password}</label>
              <Input.Password id="stellar-password" name="password" autoComplete="current-password" required
                maxLength={1024} size="large" prefix={<LockOutlined aria-hidden="true" />} />
            </div>
            <input type="hidden" name="_csrf" value={context.csrfToken} />
            <ClickSpark>
              <Button className="stellar-submit" type="primary" htmlType="submit" loading={pending}
                size="large" block iconPlacement="end" icon={<ArrowRightOutlined aria-hidden="true" />}
                aria-busy={pending} aria-label={pending ? copy.signingIn : copy.signIn}>
                {pending ? copy.signingIn : copy.signIn}
              </Button>
            </ClickSpark>
          </form>
        </>
      )}
    </StellarLoginShell>
  )
}

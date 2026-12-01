import {ArrowRightOutlined} from '@ant-design/icons'
import {Alert, Button, Result} from 'antd'
import {useState} from 'react'
import {useAuth} from './AuthContext'
import {gatewayAuth} from './authTransport'
import {ClickSpark} from './reactbits/LoginEffects'
import {StellarLoginShell} from './StellarLoginShell'

export const CentralLoginPage = ({returnTo = '/overview'}: {readonly returnTo?: string}) => {
  const auth = useAuth()
  const [pending, setPending] = useState(false)
  const login = async () => {
    setPending(true)
    try {
      await auth.login(returnTo)
    } finally {
      setPending(false)
    }
  }
  if (auth.permissionExpired) return <Result status="warning" title="页面权限已过期"
    extra={<Button type="primary" onClick={() => void auth.refreshAuthorization().catch(() => undefined)}>刷新权限</Button>} />
  const standaloneUrl = gatewayAuth.standaloneUrl()
  if (gatewayAuth.isEmbedded()) {
    const denied = auth.error === 'AUTHORIZATION_REJECTED' || auth.error === '当前身份无权访问授柄管理资源'
    const expired = !auth.error || auth.error === 'AUTHORIZATION_REQUIRED'
    return <Result status={denied ? '403' : 'warning'}
      title={denied ? '当前身份无权访问' : expired ? '当前登录已失效' : '暂时无法打开应用'}
      subTitle={expired ? '请返回门户重新登录。' : undefined}
      extra={!denied && !expired && <Button onClick={() => void auth.refreshAuthorization().catch(() => undefined)}>重试</Button>} />
  }

  return (
    <StellarLoginShell>
      {(copy) => (
        <>
          <h1>{copy.consoleTitle}</h1>
          <p className="stellar-login-description">{copy.consoleDescription}</p>
          {auth.error && <Alert type="error" showIcon title={auth.error} />}
          <ClickSpark>
            <Button className="stellar-submit" block type="primary" size="large" loading={pending}
              iconPlacement="end" icon={<ArrowRightOutlined aria-hidden="true" />} onClick={() => void login()}>
              {copy.consoleSignIn}
            </Button>
          </ClickSpark>
          <div className="stellar-login-links">
            {auth.error && <Button type="link" onClick={() => void auth.refreshAuthorization().catch(() => undefined)}>{copy.checkAccess}</Button>}
            {standaloneUrl && <Button type="link" href={standaloneUrl} target="_blank" rel="noopener">{copy.standalone}</Button>}
          </div>
        </>
      )}
    </StellarLoginShell>
  )
}

import {Alert, Button, Card, Typography} from 'antd'
import {useState} from 'react'
import {useAuth} from './AuthContext'
import {gatewayAuth} from './authTransport'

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
  const standaloneUrl = gatewayAuth.standaloneUrl()
  return (
    <main className="login-page">
      <Card className="login-card">
        <Typography.Title level={2}>Egon 统一身份平台</Typography.Title>
        <Typography.Paragraph type="secondary">使用统一身份登录授柄管理控制台。</Typography.Paragraph>
        {auth.error && <Alert type="error" showIcon message={auth.error} />}
        <Button block type="primary" loading={pending} onClick={() => void login()}>
          使用统一身份登录
        </Button>
        {auth.error && <Button type="link" onClick={() => void auth.refreshAuthorization().catch(() => undefined)}>重新检查管理权限</Button>}
        {standaloneUrl && <Button type="link" href={standaloneUrl} target="_blank" rel="noopener">打开独立授柄入口</Button>}
      </Card>
    </main>
  )
}

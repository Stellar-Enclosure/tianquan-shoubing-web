import {ArrowRightOutlined} from '@ant-design/icons'
import {Alert, Button} from 'antd'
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
  const standaloneUrl = gatewayAuth.standaloneUrl()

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

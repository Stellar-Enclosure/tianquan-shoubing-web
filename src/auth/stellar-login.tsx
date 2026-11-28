import {createRoot} from 'react-dom/client'
import 'antd/dist/reset.css'
import {readTenantLoginContext, TenantLoginPage} from './TenantLoginPage'

const root = document.getElementById('stellar-login-root')
const payload = document.getElementById('stellar-login-context')
const fallback = document.getElementById('stellar-login-fallback')
const context = readTenantLoginContext(payload?.textContent ?? '', window.location.pathname)

if (root && context) {
  createRoot(root).render(<TenantLoginPage context={context} onReady={() => {
    if (fallback) fallback.hidden = true
  }} />)
}

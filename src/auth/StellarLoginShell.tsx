import {GlobalOutlined, LockOutlined, SafetyCertificateOutlined, ApartmentOutlined} from '@ant-design/icons'
import {ConfigProvider, theme} from 'antd'
import enUS from 'antd/locale/en_US'
import zhCN from 'antd/locale/zh_CN'
import {useState, type ReactNode} from 'react'
import {Aurora, OrbitalAtlas, SpotlightCard, StellarMark} from './reactbits/LoginEffects'
import {Starfield} from './reactbits/Starfield'
import './stellar-login.css'

export const loginCopy = {
  zh: {
    locale: 'zh-CN', brand: '星垣', identity: '天权授柄统一身份中心', security: '身份安全',
    oidc: '无状态 OIDC', isolation: '租户隔离', tenant: '当前租户', language: 'Switch to English',
    title: '欢迎登录', description: '使用你的组织账号继续访问。',
    username: '账号', password: '密码', signIn: '登录', signingIn: '登录中',
    invalidCredentials: '登录失败，请检查账号和密码后重试。',
    consoleTitle: '授柄管理控制台', consoleDescription: '使用统一身份登录授柄管理控制台。',
    consoleSignIn: '使用统一身份登录', checkAccess: '重新检查管理权限', standalone: '打开独立授柄入口',
  },
  en: {
    locale: 'en', brand: 'Stellar Enclosure', identity: 'Tianquan Unified Identity', security: 'Identity security',
    oidc: 'Stateless OIDC', isolation: 'Tenant isolation', tenant: 'Current tenant', language: '切换至简体中文',
    title: 'Welcome back', description: 'Sign in with your organization account to continue.',
    username: 'Username', password: 'Password', signIn: 'Sign in', signingIn: 'Signing in',
    invalidCredentials: 'Sign-in failed. Check your username and password and try again.',
    consoleTitle: 'Identity administration', consoleDescription: 'Sign in with your unified identity to manage access.',
    consoleSignIn: 'Continue with unified identity', checkAccess: 'Check admin access again', standalone: 'Open standalone console',
  },
} as const

const loginTheme = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: '#9a89ff',
    colorText: '#f1efff',
    colorTextPlaceholder: '#9395ad',
    colorBorder: '#3e405e',
    colorBgContainer: '#10142b',
    colorError: '#ffa1ad',
    borderRadius: 12,
    controlHeightLG: 50,
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
  },
}

const antdLocales = {
  zh: {...zhCN, global: {...zhCN.global, show: '显示密码', hide: '隐藏密码'}},
  en: {...enUS, global: {...enUS.global, show: 'Show password', hide: 'Hide password'}},
}

type LoginCopy = (typeof loginCopy)[keyof typeof loginCopy]

export function StellarLoginShell({tenantId, children}: {
  readonly tenantId?: string
  readonly children: (copy: LoginCopy) => ReactNode
}) {
  const [language, setLanguage] = useState<keyof typeof loginCopy>('zh')
  const copy = loginCopy[language]

  return (
    <ConfigProvider theme={loginTheme} locale={antdLocales[language]}>
      <main className="stellar-login" lang={copy.locale}>
        <Aurora />
        <Starfield />
        <SpotlightCard>
          <div className="stellar-login-brand">
            <div className="stellar-brand-lockup">
              <StellarMark />
              <div className="stellar-brand-name">
                {copy.brand}
                {language === 'zh' && <span lang="en">Stellar Enclosure</span>}
              </div>
            </div>
            <OrbitalAtlas />
            <p className="stellar-identity-name">{copy.identity}</p>
            <ul className="stellar-security" aria-label={copy.security}>
              <li><SafetyCertificateOutlined aria-hidden="true" /> {copy.oidc}</li>
              <li><LockOutlined aria-hidden="true" /> PKCE</li>
              <li><ApartmentOutlined aria-hidden="true" /> {copy.isolation}</li>
            </ul>
          </div>
          <div className="stellar-login-content">
            <button className="stellar-language" type="button" aria-label={copy.language}
              onClick={() => setLanguage((current) => current === 'zh' ? 'en' : 'zh')}>
              <GlobalOutlined aria-hidden="true" />
              <span lang={language === 'zh' ? 'en' : 'zh-CN'}>{language === 'zh' ? 'English' : '简体中文'}</span>
            </button>
            <div className="stellar-login-pane">
              {tenantId && <p className="stellar-tenant">{copy.tenant} <span>{tenantId}</span></p>}
              {children(copy)}
            </div>
          </div>
        </SpotlightCard>
      </main>
    </ConfigProvider>
  )
}

import {cleanup, fireEvent, render, screen, within} from '@testing-library/react'
import {afterEach, describe, expect, it} from 'vitest'
import {readTenantLoginContext, TenantLoginPage, type TenantLoginContext} from './TenantLoginPage'

const context: TenantLoginContext = {
  action: '/tenants/119667689788309504/login',
  csrfToken: 'test-csrf',
  tenantId: '119667689788309504',
  error: null,
}

afterEach(cleanup)

describe('tenant issuer login', () => {
  it.each([context.action, '/login'])('keeps credentials and interaction CSRF in a native POST to %s', action => {
    const loginContext = readTenantLoginContext(JSON.stringify({...context, action}), action)
    expect(loginContext).not.toBeNull()
    render(<TenantLoginPage context={loginContext!} />)

    const username = screen.getByLabelText('账号')
    const password = screen.getByLabelText('密码')
    const form = username.closest('form')!
    expect(form).toHaveAttribute('action', action)
    expect(form.method).toBe('post')
    expect(form.enctype).toBe('application/x-www-form-urlencoded')
    expect(username).toBeRequired()
    expect(username).toHaveAttribute('maxlength', '128')
    expect(password).toBeRequired()
    expect(password).toHaveAttribute('maxlength', '1024')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
    expect(password).toHaveAttribute('type', 'password')

    fireEvent.change(username, {target: {value: 'tenant-user'}})
    fireEvent.change(password, {target: {value: 'example-secret'}})
    expect(Object.fromEntries(new FormData(form))).toEqual({
      username: 'tenant-user', password: 'example-secret', _csrf: 'test-csrf',
    })

    expect(within(form).getByRole('button', {name: '登录'})).toHaveAttribute('type', 'submit')
    expect(fireEvent.submit(form)).toBe(true)
    expect(within(form).getByRole('button', {name: '登录中'})).toBeInTheDocument()
    expect(fireEvent.submit(form)).toBe(false)
    expect(new FormData(form).get('password')).toBe('example-secret')
  })

  it('translates the bounded error and exposes an operable password visibility toggle', () => {
    render(<TenantLoginPage context={{...context, error: 'invalid_credentials'}} />)

    expect(screen.getByRole('alert')).toHaveTextContent('登录失败')
    fireEvent.click(screen.getByRole('button', {name: 'Switch to English'}))
    expect(screen.getByRole('main')).toHaveAttribute('lang', 'en')
    expect(screen.getByRole('alert')).toHaveTextContent('Sign-in failed')
    expect(screen.getByText(context.tenantId)).toBeVisible()
    const password = screen.getByLabelText('Password', {selector: 'input'})
    fireEvent.keyDown(screen.getByRole('button', {name: /show password/i}), {key: 'Enter'})
    expect(password).toHaveAttribute('type', 'text')
    fireEvent.click(screen.getByRole('button', {name: /hide password/i}))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('rejects malformed context, cross-origin actions and cross-tenant paths', () => {
    expect(readTenantLoginContext(JSON.stringify(context), context.action)).toEqual(context)
    expect(readTenantLoginContext('malformed', context.action)).toBeNull()
    expect(readTenantLoginContext(JSON.stringify({...context, action: '//example.test/login'}), context.action)).toBeNull()
    expect(readTenantLoginContext(JSON.stringify(context), '/tenants/2/login')).toBeNull()
    expect(readTenantLoginContext(JSON.stringify({...context, error: 'unrecognized'}), context.action)).toBeNull()
  })

  it.each(['/sign-in', '/login/', '/log%69n', '/tenants/2/login', 'https://other.example/login'])(
    'rejects an unapproved path even when the page and form action match: %s', action => {
      expect(readTenantLoginContext(JSON.stringify({...context, action}), action)).toBeNull()
    },
  )

  it('rejects a form action for a different realm path and a missing interaction CSRF token', () => {
    expect(readTenantLoginContext(JSON.stringify({...context, action: '/login'}), context.action)).toBeNull()
    expect(readTenantLoginContext(JSON.stringify(context), '/login')).toBeNull()
    expect(readTenantLoginContext(JSON.stringify({...context, action: '/login', csrfToken: undefined}), '/login')).toBeNull()
    expect(readTenantLoginContext(JSON.stringify({...context, csrfToken: ''}), context.action)).toBeNull()
    expect(readTenantLoginContext(JSON.stringify({...context, action: '/login', tenantId: 'another-realm'}), '/login')).toBeNull()
  })
})

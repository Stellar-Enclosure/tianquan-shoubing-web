import {ApiError} from '@stellar-enclosure/stellar-enclosure-web-shared'
import type {BackendFieldCatalog} from '@stellar-enclosure/stellar-enclosure-web-shared/permissions'
import {authorizationFixture} from '../../test/permissionFixtures'
import {FieldCatalogContext} from '../../permissions/FieldCatalog'
import {inputFields} from '../../permissions/fieldReferences'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UserListPage } from './UserListPage'

const state = vi.hoisted(() => ({
  bootstrap: null as ReturnType<typeof authorizationFixture> | null,
  request: vi.fn(),
}))

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    loading: false,
    bootstrap: state.bootstrap,
  }),
  httpClient: { request: state.request },
}))

vi.mock('../../auth/authTransport', () => ({httpClient: {request: state.request}}))

const read = 'tianquan-shoubing:identity-user:read'
const create = 'tianquan-shoubing:identity-user:create'
const update = 'tianquan-shoubing:identity-user:update'
const profileFields = ['mobile', 'email', 'avatarUrl', 'gender']
const userField = (type: string, field: string) => `tianquan-shoubing.field.${type}.${field}`

const user = {
  subject: 'alice-sub',
  username: 'alice',
  displayName: 'Alice',
  status: 'ACTIVE',
  failedLoginCount: 0,
  version: 1,
  lastLoginAt: '2026-08-27T01:00:00Z',
  mobile: '+8613800138000',
  email: 'alice@example.com',
  avatarUrl: 'https://images.example.com/alice.png',
  gender: 'FEMALE',
}

const renderPage = (initialEntry = '/users?page=2&size=20', unavailableField?: string) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const {snapshot} = state.bootstrap!
  const fields: BackendFieldCatalog['fields'] = Object.fromEntries([
    ...[...new Set([...inputFields.CreateIdentityUserDTO, ...profileFields.map(field => userField('CreateIdentityUserDTO', field))])]
      .map(key => [key, {access: 'PROTECTED', inputBinding: true, fieldPolicy: {valueType: 'STRING', write: {mode: 'ALL', codes: [create]}}}]),
    ...[...new Set([...inputFields.UpdateIdentityUserDTO, ...profileFields.map(field => userField('UpdateIdentityUserDTO', field))])]
      .map(key => [key, {access: 'PROTECTED', inputBinding: true, fieldPolicy: {valueType: 'STRING', write: {mode: 'ALL', codes: [update]}}}]),
    ...profileFields.map(field => [userField('IdentityUserVO', field), {access: 'PROTECTED', inputBinding: false, fieldPolicy: {valueType: 'STRING', plainRead: {mode: 'ALL', codes: [read]}}}]),
  ].filter(([key]) => key !== unavailableField))
  const catalog = {catalogScope: snapshot.catalogScope, catalogVersion: snapshot.catalogVersion, fields}
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <FieldCatalogContext.Provider value={catalog}>
          <UserListPage />
        </FieldCatalogContext.Provider>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const LocationProbe = () => <output data-testid="location-search">{useLocation().search}</output>

beforeEach(() => {
  state.bootstrap = authorizationFixture([read, create, update], {tenantId: '1', subject: 'admin-sub'})
  state.request.mockReset().mockImplementation((path: string, options?: RequestInit) => {
    if (path.includes('/api/v1/tianquan-shoubing/users?')) {
      return Promise.resolve({ content: [user], page: 2, size: 20, totalElements: 41, totalPages: 3 })
    }
    if (path === '/api/v1/tianquan-shoubing/users' && options?.method === 'POST') {
      return Promise.resolve({ ...user, subject: 'new-sub', oneTimePassword: 'one-time-password' })
    }
    if (path === '/api/v1/tianquan-shoubing/users/alice-sub' && options?.method === 'PATCH') {
      return Promise.resolve({...user, ...JSON.parse(String(options.body)), version: 2})
    }
    if (path === '/api/v1/tianquan-shoubing/users') return Promise.resolve([user])
    return Promise.reject(new Error(`Unexpected request: ${path}`))
  })
})

afterEach(cleanup)

const openEdit = async () => {
  await screen.findByText('alice')
  fireEvent.click(screen.getByRole('button', {name: /编辑/}))
}

const confirmButton = () => within(screen.getByRole('dialog', {name: /创建全局身份用户|编辑用户/}))
  .getByRole('button', {name: /确\s*定|OK/})
const submit = () => fireEvent.click(confirmButton())

const selectGender = async (label: string) => {
  fireEvent.mouseDown(screen.getByRole('combobox', {name: '性别'}))
  fireEvent.click(await screen.findByText(label, {selector: '.ant-select-item-option-content'}))
}

const expectPatch = (data: Record<string, unknown>) => waitFor(() => {
  const request = state.request.mock.calls.find(([, options]) => options?.method === 'PATCH')
  expect(request?.[0]).toBe('/api/v1/tianquan-shoubing/users/alice-sub')
  expect(JSON.parse(request?.[1].body)).toEqual(data)
})

describe('Identity user administration', () => {
  it('renders server total and resets page when the filter changes', async () => {
    renderPage()

    expect(await screen.findByText('alice')).toBeInTheDocument()
    expect(screen.getByText('共 41 条')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: '用户' }), { target: { value: 'alice' } })
    fireEvent.click(screen.getByRole('button', { name: /查\s*询/ }))

    await waitFor(() => expect(screen.getByTestId('location-search')).toHaveTextContent('page=0'))
    expect(state.request).toHaveBeenCalledWith(expect.stringContaining('query=alice'))
  })

  it('keeps one-time password out of the URL', async () => {
    renderPage('/users')

    await screen.findByText('alice')
    fireEvent.click(screen.getByRole('button', { name: /创建用户/ }))
    fireEvent.change(screen.getByLabelText('用户名'), { target: { value: 'new-user' } })
    fireEvent.change(screen.getByLabelText('显示名'), { target: { value: 'New User' } })
    fireEvent.click(screen.getAllByRole('button', { name: /确定|OK/ }).at(-1)!)

    await waitFor(() => expect(screen.getByText('one-time-password')).toBeInTheDocument())
    expect(window.location.href).not.toContain('one-time-password')
  })

  it('shows authorized profile values and creates an account with the four optional fields', async () => {
    renderPage('/users')
    expect(await screen.findByText(user.mobile)).toBeInTheDocument()
    expect(screen.getByText(user.email)).toBeInTheDocument()
    expect(screen.getByText('女')).toBeInTheDocument()
    expect(screen.getByAltText('')).toHaveAttribute('src', user.avatarUrl)

    fireEvent.click(screen.getByRole('button', {name: /创建用户/}))
    fireEvent.change(screen.getByLabelText('用户名'), {target: {value: 'new-user'}})
    fireEvent.change(screen.getByLabelText('显示名'), {target: {value: 'New User'}})
    const phone = screen.getByLabelText('手机号')
    expect(phone).toHaveAttribute('type', 'tel')
    fireEvent.change(phone, {target: {value: '+44 7911 123456'}})
    fireEvent.change(screen.getByLabelText('邮箱'), {target: {value: 'new@example.com'}})
    fireEvent.change(screen.getByLabelText('头像链接'), {target: {value: 'https://images.example.com/new.png'}})
    await selectGender('未公开')
    submit()

    await waitFor(() => {
      const request = state.request.mock.calls.find(([, options]) => options?.method === 'POST')
      expect(JSON.parse(request?.[1].body)).toEqual({
        username: 'new-user', displayName: 'New User', mobile: '+44 7911 123456',
        email: 'new@example.com', avatarUrl: 'https://images.example.com/new.png', gender: 'UNDISCLOSED',
      })
    })
  })

  it('keeps untouched fields out of PATCH and submits profile changes with the original version', async () => {
    renderPage('/users')
    await openEdit()
    expect(screen.getByLabelText('手机号')).toHaveValue(user.mobile)
    expect(screen.getByLabelText('邮箱')).toHaveValue(user.email)
    expect(screen.getByLabelText('头像链接')).toHaveValue(user.avatarUrl)
    fireEvent.change(screen.getByLabelText('显示名'), {target: {value: 'Alice Updated'}})
    fireEvent.change(screen.getByLabelText('邮箱'), {target: {value: 'updated@example.com'}})
    submit()

    await expectPatch({displayName: 'Alice Updated', status: 'ACTIVE', expectedVersion: 1, email: 'updated@example.com'})
  })

  it('sends an explicit empty string when clearing stored profile values', async () => {
    renderPage('/users')
    await openEdit()
    for (const label of ['手机号', '邮箱', '头像链接']) {
      fireEvent.change(screen.getByLabelText(label), {target: {value: ''}})
    }
    await selectGender('未设置')
    submit()

    await expectPatch({
      displayName: 'Alice', status: 'ACTIVE', expectedVersion: 1, mobile: '', email: '', avatarUrl: '', gender: '',
    })
  })

  it.each([
    ['创建用户', 'CreateIdentityUserDTO', 'POST'],
    ['编辑', 'UpdateIdentityUserDTO', 'PATCH'],
  ])('disables %s when the backend field catalog lacks an input binding', async (action, dto, method) => {
    renderPage('/users', userField(dto, 'email'))
    await screen.findByText('alice')
    fireEvent.click(screen.getByRole('button', {name: new RegExp(action)}))
    expect(screen.getByLabelText('显示名')).toBeDisabled()
    expect(screen.getByLabelText('邮箱')).toBeDisabled()
    expect(confirmButton()).toBeDisabled()
    submit()
    expect(state.request.mock.calls.some(([, options]) => options?.method === method)).toBe(false)
  })

  it('hides profile values without a current read projection and omits them when editing other fields', async () => {
    renderPage('/users', userField('IdentityUserVO', 'email'))
    await openEdit()
    expect(screen.queryByText(user.email)).not.toBeInTheDocument()
    expect(screen.getByLabelText('邮箱')).toHaveValue('')
    fireEvent.change(screen.getByLabelText('显示名'), {target: {value: 'Alice Updated'}})
    submit()
    await expectPatch({displayName: 'Alice Updated', status: 'ACTIVE', expectedVersion: 1})
  })

  it('keeps a rejected draft visible and reloads the list before another edit on HTTP 409', async () => {
    state.request.mockImplementation((path: string, options?: RequestInit) => {
      if (options?.method === 'PATCH') return Promise.reject(new ApiError('request conflicts with current state', 409, 'CONFLICT'))
      if (path === '/api/v1/tianquan-shoubing/users') return Promise.resolve([user])
      return Promise.reject(new Error(`Unexpected request: ${path}`))
    })
    renderPage('/users')
    await openEdit()
    fireEvent.change(screen.getByLabelText('显示名'), {target: {value: 'Alice Updated'}})
    submit()

    expect(await screen.findByText(/账号资料已变化/)).toBeInTheDocument()
    expect(screen.getByLabelText('显示名')).toHaveValue('Alice Updated')
    expect(confirmButton()).toBeDisabled()
    expect(state.request.mock.calls.filter(([, options]) => !options?.method)).toHaveLength(2)
  })

  it('keeps invalid email and avatar inputs visible without submitting them', async () => {
    renderPage('/users')
    await openEdit()
    fireEvent.change(screen.getByLabelText('邮箱'), {target: {value: 'not-an-email'}})
    fireEvent.change(screen.getByLabelText('头像链接'), {target: {value: 'https://user@example.com/alice.png'}})
    submit()

    expect(await screen.findByText('请输入有效邮箱')).toBeInTheDocument()
    expect(screen.getByText('请输入不含账号信息的 HTTP 或 HTTPS 链接')).toBeInTheDocument()
    expect(screen.getByLabelText('邮箱')).toHaveValue('not-an-email')
    expect(state.request.mock.calls.some(([, options]) => options?.method === 'PATCH')).toBe(false)
  })
})

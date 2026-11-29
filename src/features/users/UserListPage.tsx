import {FieldCatalogContext, useWritableFields} from '../../permissions/FieldCatalog'
import {identityUserProfileFields} from '../../permissions/fieldReferences'
import {useResourcePermission} from '../../permissions/useResourcePermission'
import {Alert, Avatar, Button, Col, Form, Input, message, Modal, Row, Select, Space, Table, Tag, Typography} from 'antd'
import {CloseCircleFilled, EditOutlined, LockOutlined, PlusOutlined, ReloadOutlined, StopOutlined, UserOutlined} from '@ant-design/icons'
import {useContext, useState} from 'react'
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import {useSearchParams} from 'react-router-dom'
import {httpClient, useAuth} from '../../auth/AuthContext'
import {ApiError, classifyApiError, WorkspaceList, useEmbeddedWorkbench} from '@stellar-enclosure/stellar-enclosure-web-shared'
import {evaluateFieldAccess} from '@stellar-enclosure/stellar-enclosure-web-shared/permissions'
import {normalizePage} from '../../api/page'
import type {
  CreateIdentityUserDTO,
  CreatedIdentityUserVO,
  IdentityListFilter,
  IdentityProfileGender,
  IdentityUserPageVO,
  IdentityUserVO,
  ResetPasswordVO,
  UpdateIdentityUserDTO,
} from '../../api/types'

const STATUS_COLORS: Record<string, string> = {
    ACTIVE: 'green',
    LOCKED: 'red',
    DISABLED: 'default',
    PASSWORD_EXPIRED: 'orange',
}

const PAGE_SIZE = 20

type UserFilterForm = Pick<IdentityListFilter, 'query' | 'status'>
type UserProfileForm = Pick<UpdateIdentityUserDTO, 'mobile' | 'email' | 'avatarUrl' | 'gender'>
type CreateUserForm = Pick<CreateIdentityUserDTO, 'username' | 'displayName'> & UserProfileForm
type EditUserForm = Pick<UpdateIdentityUserDTO, 'displayName' | 'status'> & UserProfileForm

const GENDER_LABELS: Record<IdentityProfileGender, string> = {
  MALE: '男',
  FEMALE: '女',
  UNDISCLOSED: '未公开',
}

const isAvatarUrl = (address?: string | null): address is string => {
  if (!address || !/^https?:\/\//i.test(address)) return false
  try {
    const url = new URL(address)
    return Boolean(url.hostname && !url.username && !url.password)
  } catch {
    return false
  }
}

const AccountAvatar = ({url}: {url?: string | null}) => {
  const [unavailable, setUnavailable] = useState(false)
  return (
    <Avatar size={26} icon={<UserOutlined aria-hidden="true"/>} src={!unavailable && isAvatarUrl(url) ? (
      <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setUnavailable(true)}/>
    ) : undefined}/>
  )
}

const ProfileFormItems = () => (
  <>
    <Row gutter={16}>
      <Col xs={24} sm={15}>
        <Form.Item name="mobile" label="手机号" extra="默认中国大陆区号，国际号码请填写 + 和区号。">
          <Input type="tel" maxLength={64} allowClear={{clearIcon: <CloseCircleFilled aria-label="清空手机号"/>}}/>
        </Form.Item>
      </Col>
      <Col xs={24} sm={9}>
        <Form.Item name="gender" label="性别">
          <Select placeholder="未设置" options={[
            {label: '未设置', value: ''},
            ...Object.entries(GENDER_LABELS).map(([value, label]) => ({value, label})),
          ]}/>
        </Form.Item>
      </Col>
    </Row>
    <Form.Item name="email" label="邮箱" rules={[{
      type: 'email', transform: (value?: string) => value?.trim(), message: '请输入有效邮箱',
    }]}>
      <Input type="email" maxLength={254} allowClear={{clearIcon: <CloseCircleFilled aria-label="清空邮箱"/>}}/>
    </Form.Item>
    <Form.Item name="avatarUrl" label="头像链接" rules={[{
      validator: (_, value?: string) => !value?.trim() || isAvatarUrl(value.trim())
        ? Promise.resolve()
        : Promise.reject(new Error('请输入不含账号信息的 HTTP 或 HTTPS 链接')),
    }]}>
      <Input type="url" maxLength={2048} allowClear={{clearIcon: <CloseCircleFilled aria-label="清空头像链接"/>}}/>
    </Form.Item>
  </>
)

const changedProfileValue = (value?: string | null, previous?: string | null) => {
  const next = value?.trim() ?? ''
  return next === (previous ?? '') ? undefined : next
}

const profileErrorMessage = (error: unknown) => {
  if (error instanceof ApiError && error.status === 400) {
    return '请核对必填项与手机号、邮箱、头像链接的格式后重试。'
  }
  return classifyApiError(error).title
}

const readUserFilter = (searchParams: URLSearchParams): IdentityListFilter => {
  const pageValue = Number.parseInt(searchParams.get('page') ?? '0', 10)
  const sizeValue = Number.parseInt(searchParams.get('size') ?? String(PAGE_SIZE), 10)

  return {
    page: Number.isInteger(pageValue) && pageValue >= 0 ? pageValue : 0,
    size: Number.isInteger(sizeValue) && sizeValue > 0 ? sizeValue : PAGE_SIZE,
    query: searchParams.get('query')?.trim() || undefined,
    status: searchParams.get('status') || undefined,
  }
}

const buildUserQuery = (filter: IdentityListFilter, includePaging: boolean): string => {
  const query = new URLSearchParams()
  if (includePaging) {
    query.set('page', String(filter.page))
    query.set('size', String(filter.size))
  }
  if (filter.query) query.set('query', filter.query)
  if (filter.status) query.set('status', filter.status)
  return query.toString()
}

const toUserSearchParams = ({page, size, query, status}: IdentityListFilter): URLSearchParams => {
  const searchParams = new URLSearchParams({page: String(page), size: String(size)})
  if (query?.trim()) searchParams.set('query', query.trim())
  if (status) searchParams.set('status', status)
  return searchParams
}

export const UserListPage = () => {
  const createWritable = useWritableFields('CreateIdentityUserDTO')
  const updateWritable = useWritableFields('UpdateIdentityUserDTO')

  const queryClient = useQueryClient()
  const { has } = useResourcePermission()
  const canCreate = has('tianquan-shoubing.button.UserListPage.create1')
  const canUpdate = has('tianquan-shoubing.button.UserListPage.update1')
  const {bootstrap} = useAuth()
  const catalog = useContext(FieldCatalogContext)
  const canReadProfile = (field: keyof typeof identityUserProfileFields) =>
    evaluateFieldAccess(identityUserProfileFields[field], catalog, bootstrap?.snapshot ?? null, bootstrap?.binding ?? null).read === 'PLAIN'
  const profileAccess = {
    mobile: canReadProfile('mobile'),
    email: canReadProfile('email'),
    avatarUrl: canReadProfile('avatarUrl'),
    gender: canReadProfile('gender'),
  }
  const [searchParams, setSearchParams] = useSearchParams()
    const [createOpen, setCreateOpen] = useState(false)
    const [editUser, setEditUser] = useState<IdentityUserVO | null>(null)
    const [filterForm] = Form.useForm<UserFilterForm>()
    const [createForm] = Form.useForm<CreateUserForm>()
    const [editForm] = Form.useForm<EditUserForm>()
  const [messageApi, contextHolder] = message.useMessage()
  const [modalApi, modalHolder] = Modal.useModal()
  const submitted = readUserFilter(searchParams)
  const requestQuery = buildUserQuery(submitted, searchParams.has('page') || searchParams.has('size'))

  const usersQuery = useQuery({
    queryKey: ['tianquan-shoubing', 'users', requestQuery],
      queryFn: () => httpClient
        .request<IdentityUserVO[] | IdentityUserPageVO>(`/api/v1/tianquan-shoubing/users${requestQuery ? `?${requestQuery}` : ''}`)
        .then(normalizePage),
  })

  const createMutation = useMutation({
      mutationFn: (v: CreateIdentityUserDTO) =>
          httpClient.request<CreatedIdentityUserVO>('/api/v1/tianquan-shoubing/users', {
        method: 'POST',
              body: JSON.stringify(v),
      }),
    onSuccess: async (result) => {
        setCreateOpen(false)
        createForm.resetFields()
        await queryClient.invalidateQueries({queryKey: ['tianquan-shoubing', 'users']})
        modalApi.success({
            title: '用户已创建',
            content: (
                <div>
                    <p>用户：<Typography.Text code>{result.subject}</Typography.Text></p>
                    <p>一次性密码：<Typography.Text code copyable>{result.oneTimePassword}</Typography.Text></p>
                    <Typography.Text type="danger">关闭此窗口后密码不再显示</Typography.Text>
                </div>
            ),
        })
    },
      onError: (err) => {
          messageApi.error(err instanceof ApiError && err.status === 409
            ? '用户名或手机号已被使用，请核对后重试。'
            : profileErrorMessage(err))
      },
  })

    const editMutation = useMutation({
        mutationFn: ({subject, data}: {
            subject: string
            data: UpdateIdentityUserDTO
        }) =>
            httpClient.request<IdentityUserVO>(`/api/v1/tianquan-shoubing/users/${encodeURIComponent(subject)}`, {
                method: 'PATCH',
                body: JSON.stringify(data),
            }),
        onSuccess: async () => {
            setEditUser(null)
            editForm.resetFields()
      await queryClient.invalidateQueries({ queryKey: ['tianquan-shoubing', 'users'] })
            messageApi.success('用户已更新')
    },
        onError: (err) => {
            if (err instanceof ApiError && err.status === 409) {
                void queryClient.invalidateQueries({queryKey: ['tianquan-shoubing', 'users']})
            } else {
                messageApi.error(profileErrorMessage(err))
            }
        },
  })
  const editConflict = editMutation.error instanceof ApiError && editMutation.error.status === 409

  const resetPasswordMutation = useMutation({
    mutationFn: (subject: string) =>
        httpClient.request<ResetPasswordVO>(`/api/v1/tianquan-shoubing/users/${encodeURIComponent(subject)}/password-reset`, {method: 'POST'}),
      onSuccess: (result) => {
          Modal.success({
              title: '密码已重置',
              content: <Typography.Text code copyable>{result.oneTimePassword}</Typography.Text>,
          })
      },
      onError: (err) => {
          messageApi.error(err instanceof Error ? err.message : '重置失败')
      },
  })

  const revokeMutation = useMutation({
    mutationFn: (subject: string) =>
      httpClient.request(`/api/v1/tianquan-shoubing/users/${encodeURIComponent(subject)}/revoke-all`, { method: 'POST' }),
    onSuccess: async () => {
        messageApi.success('该用户全部会话已撤销')
      await queryClient.invalidateQueries({ queryKey: ['tianquan-shoubing', 'users'] })
    },
      onError: (err) => {
          messageApi.error(err instanceof Error ? err.message : '撤销失败')
      },
  })

    const openEdit = (user: IdentityUserVO) => {
        editMutation.reset()
        const profile = {
            mobile: profileAccess.mobile ? user.mobile ?? '' : '',
            email: profileAccess.email ? user.email ?? '' : '',
            avatarUrl: profileAccess.avatarUrl ? user.avatarUrl ?? '' : '',
            gender: profileAccess.gender ? user.gender ?? '' : '',
        } satisfies UserProfileForm
        setEditUser({...user,
            mobile: profile.mobile,
            email: profile.email,
            avatarUrl: profile.avatarUrl,
            gender: profile.gender || null,
        })
        editForm.setFieldsValue({displayName: user.displayName, status: user.status, ...profile})
    }

  const {embedded} = useEmbeddedWorkbench()

  return (
    <>
      {contextHolder}
      {modalHolder}
      <WorkspaceList
        ariaLabel="全局身份用户"
        filters={
          <Form<UserFilterForm>
              form={filterForm}
              layout="inline"
              initialValues={{query: submitted.query, status: submitted.status}}
              onFinish={(values) => {
                  setSearchParams(toUserSearchParams({
                      page: 0,
                      size: PAGE_SIZE,
                      query: values.query,
                      status: values.status,
                  }))
              }}
          >
              <Form.Item name="query" label="用户">
                  <Input allowClear placeholder="用户名/显示名"/>
              </Form.Item>
              <Form.Item name="status" label="状态">
                  <Select
                      allowClear
                      placeholder="全部"
                      options={Object.keys(STATUS_COLORS).map((status) => ({label: status, value: status}))}
                      style={{width: 160}}
                  />
              </Form.Item>
              <Form.Item>
                  <Space>
                      <Button type="primary" htmlType="submit">查询</Button>
                      <Button onClick={() => {
                          filterForm.resetFields()
                          setSearchParams(toUserSearchParams({page: 0, size: PAGE_SIZE}))
                      }}>重置</Button>
                  </Space>
              </Form.Item>
          </Form>
        }
        toolbar={
            <Space style={{width: '100%', justifyContent: 'space-between'}} wrap>
                {!embedded ? <Typography.Text strong>全局身份用户</Typography.Text> : <span />}
                <Space>
                    <Button icon={<ReloadOutlined/>} onClick={() => {
                        void usersQuery.refetch()
                    }}>刷新</Button>
                    {canCreate && (
                        <Button type="primary" icon={<PlusOutlined/>} onClick={() => setCreateOpen(true)}>创建用户</Button>
                    )}
                </Space>
            </Space>
        }
        pageState={{
            loading: usersQuery.isPending,
            error: usersQuery.error,
            empty: usersQuery.data?.content.length === 0,
            emptyDescription: '暂无用户',
            onRetry: () => {
                void usersQuery.refetch()
            },
        }}
        table={
          <Table<IdentityUserVO>
            rowKey="subject"
            dataSource={usersQuery.data?.content ?? []}
            pagination={false}
            scroll={{x: 1180}}
            columns={[
              {
                  title: '用户名', dataIndex: 'username', ellipsis: true,
                  render: (username: string, row) => {
                      const avatarUrl = profileAccess.avatarUrl ? row.avatarUrl : undefined
                      return <Space size={8}><AccountAvatar key={avatarUrl} url={avatarUrl}/>{username}</Space>
                  },
              },
              { title: '显示名', dataIndex: 'displayName', ellipsis: true },
              {
                  title: '联系方式', key: 'contact', width: 190,
                  render: (_, row) => {
                      const mobile = profileAccess.mobile ? row.mobile : undefined
                      const email = profileAccess.email ? row.email : undefined
                      if (!mobile && !email) return '—'
                      return (
                          <div style={{display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)'}}>
                              {mobile && <Typography.Text>{mobile}</Typography.Text>}
                              {email && <Typography.Text type={mobile ? 'secondary' : undefined}
                                  ellipsis={{tooltip: email}}>{email}</Typography.Text>}
                          </div>
                      )
                  },
              },
              {
                  title: '性别', dataIndex: 'gender', width: 76,
                  render: (gender?: IdentityProfileGender | null) => profileAccess.gender && gender
                    ? GENDER_LABELS[gender] ?? '—'
                    : '—',
              },
              {
                  title: '状态', dataIndex: 'status', width: 144,
                  render: (v: string) => <Tag color={STATUS_COLORS[v] ?? 'default'}>{v}</Tag>,
              },
                {title: '登录失败', dataIndex: 'failedLoginCount', width: 90},
                {title: '最后登录', dataIndex: 'lastLoginAt', width: 180, ellipsis: true, render: (v?: string) => v ?? '-'},
                {
                    title: '操作', width: 260,
                    render: (_: unknown, row: IdentityUserVO) => (
                        <Space size="small">
                            {canUpdate && (
                                <Button size="small" icon={<EditOutlined/>} onClick={() => openEdit(row)}>编辑</Button>
                            )}
                            {has('tianquan-shoubing.button.UserListPage.password-reset1') && (
                                <Button size="small" icon={<LockOutlined/>}
                                        onClick={() => resetPasswordMutation.mutate(row.subject)}>重置密码</Button>
                            )}
                            {has('tianquan-shoubing.button.UserListPage.revoke-all1') && (
                                <Button size="small" danger icon={<StopOutlined/>}
                                        onClick={() => revokeMutation.mutate(row.subject)}>撤销会话</Button>
                            )}
                  </Space>
                ),
              },
            ]}
          />
        }
        pagination={{
            mode: 'page',
            current: (usersQuery.data?.page ?? submitted.page) + 1,
            pageSize: usersQuery.data?.size || submitted.size,
            total: usersQuery.data?.totalElements ?? 0,
            showSizeChanger: false,
            onChange: (page, size) => {
                setSearchParams(toUserSearchParams({...submitted, page: page - 1, size}))
            },
        }}
        footer={`共 ${usersQuery.data?.totalElements ?? 0} 条`}
      />

        {/* Create Modal */}
      <Modal okButtonProps={{disabled: !canCreate || !createWritable}}
        title="创建全局身份用户"
        open={createOpen}
        confirmLoading={createMutation.isPending}
        cancelButtonProps={{disabled: createMutation.isPending}}
        styles={{body: {maxHeight: '60dvh', overflowY: 'auto'}}}
        onCancel={() => {
            if (createMutation.isPending) return
            setCreateOpen(false)
            createForm.resetFields()
        }}
        onOk={() => createForm.submit()}
        centered
        destroyOnHidden
      >
          <Form name="create-identity-user" disabled={!canCreate || !createWritable || createMutation.isPending} form={createForm} layout="vertical"
              preserve={false} scrollToFirstError={{focus: true}} onFinish={(values) => {
                  if (!canCreate || !createWritable || createMutation.isPending) return
                  createMutation.mutate({
                      username: values.username, displayName: values.displayName,
                      mobile: values.mobile?.trim() || undefined,
                      email: values.email?.trim() || undefined,
                      avatarUrl: values.avatarUrl?.trim() || undefined,
                      gender: values.gender || undefined,
                  })
              }}>
              <Form.Item name="username" label="用户名" rules={[{required: true, message: '请输入用户名'}]}>
                  <Input autoComplete="off"/>
              </Form.Item>
              <Form.Item name="displayName" label="显示名" rules={[{required: true, message: '请输入显示名'}]}>
                  <Input/>
              </Form.Item>
              <ProfileFormItems/>
          </Form>
      </Modal>

        {/* Edit Modal */}
        <Modal okButtonProps={{disabled: !canUpdate || !updateWritable || editConflict}}
            title={`编辑用户：${editUser?.username ?? ''}`}
            open={!!editUser}
            confirmLoading={editMutation.isPending}
            cancelButtonProps={{disabled: editMutation.isPending}}
            styles={{body: {maxHeight: '60dvh', overflowY: 'auto'}}}
            onCancel={() => {
                if (editMutation.isPending) return
                setEditUser(null)
                editForm.resetFields()
            }}
            onOk={() => editForm.submit()}
            centered
            destroyOnHidden
        >
            {editConflict && <Alert type="warning" showIcon style={{marginBottom: 16}}
                title="账号资料已变化，或手机号已被占用。请关闭窗口并重新打开编辑。"/>}
            <Form name="edit-identity-user" disabled={!canUpdate || !updateWritable || editMutation.isPending} form={editForm} layout="vertical"
                preserve={false} scrollToFirstError={{focus: true}} onFinish={(values) => {
                    if (!editUser || !canUpdate || !updateWritable || editMutation.isPending || editConflict) return
                    const gender = values.gender ?? ''
                    editMutation.mutate({
                        subject: editUser.subject,
                        data: {
                            displayName: values.displayName,
                            status: values.status,
                            expectedVersion: editUser.version,
                            mobile: changedProfileValue(values.mobile, editUser.mobile),
                            email: changedProfileValue(values.email, editUser.email),
                            avatarUrl: changedProfileValue(values.avatarUrl, editUser.avatarUrl),
                            gender: gender === (editUser.gender ?? '') ? undefined : gender,
                        },
                    })
                }}>
                <Form.Item name="displayName" label="显示名" rules={[{required: true, message: '请输入显示名'}]}>
                    <Input/>
                </Form.Item>
                <Form.Item name="status" label="状态" rules={[{required: true}]}>
                    <Select options={[
                        {label: 'ACTIVE', value: 'ACTIVE'},
                        {label: 'DISABLED', value: 'DISABLED'},
                        {label: 'LOCKED', value: 'LOCKED'},
                    ]}/>
                </Form.Item>
                <ProfileFormItems/>
        </Form>
      </Modal>
    </>
  )
}

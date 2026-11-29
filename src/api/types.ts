// ─── Auth Bootstrap ───────────────────────────────────────────────
import type { IdentityPage } from './page'

export interface IdentityProfileView {
    readonly subject: string
    readonly tenantId: string
    readonly issuedAt?: string
    readonly expiresAt?: string
}

// ─── Identity Users ──────────────────────────────────────────────
export type IdentityProfileGender = 'MALE' | 'FEMALE' | 'UNDISCLOSED'

interface IdentityProfileFields {
  mobile?: string | null
  email?: string | null
  avatarUrl?: string | null
  gender?: IdentityProfileGender | null
}

export interface IdentityUserVO extends Readonly<IdentityProfileFields> {
  readonly subject: string
  readonly username: string
  readonly displayName: string
  readonly status: string
  readonly failedLoginCount: number
  readonly lockedUntil?: string
  readonly lastLoginAt?: string
  readonly version: number
}

export type IdentityUserPageVO = IdentityPage<IdentityUserVO>

export interface CreatedIdentityUserVO extends Pick<IdentityUserVO, 'subject' | 'username' | 'displayName' | 'status'> {
    readonly oneTimePassword: string
}

export interface ResetPasswordVO {
    readonly subject: string
  readonly oneTimePassword: string
    readonly mustChangePassword: boolean
}

export interface CreateIdentityUserDTO extends IdentityProfileFields {
    username: string
    displayName: string
}

export interface UpdateIdentityUserDTO extends Omit<IdentityProfileFields, 'gender'> {
    displayName: string
    status: string
    expectedVersion: number
    /** Global profile fields retain their values when omitted or null and clear on an empty string. */
    gender?: IdentityProfileGender | '' | null
}

// ─── Tianquan-Shoubing Tenants and Memberships ─────────────────────────────────
export type TenantStatus = 'INITIALIZING' | 'ACTIVE' | 'SUSPENDED' | 'CLOSED'
export type TenantMembershipStatus = 'ACTIVE' | 'DISABLED'

export interface TenantVO {
    readonly tenantId: string
    readonly tenantCode: string
    readonly tenantName: string
    readonly status: TenantStatus
    readonly settings: Record<string, unknown>
    readonly version: number
    readonly createdAt: string
    readonly updatedAt: string
}

export interface TenantPageVO {
    readonly content: readonly TenantVO[]
    readonly page: number
    readonly size: number
    readonly totalElements: number
    readonly totalPages: number
}

export interface CreateTenantDTO {
    tenantCode: string
    tenantName: string
    settings?: Record<string, unknown>
}

export interface UpdateTenantDTO {
    tenantName?: string
    settings?: Record<string, unknown>
    status: TenantStatus
    expectedVersion: number
}

export interface TenantMembershipVO {
    readonly tenantId?: string
    readonly identitySub: string
    readonly displayName: string
    readonly status: TenantMembershipStatus
    readonly version: number
    readonly updatedAt: string
}

export interface TenantMembershipPageVO {
    readonly content: readonly TenantMembershipVO[]
    readonly page: number
    readonly size: number
    readonly totalElements: number
    readonly totalPages: number
}

export interface UpsertTenantMembershipDTO {
    status: TenantMembershipStatus
    expectedVersion?: number
}

// ─── OAuth Clients ───────────────────────────────────────────────
export type OAuthClientPurpose = 'USER' | 'SERVICE'

export interface OAuthClientVO {
  readonly appId?: string
  readonly clientId: string
  readonly clientName: string
  readonly clientType: string
  readonly purpose: OAuthClientPurpose
  readonly status: string
  readonly secretHint?: string
  readonly secretStatus?: string
  readonly pkceRequired: boolean
  readonly accessTokenTtlSeconds: number
  readonly refreshTokenTtlSeconds: number
  readonly redirectUris: readonly string[]
  readonly resourceUris: readonly string[]
  readonly allowedScopes: readonly string[]
  readonly version: number
    readonly createdAt: string
    readonly updatedAt: string
  readonly issuer: string
}

export type OAuthClientPageVO = IdentityPage<OAuthClientVO>

export interface CreateOAuthClientDTO {
    appId?: string
    clientId: string
    clientName: string
    clientType?: string
    purpose: OAuthClientPurpose
    accessTokenTtlSeconds: number
    refreshTokenTtlSeconds: number
    redirectUris: string[]
    resourceUris: string[]
    allowedScopes: string[]
}

export interface UpdateOAuthClientDTO {
    clientName: string
    status: string
    accessTokenTtlSeconds: number
    refreshTokenTtlSeconds: number
    expectedVersion: number
    allowedScopes?: string[]
}

export interface OAuthValueDTO {
    value: string
}

export interface CreatedOAuthClientVO {
    readonly clientId: string
    readonly appId?: string | null
    readonly clientName: string
    readonly clientType: string
    readonly purpose: OAuthClientPurpose
    readonly status: string
    readonly clientSecret?: string | null
    readonly secretHint?: string | null
    readonly version: number
    readonly createdAt: string
    readonly issuer: string
}

export interface RotatedClientSecretVO {
    readonly clientId: string
    readonly appId: string
    readonly clientSecret: string
    readonly secretHint: string
    readonly version: number
    readonly rotatedAt: string
    readonly issuer: string
}

export interface RotateClientSecretDTO {
    expectedVersion: number
}

// ─── Resource Servers ────────────────────────────────────────────
export interface ResourceServerVO {
    readonly resourceServerId: string
    readonly resourceUri: string
    readonly bizCode: string
    readonly appCode: string
    readonly environment: string
    readonly displayName: string
    readonly managementClientId: string
    readonly rbacApplicationCode: string
    readonly entryPermissionCode: string
    readonly status: string
    readonly version: number
    readonly createdAt: string
    readonly updatedAt: string
}

export type ResourceServerPageVO = IdentityPage<ResourceServerVO>

export interface IdentityListFilter {
    readonly page: number
    readonly size: number
    readonly query?: string
    readonly status?: string
    readonly realm?: string
}

export interface CreateResourceServerDTO {
    resourceServerId: string
    resourceUri: string
    bizCode: string
    appCode: string
    environment: string
    displayName: string
    managementClientId: string
    rbacApplicationCode: string
    entryPermissionCode: string
}

export interface ResourceVersionDTO {
    expectedVersion: number
}

export interface BatchResourceServerActionDTO {
    bizCode: string
    environment: string
    appCodes: string[]
    action: 'ENABLE' | 'DISABLE'
    expectedVersions: Record<string, number>
}

// ─── Client Resource Grants ──────────────────────────────────────
export type ResourceGrantType = 'USER_DELEGATION' | 'CLIENT_CREDENTIALS'
export type ServiceTokenContext = 'TENANT' | 'PLATFORM'

export interface ClientResourceGrantVO {
    readonly clientId: string
    readonly resourceServerId: string
    readonly grantType: ResourceGrantType
    readonly tenantId?: string
    readonly allowedScopes: readonly string[]
    readonly status: string
    readonly version: number
}

export interface UpsertClientResourceGrantDTO {
    grantType: ResourceGrantType
    tenantId?: string
    allowedScopes: string[]
    expectedResourceVersion: number
    expectedGrantVersion?: number
}

export interface DeleteClientResourceGrantDTO {
    grantType: ResourceGrantType
    tenantId?: string
    expectedResourceVersion: number
    expectedGrantVersion: number
}

export interface BatchClientResourceGrantDTO {
    bizCode: string
    environment: string
    appCodes: string[]
    action: 'UPSERT' | 'DELETE'
    grantType: ResourceGrantType
    tenantId?: string
    allowedScopes: string[]
    expectedResourceVersions: Record<string, number>
    expectedGrantVersions: Record<string, number>
}

// ─── Signing Keys ────────────────────────────────────────────────
export interface SigningKeyVO {
  readonly kid: string
  readonly algorithm: string
    readonly publicJwk: string
  readonly status: string
  readonly runtimeServing: boolean
  readonly activatedAt?: string
  readonly retiredAt?: string
    readonly version: number
    readonly createdAt: string
    readonly updatedAt: string
    readonly issuer: string
}

export interface PublishSigningKeyDTO {
    kid: string
    encryptedPrivateKey: string
    publicJwk: string
}

// ─── Audits ──────────────────────────────────────────────────────
export interface AuditVO {
  readonly id: string
  readonly eventType: string
  readonly actorSub: string
  readonly targetSub: string
  readonly result: string
  readonly reason: string
  readonly occurredAt: string
}

export interface AuditPageVO {
    readonly content: readonly AuditVO[]
    readonly page: number
    readonly size: number
    readonly totalElements: number
    readonly totalPages: number
}

export interface AuditFilter {
    readonly page: number
    readonly size: number
    readonly actorSub?: string
    readonly eventType?: string
    readonly result?: string
    readonly from?: string
    readonly to?: string
    readonly traceId?: string
}

export interface DeviceSessionVO {
    readonly sessionId: string
    readonly clientId: string
    readonly clientName: string
    readonly channel: 'BROWSER' | 'APP'
    readonly platform: string
    readonly userAgent?: string
    readonly ipAddress?: string
    readonly authenticatedAt: string
    readonly expiresAt: string
}

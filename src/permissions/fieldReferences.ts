import {defineResourceReferences} from '@stellar-enclosure/stellar-enclosure-web-shared/permissions'

export const identityUserProfileFields = {
  mobile: 'tianquan-shoubing.field.IdentityUserVO.mobile',
  email: 'tianquan-shoubing.field.IdentityUserVO.email',
  avatarUrl: 'tianquan-shoubing.field.IdentityUserVO.avatarUrl',
  gender: 'tianquan-shoubing.field.IdentityUserVO.gender',
} as const

export const fieldReferences = defineResourceReferences([
  {
    "key": "tianquan-shoubing.field.CreateIdentityUserDTO.username",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateIdentityUserDTO.displayName",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateIdentityUserDTO.mobile",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateIdentityUserDTO.email",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateIdentityUserDTO.avatarUrl",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateIdentityUserDTO.gender",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateIdentityUserDTO.displayName",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateIdentityUserDTO.status",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateIdentityUserDTO.expectedVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateIdentityUserDTO.mobile",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateIdentityUserDTO.email",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateIdentityUserDTO.avatarUrl",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateIdentityUserDTO.gender",
    "usage": "FORM_FIELD"
  },
  {
    "key": identityUserProfileFields.mobile,
    "usage": "TABLE_FIELD"
  },
  {
    "key": identityUserProfileFields.email,
    "usage": "TABLE_FIELD"
  },
  {
    "key": identityUserProfileFields.avatarUrl,
    "usage": "TABLE_FIELD"
  },
  {
    "key": identityUserProfileFields.gender,
    "usage": "TABLE_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.appId",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.clientId",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.clientName",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.clientType",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.purpose",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.accessTokenTtlSeconds",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.refreshTokenTtlSeconds",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.redirectUris",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.resourceUris",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateOAuthClientDTO.allowedScopes",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateOAuthClientDTO.clientName",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateOAuthClientDTO.status",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateOAuthClientDTO.accessTokenTtlSeconds",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateOAuthClientDTO.refreshTokenTtlSeconds",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateOAuthClientDTO.expectedVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateOAuthClientDTO.allowedScopes",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.RotateClientSecretDTO.expectedVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.OAuthValueDTO.value",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.resourceServerId",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.resourceUri",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.bizCode",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.appCode",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.environment",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.displayName",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.managementClientId",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.rbacApplicationCode",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateResourceServerDTO.entryPermissionCode",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.ResourceVersionDTO.expectedVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchResourceServerActionDTO.bizCode",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchResourceServerActionDTO.environment",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchResourceServerActionDTO.appCodes",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchResourceServerActionDTO.action",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchResourceServerActionDTO.expectedVersions",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateTenantDTO.tenantCode",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateTenantDTO.tenantName",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.CreateTenantDTO.settings",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateTenantDTO.tenantName",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateTenantDTO.settings",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateTenantDTO.status",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpdateTenantDTO.expectedVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpsertTenantMembershipDTO.status",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpsertTenantMembershipDTO.expectedVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.PublishSigningKeyDTO.kid",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.PublishSigningKeyDTO.encryptedPrivateKey",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.PublishSigningKeyDTO.publicJwk",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpsertClientResourceGrantDTO.grantType",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpsertClientResourceGrantDTO.tenantId",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpsertClientResourceGrantDTO.allowedScopes",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpsertClientResourceGrantDTO.expectedGrantVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.UpsertClientResourceGrantDTO.expectedResourceVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.DeleteClientResourceGrantDTO.grantType",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.DeleteClientResourceGrantDTO.tenantId",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.DeleteClientResourceGrantDTO.expectedGrantVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.DeleteClientResourceGrantDTO.expectedResourceVersion",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.bizCode",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.environment",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.appCodes",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.action",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.grantType",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.tenantId",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.allowedScopes",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.expectedResourceVersions",
    "usage": "FORM_FIELD"
  },
  {
    "key": "tianquan-shoubing.field.BatchClientResourceGrantDTO.expectedGrantVersions",
    "usage": "FORM_FIELD"
  }
] as const)

export const inputFields = {
  "CreateIdentityUserDTO": [
    "tianquan-shoubing.field.CreateIdentityUserDTO.username",
    "tianquan-shoubing.field.CreateIdentityUserDTO.displayName",
    "tianquan-shoubing.field.CreateIdentityUserDTO.mobile",
    "tianquan-shoubing.field.CreateIdentityUserDTO.email",
    "tianquan-shoubing.field.CreateIdentityUserDTO.avatarUrl",
    "tianquan-shoubing.field.CreateIdentityUserDTO.gender"
  ],
  "UpdateIdentityUserDTO": [
    "tianquan-shoubing.field.UpdateIdentityUserDTO.displayName",
    "tianquan-shoubing.field.UpdateIdentityUserDTO.status",
    "tianquan-shoubing.field.UpdateIdentityUserDTO.expectedVersion",
    "tianquan-shoubing.field.UpdateIdentityUserDTO.mobile",
    "tianquan-shoubing.field.UpdateIdentityUserDTO.email",
    "tianquan-shoubing.field.UpdateIdentityUserDTO.avatarUrl",
    "tianquan-shoubing.field.UpdateIdentityUserDTO.gender"
  ],
  "CreateOAuthClientDTO": [
    "tianquan-shoubing.field.CreateOAuthClientDTO.appId",
    "tianquan-shoubing.field.CreateOAuthClientDTO.clientId",
    "tianquan-shoubing.field.CreateOAuthClientDTO.clientName",
    "tianquan-shoubing.field.CreateOAuthClientDTO.clientType",
    "tianquan-shoubing.field.CreateOAuthClientDTO.purpose",
    "tianquan-shoubing.field.CreateOAuthClientDTO.accessTokenTtlSeconds",
    "tianquan-shoubing.field.CreateOAuthClientDTO.refreshTokenTtlSeconds",
    "tianquan-shoubing.field.CreateOAuthClientDTO.redirectUris",
    "tianquan-shoubing.field.CreateOAuthClientDTO.resourceUris",
    "tianquan-shoubing.field.CreateOAuthClientDTO.allowedScopes"
  ],
  "UpdateOAuthClientDTO": [
    "tianquan-shoubing.field.UpdateOAuthClientDTO.clientName",
    "tianquan-shoubing.field.UpdateOAuthClientDTO.status",
    "tianquan-shoubing.field.UpdateOAuthClientDTO.accessTokenTtlSeconds",
    "tianquan-shoubing.field.UpdateOAuthClientDTO.refreshTokenTtlSeconds",
    "tianquan-shoubing.field.UpdateOAuthClientDTO.expectedVersion",
    "tianquan-shoubing.field.UpdateOAuthClientDTO.allowedScopes"
  ],
  "RotateClientSecretDTO": [
    "tianquan-shoubing.field.RotateClientSecretDTO.expectedVersion"
  ],
  "OAuthValueDTO": [
    "tianquan-shoubing.field.OAuthValueDTO.value"
  ],
  "CreateResourceServerDTO": [
    "tianquan-shoubing.field.CreateResourceServerDTO.resourceServerId",
    "tianquan-shoubing.field.CreateResourceServerDTO.resourceUri",
    "tianquan-shoubing.field.CreateResourceServerDTO.bizCode",
    "tianquan-shoubing.field.CreateResourceServerDTO.appCode",
    "tianquan-shoubing.field.CreateResourceServerDTO.environment",
    "tianquan-shoubing.field.CreateResourceServerDTO.displayName",
    "tianquan-shoubing.field.CreateResourceServerDTO.managementClientId",
    "tianquan-shoubing.field.CreateResourceServerDTO.rbacApplicationCode",
    "tianquan-shoubing.field.CreateResourceServerDTO.entryPermissionCode"
  ],
  "ResourceVersionDTO": [
    "tianquan-shoubing.field.ResourceVersionDTO.expectedVersion"
  ],
  "BatchResourceServerActionDTO": [
    "tianquan-shoubing.field.BatchResourceServerActionDTO.bizCode",
    "tianquan-shoubing.field.BatchResourceServerActionDTO.environment",
    "tianquan-shoubing.field.BatchResourceServerActionDTO.appCodes",
    "tianquan-shoubing.field.BatchResourceServerActionDTO.action",
    "tianquan-shoubing.field.BatchResourceServerActionDTO.expectedVersions"
  ],
  "CreateTenantDTO": [
    "tianquan-shoubing.field.CreateTenantDTO.tenantCode",
    "tianquan-shoubing.field.CreateTenantDTO.tenantName",
    "tianquan-shoubing.field.CreateTenantDTO.settings"
  ],
  "UpdateTenantDTO": [
    "tianquan-shoubing.field.UpdateTenantDTO.tenantName",
    "tianquan-shoubing.field.UpdateTenantDTO.settings",
    "tianquan-shoubing.field.UpdateTenantDTO.status",
    "tianquan-shoubing.field.UpdateTenantDTO.expectedVersion"
  ],
  "UpsertTenantMembershipDTO": [
    "tianquan-shoubing.field.UpsertTenantMembershipDTO.status",
    "tianquan-shoubing.field.UpsertTenantMembershipDTO.expectedVersion"
  ],
  "PublishSigningKeyDTO": [
    "tianquan-shoubing.field.PublishSigningKeyDTO.kid",
    "tianquan-shoubing.field.PublishSigningKeyDTO.encryptedPrivateKey",
    "tianquan-shoubing.field.PublishSigningKeyDTO.publicJwk"
  ],
  "UpsertClientResourceGrantDTO": [
    "tianquan-shoubing.field.UpsertClientResourceGrantDTO.grantType",
    "tianquan-shoubing.field.UpsertClientResourceGrantDTO.tenantId",
    "tianquan-shoubing.field.UpsertClientResourceGrantDTO.allowedScopes",
    "tianquan-shoubing.field.UpsertClientResourceGrantDTO.expectedGrantVersion",
    "tianquan-shoubing.field.UpsertClientResourceGrantDTO.expectedResourceVersion"
  ],
  "DeleteClientResourceGrantDTO": [
    "tianquan-shoubing.field.DeleteClientResourceGrantDTO.grantType",
    "tianquan-shoubing.field.DeleteClientResourceGrantDTO.tenantId",
    "tianquan-shoubing.field.DeleteClientResourceGrantDTO.expectedGrantVersion",
    "tianquan-shoubing.field.DeleteClientResourceGrantDTO.expectedResourceVersion"
  ],
  "BatchClientResourceGrantDTO": [
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.bizCode",
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.environment",
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.appCodes",
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.action",
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.grantType",
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.tenantId",
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.allowedScopes",
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.expectedResourceVersions",
    "tianquan-shoubing.field.BatchClientResourceGrantDTO.expectedGrantVersions"
  ]
} as const

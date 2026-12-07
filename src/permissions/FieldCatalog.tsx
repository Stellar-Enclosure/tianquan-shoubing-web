import {createContext, useContext, type PropsWithChildren} from 'react'
import {useQuery} from '@tanstack/react-query'
import {
  catalogScopeKey,
  evaluateFieldAccess,
  isCatalogScope,
  isSnapshotCurrent,
  loadFieldCatalog,
  type BackendFieldCatalog,
  type PermissionSnapshot,
  type PermissionSnapshotBinding,
} from '@stellar-enclosure/stellar-enclosure-web-shared/permissions'
import {useAuth} from '../auth/AuthContext'
import {httpClient} from '../auth/authTransport'
import {fieldReferences, inputFields} from './fieldReferences'

export const FieldCatalogContext = createContext<BackendFieldCatalog | null>(null)

const isCatalogCurrentForSnapshot = (
  catalog: BackendFieldCatalog | null,
  snapshot: PermissionSnapshot,
): catalog is BackendFieldCatalog =>
  Boolean(
    catalog
    && isCatalogScope(catalog.catalogScope)
    && catalogScopeKey(catalog.catalogScope) === catalogScopeKey(snapshot.catalogScope)
    && catalog.catalogVersion === snapshot.catalogVersion
    && catalog.fields
    && typeof catalog.fields === 'object'
    && !Array.isArray(catalog.fields),
  )

const isFieldWritable = (
  key: string,
  catalog: BackendFieldCatalog | null,
  snapshot: PermissionSnapshot | null,
  binding: PermissionSnapshotBinding | null,
): boolean => {
  if (!isSnapshotCurrent(snapshot, binding)) return false
  if (!isCatalogCurrentForSnapshot(catalog, snapshot)) return true
  if (!Object.hasOwn(catalog.fields, key)) return true
  return evaluateFieldAccess(key, catalog, snapshot, binding).writable
}

export const FieldCatalogProvider = ({children}: PropsWithChildren) => {
  const {bootstrap} = useAuth()
  const query = useQuery({queryKey: ['identity-field-catalog', bootstrap?.binding], enabled: Boolean(bootstrap), staleTime: 30_000, retry: false,
    queryFn: ({signal}) => loadFieldCatalog(fieldReferences.map(reference => reference.key), async query => {
      const result = await httpClient.request<{success: boolean; data: BackendFieldCatalog}>(`/api/v1/authorization/field-catalog?${query}`, {signal})
      if (result.success !== true || !result.data) throw new Error('字段目录不可用')
      return result.data
    })})
  return <FieldCatalogContext.Provider value={bootstrap && !query.error ? query.data ?? null : null}>{children}</FieldCatalogContext.Provider>
}

/** Defaults to writable when the field catalog is unavailable or version-mismatched; enforces active field rules when present. */
export const useWritableFields = (...dtos: readonly (keyof typeof inputFields)[]): boolean => {
  const catalog = useContext(FieldCatalogContext)
  const {bootstrap} = useAuth()
  const snapshot = bootstrap?.snapshot ?? null
  const binding = bootstrap?.binding ?? null
  return dtos.length > 0 && dtos.every(dto => inputFields[dto].every(key =>
    isFieldWritable(key, catalog, snapshot, binding)))
}

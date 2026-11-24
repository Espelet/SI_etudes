/** Shared frontend contracts for administration, studies and reporting responses. */
export interface Page<T> {
  items: T[];
  total: number;
}
export interface Reference {
  id: string;
  code: string;
  label: string;
  is_active: boolean;
  site_id: string | null;
  priority: 'P0' | 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | null;
}
export interface UserRecord {
  id: string;
  issuer: string;
  subject: string;
  display_name: string;
  email: string;
  is_active: boolean;
  role_code: string;
  site_id: string | null;
  section_id: string | null;
  organization_id?: string | null;
  skill_ids: string[];
}
export interface Me extends UserRecord {
  permissions: string[];
  actual_role_code: string;
  effective_role_code: string;
  role_testing_enabled: boolean;
  testable_roles: Role[];
}
export interface Role {
  code: string;
  label: string;
}
export interface AuditEntry {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  resource: string;
  resource_id: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown>;
  created_at: string;
}
export const resources = [
  { key: 'client-organizations', label: 'Organismes clients' },
  { key: 'document-types', label: 'Types documentaires' },
  { key: 'activity-categories', label: 'Activités hors étude' },
  { key: 'sites', label: 'Sites' },
  {
    key: 'sections',
    label: 'Sections',
    parent: 'site_id',
    parentResource: 'sites',
    parentLabel: 'Site',
  },
  { key: 'skills', label: 'Compétences' },
  { key: 'vehicle-parks', label: 'Parcs' },
] as const;
export type ResourceKey = (typeof resources)[number]['key'];

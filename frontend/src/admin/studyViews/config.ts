/**
 * Define permitted portfolio columns and filter behavior for each supported user
 * profile.
 */
export type StudyProfile =
  'client' | 'superClient' | 'review' | 'project' | 'local' | 'central';
export type ColumnKey =
  | 'requestedDate'
  | 'communicatedDate'
  | 'deadlineGap'
  | 'lastCommunication'
  | 'organization'
  | 'followup'
  | 'study'
  | 'park'
  | 'nature'
  | 'priority'
  | 'status'
  | 'deadline'
  | 'load'
  | 'site'
  | 'speciality'
  | 'client'
  | 'beneficiary'
  | 'prescriber'
  | 'technical_contact'
  | 'budget_code'
  | 'section'
  | 'responsible';
export const studyColumns: Record<
  ColumnKey,
  { label: string; kind: 'text' | 'date' | 'number' }
> = {
  requestedDate: { label: 'Date souhaitée', kind: 'date' },
  communicatedDate: { label: 'Échéance communiquée', kind: 'date' },
  deadlineGap: { label: 'Écart au besoin', kind: 'number' },
  lastCommunication: { label: 'Dernière communication', kind: 'text' },
  organization: { label: 'Organisme', kind: 'text' },
  followup: { label: 'Suivi externe', kind: 'text' },
  client: { label: 'Client', kind: 'text' },
  beneficiary: { label: 'Bénéficiaire', kind: 'text' },
  prescriber: { label: 'Prescripteur', kind: 'text' },
  technical_contact: { label: 'Correspondant technique', kind: 'text' },
  budget_code: { label: 'Code budgétaire', kind: 'text' },
  section: { label: 'Section', kind: 'text' },
  responsible: { label: 'Responsable de projet', kind: 'text' },
  study: { label: 'Étude', kind: 'text' },
  park: { label: 'Parc', kind: 'text' },
  nature: { label: 'Nature', kind: 'text' },
  priority: { label: 'Priorité', kind: 'text' },
  status: { label: 'Statut', kind: 'text' },
  deadline: { label: 'Échéance', kind: 'date' },
  load: { label: 'Charge (h)', kind: 'number' },
  site: { label: 'Site', kind: 'text' },
  speciality: { label: 'Spécialités', kind: 'text' },
};
export const studyViews: Record<
  StudyProfile,
  {
    columns: ColumnKey[];
    extras: ColumnKey[];
    planFilters: string[];
    confirmedDate: string;
  }
> = {
  review: {
    extras: ['beneficiary', 'technical_contact', 'budget_code'],
    columns: [
      'status',
      'study',
      'organization',
      'park',
      'nature',
      'priority',
      'requestedDate',
      'communicatedDate',
      'deadlineGap',
      'lastCommunication',
    ],
    planFilters: [],
    confirmedDate: 'Échéance communiquée',
  },
  superClient: {
    extras: ['followup', 'beneficiary', 'technical_contact', 'budget_code'],
    columns: [
      'status',
      'study',
      'organization',
      'park',
      'nature',
      'priority',
      'deadline',
    ],
    planFilters: [],
    confirmedDate: 'Échéance communiquée',
  },
  client: {
    extras: ['beneficiary', 'technical_contact', 'budget_code'],
    columns: ['status', 'study', 'park', 'nature', 'priority', 'deadline'],
    planFilters: [],
    confirmedDate: 'Échéance communiquée',
  },
  project: {
    extras: [],
    columns: [
      'status',
      'study',
      'park',
      'nature',
      'priority',
      'deadline',
      'load',
      'site',
      'speciality',
    ],
    planFilters: [],
    confirmedDate: 'Date planifiée',
  },
  local: {
    extras: [
      'section',
      'responsible',
      'client',
      'beneficiary',
      'prescriber',
      'technical_contact',
      'budget_code',
    ],
    columns: [
      'status',
      'study',
      'park',
      'nature',
      'priority',
      'deadline',
      'load',
      'site',
      'speciality',
    ],
    planFilters: [
      'site',
      'section',
      'responsible',
      'park',
      'nature',
      'priority',
      'status',
      'skill',
    ],
    confirmedDate: 'Date planifiée',
  },
  central: {
    extras: [
      'section',
      'responsible',
      'client',
      'beneficiary',
      'prescriber',
      'technical_contact',
      'budget_code',
    ],
    columns: [
      'status',
      'study',
      'park',
      'nature',
      'priority',
      'deadline',
      'load',
      'site',
      'speciality',
    ],
    planFilters: [
      'site',
      'skill',
      'park',
      'park_priority',
      'nature',
      'priority',
      'status',
    ],
    confirmedDate: 'Date planifiée',
  },
};
export const planFields: Record<
  string,
  { label: string; type?: 'text' | 'number' | 'date' }
> = {
  site: { label: 'Site / BE' },
  section: { label: 'Section' },
  responsible: { label: 'Responsable de projet' },
  park: { label: 'Parc' },
  skill: { label: 'Spécialité' },
  priority: { label: 'Priorité' },
  status: { label: 'Statut' },
  nature: { label: 'Nature' },
  park_priority: { label: 'Priorité du parc' },
  reference: { label: 'Référence', type: 'text' },
  title: { label: 'Intitulé', type: 'text' },
  client: { label: 'Client', type: 'text' },
  beneficiary: { label: 'Bénéficiaire', type: 'text' },
  prescriber: { label: 'Prescripteur', type: 'text' },
  technical_contact: { label: 'Correspondant technique', type: 'text' },
  budget_code: { label: 'Code budgétaire', type: 'text' },
  planned_min: { label: 'Prévu minimum (h)', type: 'number' },
  planned_max: { label: 'Prévu maximum (h)', type: 'number' },
  consumed_min: { label: 'Consommé minimum (h)', type: 'number' },
  consumed_max: { label: 'Consommé maximum (h)', type: 'number' },
  remaining_min: { label: 'Reste minimum (h)', type: 'number' },
  remaining_max: { label: 'Reste maximum (h)', type: 'number' },
  starts_after: { label: 'Début étude à partir du', type: 'date' },
  starts_before: { label: 'Début étude jusqu’au', type: 'date' },
};

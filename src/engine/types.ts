export type Label = 'confirmed' | 'unclear' | 'missing';
export type Kind = 'deliverable' | 'feature' | 'constraint' | 'date' | 'responsibility' | 'vague' | 'decision';
export type VagueGroup = 'time' | 'style' | 'ease' | 'quality' | 'size' | 'cost' | 'open' | 'uncertain' | 'reference';
export type AreaId =
  | 'deliverable' | 'pages' | 'features' | 'content' | 'deadline' | 'budget' | 'done'
  | 'platform' | 'design' | 'audience' | 'revisions' | 'hosting' | 'integrations' | 'scope_out';

export interface Span { start: number; end: number; quote: string }

export interface Finding {
  id: string;
  kind: Kind;
  label: Label;
  title: string;
  quote: string | null;
  start: number | null;
  end: number | null;
  note: string;
  confidence: number;
  source: 'rules' | 'ai' | 'model';
  origin: 'request' | 'reply';
  areaId?: AreaId;
  group?: VagueGroup;
  suggestion?: string;
  ask?: string;
  tag?: string;
}

export interface AreaResult {
  id: AreaId;
  title: string;
  priority: 1 | 2 | 3;
  label: Label | 'na';
  quote: string | null;
  start: number | null;
  end: number | null;
  note: string;
  question: string;
  whyItMatters: string;
  model?: { prob: number; why: string[] };
}

export interface Tension { id: string; title: string; note: string; quotes: string[]; priority: 1 | 2 }

export interface Analysis {
  text: string;
  originalText: string;
  replyText: string;
  replyStart: number | null;
  findings: Finding[];
  areas: AreaResult[];
  tensions: Tension[];
  readiness: number;
  band: string;
  counts: { confirmed: number; unclear: number; missing: number };
  vagueCount: number;
  wordCount: number;
  usedModel: boolean;
  unsure: Unsure[];
}

export interface Question { id: string; priority: 1 | 2 | 3; text: string; why: string; areaId?: AreaId }
export interface BriefSection { id: string; title: string; lines: string[] }
export interface ChecklistItem { id: string; text: string; status: 'confirmed' | 'tbc'; quote?: string }

export interface MlHint { areaId: AreaId | 'vague'; start: number; end: number; quote: string; prob: number; why: string[]; cs?: number; ce?: number; unsure?: boolean }

/** A sentence the model could not decide on. It is shown to the user as "not sure" and never changes a label. */
export interface Unsure { areaId: AreaId | 'vague'; title: string; start: number; end: number; quote: string; prob: number }

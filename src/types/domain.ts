/**
 * Domain unions. The DB uses text + CHECK constraints (easy to extend without
 * an enum migration); these keep TypeScript honest about the allowed values.
 */
import type { Tables } from './database.types';

export type Role = 'client' | 'family' | 'staff';
export type ContactPref = 'text' | 'email' | 'phone';
export type Area = 'soo' | 'st_joseph';
export type PropertyType = 'home' | 'cottage';
export type MembershipStatus = 'pending' | 'active' | 'paused' | 'cancelled';
export type BillingMethod = 'card' | 'etransfer';
export type DispatchStatus = 'planned' | 'in_progress' | 'done';
export type VisitStatus = 'scheduled' | 'dispatched' | 'in_progress' | 'done' | 'skipped';
export type PhotoKind = 'before' | 'after' | 'general';
export type FamilyLinkStatus = 'invited' | 'active' | 'revoked';
export type LeadStatus = 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'void';
export type AddOnStatus = 'requested' | 'scheduled' | 'done' | 'invoiced';
export type AddOnType = 'handyman' | 'junk' | 'christmas_lights' | 'gutter_guards' | 'other';

export type VisitType =
  | 'mow'
  | 'fertilize'
  | 'leaf_cleanup'
  | 'eavestrough'
  | 'snow'
  | 'cottage_check'
  | 'handyman'
  | 'junk'
  | 'christmas_lights'
  | 'other';

export type Profile = Tables<'profiles'>;
export type Property = Tables<'properties'>;
export type Membership = Tables<'memberships'>;
export type Visit = Tables<'visits'>;
export type VisitPhoto = Tables<'visit_photos'>;
export type FamilyLink = Tables<'family_links'>;
export type Lead = Tables<'leads'>;
export type Invoice = Tables<'invoices'>;
export type AddOnJob = Tables<'add_on_jobs'>;
export type DispatchEvent = Tables<'dispatch_events'>;

export const AREA_LABELS: Record<Area, string> = {
  soo: 'Sault Ste. Marie',
  st_joseph: 'St. Joseph Island / Hwy 17 East',
};

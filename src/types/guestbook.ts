import { Timestamp } from 'firebase/firestore';

export type UserRole = 'super_admin' | 'admin_tu';
export type VisitStatus = 'menunggu' | 'diterima' | 'selesai';
export type Gender = 'Laki-laki' | 'Perempuan';

export interface AdminUser {
  id: string;
  uid: string;
  displayName: string;
  username: string;
  email: string;
  phone?: string;
  role: UserRole;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StaffInvite {
  id: string;
  email: string;
  displayName: string;
  username: string;
  phone?: string;
  role: UserRole;
  active: boolean;
  invitedBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SchoolSettings {
  schoolName: string;
  foundationName?: string;
  levelLabel?: string;
  welcomeTitle: string;
  welcomeMessage: string;
  thankYouMessage: string;
  address: string;
  phone: string;
  whatsapp: string;
  email?: string;
  website?: string;
  operatingHours?: string;
  headmasterName?: string;
  headmasterNip?: string;
  logoUrl?: string;
  updatedAt?: Timestamp;
}

export interface VisitRecord {
  id: string;
  queueNumber: string;
  queueSeq: number;
  dateKey: string;
  monthKey: string;
  visitorKey: string;
  fullName: string;
  phone: string;
  institution: string;
  address: string;
  gender: Gender;
  categoryId: string;
  categoryName: string;
  purposeId: string;
  purposeName: string;
  personToMeet: string;
  notes: string;
  hasPhoto: boolean;
  status: VisitStatus;
  adminNotes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VisitorProfile {
  id: string;
  visitorKey: string;
  fullName: string;
  phone: string;
  institution?: string;
  address?: string;
  gender: Gender;
  totalVisits: number;
  lastVisitAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: Timestamp;
}

export type AppView = 'home' | 'form' | 'kiosk' | 'login' | 'admin';

export type AdminTab =
  | 'dashboard'
  | 'visits'
  | 'visitors'
  | 'reports'
  | 'qrcode'
  | 'users'
  | 'settings'
  | 'logs'
  | 'profile';

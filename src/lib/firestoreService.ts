import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  where,
  serverTimestamp,
  runTransaction,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PURPOSES,
  DEFAULT_SCHOOL_SETTINGS,
  LookupOption,
} from './constants';
import {
  ActivityLog,
  AdminUser,
  Gender,
  SchoolSettings,
  StaffInvite,
  UserRole,
  VisitRecord,
  VisitStatus,
  VisitorProfile,
} from '../types/guestbook';
import {
  formatQueueNumber,
  generateSafeId,
  getDateKey,
  getMonthKey,
  normalizePhoneKey,
  safeEmailKey,
  sanitizeText,
} from './helpers';

export interface NewVisitPayload {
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
  photoDataUrl?: string | null;
}

export async function fetchSchoolSettings(): Promise<SchoolSettings> {
  const path = 'school_settings/public';
  try {
    const snap = await getDoc(doc(db, 'school_settings', 'public'));
    if (snap.exists()) {
      return {
        ...DEFAULT_SCHOOL_SETTINGS,
        ...(snap.data() as SchoolSettings),
      };
    }
    return DEFAULT_SCHOOL_SETTINGS;
  } catch {
    return DEFAULT_SCHOOL_SETTINGS;
  }
}

export async function saveSchoolSettings(
  settings: Partial<SchoolSettings>
): Promise<void> {
  const path = 'school_settings/public';
  try {
    const payload = {
      schoolName: sanitizeText(
        settings.schoolName || DEFAULT_SCHOOL_SETTINGS.schoolName,
        140
      ),
      foundationName: sanitizeText(settings.foundationName || '', 140),
      levelLabel: sanitizeText(settings.levelLabel || '', 60),
      welcomeTitle: sanitizeText(
        settings.welcomeTitle || DEFAULT_SCHOOL_SETTINGS.welcomeTitle,
        100
      ),
      welcomeMessage: sanitizeText(
        settings.welcomeMessage || DEFAULT_SCHOOL_SETTINGS.welcomeMessage,
        260
      ),
      thankYouMessage: sanitizeText(
        settings.thankYouMessage || DEFAULT_SCHOOL_SETTINGS.thankYouMessage,
        280
      ),
      address: sanitizeText(
        settings.address || DEFAULT_SCHOOL_SETTINGS.address,
        280
      ),
      phone: sanitizeText(
        settings.phone || DEFAULT_SCHOOL_SETTINGS.phone,
        40
      ),
      whatsapp: sanitizeText(
        settings.whatsapp || DEFAULT_SCHOOL_SETTINGS.whatsapp,
        30
      ),
      email: sanitizeText(settings.email || '', 120),
      website: sanitizeText(settings.website || '', 140),
      operatingHours: sanitizeText(settings.operatingHours || '', 120),
      headmasterName: sanitizeText(settings.headmasterName || '', 120),
      headmasterNip: sanitizeText(settings.headmasterNip || '', 60),
      logoUrl: sanitizeText(
        settings.logoUrl || DEFAULT_SCHOOL_SETTINGS.logoUrl,
        300
      ),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'school_settings', 'public'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCategories(): Promise<LookupOption[]> {
  try {
    const q = query(
      collection(db, 'visitor_categories'),
      orderBy('order', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_CATEGORIES;
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        order: Number(data.order ?? 0),
        active: Boolean(data.active ?? true),
      };
    });
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export async function fetchPurposes(): Promise<LookupOption[]> {
  try {
    const q = query(
      collection(db, 'visit_purposes'),
      orderBy('order', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_PURPOSES;
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        order: Number(data.order ?? 0),
        active: Boolean(data.active ?? true),
      };
    });
  } catch {
    return DEFAULT_PURPOSES;
  }
}

export async function seedDefaultLookupsIfMissing(): Promise<void> {
  try {
    const catSnap = await getDocs(
      query(collection(db, 'visitor_categories'), limit(1))
    );
    const purpSnap = await getDocs(
      query(collection(db, 'visit_purposes'), limit(1))
    );
    const batch = writeBatch(db);
    let dirty = false;

    if (catSnap.empty) {
      for (const item of DEFAULT_CATEGORIES) {
        batch.set(doc(db, 'visitor_categories', item.id), {
          name: item.name,
          order: item.order,
          active: item.active,
          createdAt: serverTimestamp(),
        });
      }
      dirty = true;
    }

    if (purpSnap.empty) {
      for (const item of DEFAULT_PURPOSES) {
        batch.set(doc(db, 'visit_purposes', item.id), {
          name: item.name,
          order: item.order,
          active: item.active,
          createdAt: serverTimestamp(),
        });
      }
      dirty = true;
    }

    const settingsSnap = await getDoc(doc(db, 'school_settings', 'public'));
    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'school_settings', 'public'), {
        ...DEFAULT_SCHOOL_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    }

    if (dirty) {
      await batch.commit();
    }
  } catch (error) {
    console.warn('Inisialisasi master data dilewati:', error);
  }
}

export async function upsertLookupItem(
  collectionName: 'visitor_categories' | 'visit_purposes',
  item: { id?: string; name: string; order: number; active: boolean }
): Promise<void> {
  const id =
    item.id ||
    item.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) ||
    generateSafeId('opt');
  const path = `${collectionName}/${id}`;
  try {
    const ref = doc(db, collectionName, id);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        name: sanitizeText(item.name, collectionName === 'visitor_categories' ? 80 : 100),
        order: item.order,
        active: item.active,
      });
    } else {
      await setDoc(ref, {
        name: sanitizeText(item.name, collectionName === 'visitor_categories' ? 80 : 100),
        order: item.order,
        active: item.active,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLookupItem(
  collectionName: 'visitor_categories' | 'visit_purposes',
  id: string
): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Submit a new visit atomically from the public guestbook form or kiosk.
 * Allocates the next daily queue number using a Firestore transaction.
 */
export async function submitGuestVisit(payload: NewVisitPayload): Promise<{
  visitId: string;
  queueNumber: string;
  dateKey: string;
  submittedAt: Date;
}> {
  const now = new Date();
  const dateKey = getDateKey(now);
  const monthKey = getMonthKey(now);
  const visitId = generateSafeId('visit');
  const visitorKey = normalizePhoneKey(payload.phone);
  const hasPhoto = Boolean(
    payload.photoDataUrl &&
      payload.photoDataUrl.startsWith('data:image/jpeg;base64,') &&
      payload.photoDataUrl.length <= 75000
  );

  const counterRef = doc(db, 'queue_counters', dateKey);
  const visitRef = doc(db, 'visits', visitId);
  const photoRef = doc(db, 'visit_photos', visitId);

  try {
    const queueSeq = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const nextSeq = counterSnap.exists()
        ? Number(counterSnap.data().lastNumber || 0) + 1
        : 1;
      const queueNumber = formatQueueNumber(nextSeq);

      if (counterSnap.exists()) {
        tx.update(counterRef, {
          lastNumber: nextSeq,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(counterRef, {
          dateKey,
          lastNumber: 1,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(visitRef, {
        queueNumber,
        queueSeq: nextSeq,
        dateKey,
        monthKey,
        visitorKey,
        fullName: sanitizeText(payload.fullName, 120),
        phone: sanitizeText(payload.phone, 25),
        institution: sanitizeText(payload.institution || '-', 140),
        address: sanitizeText(payload.address, 260),
        gender: payload.gender,
        categoryId: sanitizeText(payload.categoryId, 64),
        categoryName: sanitizeText(payload.categoryName, 80),
        purposeId: sanitizeText(payload.purposeId, 64),
        purposeName: sanitizeText(payload.purposeName, 100),
        personToMeet: sanitizeText(payload.personToMeet, 120),
        notes: sanitizeText(payload.notes, 600),
        hasPhoto,
        status: 'menunggu',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (hasPhoto && payload.photoDataUrl) {
        tx.set(photoRef, {
          dataUrl: payload.photoDataUrl,
          mimeType: 'image/jpeg',
          createdAt: serverTimestamp(),
        });
      }

      return nextSeq;
    });

    return {
      visitId,
      queueNumber: formatQueueNumber(queueSeq),
      dateKey,
      submittedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `visits/${visitId}`);
  }
}

export async function fetchVisits(maxLimit = 400): Promise<VisitRecord[]> {
  const path = 'visits';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(maxLimit)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VisitRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchVisitPhoto(visitId: string): Promise<string | null> {
  const path = `visit_photos/${visitId}`;
  try {
    const snap = await getDoc(doc(db, 'visit_photos', visitId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return typeof data.dataUrl === 'string' ? data.dataUrl : null;
  } catch {
    return null;
  }
}

export async function updateVisitRecord(
  visitId: string,
  updates: Partial<{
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
    status: VisitStatus;
    adminNotes: string;
  }>
): Promise<void> {
  const path = `visits/${visitId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.fullName !== undefined) clean.fullName = sanitizeText(updates.fullName, 120);
    if (updates.phone !== undefined) clean.phone = sanitizeText(updates.phone, 25);
    if (updates.institution !== undefined) clean.institution = sanitizeText(updates.institution, 140);
    if (updates.address !== undefined) clean.address = sanitizeText(updates.address, 260);
    if (updates.gender !== undefined) clean.gender = updates.gender;
    if (updates.categoryId !== undefined) clean.categoryId = sanitizeText(updates.categoryId, 64);
    if (updates.categoryName !== undefined) clean.categoryName = sanitizeText(updates.categoryName, 80);
    if (updates.purposeId !== undefined) clean.purposeId = sanitizeText(updates.purposeId, 64);
    if (updates.purposeName !== undefined) clean.purposeName = sanitizeText(updates.purposeName, 100);
    if (updates.personToMeet !== undefined) clean.personToMeet = sanitizeText(updates.personToMeet, 120);
    if (updates.notes !== undefined) clean.notes = sanitizeText(updates.notes, 600);
    if (updates.status !== undefined) clean.status = updates.status;
    if (updates.adminNotes !== undefined) clean.adminNotes = sanitizeText(updates.adminNotes, 300);
    await updateDoc(doc(db, 'visits', visitId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVisitRecord(visitId: string, hasPhoto: boolean): Promise<void> {
  const path = `visits/${visitId}`;
  try {
    await deleteDoc(doc(db, 'visits', visitId));
    if (hasPhoto) {
      await deleteDoc(doc(db, 'visit_photos', visitId)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncVisitorDirectoryFromVisits(
  visits: VisitRecord[]
): Promise<number> {
  const grouped = new Map<
    string,
    {
      visitorKey: string;
      fullName: string;
      phone: string;
      institution: string;
      address: string;
      gender: Gender;
      count: number;
    }
  >();

  for (const v of visits) {
    const existing = grouped.get(v.visitorKey);
    if (!existing) {
      grouped.set(v.visitorKey, {
        visitorKey: v.visitorKey,
        fullName: v.fullName,
        phone: v.phone,
        institution: v.institution || '-',
        address: v.address || '',
        gender: v.gender,
        count: 1,
      });
    } else {
      existing.count += 1;
    }
  }

  let synced = 0;
  for (const item of grouped.values()) {
    try {
      const ref = doc(db, 'visitors', item.visitorKey);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          fullName: sanitizeText(item.fullName, 120),
          phone: sanitizeText(item.phone, 25),
          institution: sanitizeText(item.institution, 140),
          address: sanitizeText(item.address, 260),
          gender: item.gender,
          totalVisits: item.count,
          lastVisitAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          visitorKey: item.visitorKey,
          fullName: sanitizeText(item.fullName, 120),
          phone: sanitizeText(item.phone, 25),
          institution: sanitizeText(item.institution, 140),
          address: sanitizeText(item.address, 260),
          gender: item.gender,
          totalVisits: item.count,
          lastVisitAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      synced += 1;
    } catch (error) {
      console.warn('Gagal sinkron pengunjung:', item.visitorKey, error);
    }
  }
  return synced;
}

export async function fetchVisitors(maxLimit = 200): Promise<VisitorProfile[]> {
  const path = 'visitors';
  try {
    const q = query(
      collection(db, path),
      orderBy('totalVisits', 'desc'),
      limit(maxLimit)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VisitorProfile, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function logActivity(
  actor: { uid: string; displayName: string; role: UserRole },
  action: string,
  targetType: string,
  targetId: string,
  summary: string
): Promise<void> {
  const id = generateSafeId('log');
  try {
    await setDoc(doc(db, 'activity_logs', id), {
      actorUid: actor.uid,
      actorName: sanitizeText(actor.displayName, 120),
      actorRole: actor.role,
      action: sanitizeText(action, 60),
      targetType: sanitizeText(targetType, 50),
      targetId: sanitizeText(targetId, 128),
      summary: sanitizeText(summary, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Gagal mencatat log aktivitas:', error);
  }
}

export async function fetchActivityLogs(maxLimit = 100): Promise<ActivityLog[]> {
  const path = 'activity_logs';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(maxLimit)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ActivityLog, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AdminUser, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStaffInvites(): Promise<StaffInvite[]> {
  const path = 'staff_invites';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StaffInvite, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOrUpdateStaffInvite(
  invitedByUid: string,
  payload: {
    email: string;
    displayName: string;
    username: string;
    phone: string;
    role: UserRole;
    active: boolean;
  }
): Promise<string> {
  const inviteKey = safeEmailKey(payload.email);
  const path = `staff_invites/${inviteKey}`;
  try {
    const ref = doc(db, 'staff_invites', inviteKey);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: sanitizeText(payload.displayName, 100),
        username: sanitizeText(payload.username, 60),
        phone: sanitizeText(payload.phone, 30),
        role: payload.role,
        active: payload.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        email: payload.email.trim().toLowerCase(),
        displayName: sanitizeText(payload.displayName, 100),
        username: sanitizeText(payload.username, 60),
        phone: sanitizeText(payload.phone, 30),
        role: payload.role,
        active: payload.active,
        invitedBy: invitedByUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return inviteKey;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffInvite(inviteKey: string): Promise<void> {
  const path = `staff_invites/${inviteKey}`;
  try {
    await deleteDoc(doc(db, 'staff_invites', inviteKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateAdminUser(
  userId: string,
  updates: Partial<{
    displayName: string;
    phone: string;
    username: string;
    role: UserRole;
    active: boolean;
  }>
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) clean.displayName = sanitizeText(updates.displayName, 100);
    if (updates.phone !== undefined) clean.phone = sanitizeText(updates.phone, 30);
    if (updates.username !== undefined) clean.username = sanitizeText(updates.username, 60);
    if (updates.role !== undefined) clean.role = updates.role;
    if (updates.active !== undefined) clean.active = updates.active;
    await updateDoc(doc(db, 'users', userId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminUser(userId: string): Promise<void> {
  const path = `users/${userId}`;
  try {
    await deleteDoc(doc(db, 'users', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Restore guestbook backup visits carefully (Super Admin only).
 */
export async function restoreVisitsBackup(
  records: Array<Partial<VisitRecord>>
): Promise<{ imported: number; skipped: number }> {
  let imported = 0;
  let skipped = 0;

  for (const r of records) {
    if (!r.fullName || !r.phone || !r.address || !r.personToMeet || !r.notes) {
      skipped += 1;
      continue;
    }
    const visitId =
      r.id && /^[a-zA-Z0-9_-]{1,120}$/.test(r.id)
        ? r.id
        : generateSafeId('restore');
    const dateKey =
      r.dateKey && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.dateKey)
        ? r.dateKey
        : getDateKey();
    const monthKey = dateKey.slice(0, 7);
    const seq = Number(r.queueSeq && r.queueSeq >= 1 ? r.queueSeq : imported + 1);
    const queueNumber =
      r.queueNumber && /^[A-Z]-[0-9]{3,5}$/.test(r.queueNumber)
        ? r.queueNumber
        : formatQueueNumber(seq);
    const gender: Gender =
      r.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
    const status: VisitStatus =
      r.status === 'diterima' || r.status === 'selesai' ? r.status : 'menunggu';

    try {
      const ref = doc(db, 'visits', visitId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        skipped += 1;
        continue;
      }
      await setDoc(ref, {
        queueNumber,
        queueSeq: seq,
        dateKey,
        monthKey,
        visitorKey: normalizePhoneKey(r.phone),
        fullName: sanitizeText(r.fullName, 120),
        phone: sanitizeText(r.phone, 25),
        institution: sanitizeText(r.institution || '-', 140),
        address: sanitizeText(r.address, 260),
        gender,
        categoryId: sanitizeText(r.categoryId || 'lainnya', 64),
        categoryName: sanitizeText(r.categoryName || 'Lainnya', 80),
        purposeId: sanitizeText(r.purposeId || 'lainnya', 64),
        purposeName: sanitizeText(r.purposeName || 'Lainnya', 100),
        personToMeet: sanitizeText(r.personToMeet, 120),
        notes: sanitizeText(r.notes, 600),
        hasPhoto: false,
        status,
        adminNotes: sanitizeText(r.adminNotes || '', 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      imported += 1;
    } catch {
      skipped += 1;
    }
  }

  return { imported, skipped };
}

export async function recordVisitorCheckinFromAdmin(visit: VisitRecord): Promise<void> {
  const ref = doc(db, 'visitors', visit.visitorKey);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        fullName: visit.fullName,
        phone: visit.phone,
        institution: visit.institution,
        address: visit.address,
        gender: visit.gender,
        totalVisits: increment(1),
        lastVisitAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        visitorKey: visit.visitorKey,
        fullName: visit.fullName,
        phone: visit.phone,
        institution: visit.institution,
        address: visit.address,
        gender: visit.gender,
        totalVisits: 1,
        lastVisitAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.warn('Pembaruan direktori pengunjung dilewati:', error);
  }
}

export async function fetchVisitsByDateRange(
  startDate: string,
  endDate: string
): Promise<VisitRecord[]> {
  const path = 'visits';
  try {
    const q = query(
      collection(db, path),
      where('dateKey', '>=', startDate),
      where('dateKey', '<=', endDate),
      orderBy('dateKey', 'desc'),
      limit(1000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VisitRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

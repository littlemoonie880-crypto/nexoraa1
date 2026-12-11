import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, sanitizeId } from '../lib/firebase.ts';
import type {
  ApplicationRecord,
  ApplicationStatus,
  ChatMessage,
  CompanyProfile,
  ContactMessageItem,
  Conversation,
  DeletionRequestItem,
  NotificationItem,
  Opportunity,
  ReportItem,
  ReviewItem,
  SavedOpportunity,
  SavedStudent,
  SkillOffering,
  StudentProfile,
  TaxonomyItem,
  UserRecord,
  UserSession,
} from '../types/models.ts';

// --- Taxonomies ---
export async function listIndustries(): Promise<TaxonomyItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'industries'), orderBy('name', 'asc'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TaxonomyItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'industries');
  }
}

export async function listSkillCategories(): Promise<TaxonomyItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'skillCategories'), orderBy('name', 'asc'), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TaxonomyItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'skillCategories');
  }
}

export async function createTaxonomy(
  colName: 'industries' | 'skillCategories',
  payload: { name: string; slug: string; description?: string },
) {
  try {
    const id = payload.slug;
    await setDoc(doc(db, colName, id), {
      name: payload.name.trim().slice(0, 80),
      slug: payload.slug.trim().slice(0, 80),
      description: (payload.description || '').trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colName);
  }
}

export async function deleteTaxonomy(colName: 'industries' | 'skillCategories', id: string) {
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

// --- Opportunities ---
export async function listOpenOpportunities(): Promise<Opportunity[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'opportunities'), where('status', '==', 'open'), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Opportunity, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export async function listCompanyOpportunities(companyId: string): Promise<Opportunity[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'opportunities'), where('companyId', '==', companyId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Opportunity, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export async function listAllOpportunitiesAdmin(): Promise<Opportunity[]> {
  try {
    const snap = await getDocs(query(collection(db, 'opportunities'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Opportunity, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export async function getOpportunityById(id: string): Promise<Opportunity | null> {
  try {
    const snap = await getDoc(doc(db, 'opportunities', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Opportunity, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `opportunities/${id}`);
  }
}

export async function createOpportunity(
  company: CompanyProfile,
  data: Omit<
    Opportunity,
    | 'id'
    | 'companyId'
    | 'companyName'
    | 'companyLogoCode'
    | 'companyVerified'
    | 'applicantsCount'
    | 'createdAt'
    | 'updatedAt'
  >,
): Promise<string> {
  try {
    const now = serverTimestamp();
    const docRef = await addDoc(collection(db, 'opportunities'), {
      companyId: company.uid,
      companyName: company.companyName.slice(0, 140),
      companyLogoCode: company.logoCode.slice(0, 8),
      companyVerified: company.verified,
      industry: data.industry.slice(0, 80),
      title: data.title.trim().slice(0, 140),
      type: data.type,
      location: data.location.trim().slice(0, 120),
      remoteMode: data.remoteMode,
      duration: data.duration.trim().slice(0, 60),
      price: Number(data.price) || 0,
      shortDescription: data.shortDescription.trim().slice(0, 320),
      fullDescription: data.fullDescription.trim().slice(0, 3000),
      requirements: data.requirements.slice(0, 10).map((r) => r.trim().slice(0, 200)),
      status: data.status,
      applicantsCount: 0,
      createdAt: now,
      updatedAt: now,
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'opportunities');
  }
}

export async function updateOpportunityStatus(
  id: string,
  status: 'open' | 'closed' | 'draft',
) {
  try {
    await updateDoc(doc(db, 'opportunities', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `opportunities/${id}`);
  }
}

export async function deleteOpportunity(id: string) {
  try {
    await deleteDoc(doc(db, 'opportunities', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `opportunities/${id}`);
  }
}

// --- Student Profiles & Skills ---
export async function listPublicStudents(): Promise<StudentProfile[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'studentProfiles'), where('isPublic', '==', true), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as StudentProfile) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'studentProfiles');
  }
}

export async function getStudentProfileById(uid: string): Promise<StudentProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'studentProfiles', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as StudentProfile) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `studentProfiles/${uid}`);
  }
}

export async function saveStudentProfile(
  uid: string,
  payload: Omit<StudentProfile, 'id' | 'uid' | 'createdAt' | 'updatedAt'>,
) {
  try {
    const ref = doc(db, 'studentProfiles', uid);
    const snap = await getDoc(ref);
    const now = serverTimestamp();
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: now,
      });
    } else {
      await setDoc(ref, {
        uid,
        ...payload,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studentProfiles/${uid}`);
  }
}

export async function listSkillsForStudent(studentId: string): Promise<SkillOffering[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'skills'), where('studentId', '==', studentId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SkillOffering, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'skills');
  }
}

export async function createSkill(
  studentId: string,
  studentName: string,
  payload: {
    category: string;
    title: string;
    description: string;
    level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
    price: number;
    deliveryDays: number;
    tags: string[];
  },
) {
  try {
    const now = serverTimestamp();
    await addDoc(collection(db, 'skills'), {
      studentId,
      studentName: studentName.slice(0, 120),
      category: payload.category.slice(0, 80),
      title: payload.title.trim().slice(0, 140),
      description: payload.description.trim().slice(0, 1200),
      level: payload.level,
      price: Number(payload.price) || 0,
      deliveryDays: Math.max(1, Number(payload.deliveryDays) || 1),
      tags: payload.tags.slice(0, 8).map((t) => t.trim().slice(0, 40)).filter(Boolean),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'skills');
  }
}

export async function toggleSkillActive(skillId: string, isActive: boolean) {
  try {
    await updateDoc(doc(db, 'skills', skillId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `skills/${skillId}`);
  }
}

export async function deleteSkill(skillId: string) {
  try {
    await deleteDoc(doc(db, 'skills', skillId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `skills/${skillId}`);
  }
}

// --- Company Profiles ---
export async function listCompanyProfiles(): Promise<CompanyProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'companyProfiles'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as CompanyProfile) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'companyProfiles');
  }
}

export async function saveCompanyProfile(
  uid: string,
  payload: Omit<CompanyProfile, 'id' | 'uid' | 'verified' | 'createdAt' | 'updatedAt'>,
) {
  try {
    const ref = doc(db, 'companyProfiles', uid);
    const snap = await getDoc(ref);
    const now = serverTimestamp();
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: now,
      });
    } else {
      await setDoc(ref, {
        uid,
        ...payload,
        verified: false,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `companyProfiles/${uid}`);
  }
}

export async function adminSetCompanyVerified(companyId: string, verified: boolean) {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'companyProfiles', companyId), {
      verified,
      updatedAt: serverTimestamp(),
    });
    const oppSnap = await getDocs(
      query(collection(db, 'opportunities'), where('companyId', '==', companyId), limit(50)),
    );
    oppSnap.docs.forEach((oppDoc) => {
      batch.update(oppDoc.ref, {
        companyVerified: verified,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();

    await createNotification({
      userId: companyId,
      title: verified ? 'Company Profile Verified' : 'Company Verification Updated',
      body: verified
        ? 'Your company has been verified by NEXORA administration.'
        : 'Your company verification badge was paused by NEXORA administration.',
      category: 'verification',
      link: '/company/profile',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `companyProfiles/${companyId}`);
  }
}

// --- Applications ---
export async function submitApplication(params: {
  opportunity: Opportunity;
  studentId: string;
  studentName: string;
  studentUniversity?: string;
  coverLetter: string;
  portfolioLink?: string;
  cvFileName?: string;
}) {
  try {
    const appId = `${params.opportunity.id}_${params.studentId}`;
    const appRef = doc(db, 'applications', appId);
    const existing = await getDoc(appRef);
    if (existing.exists()) {
      throw new Error('You have already applied to this opportunity.');
    }

    const now = serverTimestamp();
    await setDoc(appRef, {
      opportunityId: params.opportunity.id,
      opportunityTitle: params.opportunity.title.slice(0, 140),
      companyId: params.opportunity.companyId,
      companyName: params.opportunity.companyName.slice(0, 140),
      studentId: params.studentId,
      studentName: params.studentName.slice(0, 120),
      studentUniversity: (params.studentUniversity || '').slice(0, 140),
      coverLetter: params.coverLetter.trim().slice(0, 2500),
      portfolioLink: (params.portfolioLink || '').trim().slice(0, 300),
      cvFileName: (params.cvFileName || '').trim().slice(0, 180),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    await updateDoc(doc(db, 'opportunities', params.opportunity.id), {
      applicantsCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: params.opportunity.companyId,
      title: 'New Student Application',
      body: `${params.studentName} applied for ${params.opportunity.title}.`,
      category: 'application',
      link: '/company/applications',
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already applied')) throw error;
    handleFirestoreError(error, OperationType.CREATE, 'applications');
  }
}

export async function listStudentApplications(studentId: string): Promise<ApplicationRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'applications'), where('studentId', '==', studentId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }
}

export async function listCompanyApplications(companyId: string): Promise<ApplicationRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'applications'), where('companyId', '==', companyId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }
}

export async function updateApplicationStatus(
  application: ApplicationRecord,
  status: ApplicationStatus,
) {
  try {
    await updateDoc(doc(db, 'applications', application.id), {
      status,
      updatedAt: serverTimestamp(),
    });

    const recipientId = status === 'withdrawn' ? application.companyId : application.studentId;
    await createNotification({
      userId: recipientId,
      title: `Application ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      body: `Status for "${application.opportunityTitle}" updated to ${status}.`,
      category: 'application',
      link: status === 'withdrawn' ? '/company/applications' : '/student/applications',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${application.id}`);
  }
}

// --- Saved Wishlists ---
export async function listSavedOpportunities(userId: string): Promise<SavedOpportunity[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'savedOpportunities'), where('userId', '==', userId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedOpportunity, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'savedOpportunities');
  }
}

export async function toggleSaveOpportunity(userId: string, opp: Opportunity): Promise<boolean> {
  const savedId = `${userId}_${opp.id}`;
  try {
    const ref = doc(db, 'savedOpportunities', savedId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId,
      opportunityId: opp.id,
      opportunityTitle: opp.title.slice(0, 140),
      companyName: opp.companyName.slice(0, 140),
      type: opp.type,
      location: opp.location.slice(0, 120),
      duration: opp.duration.slice(0, 60),
      price: opp.price,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `savedOpportunities/${savedId}`);
  }
}

export async function listSavedStudents(userId: string): Promise<SavedStudent[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'savedStudents'), where('userId', '==', userId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedStudent, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'savedStudents');
  }
}

export async function toggleSaveStudent(userId: string, student: StudentProfile): Promise<boolean> {
  const savedId = `${userId}_${student.uid}`;
  try {
    const ref = doc(db, 'savedStudents', savedId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId,
      studentId: student.uid,
      studentName: student.fullName.slice(0, 120),
      academicField: student.academicField.slice(0, 120),
      university: student.university.slice(0, 140),
      mainSkill: student.mainSkill.slice(0, 100),
      hourlyRate: student.hourlyRate,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `savedStudents/${savedId}`);
  }
}

// --- Messaging ---
export async function listConversations(uid: string): Promise<Conversation[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'conversations'), where('participantIds', 'array-contains', uid), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'conversations');
  }
}

export async function startOrOpenConversation(params: {
  myUid: string;
  myName: string;
  otherUid: string;
  otherName: string;
  subject: string;
  initialMessage: string;
}): Promise<string> {
  const sorted = [params.myUid, params.otherUid].sort();
  const convId = `${sorted[0]}__${sorted[1]}`;
  try {
    const convRef = doc(db, 'conversations', convId);
    const convSnap = await getDoc(convRef);
    const now = serverTimestamp();

    if (!convSnap.exists()) {
      await setDoc(convRef, {
        participantIds: sorted,
        participantAName: sorted[0] === params.myUid ? params.myName : params.otherName,
        participantBName: sorted[1] === params.myUid ? params.myName : params.otherName,
        subject: params.subject.trim().slice(0, 160),
        lastMessage: params.initialMessage.trim().slice(0, 500),
        lastSenderId: params.myUid,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await updateDoc(convRef, {
        lastMessage: params.initialMessage.trim().slice(0, 500),
        lastSenderId: params.myUid,
        updatedAt: now,
      });
    }

    if (params.initialMessage.trim()) {
      await addDoc(collection(db, 'conversations', convId, 'messages'), {
        senderId: params.myUid,
        senderName: params.myName.slice(0, 120),
        body: params.initialMessage.trim().slice(0, 2000),
        createdAt: serverTimestamp(),
      });

      await createNotification({
        userId: params.otherUid,
        title: `New message from ${params.myName}`,
        body: params.initialMessage.trim().slice(0, 140),
        category: 'message',
        link: '/messages',
      });
    }

    return convId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${convId}`);
  }
}

export async function listConversationMessages(convId: string): Promise<ChatMessage[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'conversations', convId, 'messages'),
        orderBy('createdAt', 'asc'),
        limit(50),
      ),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `conversations/${convId}/messages`);
  }
}

export async function sendConversationMessage(params: {
  convId: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  body: string;
}) {
  try {
    const clean = params.body.trim().slice(0, 2000);
    if (!clean) return;
    await addDoc(collection(db, 'conversations', params.convId, 'messages'), {
      senderId: params.senderId,
      senderName: params.senderName.slice(0, 120),
      body: clean,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'conversations', params.convId), {
      lastMessage: clean.slice(0, 500),
      lastSenderId: params.senderId,
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: params.recipientId,
      title: `Message from ${params.senderName}`,
      body: clean.slice(0, 140),
      category: 'message',
      link: '/messages',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `conversations/${params.convId}/messages`);
  }
}

// --- Notifications ---
export async function createNotification(payload: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>) {
  try {
    await addDoc(collection(db, 'notifications'), {
      userId: payload.userId,
      title: payload.title.slice(0, 140),
      body: payload.body.slice(0, 400),
      category: payload.category,
      link: payload.link.slice(0, 200),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Do not break primary workflow if recipient notification fails
    console.warn('Notification dispatch skipped:', error);
  }
}

export async function listUserNotifications(userId: string): Promise<NotificationItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', userId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(id: string) {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function deleteNotification(id: string) {
  try {
    await deleteDoc(doc(db, 'notifications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${id}`);
  }
}

// --- Reviews ---
export async function listReviewsForUser(targetUserId: string): Promise<ReviewItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'reviews'), where('targetUserId', '==', targetUserId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function createReview(payload: Omit<ReviewItem, 'id' | 'createdAt'>) {
  try {
    await addDoc(collection(db, 'reviews'), {
      targetUserId: payload.targetUserId,
      authorId: payload.authorId,
      authorName: payload.authorName.slice(0, 120),
      rating: Math.min(5, Math.max(1, Number(payload.rating) || 5)),
      comment: payload.comment.trim().slice(0, 800),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reviews');
  }
}

// --- Reports & Contact & Settings ---
export async function submitReport(payload: {
  reporterId: string;
  targetType: 'opportunity' | 'student' | 'company' | 'message' | 'platform';
  targetId: string;
  reason: string;
  details: string;
}) {
  try {
    const now = serverTimestamp();
    await addDoc(collection(db, 'reports'), {
      ...payload,
      status: 'open',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reports');
  }
}

export async function listReportsAdmin(): Promise<ReportItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function updateReportAdmin(
  id: string,
  status: 'open' | 'investigating' | 'resolved' | 'dismissed',
  adminNote: string,
) {
  try {
    await updateDoc(doc(db, 'reports', id), {
      status,
      adminNote: adminNote.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${id}`);
  }
}

export async function submitContactMessage(payload: Omit<ContactMessageItem, 'id' | 'createdAt'>) {
  try {
    await addDoc(collection(db, 'contactMessages'), {
      name: payload.name.trim().slice(0, 120),
      email: payload.email.trim().slice(0, 200),
      subject: payload.subject.trim().slice(0, 160),
      message: payload.message.trim().slice(0, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'contactMessages');
  }
}

export async function listContactMessagesAdmin(): Promise<ContactMessageItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'contactMessages'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessageItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contactMessages');
  }
}

export type UserPreferencesPatch = Partial<
  Pick<
    UserRecord,
    | 'displayName'
    | 'username'
    | 'preferredLang'
    | 'emailNotifications'
    | 'profileVisible'
    | 'themeMode'
    | 'accentTheme'
    | 'compactMode'
    | 'reducedMotion'
    | 'platformNotifications'
    | 'notifyMessages'
    | 'notifyOpportunities'
    | 'notifyApplications'
    | 'notifyUpdates'
    | 'infoVisibility'
    | 'showEmailOnProfile'
    | 'showPhoneOnProfile'
    | 'loginAlerts'
    | 'country'
    | 'timezone'
    | 'currency'
  >
>;

export async function updateUserPreferences(uid: string, patch: UserPreferencesPatch) {
  try {
    const cleanPatch: Record<string, unknown> = { ...patch, updatedAt: serverTimestamp() };
    if (typeof patch.displayName === 'string') {
      cleanPatch.displayName = patch.displayName.trim().slice(0, 120) || 'Member';
    }
    if (typeof patch.username === 'string') {
      cleanPatch.username = patch.username.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 40);
    }
    if (typeof patch.country === 'string') {
      cleanPatch.country = patch.country.trim().slice(0, 80);
    }
    if (typeof patch.timezone === 'string') {
      cleanPatch.timezone = patch.timezone.trim().slice(0, 80);
    }
    if (typeof patch.currency === 'string') {
      cleanPatch.currency = patch.currency.trim().slice(0, 12);
    }

    await updateDoc(doc(db, 'users', uid), cleanPatch);

    if (typeof patch.profileVisible === 'boolean') {
      const spRef = doc(db, 'studentProfiles', uid);
      const spSnap = await getDoc(spRef);
      if (spSnap.exists()) {
        await updateDoc(spRef, {
          isPublic: patch.profileVisible,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function savePersonalProfile(
  uid: string,
  payload: {
    displayName: string;
    username: string;
    avatarUrl: string;
    phone: string;
    country: string;
    location: string;
    bio: string;
    university: string;
    academicLevel: string;
    fieldOfStudy: string;
    skills: string[];
    portfolioUrl: string;
    githubUrl: string;
    linkedinUrl: string;
    websiteUrl: string;
  },
  role?: UserRecord['role'],
) {
  try {
    const cleanName = payload.displayName.trim().slice(0, 120) || 'NEXORA Member';
    const cleanUsername = payload.username.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 40);
    const cleanSkills = payload.skills
      .map((s) => s.trim().slice(0, 50))
      .filter(Boolean)
      .slice(0, 20);
    const cleanLocation = payload.location.trim().slice(0, 120);
    const cleanBio = payload.bio.trim().slice(0, 1000);
    const cleanUniversity = payload.university.trim().slice(0, 140);
    const cleanField = payload.fieldOfStudy.trim().slice(0, 120);
    const cleanPortfolio = payload.portfolioUrl.trim().slice(0, 300);

    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      username: cleanUsername,
      avatarUrl: payload.avatarUrl.slice(0, 120000),
      phone: payload.phone.trim().slice(0, 40),
      country: payload.country.trim().slice(0, 80),
      location: cleanLocation,
      bio: cleanBio,
      university: cleanUniversity,
      academicLevel: payload.academicLevel.trim().slice(0, 60),
      fieldOfStudy: cleanField,
      skills: cleanSkills,
      portfolioUrl: cleanPortfolio,
      githubUrl: payload.githubUrl.trim().slice(0, 300),
      linkedinUrl: payload.linkedinUrl.trim().slice(0, 300),
      websiteUrl: payload.websiteUrl.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });

    if (role === 'student') {
      const spRef = doc(db, 'studentProfiles', uid);
      const spSnap = await getDoc(spRef);
      if (spSnap.exists()) {
        const patch: Record<string, unknown> = {
          fullName: cleanName.length >= 2 ? cleanName : 'Student Member',
          updatedAt: serverTimestamp(),
        };
        if (cleanUniversity.length >= 2) patch.university = cleanUniversity;
        if (cleanField.length >= 2) patch.academicField = cleanField;
        if (cleanLocation.length >= 2) patch.location = cleanLocation;
        if (cleanBio.length >= 10) patch.bio = cleanBio;
        if (cleanPortfolio) patch.portfolioUrl = cleanPortfolio;
        if (cleanSkills.length > 0) patch.mainSkill = cleanSkills[0];
        await updateDoc(spRef, patch);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function syncUserAuthEmail(uid: string, verifiedEmail: string) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      email: verifiedEmail.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Email sync deferred:', error);
  }
}

export function getOrCreateBrowserSessionId(): string {
  if (typeof window === 'undefined') return 'session_server';
  const key = 'nexora_browser_session_id';
  let existing = window.localStorage.getItem(key);
  if (!existing) {
    const rand =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    existing = sanitizeId(`sess_${rand}`);
    window.localStorage.setItem(key, existing);
  }
  return sanitizeId(existing);
}

function detectClientEnv() {
  if (typeof navigator === 'undefined') {
    return { browser: 'Web Browser', platform: 'Unknown OS', deviceLabel: 'Web Session' };
  }
  const ua = navigator.userAgent;
  const browser = ua.includes('Edg')
    ? 'Microsoft Edge'
    : ua.includes('Chrome')
      ? 'Google Chrome'
      : ua.includes('Firefox')
        ? 'Mozilla Firefox'
        : ua.includes('Safari')
          ? 'Safari'
          : 'Web Browser';
  const platform = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Mac/i.test(ua)
        ? 'macOS'
        : /Win/i.test(ua)
          ? 'Windows'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Desktop';
  return {
    browser,
    platform,
    deviceLabel: `${browser} on ${platform}`.slice(0, 120),
  };
}

export async function registerCurrentSession(uid: string, epoch: number): Promise<string> {
  const sessionId = getOrCreateBrowserSessionId();
  const env = detectClientEnv();
  const ref = doc(db, 'users', uid, 'sessions', sessionId);
  try {
    const snap = await getDoc(ref);
    const now = serverTimestamp();
    if (snap.exists()) {
      await updateDoc(ref, {
        deviceLabel: env.deviceLabel,
        browser: env.browser,
        platform: env.platform,
        epoch: Math.max(1, epoch),
        lastActiveAt: now,
      });
    } else {
      await setDoc(ref, {
        sessionId,
        userId: uid,
        deviceLabel: env.deviceLabel,
        browser: env.browser,
        platform: env.platform,
        epoch: Math.max(1, epoch),
        lastActiveAt: now,
        createdAt: now,
      });
    }
    return sessionId;
  } catch (error) {
    console.warn('Session registration skipped:', error);
    return sessionId;
  }
}

export async function listUserSessions(uid: string): Promise<UserSession[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'sessions'), orderBy('lastActiveAt', 'desc'), limit(20)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserSession, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/sessions`);
  }
}

export async function revokeUserSession(uid: string, sessionId: string) {
  try {
    await deleteDoc(doc(db, 'users', uid, 'sessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/sessions/${sessionId}`);
  }
}

export async function logoutAllUserDevices(uid: string, currentEpoch = 1) {
  try {
    const nextEpoch = Math.max(1, currentEpoch) + 1;
    await updateDoc(doc(db, 'users', uid), {
      sessionEpoch: nextEpoch,
      updatedAt: serverTimestamp(),
    });
    const snap = await getDocs(query(collection(db, 'users', uid, 'sessions'), limit(50)));
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function deleteOwnAccountData(uid: string) {
  try {
    const sessSnap = await getDocs(query(collection(db, 'users', uid, 'sessions'), limit(50)));
    if (!sessSnap.empty) {
      const batch = writeBatch(db);
      sessSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    try {
      await deleteDoc(doc(db, 'studentProfiles', uid));
    } catch {
      // Ignore if absent
    }
    try {
      await deleteDoc(doc(db, 'companyProfiles', uid));
    } catch {
      // Ignore if absent
    }
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export async function requestAccountDeletion(uid: string, email: string, reason: string) {
  try {
    await addDoc(collection(db, 'deletionRequests'), {
      userId: uid,
      email,
      reason: reason.trim().slice(0, 600),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', uid), {
      status: 'pending_deletion',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'deletionRequests');
  }
}

export async function listUsersAdmin(): Promise<UserRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(50)));
    return snap.docs.map((d) => d.data() as UserRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function listDeletionRequestsAdmin(): Promise<DeletionRequestItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'deletionRequests'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DeletionRequestItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'deletionRequests');
  }
}

export async function updateUserStatusAdmin(
  uid: string,
  status: 'active' | 'suspended' | 'pending_deletion',
) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Explicit One-Time Starter Catalog Seeding (Admin Only) ---
export async function checkCatalogSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'appMeta', 'seedState'));
    return snap.exists() && Boolean(snap.data()?.seeded);
  } catch {
    return false;
  }
}

export async function seedStarterCatalog(adminUid: string): Promise<void> {
  const already = await checkCatalogSeeded();
  if (already) return;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    const industries = [
      { slug: 'artificial-intelligence', name: 'Artificial Intelligence', description: 'Machine learning, applied AI, and neural systems.' },
      { slug: 'fintech', name: 'FinTech & Banking', description: 'Digital payments, quantitative finance, and compliance tech.' },
      { slug: 'cloud-infrastructure', name: 'Cloud & Cybersecurity', description: 'Distributed systems, DevSecOps, and zero-trust networks.' },
      { slug: 'product-design', name: 'Product & UX Design', description: 'Design systems, spatial interfaces, and user research.' },
      { slug: 'biotech-health', name: 'BioTech & MedTech', description: 'Computational biology, diagnostics, and health informatics.' },
      { slug: 'clean-energy', name: 'Clean Energy & Mobility', description: 'Autonomous vehicles, smart grids, and battery telemetry.' },
    ];
    industries.forEach((ind) => {
      batch.set(doc(db, 'industries', ind.slug), {
        name: ind.name,
        slug: ind.slug,
        description: ind.description,
        createdAt: now,
      });
    });

    const categories = [
      { slug: 'software-engineering', name: 'Software Engineering', description: 'Full-stack web, mobile, and backend architecture.' },
      { slug: 'ai-data-science', name: 'AI & Data Science', description: 'LLMs, computer vision, analytics, and MLOps.' },
      { slug: 'ui-ux-design', name: 'UI/UX & Motion', description: 'Product design, Figma systems, and interactive motion.' },
      { slug: 'cybersecurity', name: 'Cybersecurity', description: 'AppSec audits, cloud hardening, and penetration testing.' },
      { slug: 'business-strategy', name: 'Growth & Strategy', description: 'Market research, financial modeling, and operations.' },
      { slug: 'embedded-robotics', name: 'Robotics & IoT', description: 'Firmware, CAD prototyping, and edge telemetry.' },
    ];
    categories.forEach((cat) => {
      batch.set(doc(db, 'skillCategories', cat.slug), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        createdAt: now,
      });
    });

    const companies = [
      {
        uid: 'comp_aether_labs',
        companyName: 'Aether Quantum Labs',
        industry: 'Artificial Intelligence',
        location: 'Zurich, Switzerland',
        website: 'https://aetherlabs.example.com',
        companySize: '51-200 employees',
        description: 'Applied multimodal AI laboratory building enterprise reasoning engines and real-time simulation interfaces.',
        logoCode: 'AQL',
        verified: true,
      },
      {
        uid: 'comp_velox_pay',
        companyName: 'Velox Treasury Systems',
        industry: 'FinTech & Banking',
        location: 'London, UK',
        website: 'https://veloxpay.example.com',
        companySize: '201-500 employees',
        description: 'Cross-border instant settlement infrastructure powering modern European treasury teams.',
        logoCode: 'VTX',
        verified: true,
      },
      {
        uid: 'comp_kinetix_aero',
        companyName: 'Kinetix Mobility',
        industry: 'Clean Energy & Mobility',
        location: 'Munich, Germany',
        website: 'https://kinetix.example.com',
        companySize: '51-200 employees',
        description: 'Next-generation electric powertrain telemetry and fleet intelligence software.',
        logoCode: 'KMX',
        verified: true,
      },
      {
        uid: 'comp_lumina_studio',
        companyName: 'Lumina Interactive',
        industry: 'Product & UX Design',
        location: 'Paris, France',
        website: 'https://lumina.example.com',
        companySize: '11-50 employees',
        description: 'Spatial design studio crafting tactile 3D web experiences and next-gen productivity software.',
        logoCode: 'LUM',
        verified: false,
      },
    ];
    companies.forEach((c) => {
      batch.set(doc(db, 'companyProfiles', c.uid), {
        ...c,
        createdAt: now,
        updatedAt: now,
      });
    });

    const opportunities = [
      {
        id: 'opp_ai_research_intern',
        companyId: 'comp_aether_labs',
        companyName: 'Aether Quantum Labs',
        companyLogoCode: 'AQL',
        companyVerified: true,
        industry: 'Artificial Intelligence',
        title: 'Applied AI Engineering Intern',
        type: 'Internship',
        location: 'Zurich, Switzerland',
        remoteMode: 'Hybrid',
        duration: '6 Months',
        price: 2800,
        shortDescription: 'Build low-latency inference pipelines and evaluation harnesses alongside senior ML researchers.',
        fullDescription:
          'Join our core applied intelligence team in Zurich to architect high-throughput evaluation pipelines, benchmark multimodal reasoning workflows, and deploy production-grade TypeScript and Python services.',
        requirements: [
          'Enrolled in Computer Science, Mathematics, or related BSc/MSc',
          'Strong foundations in Python and TypeScript',
          'Familiarity with distributed APIs and vector retrieval',
        ],
        status: 'open',
        applicantsCount: 14,
      },
      {
        id: 'opp_fintech_backend',
        companyId: 'comp_velox_pay',
        companyName: 'Velox Treasury Systems',
        companyLogoCode: 'VTX',
        companyVerified: true,
        industry: 'FinTech & Banking',
        title: 'Distributed Systems Backend Fellowship',
        type: 'Training',
        location: 'London, UK',
        remoteMode: 'Remote',
        duration: '4 Months',
        price: 2400,
        shortDescription: 'Structured mentorship program focused on idempotent ledger APIs and zero-downtime cloud migrations.',
        fullDescription:
          'A 16-week paid engineering fellowship where students pair directly with staff engineers to design resilient financial messaging services, automated test suites, and observability dashboards.',
        requirements: [
          'Understanding of relational databases and REST/RPC design',
          'Experience with Node.js, Go, or Rust',
          'Clear technical communication in English',
        ],
        status: 'open',
        applicantsCount: 9,
      },
      {
        id: 'opp_spatial_ui_project',
        companyId: 'comp_lumina_studio',
        companyName: 'Lumina Interactive',
        companyLogoCode: 'LUM',
        companyVerified: false,
        industry: 'Product & UX Design',
        title: 'Interactive Design Systems Sprint',
        type: 'Project',
        location: 'Paris, France',
        remoteMode: 'Remote',
        duration: '8 Weeks',
        price: 1650,
        shortDescription: 'Collaborate on a modular dark-luxury component library and micro-interaction prototype in Figma & React.',
        fullDescription:
          'Partner with our Paris product directors on an 8-week live client sprint creating accessible motion primitives, design tokens, and responsive React prototypes.',
        requirements: [
          'Portfolio demonstrating UI architecture or motion design',
          'Proficiency in Figma and modern CSS / React',
        ],
        status: 'open',
        applicantsCount: 6,
      },
      {
        id: 'opp_battery_telemetry',
        companyId: 'comp_kinetix_aero',
        companyName: 'Kinetix Mobility',
        companyLogoCode: 'KMX',
        companyVerified: true,
        industry: 'Clean Energy & Mobility',
        title: 'EV Telemetry & Data Analytics Intern',
        type: 'Internship',
        location: 'Munich, Germany',
        remoteMode: 'On-site',
        duration: '5 Months',
        price: 2200,
        shortDescription: 'Analyze real-time battery thermal performance and build anomaly detection models for electric fleets.',
        fullDescription:
          'Work inside our Munich telemetry lab processing high-frequency CAN-bus metrics, building predictive maintenance alerts, and visualizing cell degradation trends.',
        requirements: [
          'Background in Electrical Engineering, Data Science, or Physics',
          'Experience with SQL, Python pandas, and time-series visualization',
        ],
        status: 'open',
        applicantsCount: 11,
      },
      {
        id: 'opp_sec_analyst_pt',
        companyId: 'comp_velox_pay',
        companyName: 'Velox Treasury Systems',
        companyLogoCode: 'VTX',
        companyVerified: true,
        industry: 'Cloud & Cybersecurity',
        title: 'Junior Cloud Security Analyst',
        type: 'Part-Time',
        location: 'London, UK',
        remoteMode: 'Hybrid',
        duration: '6 Months',
        price: 1900,
        shortDescription: 'Support automated vulnerability triage, IAM policy hardening, and SOC2 readiness during your semester.',
        fullDescription:
          'Flexible 20-hour/week role tailored for final-year cybersecurity or CS students looking for hands-on cloud defense experience in a regulated fintech environment.',
        requirements: [
          'Understanding of OWASP Top 10 and cloud IAM models',
          'Available 16–20 hours per week',
        ],
        status: 'open',
        applicantsCount: 7,
      },
      {
        id: 'opp_ml_product_sprint',
        companyId: 'comp_aether_labs',
        companyName: 'Aether Quantum Labs',
        companyLogoCode: 'AQL',
        companyVerified: true,
        industry: 'Artificial Intelligence',
        title: 'Frontend Visualization Engineer',
        type: 'Project',
        location: 'Zurich, Switzerland',
        remoteMode: 'Remote',
        duration: '10 Weeks',
        price: 2100,
        shortDescription: 'Design high-frame-rate WebGL/Canvas trace viewers for neural evaluation benchmarks.',
        fullDescription:
          'Deliver a responsive visual explorer allowing researchers to inspect embedding clusters and latency histograms smoothly at 60fps.',
        requirements: [
          'Strong React + TypeScript skills',
          'Experience with Canvas, SVG, or WebGL animations',
        ],
        status: 'open',
        applicantsCount: 5,
      },
    ];
    opportunities.forEach((opp) => {
      const { id, ...rest } = opp;
      batch.set(doc(db, 'opportunities', id), {
        ...rest,
        createdAt: now,
        updatedAt: now,
      });
    });

    const students = [
      {
        uid: 'stud_lina_mansour',
        fullName: 'Lina Mansour',
        headline: 'MSc Machine Learning & Distributed Systems',
        university: 'ETH Zurich',
        academicField: 'Computer Science',
        graduationYear: 2026,
        location: 'Zurich, Switzerland',
        bio: 'Graduate researcher focusing on efficient inference serving, TypeScript developer tooling, and reproducible ML pipelines.',
        mainSkill: 'PyTorch & TypeScript Systems',
        skillCategory: 'AI & Data Science',
        experienceLevel: 'Advanced',
        hourlyRate: 55,
        availability: 'Internship',
        portfolioUrl: 'https://github.com',
        cvFileName: 'Lina_Mansour_ETH_CV.pdf',
        avatarHue: 'purple',
        isPublic: true,
      },
      {
        uid: 'stud_lucas_moreau',
        fullName: 'Lucas Moreau',
        headline: 'Interactive Product Designer & Motion Engineer',
        university: 'Gobelins Paris',
        academicField: 'Digital Product Design',
        graduationYear: 2026,
        location: 'Paris, France',
        bio: 'Specializing in dark-mode design systems, Framer Motion choreography, and accessible React component architecture.',
        mainSkill: 'Design Systems & Motion UI',
        skillCategory: 'UI/UX & Motion',
        experienceLevel: 'Expert',
        hourlyRate: 48,
        availability: 'Available',
        portfolioUrl: 'https://dribbble.com',
        cvFileName: 'Lucas_Moreau_Portfolio.pdf',
        avatarHue: 'blue',
        isPublic: true,
      },
      {
        uid: 'stud_yasmine_benali',
        fullName: 'Yasmine Benali',
        headline: 'Cybersecurity & Cloud Architecture Honors Student',
        university: 'Imperial College London',
        academicField: 'Information Security',
        graduationYear: 2027,
        location: 'London, UK',
        bio: 'CTF competitor and software security researcher building automated static analysis rules and zero-trust API gateways.',
        mainSkill: 'Cloud AppSec & Penetration Testing',
        skillCategory: 'Cybersecurity',
        experienceLevel: 'Advanced',
        hourlyRate: 52,
        availability: 'Part-time',
        portfolioUrl: 'https://github.com',
        cvFileName: 'Yasmine_Benali_AppSec_CV.pdf',
        avatarHue: 'pink',
        isPublic: true,
      },
      {
        uid: 'stud_jonas_weber',
        fullName: 'Jonas Weber',
        headline: 'Robotics & Embedded Telemetry Engineer',
        university: 'TU Munich',
        academicField: 'Mechatronics & Robotics',
        graduationYear: 2026,
        location: 'Munich, Germany',
        bio: 'Formula Student telemetry lead building real-time sensor fusion firmware in C++ and Rust.',
        mainSkill: 'Embedded Rust & Telemetry',
        skillCategory: 'Robotics & IoT',
        experienceLevel: 'Intermediate',
        hourlyRate: 42,
        availability: 'Internship',
        portfolioUrl: 'https://github.com',
        cvFileName: 'Jonas_Weber_TUM_CV.pdf',
        avatarHue: 'blue',
        isPublic: true,
      },
      {
        uid: 'stud_sofia_rossi',
        fullName: 'Sofia Rossi',
        headline: 'Full-Stack React & PostgreSQL Engineer',
        university: 'Politecnico di Milano',
        academicField: 'Software Engineering',
        graduationYear: 2027,
        location: 'Milan, Italy',
        bio: 'Building fast B2B SaaS web applications with React, Node.js, and strongly typed API contracts.',
        mainSkill: 'Full-Stack React & Node.js',
        skillCategory: 'Software Engineering',
        experienceLevel: 'Advanced',
        hourlyRate: 40,
        availability: 'Available',
        portfolioUrl: 'https://github.com',
        cvFileName: 'Sofia_Rossi_CV.pdf',
        avatarHue: 'purple',
        isPublic: true,
      },
    ];
    students.forEach((s) => {
      batch.set(doc(db, 'studentProfiles', s.uid), {
        ...s,
        createdAt: now,
        updatedAt: now,
      });
    });

    const skills = [
      {
        id: 'skill_lina_llm_eval',
        studentId: 'stud_lina_mansour',
        studentName: 'Lina Mansour',
        category: 'AI & Data Science',
        title: 'Custom RAG & LLM Evaluation Pipeline',
        description: 'End-to-end retrieval benchmarking, latency profiling, and automated accuracy test harness for AI features.',
        level: 'Advanced',
        price: 650,
        deliveryDays: 7,
        tags: ['Python', 'Evaluation', 'RAG'],
        isActive: true,
      },
      {
        id: 'skill_lucas_design_sys',
        studentId: 'stud_lucas_moreau',
        studentName: 'Lucas Moreau',
        category: 'UI/UX & Motion',
        title: 'Figma & React Motion Design System',
        description: 'Production Figma token architecture translated into clean React + Tailwind + Motion components.',
        level: 'Expert',
        price: 540,
        deliveryDays: 5,
        tags: ['Figma', 'React', 'Motion'],
        isActive: true,
      },
      {
        id: 'skill_yasmine_sec_audit',
        studentId: 'stud_yasmine_benali',
        studentName: 'Yasmine Benali',
        category: 'Cybersecurity',
        title: 'Web App & API Security Hardening Review',
        description: 'Thorough auth, RBAC, and input validation audit with actionable remediation patches.',
        level: 'Advanced',
        price: 490,
        deliveryDays: 4,
        tags: ['AppSec', 'OWASP', 'RBAC'],
        isActive: true,
      },
    ];
    skills.forEach((sk) => {
      const { id, ...rest } = sk;
      batch.set(doc(db, 'skills', id), {
        ...rest,
        createdAt: now,
        updatedAt: now,
      });
    });

    batch.set(doc(db, 'appMeta', 'seedState'), {
      seeded: true,
      seededBy: adminUid,
      createdAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedStarterCatalog');
  }
}

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  clearGoogleContactsAccessToken,
  getGoogleContactsAccessToken,
  initGoogleContactsAuth,
  mapFirebaseAuthError,
  signInWithGoogleContacts,
  signOutGoogleContacts,
} from '../services/googleContactsAuth';
import {
  createGoogleContact,
  deleteGoogleContact,
  fetchDirectoryPeople,
  fetchMyConnections,
  fetchMyGoogleProfile,
  fetchOtherContacts,
  GoogleContactInput,
  GooglePerson,
  PeopleApiError,
  updateGoogleContact,
} from '../services/peopleApi';
import { AiSourcingDraft } from '../types/marketplace';

type ContactsSubTab = 'connections' | 'other' | 'directory';

interface ContactsWorkspaceProps {
  onCreateRequestFromContact?: (draft: AiSourcingDraft) => void;
}

const EMPTY_FORM: GoogleContactInput = {
  givenName: '',
  familyName: '',
  email: '',
  phone: '',
  organizationName: '',
  jobTitle: '',
  address: '',
  notes: '',
};

function GoogleGLogo() {
  return (
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      className="w-5 h-5 shrink-0 block"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function ContactsWorkspace({
  onCreateRequestFromContact,
}: ContactsWorkspaceProps) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [subTab, setSubTab] = useState<ContactsSubTab>('connections');
  const [searchTerm, setSearchTerm] = useState('');
  const [directoryQuery, setDirectoryQuery] = useState('');

  const [myProfile, setMyProfile] = useState<GooglePerson | null>(null);
  const [connections, setConnections] = useState<GooglePerson[]>([]);
  const [otherContacts, setOtherContacts] = useState<GooglePerson[]>([]);
  const [directoryPeople, setDirectoryPeople] = useState<GooglePerson[]>([]);
  const [directoryUnavailableNotice, setDirectoryUnavailableNotice] = useState<string | null>(
    null,
  );

  const [loadingData, setLoadingData] = useState(false);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<GooglePerson | null>(null);
  const [formValues, setFormValues] = useState<GoogleContactInput>(EMPTY_FORM);
  const [savingContact, setSavingContact] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Explicit confirmation dialogs for destructive / mutating People API calls
  const [pendingUpdateConfirm, setPendingUpdateConfirm] = useState<{
    contact: GooglePerson;
    input: GoogleContactInput;
  } | null>(null);
  const [pendingDeleteConfirm, setPendingDeleteConfirm] =
    useState<GooglePerson | null>(null);
  const [deletingContact, setDeletingContact] = useState(false);

  const handleUnauthorized = useCallback(() => {
    clearGoogleContactsAccessToken();
    setAccessToken(null);
    setNeedsAuth(true);
    setDataError('انتهت صلاحية رمز الوصول إلى Google Contacts. يرجى إعادة تسجيل الدخول.');
  }, []);

  const loadWorkspaceContacts = useCallback(
    async (token: string) => {
      setLoadingData(true);
      setDataError(null);
      setDirectoryUnavailableNotice(null);

      try {
        const [profileRes, connectionsRes, otherRes] = await Promise.all([
          fetchMyGoogleProfile(token),
          fetchMyConnections(token, 100),
          fetchOtherContacts(token, 100),
        ]);

        setMyProfile(profileRes);
        setConnections(connectionsRes.contacts);
        setOtherContacts(otherRes);

        try {
          const dirRes = await fetchDirectoryPeople(token, '');
          setDirectoryPeople(dirRes);
        } catch (dirErr) {
          if (dirErr instanceof PeopleApiError && dirErr.isAuthError) {
            throw dirErr;
          }
          setDirectoryPeople([]);
          setDirectoryUnavailableNotice(
            'دليل المؤسسة (Workspace Directory) متاح فقط لحسابات Google Workspace المؤسسية، أو لم يتم العثور على أعضاء دليل.',
          );
        }
      } catch (err) {
        if (err instanceof PeopleApiError && err.isAuthError) {
          handleUnauthorized();
          return;
        }
        setDataError(
          err instanceof Error
            ? err.message
            : 'تعذر تحميل جهات الاتصال من Google People API.',
        );
      } finally {
        setLoadingData(false);
      }
    },
    [handleUnauthorized],
  );

  useEffect(() => {
    const unsubscribe = initGoogleContactsAuth(
      (session) => {
        setFirebaseUser(session.user);
        setAccessToken(session.accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        setAuthError(null);
        void loadWorkspaceContacts(session.accessToken);
      },
      (existingUser) => {
        setFirebaseUser(existingUser);
        setAccessToken(getGoogleContactsAccessToken());
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );

    return () => unsubscribe();
  }, [loadWorkspaceContacts]);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    setDataError(null);
    try {
      const session = await signInWithGoogleContacts();
      setFirebaseUser(session.user);
      setAccessToken(session.accessToken);
      setNeedsAuth(false);
      setIsCheckingAuth(false);
      await loadWorkspaceContacts(session.accessToken);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogleContacts();
    setFirebaseUser(null);
    setAccessToken(null);
    setMyProfile(null);
    setConnections([]);
    setOtherContacts([]);
    setDirectoryPeople([]);
    setNeedsAuth(true);
    setStatusFeedback(null);
    setDataError(null);
  };

  const handleSearchDirectory = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) {
      handleUnauthorized();
      return;
    }
    setLoadingDirectory(true);
    setDirectoryUnavailableNotice(null);
    try {
      const results = await fetchDirectoryPeople(accessToken, directoryQuery);
      setDirectoryPeople(results);
    } catch (err) {
      if (err instanceof PeopleApiError && err.isAuthError) {
        handleUnauthorized();
        return;
      }
      setDirectoryUnavailableNotice(
        'تعذر البحث في دليل المؤسسة لهذا الحساب (يتطلب حساب Google Workspace مؤسسي).',
      );
    } finally {
      setLoadingDirectory(false);
    }
  };

  const openCreateModal = (prefill?: GooglePerson) => {
    setEditingContact(null);
    setFormError(null);
    if (prefill) {
      setFormValues({
        givenName: prefill.givenName || prefill.displayName,
        familyName: prefill.familyName || '',
        email: prefill.emails[0]?.value || '',
        phone: prefill.phones[0]?.value || '',
        organizationName: prefill.organization?.name || '',
        jobTitle: prefill.organization?.title || '',
        address: prefill.addresses[0]?.formattedValue || '',
        notes: prefill.biography || '',
      });
    } else {
      setFormValues(EMPTY_FORM);
    }
    setFormOpen(true);
  };

  const openEditModal = (person: GooglePerson) => {
    setEditingContact(person);
    setFormError(null);
    setFormValues({
      givenName: person.givenName || person.displayName,
      familyName: person.familyName || '',
      email: person.emails[0]?.value || '',
      phone: person.phones[0]?.value || '',
      organizationName: person.organization?.name || '',
      jobTitle: person.organization?.title || '',
      address: person.addresses[0]?.formattedValue || '',
      notes: person.biography || '',
    });
    setFormOpen(true);
  };

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) {
      handleUnauthorized();
      return;
    }
    if (!formValues.givenName.trim() && !formValues.email?.trim() && !formValues.phone?.trim()) {
      setFormError('يرجى إدخال الاسم الأول أو البريد الإلكتروني أو رقم الهاتف على الأقل.');
      return;
    }

    // Mutating an existing Google Contact requires explicit user confirmation first
    if (editingContact) {
      setPendingUpdateConfirm({
        contact: editingContact,
        input: { ...formValues },
      });
      return;
    }

    setSavingContact(true);
    setFormError(null);
    try {
      const created = await createGoogleContact(accessToken, formValues);
      setConnections((prev) => [created, ...prev]);
      setFormOpen(false);
      setStatusFeedback(`تمت إضافة "${created.displayName}" إلى جهات اتصال Google بنجاح.`);
    } catch (err) {
      if (err instanceof PeopleApiError && err.isAuthError) {
        setFormOpen(false);
        handleUnauthorized();
        return;
      }
      setFormError(
        err instanceof Error ? err.message : 'تعذر إنشاء جهة الاتصال في Google.',
      );
    } finally {
      setSavingContact(false);
    }
  };

  const handleConfirmUpdateContact = async () => {
    if (!pendingUpdateConfirm || !accessToken) return;
    setSavingContact(true);
    setFormError(null);
    try {
      const updated = await updateGoogleContact(
        accessToken,
        pendingUpdateConfirm.contact.resourceName,
        pendingUpdateConfirm.contact.etag,
        pendingUpdateConfirm.input,
      );
      setConnections((prev) =>
        prev.map((c) => (c.resourceName === updated.resourceName ? updated : c)),
      );
      setPendingUpdateConfirm(null);
      setFormOpen(false);
      setEditingContact(null);
      setStatusFeedback(`تم تحديث بيانات "${updated.displayName}" في Google Contacts.`);
    } catch (err) {
      setPendingUpdateConfirm(null);
      if (err instanceof PeopleApiError && err.isAuthError) {
        setFormOpen(false);
        handleUnauthorized();
        return;
      }
      setFormError(
        err instanceof Error ? err.message : 'تعذر تحديث جهة الاتصال في Google.',
      );
    } finally {
      setSavingContact(false);
    }
  };

  const handleConfirmDeleteContact = async () => {
    if (!pendingDeleteConfirm || !accessToken) return;
    setDeletingContact(true);
    try {
      await deleteGoogleContact(accessToken, pendingDeleteConfirm.resourceName);
      const deletedName = pendingDeleteConfirm.displayName;
      setConnections((prev) =>
        prev.filter((c) => c.resourceName !== pendingDeleteConfirm.resourceName),
      );
      setPendingDeleteConfirm(null);
      setStatusFeedback(`تم حذف "${deletedName}" نهائياً من Google Contacts.`);
    } catch (err) {
      setPendingDeleteConfirm(null);
      if (err instanceof PeopleApiError && err.isAuthError) {
        handleUnauthorized();
        return;
      }
      setDataError(
        err instanceof Error ? err.message : 'تعذر حذف جهة الاتصال من Google.',
      );
    } finally {
      setDeletingContact(false);
    }
  };

  const handleUseInMasarRequest = (person: GooglePerson) => {
    if (!onCreateRequestFromContact) return;
    const contactLines = [
      `المورد / جهة الاتصال المرشحة: ${person.displayName}`,
      person.organization?.name
        ? `الشركة / الجهة: ${person.organization.name}${person.organization.title ? ` (${person.organization.title})` : ''}`
        : null,
      person.phones[0]?.value ? `رقم الهاتف: ${person.phones[0].value}` : null,
      person.emails[0]?.value ? `البريد الإلكتروني: ${person.emails[0].value}` : null,
      person.addresses[0]?.formattedValue
        ? `العنوان: ${person.addresses[0].formattedValue}`
        : null,
    ]
      .filter(Boolean)
      .join(' · ');

    onCreateRequestFromContact({
      title: `طلب توريد وتنسيق مع ${person.displayName}`,
      country: 'الصين',
      targetCity: 'غوانجو',
      marketHint: person.organization?.name || 'تنسيق مباشر مع المورد المحدد',
      category: 'إلكترونيات',
      quantityText: 'حسب الفاتورة والعينات المتفق عليها',
      estimatedWeightKg: 8,
      suggestedBudgetUsd: 1200,
      suggestedCommissionUsd: 180,
      requiresVideoInspection: true,
      requiresFactoryInvoice: true,
      description: `${contactLines}. يرجى التواصل مع المورد لتأكيد المواصفات وفحص العينات بالفيديو قبل الشراء.`,
      inspectionChecklist: [
        'التحقق من هوية المورد ومطابقة فاتورة الشراء',
        'تصوير فيديو واضح للمنتج والكمية قبل المغادرة',
      ],
      airTravelWarning: 'تأكد من مواصفات البطاريات أو السوائل قبل الحزم في حقيبة السفر.',
    });
  };

  const activeList = useMemo(() => {
    const source =
      subTab === 'connections'
        ? connections
        : subTab === 'other'
          ? otherContacts
          : directoryPeople;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return source;
    return source.filter((person) => {
      const hay = [
        person.displayName,
        person.organization?.name,
        person.organization?.title,
        ...person.emails.map((e) => e.value),
        ...person.phones.map((p) => p.value),
        ...person.addresses.map((a) => a.formattedValue),
        person.biography,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [subTab, connections, otherContacts, directoryPeople, searchTerm]);

  // 1. Checking Auth State
  if (isCheckingAuth) {
    return (
      <div className="bg-white border border-[#E6DFD1] rounded-2xl p-10 text-center space-y-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#114B55] mx-auto" />
        <h3 className="text-base font-bold text-[#102A30]">
          جاري التحقق من حالة ربط Google Contacts...
        </h3>
        <p className="text-xs sm:text-sm text-[#4A6066]">
          نتأكد من جلسة المصادقة الآمنة قبل تحميل دفتر الموردين وجهات اتصالك.
        </p>
      </div>
    );
  }

  // 2. Signed-Out / Re-authentication Required Gate (ZERO fake contacts shown)
  if (needsAuth) {
    return (
      <div className="bg-white border border-[#E6DFD1] rounded-2xl overflow-hidden">
        <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-semibold text-[#8F6B30]">
              ربط مباشر وآمن مع Google People API
            </div>
            <h3 className="font-display text-2xl sm:text-[1.7rem] font-bold text-[#102A30] leading-snug">
              دفتر الموردين وجهات الاتصال عبر Google Contacts
            </h3>
            <p className="text-sm text-[#4A6066] leading-relaxed max-w-2xl">
              اربط حسابك في Google للوصول الفوري إلى جهات اتصالك الفعلية، وموردي المصانع، وجهات الاتصال الأخرى، ودليل مؤسستك، وإدارتها مباشرة أو تحويل أي جهة اتصال إلى طلب شراء داخل مسار.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[#102A30]">
              <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-[#114B55]">
                  <Users className="w-4 h-4 shrink-0" />
                  <span>جهات اتصالك وجهات أخرى</span>
                </div>
                <p className="text-[#4A6066] leading-relaxed">
                  عرض وبحث مباشر في جهات اتصالك المحفوظة وجهات الاتصال الأخرى مع الأرقام والبريد والشركة.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-[#114B55]">
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>إدارة كاملة وتأكيد قبل التعديل</span>
                </div>
                <p className="text-[#4A6066] leading-relaxed">
                  أضف مورداً جديداً أو عدّل بياناته واحذفها بأمان مع نافذة تأكيد واضحة قبل أي تغيير.
                </p>
              </div>
            </div>

            {firebaseUser && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                تم رصد جلسة سابقة لحساب{' '}
                <span className="font-semibold" dir="ltr">
                  {firebaseUser.email || firebaseUser.displayName}
                </span>
                ، ولحماية خصوصيتك لا تُحفظ رموز الوصول بعد إعادة تحميل الصفحة. اضغط الزر لتجديد الاتصال بـ Google Contacts.
              </div>
            )}

            {authError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2 leading-relaxed">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{authError}</span>
              </div>
            )}

            {dataError && !authError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2 leading-relaxed">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{dataError}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#FAF8F3] border border-[#E6DFD1] rounded-2xl p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#114B55]">
                تسجيل الدخول المعتمد
              </div>
              <div className="text-sm font-bold text-[#102A30]">
                افتح جهات اتصالك الحقيقية الآن
              </div>
              <p className="text-xs text-[#4A6066] leading-relaxed">
                تبقى رموز OAuth في ذاكرة المتصفح المؤقتة فقط ولا يتم تخزينها في المتصفح أبداً.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              aria-label="Sign in with Google"
              className="w-full h-11 px-4 rounded-lg bg-white border border-[#747775] hover:bg-[#F8FAFD] hover:shadow-xs active:bg-[#F1F3F4] text-[#1F1F1F] text-sm font-medium inline-flex items-center justify-center gap-3 transition-all disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#1F1F1F]" />
              ) : (
                <GoogleGLogo />
              )}
              <span>
                {authLoading
                  ? 'جاري الاتصال بـ Google...'
                  : firebaseUser
                    ? 'إعادة الاتصال بـ Google (Sign in with Google)'
                    : 'Sign in with Google · المتابعة عبر Google'}
              </span>
            </button>

            <ul className="space-y-1.5 text-[11px] text-[#4A6066] pt-2 border-t border-[#E6DFD1]">
              <li>• قراءة ملفك الشخصي (الاسم، البريد، الهاتف، المنظمة، العنوان)</li>
              <li>• عرض وإدارة جهات الاتصال وجهات الاتصال الأخرى</li>
              <li>• البحث في دليل المؤسسة لحسابات Google Workspace</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // 3. Connected Workspace View
  return (
    <div className="space-y-6">
      {/* Connected Google Profile Summary Card */}
      <div className="bg-white border border-[#E6DFD1] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            {myProfile?.photoUrl || firebaseUser?.photoURL ? (
              <img
                src={myProfile?.photoUrl || firebaseUser?.photoURL || ''}
                alt={myProfile?.displayName || firebaseUser?.displayName || 'صورة الحساب'}
                className="w-14 h-14 rounded-xl object-cover border border-[#E6DFD1] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-[#114B55] text-white font-bold text-lg flex items-center justify-center shrink-0">
                {getInitials(myProfile?.displayName || firebaseUser?.displayName || 'G')}
              </div>
            )}

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[#102A30]">
                  {myProfile?.displayName || firebaseUser?.displayName || 'حساب Google متصل'}
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  متصل بـ Google Contacts
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4A6066]">
                {(myProfile?.emails[0]?.value || firebaseUser?.email) && (
                  <span className="inline-flex items-center gap-1" dir="ltr">
                    <Mail className="w-3.5 h-3.5 text-[#114B55]" />
                    {myProfile?.emails[0]?.value || firebaseUser?.email}
                  </span>
                )}
                {myProfile?.phones[0]?.value && (
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-[#114B55]" />
                    {myProfile.phones[0].value}
                  </span>
                )}
                {myProfile?.organization?.name && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-[#8F6B30]" />
                    {myProfile.organization.name}
                    {myProfile.organization.title ? ` · ${myProfile.organization.title}` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة جهة اتصال</span>
            </button>

            <button
              type="button"
              onClick={() => accessToken && void loadWorkspaceContacts(accessToken)}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#114B55] bg-[#FAF8F3] border border-[#E6DFD1] hover:border-[#C7A163] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>

            <button
              type="button"
              onClick={() => void handleGoogleSignOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>فصل Google</span>
            </button>
          </div>
        </div>

        {/* Extended User Scope Fields (emails, addresses, birthday, gender from user.*.read scopes) */}
        {myProfile &&
          (myProfile.addresses.length > 0 ||
            myProfile.birthday ||
            myProfile.gender ||
            myProfile.emails.length > 1) && (
            <div className="pt-3 border-t border-[#F0EAE0] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4A6066]">
              {myProfile.emails.length > 1 && (
                <span>
                  عناوين البريد الإضافية:{' '}
                  <span className="font-mono text-[#102A30]" dir="ltr">
                    {myProfile.emails
                      .slice(1)
                      .map((e) => e.value)
                      .join(', ')}
                  </span>
                </span>
              )}
              {myProfile.addresses[0]?.formattedValue && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#8F6B30]" />
                  {myProfile.addresses[0].formattedValue}
                </span>
              )}
              {myProfile.birthday && (
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#8F6B30]" />
                  الميلاد: {myProfile.birthday}
                </span>
              )}
              {myProfile.gender && (
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-[#8F6B30]" />
                  {myProfile.gender}
                </span>
              )}
            </div>
          )}
      </div>

      {/* Feedback / Error Banners */}
      {statusFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{statusFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            aria-label="إغلاق التنبيه"
            className="text-emerald-800 hover:text-emerald-950"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {dataError && (
        <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl px-4 py-3 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{dataError}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => accessToken && void loadWorkspaceContacts(accessToken)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-red-200 text-red-800 hover:bg-red-100 rounded-lg whitespace-nowrap"
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="px-3 py-1.5 text-xs font-semibold bg-red-700 text-white hover:bg-red-800 rounded-lg whitespace-nowrap"
            >
              إعادة الربط
            </button>
          </div>
        </div>
      )}

      {/* Contacts Sub-tabs & Search Toolbar */}
      <div className="bg-white border border-[#E6DFD1] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5EFE3] rounded-xl self-start">
            <button
              type="button"
              onClick={() => setSubTab('connections')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                subTab === 'connections'
                  ? 'bg-white text-[#114B55] shadow-xs'
                  : 'text-[#4A6066] hover:text-[#114B55]'
              }`}
            >
              جهات اتصالي ({connections.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('other')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                subTab === 'other'
                  ? 'bg-white text-[#114B55] shadow-xs'
                  : 'text-[#4A6066] hover:text-[#114B55]'
              }`}
            >
              جهات أخرى ({otherContacts.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('directory')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                subTab === 'directory'
                  ? 'bg-white text-[#114B55] shadow-xs'
                  : 'text-[#4A6066] hover:text-[#114B55]'
              }`}
            >
              دليل المؤسسة ({directoryPeople.length})
            </button>
          </div>

          {subTab === 'directory' ? (
            <form onSubmit={handleSearchDirectory} className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <Search className="w-4 h-4 text-[#4A6066] absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={directoryQuery}
                  onChange={(e) => setDirectoryQuery(e.target.value)}
                  placeholder="ابحث بالاسم أو البريد في دليل المؤسسة..."
                  className="w-full pr-9 pl-3 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                />
              </div>
              <button
                type="submit"
                disabled={loadingDirectory}
                className="px-4 py-2 text-xs sm:text-sm font-semibold bg-[#114B55] hover:bg-[#0D3B43] text-white rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {loadingDirectory ? 'جاري البحث...' : 'بحث الدليل'}
              </button>
            </form>
          ) : (
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#4A6066] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث بالاسم، الهاتف، البريد، أو الشركة..."
                className="w-full pr-9 pl-3 py-2 text-xs sm:text-sm bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
              />
            </div>
          )}
        </div>

        {subTab === 'directory' && directoryUnavailableNotice && (
          <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] text-xs text-[#4A6066] leading-relaxed">
            {directoryUnavailableNotice}
          </div>
        )}

        {/* Loading Skeleton */}
        {loadingData || loadingDirectory ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={`contact-skeleton-${idx}`}
                className="p-4 rounded-xl border border-[#E6DFD1] bg-[#FAF8F3] animate-pulse space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#E6DFD1]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 bg-[#E6DFD1] rounded w-2/3" />
                    <div className="h-3 bg-[#E6DFD1] rounded w-1/2" />
                  </div>
                </div>
                <div className="h-3 bg-[#E6DFD1] rounded w-full" />
                <div className="h-3 bg-[#E6DFD1] rounded w-4/5" />
              </div>
            ))}
          </div>
        ) : activeList.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3 bg-[#FAF8F3] rounded-xl border border-[#E6DFD1]">
            <Users className="w-8 h-8 text-[#8F6B30] mx-auto" />
            <h4 className="text-base font-bold text-[#102A30]">
              {searchTerm.trim()
                ? 'لا توجد جهات اتصال مطابقة لعبارة البحث'
                : subTab === 'connections'
                  ? 'لا توجد جهات اتصال محفوظة في حسابك بعد'
                  : subTab === 'other'
                    ? 'لا توجد جهات اتصال أخرى متاحة حالياً'
                    : 'لم يتم العثور على أعضاء في دليل المؤسسة'}
            </h4>
            <p className="text-xs sm:text-sm text-[#4A6066] max-w-md mx-auto">
              {subTab === 'connections' && !searchTerm.trim()
                ? 'يمكنك إضافة موردين أو مسافرين جدد مباشرة إلى Google Contacts من الزر أدناه.'
                : 'جرّب تغيير كلمات البحث أو التبديل بين تبويبات جهات الاتصال.'}
            </p>
            {subTab === 'connections' && (
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة أول جهة اتصال</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeList.map((person) => (
              <article
                key={person.resourceName}
                className="p-4 rounded-xl border border-[#E6DFD1] bg-[#FAF8F3] flex flex-col justify-between gap-4 hover:border-[#C7A163] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {person.photoUrl ? (
                        <img
                          src={person.photoUrl}
                          alt={person.displayName}
                          className="w-11 h-11 rounded-xl object-cover border border-[#E6DFD1] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-[#114B55] text-white font-bold text-sm flex items-center justify-center shrink-0">
                          {getInitials(person.displayName)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#102A30] truncate">
                          {person.displayName}
                        </h4>
                        {person.organization?.name && (
                          <div className="text-xs text-[#8F6B30] font-medium truncate">
                            {person.organization.name}
                            {person.organization.title
                              ? ` · ${person.organization.title}`
                              : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    {subTab === 'connections' && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(person)}
                          aria-label={`تعديل ${person.displayName}`}
                          title="تعديل جهة الاتصال"
                          className="p-1.5 text-[#4A6066] hover:text-[#114B55] hover:bg-white rounded-lg transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteConfirm(person)}
                          aria-label={`حذف ${person.displayName}`}
                          title="حذف جهة الاتصال"
                          className="p-1.5 text-[#4A6066] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-[#4A6066]">
                    {person.phones[0]?.value && (
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-[#114B55] shrink-0" />
                        <span dir="ltr" className="truncate text-[#102A30] font-medium">
                          {person.phones[0].value}
                        </span>
                      </div>
                    )}
                    {person.emails[0]?.value && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-[#114B55] shrink-0" />
                        <span dir="ltr" className="truncate">
                          {person.emails[0].value}
                        </span>
                      </div>
                    )}
                    {person.addresses[0]?.formattedValue && (
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#8F6B30] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">
                          {person.addresses[0].formattedValue}
                        </span>
                      </div>
                    )}
                    {person.biography && (
                      <p className="text-[11px] text-[#4A6066] line-clamp-2 pt-1 border-t border-[#E6DFD1]">
                        {person.biography}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E6DFD1] flex flex-wrap items-center gap-2">
                  {onCreateRequestFromContact && (
                    <button
                      type="button"
                      onClick={() => handleUseInMasarRequest(person)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>طلب شراء مع المورد</span>
                    </button>
                  )}

                  {subTab !== 'connections' && (
                    <button
                      type="button"
                      onClick={() => openCreateModal(person)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#114B55] bg-white border border-[#D8CFC0] hover:border-[#114B55] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>حفظ في جهاتي</span>
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Contact Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#051326]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingContact ? 'تعديل جهة اتصال' : 'إضافة جهة اتصال جديدة'}
        >
          <div className="bg-white border border-[#E6DFD1] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E6DFD1]">
              <div>
                <h3 className="text-lg font-bold text-[#102A30]">
                  {editingContact ? 'تعديل جهة اتصال في Google' : 'إضافة جهة اتصال جديدة'}
                </h3>
                <p className="text-xs text-[#4A6066] mt-0.5">
                  {editingContact
                    ? 'سيُطلب منك تأكيد التعديلات قبل حفظها في حساب Google Contacts.'
                    : 'تُحفظ جهة الاتصال مباشرة في قائمة جهات اتصالك على Google.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingContact(null);
                }}
                aria-label="إغلاق النافذة"
                className="p-1.5 rounded-lg text-[#4A6066] hover:bg-[#FAF8F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-semibold text-[#102A30]">
                  <span>الاسم الأول</span>
                  <input
                    type="text"
                    value={formValues.givenName}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, givenName: e.target.value }))
                    }
                    placeholder="مثال: لي تشينغ"
                    className="w-full px-3 py-2 text-sm font-normal bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-[#102A30]">
                  <span>اسم العائلة</span>
                  <input
                    type="text"
                    value={formValues.familyName}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, familyName: e.target.value }))
                    }
                    placeholder="اختياري"
                    className="w-full px-3 py-2 text-sm font-normal bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-semibold text-[#102A30]">
                  <span>رقم الهاتف</span>
                  <input
                    type="tel"
                    dir="ltr"
                    value={formValues.phone}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="+86 138 0013 8000"
                    className="w-full px-3 py-2 text-sm font-normal font-mono bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-[#102A30]">
                  <span>البريد الإلكتروني</span>
                  <input
                    type="email"
                    dir="ltr"
                    value={formValues.email}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="supplier@example.com"
                    className="w-full px-3 py-2 text-sm font-normal bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-semibold text-[#102A30]">
                  <span>الشركة / المصنع</span>
                  <input
                    type="text"
                    value={formValues.organizationName}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        organizationName: e.target.value,
                      }))
                    }
                    placeholder="مثال: Shenzhen Electronics Co."
                    className="w-full px-3 py-2 text-sm font-normal bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-[#102A30]">
                  <span>المسمى الوظيفي</span>
                  <input
                    type="text"
                    value={formValues.jobTitle}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, jobTitle: e.target.value }))
                    }
                    placeholder="مثال: مدير مبيعات التصدير"
                    className="w-full px-3 py-2 text-sm font-normal bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-semibold text-[#102A30]">
                <span>العنوان أو السوق</span>
                <input
                  type="text"
                  value={formValues.address}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, address: e.target.value }))
                  }
                  placeholder="مثال: مبنى SEG، هواكيانغبي، شينزين"
                  className="w-full px-3 py-2 text-sm font-normal bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-[#102A30]">
                <span>ملاحظات تجارية</span>
                <textarea
                  rows={2}
                  value={formValues.notes}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="نوع البضاعة، شروط الدفع، أو رقم البوابة في السوق..."
                  className="w-full px-3 py-2 text-sm font-normal bg-[#FAF8F3] border border-[#D8CFC0] rounded-lg focus:outline-none focus:border-[#114B55]"
                />
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E6DFD1]">
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setEditingContact(null);
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#4A6066] hover:text-[#102A30] rounded-lg"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingContact}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg transition-colors disabled:opacity-60"
                >
                  {savingContact && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {editingContact ? 'مراجعة وتأكيد التعديل' : 'حفظ في Google Contacts'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal before Updating an Existing Google Contact */}
      {pendingUpdateConfirm && (
        <div
          className="fixed inset-0 z-60 bg-[#051326]/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد تعديل جهة الاتصال في Google"
        >
          <div className="bg-white border border-[#E6DFD1] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-700" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-[#102A30]">
                  تأكيد تعديل جهة الاتصال في Google Contacts
                </h4>
                <p className="text-xs text-[#4A6066] leading-relaxed">
                  سيتم استبدال حقول الاسم والبريد والهاتف والشركة والعنوان والملاحظات لجهة الاتصال{' '}
                  <strong className="text-[#102A30]">
                    {pendingUpdateConfirm.contact.displayName}
                  </strong>{' '}
                  في حسابك على Google.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] text-xs space-y-1 text-[#4A6066]">
              <div>
                <span className="font-semibold text-[#102A30]">الاسم الجديد:</span>{' '}
                {[pendingUpdateConfirm.input.givenName, pendingUpdateConfirm.input.familyName]
                  .filter(Boolean)
                  .join(' ') || '—'}
              </div>
              <div>
                <span className="font-semibold text-[#102A30]">الهاتف:</span>{' '}
                <span dir="ltr">{pendingUpdateConfirm.input.phone || '—'}</span>
              </div>
              <div>
                <span className="font-semibold text-[#102A30]">البريد:</span>{' '}
                <span dir="ltr">{pendingUpdateConfirm.input.email || '—'}</span>
              </div>
              <div>
                <span className="font-semibold text-[#102A30]">الشركة:</span>{' '}
                {pendingUpdateConfirm.input.organizationName || '—'}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingUpdateConfirm(null)}
                disabled={savingContact}
                className="px-4 py-2 text-xs font-semibold text-[#4A6066] hover:text-[#102A30] rounded-lg"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmUpdateContact()}
                disabled={savingContact}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg disabled:opacity-60"
              >
                {savingContact && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>تأكيد حفظ التعديلات</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal before Deleting a Google Contact */}
      {pendingDeleteConfirm && (
        <div
          className="fixed inset-0 z-60 bg-[#051326]/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف جهة الاتصال نهائياً"
        >
          <div className="bg-white border border-red-200 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-700" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-[#102A30]">
                  هل أنت متأكد من حذف جهة الاتصال؟
                </h4>
                <p className="text-xs text-[#4A6066] leading-relaxed">
                  سيتم حذف{' '}
                  <strong className="text-[#102A30]">
                    {pendingDeleteConfirm.displayName}
                  </strong>{' '}
                  نهائياً من قائمة جهات اتصالك في Google Contacts ولا يمكن التراجع عن هذه العملية.
                </p>
              </div>
            </div>

            {(pendingDeleteConfirm.emails[0]?.value || pendingDeleteConfirm.phones[0]?.value) && (
              <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] text-xs text-[#4A6066] space-y-1">
                {pendingDeleteConfirm.phones[0]?.value && (
                  <div dir="ltr">{pendingDeleteConfirm.phones[0].value}</div>
                )}
                {pendingDeleteConfirm.emails[0]?.value && (
                  <div dir="ltr">{pendingDeleteConfirm.emails[0].value}</div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteConfirm(null)}
                disabled={deletingContact}
                className="px-4 py-2 text-xs font-semibold text-[#4A6066] hover:text-[#102A30] rounded-lg"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteContact()}
                disabled={deletingContact}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg disabled:opacity-60"
              >
                {deletingContact && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>تأكيد الحذف النهائي</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

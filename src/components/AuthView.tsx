import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  IdCard,
  Lock,
  Mail,
  MapPin,
  Plane,
  ShieldCheck,
  Store,
  Upload,
  X,
} from 'lucide-react';
import {
  NationalIdAttachment,
  RegisteredAccount,
  UserRole,
} from '../types/marketplace';
import { LOGO_PATH } from '../data/seedData';
import { processNationalIdFile } from '../utils/idCardHelper';
import { AnimatedBlueBackground } from './AnimatedBlueBackground';

interface AuthViewProps {
  accounts: RegisteredAccount[];
  initialMode?: 'login' | 'register';
  onLoginSuccess: (account: RegisteredAccount) => void;
  onRegisterSuccess: (account: RegisteredAccount) => void;
  onContinueAsGuest?: () => void;
}

export function AuthView({
  accounts,
  initialMode = 'login',
  onLoginSuccess,
  onRegisterSuccess,
  onContinueAsGuest,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Registration fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [country, setCountry] = useState('الجزائر');
  const [city, setCity] = useState('');
  const [role, setRole] = useState<UserRole>('merchant');
  const [nationalIdNumber, setNationalIdNumber] = useState('');
  const [nationalIdCard, setNationalIdCard] = useState<NationalIdAttachment | undefined>(
    undefined,
  );
  const [businessOrTravelNote, setBusinessOrTravelNote] = useState('');
  const [regError, setRegError] = useState('');
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const identifier = loginIdentifier.trim().toLowerCase();
    const matched = accounts.find(
      (acc) =>
        (acc.email.toLowerCase() === identifier ||
          acc.phone.replace(/\s+/g, '') === identifier.replace(/\s+/g, '')) &&
        acc.password === loginPassword,
    );

    if (!matched) {
      setLoginError('البريد الإلكتروني أو رقم الهاتف أو كلمة المرور غير صحيحة.');
      return;
    }

    onLoginSuccess(matched);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRegError('');
    setIsProcessingFile(true);
    try {
      const processed = await processNationalIdFile(file);
      setNationalIdCard(processed);
    } catch {
      setRegError('تعذر قراءة ملف بطاقة التعريف الوطنية، يرجى اختيار صورة واضحة.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!fullName.trim() || !email.trim() || !phone.trim() || !city.trim()) {
      setRegError('يرجى استكمال جميع البيانات الشخصية المطلوبة.');
      return;
    }
    if (password.length < 6) {
      setRegError('يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.');
      return;
    }
    if (!nationalIdNumber.trim() || nationalIdNumber.trim().length < 6) {
      setRegError('يرجى إدخال رقم بطاقة التعريف الوطنية الصحيح.');
      return;
    }
    if (!nationalIdCard) {
      setRegError('إرفاق صورة أو ملف بطاقة التعريف الوطنية إلزامي لتوثيق الحساب.');
      return;
    }
    const emailExists = accounts.some(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (emailExists) {
      setRegError('هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.');
      return;
    }

    const newAccount: RegisteredAccount = {
      id: `acc-${Date.now()}`,
      name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city: city.trim(),
      country: country.trim() || 'الجزائر',
      activeRole: role,
      nationalIdNumber: nationalIdNumber.trim(),
      nationalIdVerified: true,
      nationalIdCard,
      businessOrTravelNote: businessOrTravelNote.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
      password,
    };

    onRegisterSuccess(newAccount);
  };

  return (
    <div className="relative min-h-screen text-[#102A30] flex flex-col">
      <AnimatedBlueBackground />
      <div className="relative z-10 flex-1 flex flex-col">
      {/* Minimal 3-Zone Opening Top Bar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-white/25 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <img
            src={LOGO_PATH}
            alt="مسار"
            className="h-11 w-11 object-contain rounded-lg shrink-0"
          />

          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-[#4A6066]">
            <span>توثيق الهوية الوطنية</span>
            <span aria-hidden="true">·</span>
            <span>مسارات الصين وتركيا وأوروبا</span>
            <span aria-hidden="true">·</span>
            <span>عقود شراء موثوقة</span>
          </div>

          {onContinueAsGuest ? (
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#114B55] bg-[#F5EFE3] hover:bg-[#EDE3D0] border border-[#E6DFD1] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              تصفح السوق كزائر
            </button>
          ) : (
            <div className="w-24 shrink-0" />
          )}
        </div>
      </header>

      {/* Main Split Flagship Welcome + Auth Portal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Primary Brand Showcase Panel (First visual anchor in RTL) */}
          <section
            aria-label="واجهة الترحيب بمنصة مسار"
            className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E6DFD1] bg-white shadow-sm flex flex-col justify-between"
          >
            {/* Upper Ivory Showcase with Centered Masar Logo */}
            <div className="bg-[#FAF8F3] px-6 py-8 sm:py-10 flex flex-col items-center justify-center text-center border-b border-[#E6DFD1]">
              <img
                src={LOGO_PATH}
                alt="شعار منصة مسار — وصل التجار بالمسافرين"
                className="w-56 sm:w-64 h-auto object-contain"
              />
              <p className="mt-4 text-sm font-semibold text-[#114B55]">
                الوساطة التجارية الموثوقة عبر المسافرين الدوليين
              </p>
            </div>

            {/* Lower Petrol-Teal Architectural Value Block */}
            <div className="bg-[#114B55] text-white p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#E5C891]">
                  بوابة التُجّار والمسافرين الموثقين
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-balance">
                  بضائعك من الصين والعالم بأيدي مسافرين موثقين
                </h2>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  نصل التجار الباحثين عن منتجات أو عينات تجارية بمسافرين متجهين فعلياً إلى غوانجو وإيوو وشينزين وإسطنبول ودبي.
                </p>
              </div>

              <div className="space-y-3.5 pt-4 border-t border-white/15">
                <div className="flex items-start gap-3">
                  <IdCard className="w-4 h-4 text-[#E5C891] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-white">توثيق إلزامي بالهوية الوطنية</div>
                    <div className="text-[11px] text-white/75 mt-0.5">
                      كل حساب في المنصة مرتبط برقم وصورة بطاقة التعريف الوطنية لضمان الجدية.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-[#E5C891] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-white">فحص ميداني وتوثيق بالصور والفيديو</div>
                    <div className="text-[11px] text-white/75 mt-0.5">
                      مطابقة البضاعة والفاتورة في بلد المنشأ قبل الشحن وإتمام التسليم.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#E5C891] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-white">اتفاق مباشر وعمولة واضحة</div>
                    <div className="text-[11px] text-white/75 mt-0.5">
                      مفاوضة مباشرة وتتبع خطوة بخطوة حتى تحرير عمولة المسافر.
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#E5C891] font-medium">
                <span>الصين · غوانجو وإيوو</span>
                <span aria-hidden="true">·</span>
                <span>تركيا · إسطنبول</span>
                <span aria-hidden="true">·</span>
                <span>الإمارات · دبي</span>
              </div>
            </div>
          </section>

          {/* Authentication & ID Verification Card */}
          <section
            aria-label="بوابة تسجيل الدخول والتسجيل"
            className="lg:col-span-7 bg-white border border-[#E6DFD1] rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm flex flex-col justify-between"
          >
            <div className="space-y-6">
              {/* Header */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#8F6B30]">
                  الدخول الآمن إلى الحساب
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102A30] text-balance">
                  {mode === 'login'
                    ? 'مرحباً بعودتك إلى مسار'
                    : 'إنشاء حساب موثق بالهوية الوطنية'}
                </h1>
                <p className="text-sm text-[#4A6066] leading-relaxed">
                  {mode === 'login'
                    ? 'سجّل دخولك لمتابعة طلبات الشراء من الصين والخارج أو إدارة رحلات السفر والصفقات الجارية.'
                    : 'أكمل بياناتك الشخصية، حدد صفتك كتاجر أو مسافر، وأرفق صورة بطاقة التعريف الوطنية لتفعيل حسابك.'}
                </p>
              </div>

              {/* Instant 1-Click Start Bar */}
              <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E6DFD1] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#102A30]">
                    ابدأ فوراً بنقرة واحدة (بدون تعبئة نموذج)
                  </span>
                  {onContinueAsGuest && (
                    <button
                      type="button"
                      onClick={onContinueAsGuest}
                      className="text-xs font-semibold text-[#114B55] hover:underline whitespace-nowrap"
                    >
                      تصفح السوق كزائر ➔
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {accounts.slice(0, 2).map((acc) => (
                    <button
                      key={`top-quick-${acc.id}`}
                      type="button"
                      onClick={() => onLoginSuccess(acc)}
                      className="text-right p-3 rounded-lg border border-[#D8CFC0] bg-white hover:border-[#114B55] transition-colors flex items-center justify-between gap-2 group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {acc.activeRole === 'merchant' ? (
                          <Store className="w-4 h-4 text-[#114B55] shrink-0" />
                        ) : (
                          <Plane className="w-4 h-4 text-[#8F6B30] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#102A30] truncate">
                            {acc.activeRole === 'merchant'
                              ? `دخول تاجر: ${acc.name}`
                              : `دخول مسافر: ${acc.name}`}
                          </div>
                          <div className="text-[11px] text-[#4A6066]">{acc.city} · حساب موثق</div>
                        </div>
                      </div>
                      <ArrowLeft className="w-3.5 h-3.5 text-[#4A6066] group-hover:text-[#114B55] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Segmented Mode Switch */}
              <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#F5EFE3] border border-[#E6DFD1] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setRegError('');
                  }}
                  className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  تسجيل الدخول
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setLoginError('');
                  }}
                  className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white text-[#114B55] shadow-xs'
                      : 'text-[#4A6066] hover:text-[#114B55]'
                  }`}
                >
                  إنشاء حساب جديد + الهوية
                </button>
              </div>

              {mode === 'login' ? (
                <div className="space-y-6">
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A30] mb-1.5">
                        البريد الإلكتروني أو رقم الهاتف
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#4A6066] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          required
                          value={loginIdentifier}
                          onChange={(e) => setLoginIdentifier(e.target.value)}
                          placeholder="name@example.com أو 055..."
                          className="w-full pr-10 pl-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] placeholder:text-[#4A6066]/60 focus:outline-none focus:ring-2 focus:ring-[#114B55] focus:border-transparent"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A30] mb-1.5">
                        كلمة المرور
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#4A6066] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showLoginPassword ? 'text' : 'password'}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pr-10 pl-10 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] placeholder:text-[#4A6066]/60 focus:outline-none focus:ring-2 focus:ring-[#114B55] focus:border-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={showLoginPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A6066] hover:text-[#114B55] p-1"
                        >
                          {showLoginPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {loginError && (
                      <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{loginError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg shadow-xs transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <span>دخول إلى المنصة</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </form>

                  {/* Quick Verified Accounts */}
                  <div className="pt-5 border-t border-[#E6DFD1] space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#102A30]">
                        دخول سريع بحساب تجريبي موثق
                      </span>
                      <span className="text-[#4A6066]">اختر الصفة للمعاينة الفورية</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {accounts.slice(0, 2).map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => onLoginSuccess(acc)}
                          className="text-right p-4 rounded-xl border border-[#E6DFD1] bg-[#FAF8F3] hover:bg-white hover:border-[#C7A163] hover:shadow-xs transition-all group flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#8F6B30] flex items-center gap-1.5">
                              {acc.activeRole === 'merchant' ? (
                                <Store className="w-3.5 h-3.5 text-[#114B55]" />
                              ) : (
                                <Plane className="w-3.5 h-3.5 text-[#8F6B30]" />
                              )}
                              <span>
                                {acc.activeRole === 'merchant' ? 'حساب تاجر موثق' : 'حساب مسافر موثق'}
                              </span>
                            </div>
                            <div className="text-sm font-bold text-[#102A30] mt-1 truncate">
                              {acc.name}
                            </div>
                            <div className="text-[11px] text-[#4A6066] font-mono tabular-nums mt-0.5">
                              هوية: {acc.nationalIdNumber} · {acc.city}
                            </div>
                          </div>
                          <ArrowLeft className="w-4 h-4 text-[#4A6066] group-hover:text-[#114B55] shrink-0 mt-1 transition-colors" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {/* Role Selection */}
                  <div>
                    <label className="block text-xs font-semibold text-[#102A30] mb-2">
                      1. حدد صفتك في المنصة
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setRole('merchant')}
                        className={`text-right p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                          role === 'merchant'
                            ? 'border-[#114B55] bg-[#FAF5EB] ring-1 ring-[#114B55]'
                            : 'border-[#E6DFD1] bg-white hover:bg-[#FAF8F3]'
                        }`}
                      >
                        <Store
                          className={`w-5 h-5 shrink-0 mt-0.5 ${
                            role === 'merchant' ? 'text-[#114B55]' : 'text-[#4A6066]'
                          }`}
                        />
                        <div>
                          <div className="text-sm font-bold text-[#102A30]">أنا تاجر</div>
                          <div className="text-xs text-[#4A6066] mt-0.5">
                            أطلب شراء وجلب بضائع من الصين والخارج
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRole('traveler')}
                        className={`text-right p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                          role === 'traveler'
                            ? 'border-[#114B55] bg-[#FAF5EB] ring-1 ring-[#114B55]'
                            : 'border-[#E6DFD1] bg-white hover:bg-[#FAF8F3]'
                        }`}
                      >
                        <Plane
                          className={`w-5 h-5 shrink-0 mt-0.5 ${
                            role === 'traveler' ? 'text-[#8F6B30]' : 'text-[#4A6066]'
                          }`}
                        />
                        <div>
                          <div className="text-sm font-bold text-[#102A30]">أنا مسافر</div>
                          <div className="text-xs text-[#4A6066] mt-0.5">
                            أسافر دولياً ويمكنني الشراء والتوصيل
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Personal Information */}
                  <div className="space-y-3 pt-1">
                    <div className="text-xs font-semibold text-[#102A30]">
                      2. المعلومات الشخصية ومحل الإقامة
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-[#4A6066] mb-1">
                          الاسم الكامل (كما في بطاقة التعريف)
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="الاسم واللقب الكامل"
                          className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A6066] mb-1">
                          رقم الهاتف
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+213 / +966 ..."
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-[#4A6066] mb-1">
                          البريد الإلكتروني
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A6066] mb-1">
                          كلمة المرور
                        </label>
                        <div className="relative">
                          <input
                            type={showRegPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="6 أحرف على الأقل"
                            className="w-full pr-3.5 pl-10 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((prev) => !prev)}
                            aria-label={showRegPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A6066] hover:text-[#114B55] p-1"
                          >
                            {showRegPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-[#4A6066] mb-1">
                          الدولة
                        </label>
                        <input
                          type="text"
                          required
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          placeholder="الجزائر، السعودية، المغرب..."
                          className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A6066] mb-1">
                          المدينة
                        </label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="الجزائر، الرياض، دبي..."
                          className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A6066] mb-1">
                          رقم بطاقة التعريف الوطنية
                        </label>
                        <input
                          type="text"
                          required
                          value={nationalIdNumber}
                          onChange={(e) => setNationalIdNumber(e.target.value)}
                          placeholder="رقم الهوية"
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#4A6066] mb-1">
                        {role === 'merchant'
                          ? 'اسم المتجر أو النشاط التجاري (اختياري)'
                          : 'الوجهات الدولية المعتادة مثل الصين أو تركيا (اختياري)'}
                      </label>
                      <input
                        type="text"
                        value={businessOrTravelNote}
                        onChange={(e) => setBusinessOrTravelNote(e.target.value)}
                        placeholder={
                          role === 'merchant'
                            ? 'مثال: مؤسسة النور لاستيراد الإلكترونيات'
                            : 'مثال: رحلات شهرية إلى غوانجو وإيوو'
                        }
                        className="w-full px-3.5 py-2.5 text-sm border border-[#D8CFC0] rounded-lg bg-white text-[#102A30] focus:outline-none focus:ring-2 focus:ring-[#114B55]"
                      />
                    </div>
                  </div>

                  {/* National ID Card Attachment */}
                  <div className="space-y-1.5 pt-1">
                    <label className="block text-xs font-semibold text-[#102A30]">
                      3. إرفاق صورة بطاقة التعريف الوطنية (إلزامي لتفعيل الحساب)
                    </label>

                    {!nationalIdCard ? (
                      <label className="flex flex-col items-center justify-center gap-2 p-5 border border-dashed border-[#C7A163] rounded-xl bg-[#FAF8F3] hover:bg-[#FAF5EB] cursor-pointer transition-colors">
                        <Upload className="w-5 h-5 text-[#114B55]" />
                        <span className="text-sm font-semibold text-[#102A30]">
                          {isProcessingFile
                            ? 'جاري تجهيز البطاقة...'
                            : 'اضغط لاختيار صورة بطاقة التعريف الوطنية (JPG, PNG, PDF)'}
                        </span>
                        <span className="text-xs text-[#4A6066]">
                          تُستخدم الوثيقة لتوثيق الحساب وحماية التعاملات بين التاجر والمسافر
                        </span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleFileChange}
                          className="sr-only"
                        />
                      </label>
                    ) : (
                      <div className="p-3.5 border border-[#C7A163] rounded-xl bg-[#FAF5EB] flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {nationalIdCard.previewDataUrl ? (
                            <img
                              src={nationalIdCard.previewDataUrl}
                              alt="معاينة بطاقة التعريف الوطنية"
                              className="w-16 h-11 object-cover rounded border border-[#E6DFD1] shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-11 rounded border border-[#E6DFD1] bg-white flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 text-[#114B55]" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#102A30] truncate">
                              {nationalIdCard.fileName}
                            </div>
                            <div className="text-xs text-[#114B55] font-medium flex items-center gap-1 mt-0.5">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span className="font-mono tabular-nums">
                                مرفقة ({nationalIdCard.fileSizeKb} KB)
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNationalIdCard(undefined)}
                          aria-label="إزالة المرفق"
                          className="p-1.5 text-[#4A6066] hover:text-[#102A30] hover:bg-[#EDE3D0] rounded-md transition-colors shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {regError && (
                    <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{regError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#114B55] hover:bg-[#0D3B43] rounded-lg shadow-xs transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <span>تسجيل الحساب وتوثيق الهوية</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>

            <div className="mt-8 pt-4 border-t border-[#E6DFD1] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A6066]">
              <span>منصة مسار · وصل التُجّار بالمسافرين دولياً</span>
              <span>جميع الحسابات تخضع لتوثيق بطاقة التعريف الوطنية</span>
            </div>
          </section>
        </div>
      </main>
      </div>
    </div>
  );
}

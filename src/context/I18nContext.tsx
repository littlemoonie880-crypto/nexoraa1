import React, { createContext, useContext, useEffect, useState } from 'react';
import type { SupportedLang } from '../types/models.ts';

interface Dictionary {
  nav: {
    home: string;
    forStudents: string;
    forCompanies: string;
    about: string;
    contact: string;
    login: string;
    register: string;
    dashboard: string;
    profile: string;
    logout: string;
  };
  hero: {
    headline: string;
    subtext: string;
    exploreOpportunities: string;
    findStudentTalent: string;
  };
  market: {
    studentTitle: string;
    studentSubtitle: string;
    companyTitle: string;
    companySubtitle: string;
    viewMoreDetails: string;
    viewProfile: string;
    allIndustries: string;
    allCategories: string;
    searchOpportunities: string;
    searchCompanies: string;
    searchStudents: string;
    location: string;
    opportunityType: string;
    academicField: string;
    maxPrice: string;
    sortBy: string;
    resetFilters: string;
  };
  common: {
    loading: string;
    save: string;
    cancel: string;
    submit: string;
    delete: string;
    edit: string;
    verified: string;
    back: string;
  };
}

const TRANSLATIONS: Record<SupportedLang, Dictionary> = {
  en: {
    nav: {
      home: 'Home',
      forStudents: 'For Students',
      forCompanies: 'For Companies',
      about: 'About Us',
      contact: 'Contact',
      login: 'Login',
      register: 'Create Account',
      dashboard: 'Dashboard',
      profile: 'Profile',
      logout: 'Sign Out',
    },
    hero: {
      headline: 'Where Student Potential Meets Real Opportunities.',
      subtext:
        'Discover internships, develop your skills, connect with companies, and transform your academic potential into professional opportunities.',
      exploreOpportunities: 'Explore Opportunities',
      findStudentTalent: 'Find Student Talent',
    },
    market: {
      studentTitle: 'Student Opportunity Marketplace',
      studentSubtitle:
        'Browse verified internships, structured training programs, and real industry projects tailored for ambitious university talent.',
      companyTitle: 'Student Talent Marketplace',
      companySubtitle:
        'Discover skilled university students, verified academic profiles, and specialized technical services ready to join your team.',
      viewMoreDetails: 'View More Details',
      viewProfile: 'View Profile',
      allIndustries: 'All Industries',
      allCategories: 'All Skill Categories',
      searchOpportunities: 'Search opportunities...',
      searchCompanies: 'Filter by company...',
      searchStudents: 'Search students or skills...',
      location: 'Location',
      opportunityType: 'Opportunity Type',
      academicField: 'Academic Field',
      maxPrice: 'Compensation / Budget',
      sortBy: 'Sort By',
      resetFilters: 'Reset Filters',
    },
    common: {
      loading: 'Loading...',
      save: 'Save Changes',
      cancel: 'Cancel',
      submit: 'Submit',
      delete: 'Delete',
      edit: 'Edit',
      verified: 'Verified Company',
      back: 'Back',
    },
  },
  fr: {
    nav: {
      home: 'Accueil',
      forStudents: 'Pour Étudiants',
      forCompanies: 'Pour Entreprises',
      about: 'À Propos',
      contact: 'Contact',
      login: 'Connexion',
      register: 'Créer un compte',
      dashboard: 'Tableau de bord',
      profile: 'Profil',
      logout: 'Déconnexion',
    },
    hero: {
      headline: 'Where Student Potential Meets Real Opportunities.',
      subtext:
        'Découvrez des stages, développez vos compétences, connectez-vous aux entreprises et transformez votre potentiel académique en opportunités professionnelles.',
      exploreOpportunities: 'Explorer les Opportunités',
      findStudentTalent: 'Trouver des Talents',
    },
    market: {
      studentTitle: 'Marché des Opportunités Étudiantes',
      studentSubtitle:
        'Parcourez des stages vérifiés, programmes de formation et projets industriels conçus pour les talents universitaires.',
      companyTitle: 'Marché des Talents Étudiants',
      companySubtitle:
        'Découvrez des étudiants qualifiés, profils académiques vérifiés et services spécialisés prêts pour vos équipes.',
      viewMoreDetails: 'Voir les Détails',
      viewProfile: 'Voir le Profil',
      allIndustries: 'Tous les Secteurs',
      allCategories: 'Toutes les Catégories',
      searchOpportunities: 'Rechercher une opportunité...',
      searchCompanies: 'Filtrer par entreprise...',
      searchStudents: 'Rechercher étudiants ou compétences...',
      location: 'Lieu',
      opportunityType: "Type d'opportunité",
      academicField: 'Filière académique',
      maxPrice: 'Rémunération / Budget',
      sortBy: 'Trier par',
      resetFilters: 'Réinitialiser',
    },
    common: {
      loading: 'Chargement...',
      save: 'Enregistrer',
      cancel: 'Annuler',
      submit: 'Envoyer',
      delete: 'Supprimer',
      edit: 'Modifier',
      verified: 'Entreprise Vérifiée',
      back: 'Retour',
    },
  },
  ar: {
    nav: {
      home: 'الرئيسية',
      forStudents: 'للطلاب',
      forCompanies: 'للشركات',
      about: 'من نحن',
      contact: 'تواصل معنا',
      login: 'تسجيل الدخول',
      register: 'إنشاء حساب',
      dashboard: 'لوحة التحكم',
      profile: 'الملف الشخصي',
      logout: 'تسجيل الخروج',
    },
    hero: {
      headline: 'Where Student Potential Meets Real Opportunities.',
      subtext:
        'اكتشف التدريبات، طوّر مهاراتك، تواصل مع الشركات، وحوّل طموحك الأكاديمي إلى فرص مهنية حقيقية.',
      exploreOpportunities: 'استكشف الفرص',
      findStudentTalent: 'ابحث عن المواهب',
    },
    market: {
      studentTitle: 'سوق الفرص للطلاب',
      studentSubtitle:
        'تصفح فرص التدريب الموثقة وبرامج التطوير والمشاريع المهنية المصممة للطلاب الطموحين.',
      companyTitle: 'سوق المواهب الطلابية',
      companySubtitle:
        'اكتشف طلاب الجامعات الموهوبين والملفات الأكاديمية والخدمات التقنية المتخصصة لفرق عملك.',
      viewMoreDetails: 'عرض التفاصيل',
      viewProfile: 'عرض الملف الشخصي',
      allIndustries: 'جميع القطاعات',
      allCategories: 'جميع الفئات',
      searchOpportunities: 'ابحث عن الفرص...',
      searchCompanies: 'تصفية حسب الشركة...',
      searchStudents: 'ابحث عن الطلاب أو المهارات...',
      location: 'الموقع',
      opportunityType: 'نوع الفرصة',
      academicField: 'التخصص الأكاديمي',
      maxPrice: 'المكافأة / الميزانية',
      sortBy: 'ترتيب حسب',
      resetFilters: 'إعادة ضبط',
    },
    common: {
      loading: 'جاري التحميل...',
      save: 'حفظ التغييرات',
      cancel: 'إلغاء',
      submit: 'إرسال',
      delete: 'حذف',
      edit: 'تعديل',
      verified: 'شركة موثقة',
      back: 'رجوع',
    },
  },
};

interface I18nContextValue {
  lang: SupportedLang;
  setLang: (lang: SupportedLang) => void;
  dir: 'ltr' | 'rtl';
  t: Dictionary;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SupportedLang>(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('nexora_lang') : null;
    if (stored === 'fr' || stored === 'ar' || stored === 'en') return stored;
    return 'en';
  });

  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('nexora_lang', lang);
    }
  }, [lang, dir]);

  const setLang = (next: SupportedLang) => setLangState(next);

  return (
    <I18nContext.Provider value={{ lang, setLang, dir, t: TRANSLATIONS[lang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

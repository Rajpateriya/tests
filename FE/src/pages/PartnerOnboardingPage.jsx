import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../services/api';
import { useSEO } from '../hooks/useSEO';
import { ROUTES } from '../routes';
import { Confetti } from '../components/Confetti';
import {
  CategoryIcon,
  CopyIcon,
  GlobeIcon,
  HashIcon,
  WhatsAppIcon,
  getAccentStyle,
} from '../utils/onboardingTheme';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BuildingIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  CreditCardIcon,
  EditIcon,
  LockIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldIcon,
  SparklesIcon,
  UserIcon,
} from '../components/Icons';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function getFieldIcon(field) {
  if (field.name === 'name') return UserIcon;
  if (field.name === 'email' || field.type === 'email') return MailIcon;
  if (field.name === 'whatsapp_business_number') return WhatsAppIcon;
  if (field.name === 'phone' || field.type === 'tel') return PhoneIcon;
  if (field.name === 'business_name') return BuildingIcon;
  if (field.name === 'city') return MapPinIcon;
  if (field.name === 'website' || field.type === 'url') return GlobeIcon;
  if (field.name === 'instagram_handle') return HashIcon;
  if (field.type === 'number') return HashIcon;
  return SparklesIcon;
}

function validateDynamicForm(fields, values) {
  const errors = {};
  for (const field of fields) {
    const raw = values[field.name] ?? '';
    const text = String(raw).trim();

    if (!text) {
      if (field.required) errors[field.name] = `${field.label} is required.`;
      continue;
    }

    if (field.min_length && text.length < field.min_length) {
      errors[field.name] = `${field.label} must be at least ${field.min_length} characters.`;
      continue;
    }
    if (field.max_length && text.length > field.max_length) {
      errors[field.name] = `${field.label} must be at most ${field.max_length} characters.`;
      continue;
    }

    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      errors[field.name] = 'Please enter a valid email address.';
    } else if (field.type === 'tel') {
      const digits = text.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        errors[field.name] = `${field.label} must contain 10–15 digits.`;
      }
    } else if (field.type === 'url') {
      const candidate = /^https?:\/\//i.test(text) ? text : `https://${text}`;
      try {
        const parsed = new URL(candidate);
        if (!parsed.hostname.includes('.')) throw new Error('Invalid host');
      } catch {
        errors[field.name] = `Enter a valid URL (e.g. ${field.placeholder || 'https://example.com'}).`;
      }
    } else if (field.type === 'number') {
      const num = Number(text);
      if (!Number.isInteger(num)) {
        errors[field.name] = `${field.label} must be a whole number.`;
      } else if (field.min_value !== null && field.min_value !== undefined && num < field.min_value) {
        errors[field.name] = `${field.label} must be at least ${field.min_value}.`;
      } else if (field.max_value !== null && field.max_value !== undefined && num > field.max_value) {
        errors[field.name] = `${field.label} must be at most ${field.max_value}.`;
      }
    } else if (field.type === 'select' && field.options?.length && !field.options.includes(text)) {
      errors[field.name] = `Please select a valid option for ${field.label}.`;
    }
  }
  return errors;
}

const StepItem = ({ number, title, subtitle, state, accentStyle }) => {
  const isDone = state === 'done';
  const isActive = state === 'active';
  return (
    <div className="flex items-start gap-3.5">
      <div
        className={`w-9 h-9 rounded-2xl shrink-0 flex items-center justify-center text-xs font-extrabold border transition-all duration-300 ${
          isDone
            ? 'bg-emerald-500 text-white border-emerald-400 shadow-[0_6px_20px_-4px_rgba(16,185,129,0.55)]'
            : isActive
              ? `bg-gradient-to-br text-white scale-105 ${accentStyle.stepActive}`
              : 'bg-white/50 dark:bg-white/[0.06] text-charcoal-500 dark:text-charcoal-400 border-white/70 dark:border-white/10'
        }`}
      >
        {isDone ? <CheckIcon size={16} /> : number}
      </div>
      <div className="pt-0.5 min-w-0">
        <div
          className={`text-sm font-bold leading-tight ${
            isDone || isActive
              ? 'text-charcoal-900 dark:text-white'
              : 'text-charcoal-500 dark:text-charcoal-400'
          }`}
        >
          {title}
        </div>
        <div className="text-xs text-charcoal-500 dark:text-charcoal-400 mt-0.5 leading-relaxed">
          {subtitle}
        </div>
      </div>
    </div>
  );
};

const DynamicGlassField = ({
  field,
  value,
  onChange,
  error,
  accentStyle,
  sameAsActive = false,
  onToggleSameAs = null,
}) => {
  const Icon = getFieldIcon(field);
  const colSpanClass = field.full_width || field.type === 'textarea' ? 'sm:col-span-2' : '';

  const shellClass = `group relative flex items-center rounded-2xl border backdrop-blur-xl transition-all duration-200 ${
    error
      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-400/80 dark:border-rose-500/60 shadow-[0_0_0_3px_rgba(244,63,94,0.12)]'
      : `bg-white/60 dark:bg-white/[0.06] border-white/80 dark:border-white/15 hover:bg-white/75 dark:hover:bg-white/[0.09] focus-within:bg-white/90 dark:focus-within:bg-white/[0.11] ${accentStyle.focusBorder}`
  }`;

  return (
    <div className={`space-y-1.5 ${colSpanClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={`field-${field.name}`}
          className="text-[13.5px] sm:text-xs font-bold tracking-wide text-charcoal-800 dark:text-charcoal-200 flex items-center gap-1.5"
        >
          <span>{field.label}</span>
          {field.required ? (
            <span className={accentStyle.accentText}>*</span>
          ) : (
            <span className="text-[11px] sm:text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/65 dark:bg-white/10 text-charcoal-500 dark:text-charcoal-400 border border-charcoal-200/60 dark:border-white/10">
              Optional
            </span>
          )}
        </label>
        {onToggleSameAs && (
          <button
            type="button"
            onClick={onToggleSameAs}
            className={`text-[11.5px] sm:text-[10px] font-bold px-3 py-1 sm:px-2.5 sm:py-0.5 rounded-full border transition-all cursor-pointer ${
              sameAsActive
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                : 'bg-white/65 dark:bg-white/[0.06] text-charcoal-600 dark:text-charcoal-300 border-white/80 dark:border-white/15 hover:border-emerald-400/50'
            }`}
          >
            {sameAsActive ? `✓ Same as ${field.same_as}` : `Same as ${field.same_as}`}
          </button>
        )}
      </div>

      <div className={shellClass}>
        <span
          className={`pl-3.5 pr-2.5 flex items-center justify-center transition-colors ${
            field.type === 'textarea' ? 'self-start pt-3.5' : ''
          } ${error ? 'text-rose-500' : `text-charcoal-400 ${accentStyle.focusIcon}`}`}
        >
          <Icon size={18} />
        </span>

        {field.type === 'select' ? (
          <>
            <select
              id={`field-${field.name}`}
              name={field.name}
              value={value}
              onChange={onChange}
              aria-invalid={!!error}
              className="w-full py-3.5 sm:py-3 pr-10 bg-transparent text-base sm:text-sm font-medium text-charcoal-900 dark:text-white focus:outline-none appearance-none cursor-pointer"
            >
              <option value="" className="bg-white dark:bg-charcoal-900 text-charcoal-500">
                {field.placeholder || `Select ${field.label}`}
              </option>
              {(field.options || []).map((opt) => (
                <option key={opt} value={opt} className="bg-white dark:bg-charcoal-900 text-charcoal-900 dark:text-white">
                  {opt}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3.5 text-charcoal-400">
              <ChevronDownIcon size={17} />
            </span>
          </>
        ) : field.type === 'textarea' ? (
          <textarea
            id={`field-${field.name}`}
            name={field.name}
            rows={3}
            value={value}
            onChange={onChange}
            placeholder={field.placeholder}
            aria-invalid={!!error}
            className="w-full py-3.5 sm:py-3 pr-4 bg-transparent text-base sm:text-sm font-medium text-charcoal-900 dark:text-white placeholder:text-charcoal-400 dark:placeholder:text-charcoal-500 focus:outline-none resize-none"
          />
        ) : (
          <input
            id={`field-${field.name}`}
            name={field.name}
            type={field.type}
            value={value}
            onChange={onChange}
            placeholder={field.placeholder}
            autoComplete={field.auto_complete || undefined}
            min={field.min_value ?? undefined}
            max={field.max_value ?? undefined}
            aria-invalid={!!error}
            className="w-full py-3.5 sm:py-3 pr-4 bg-transparent text-base sm:text-sm font-medium text-charcoal-900 dark:text-white placeholder:text-charcoal-400 dark:placeholder:text-charcoal-500 focus:outline-none"
          />
        )}
      </div>

      {error && (
        <p className="text-xs sm:text-[11px] font-semibold text-rose-600 dark:text-rose-400 pl-1 animate-fade-in">
          {error}
        </p>
      )}
    </div>
  );
};

export const PartnerOnboardingPage = () => {
  const { categorySlug } = useParams();
  const storageKey = `partner_onboarding_id:${categorySlug}`;

  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [step, setStep] = useState(1); // 1: Form | 2: Review & Pay | 3: Payment Done
  const [values, setValues] = useState({});
  const [sameAsMap, setSameAsMap] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [submission, setSubmission] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useSEO({
    title: category ? `${category.title} Onboarding` : 'Partner Onboarding',
    description:
      category?.description ||
      'Complete your partner onboarding with instant Razorpay verification.',
  });

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      setLoading(true);
      setNotFound(false);
      setBannerError('');
      setInfoNotice('');
      setFieldErrors({});
      setSubmission(null);
      setStep(1);

      try {
        const cat = await api.onboarding.getCategory(categorySlug);
        if (!active) return;
        setCategory(cat);

        const blank = {};
        for (const f of cat.fields || []) {
          blank[f.name] = '';
        }
        setValues(blank);
        setSameAsMap({});

        const savedId = sessionStorage.getItem(storageKey);
        if (savedId) {
          try {
            const existing = await api.onboarding.getSubmission(savedId);
            if (active && existing && existing.category_slug === cat.slug) {
              setSubmission(existing);
              const hydrated = { ...blank };
              for (const f of cat.fields || []) {
                const v = existing.data?.[f.name];
                hydrated[f.name] = v === null || v === undefined ? '' : String(v);
              }
              setValues(hydrated);
              const nextSame = {};
              for (const f of cat.fields || []) {
                if (f.same_as && hydrated[f.name] && hydrated[f.name] === hydrated[f.same_as]) {
                  nextSame[f.name] = true;
                }
              }
              setSameAsMap(nextSame);
              setStep(existing.payment_status === 'PAYMENT_DONE' ? 3 : 2);
            }
          } catch {
            sessionStorage.removeItem(storageKey);
          }
        }
      } catch (err) {
        if (active) {
          if (err?.status === 404) setNotFound(true);
          else setBannerError(err?.message || 'Failed to load onboarding category.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    bootstrap();
    return () => {
      active = false;
    };
  }, [categorySlug, storageKey]);

  const style = getAccentStyle(category?.accent);
  const feeRupees = submission?.amount_rupees ?? category?.fee_rupees ?? 500;

  const groupedFields = useMemo(() => {
    const fields = category?.fields || [];
    return {
      core: fields.filter((f) => f.section === 'core'),
      details: fields.filter((f) => f.section === 'details'),
      optional: fields.filter((f) => f.section === 'optional'),
    };
  }, [category]);

  const handleFieldChange = (field) => (e) => {
    const nextVal = e.target.value;
    setValues((prev) => {
      const next = { ...prev, [field.name]: nextVal };
      for (const f of category?.fields || []) {
        if (f.same_as === field.name && sameAsMap[f.name]) {
          next[f.name] = nextVal;
        }
      }
      return next;
    });
    if (field.same_as && sameAsMap[field.name] && nextVal !== values[field.same_as]) {
      setSameAsMap((prev) => ({ ...prev, [field.name]: false }));
    }
    if (fieldErrors[field.name]) {
      setFieldErrors((prev) => ({ ...prev, [field.name]: undefined }));
    }
    if (bannerError) setBannerError('');
  };

  const handleToggleSameAs = (field) => () => {
    const nextActive = !sameAsMap[field.name];
    setSameAsMap((prev) => ({ ...prev, [field.name]: nextActive }));
    if (nextActive && field.same_as) {
      setValues((prev) => ({ ...prev, [field.name]: prev[field.same_as] || '' }));
      setFieldErrors((prev) => ({ ...prev, [field.name]: undefined }));
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!category) return;
    setBannerError('');
    setInfoNotice('');

    const errors = validateDynamicForm(category.fields || [], values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {};
      for (const f of category.fields || []) {
        const raw = values[f.name];
        const trimmed = raw === undefined || raw === null ? '' : String(raw).trim();
        payload[f.name] = trimmed === '' ? null : trimmed;
      }

      const saved =
        submission && submission.id && submission.payment_status !== 'PAYMENT_DONE'
          ? await api.onboarding.updateSubmission(submission.id, payload)
          : await api.onboarding.createSubmission(category.slug, payload);

      setSubmission(saved);
      sessionStorage.setItem(storageKey, saved.id);
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setBannerError(err?.message || 'Could not save your details. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayNow = async () => {
    if (!submission?.id || !category) return;
    setBannerError('');
    setInfoNotice('');
    setPaying(true);

    try {
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady) {
        throw new Error(
          'Unable to load Razorpay Checkout. Please check your internet connection and retry.'
        );
      }

      const order = await api.onboarding.createOrder(submission.id);
      if (!order?.order_id || !order?.key_id) {
        throw new Error('Could not initialize payment order. Please try again.');
      }

      const data = submission.data || {};
      const options = {
        key: order.key_id,
        amount: order.amount_paise || order.amount,
        currency: order.currency || 'INR',
        name: `${category.title} Onboarding`,
        description: `${data.business_name || category.title} • One-time Fee`,
        order_id: order.order_id,
        image: '/prepmagnet.png',
        prefill: {
          name: data.name || '',
          email: data.email || '',
          contact: data.phone || '',
        },
        notes: {
          category_slug: category.slug,
          onboarding_number: submission.onboarding_number,
        },
        theme: { color: style.razorpayColor },
        handler: async (response) => {
          setPaying(false);
          setVerifying(true);
          setBannerError('');
          try {
            const verification = await api.onboarding.verifyPayment(submission.id, {
              order_id: response.razorpay_order_id,
              payment_id: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            setSubmission(verification.submission);
            setStep(3);
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 4000);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } catch (verifyErr) {
            setBannerError(
              verifyErr?.message ||
                'Payment verification failed. If money was deducted, contact support with your Order ID.'
            );
          } finally {
            setVerifying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            setInfoNotice('Checkout window closed. Your details are safely saved — resume anytime.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (failEvent) => {
        setPaying(false);
        const reason =
          failEvent?.error?.description ||
          failEvent?.error?.reason ||
          'Payment failed. Please try another payment method.';
        setBannerError(reason);
        api.onboarding
          .markFailed(submission.id, { order_id: order.order_id, reason })
          .then((updated) => {
            if (updated) setSubmission(updated);
          })
          .catch(() => {});
      });
      rzp.open();
    } catch (err) {
      setPaying(false);
      setBannerError(err?.message || 'Failed to launch Razorpay checkout. Please try again.');
    }
  };

  const handleCopyRef = async () => {
    if (!submission?.onboarding_number) return;
    try {
      await navigator.clipboard.writeText(submission.onboarding_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleStartNew = () => {
    sessionStorage.removeItem(storageKey);
    setSubmission(null);
    const blank = {};
    for (const f of category?.fields || []) blank[f.name] = '';
    setValues(blank);
    setSameAsMap({});
    setFieldErrors({});
    setBannerError('');
    setInfoNotice('');
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-[3px] border-charcoal-200 dark:border-white/15 border-t-violet-500 animate-spin" />
          <p className="text-xs font-semibold text-charcoal-500 dark:text-charcoal-400">
            Loading onboarding form...
          </p>
        </div>
      </div>
    );
  }

  if (notFound || !category) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full rounded-[28px] p-8 text-center backdrop-blur-2xl bg-white/70 dark:bg-charcoal-900/60 border border-white/85 dark:border-white/15 shadow-xl space-y-4">
          <h1 className="text-2xl font-extrabold text-charcoal-900 dark:text-white">
            Category Not Found
          </h1>
          <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
            We couldn’t find an onboarding flow for “{categorySlug}”. Pick a category from our hub.
          </p>
          <Link
            to={ROUTES.onboardingCategory}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-white bg-charcoal-900 dark:bg-white dark:text-charcoal-900"
          >
            <ArrowLeftIcon size={14} />
            <span>Browse All Categories</span>
          </Link>
        </div>
      </div>
    );
  }

  const submittedData = submission?.data || {};
  const displayFields = (category.fields || []).filter((f) => {
    if (['name', 'business_name'].includes(f.name)) return false;
    return true;
  });

  return (
    <div className="relative min-h-[calc(100vh-8rem)] overflow-hidden px-3.5 sm:px-6 lg:px-8 py-4 sm:py-10">
      {showConfetti && <Confetti duration={3800} />}

      {/* Category-Themed Aurora Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
        <div
          className={`absolute -top-24 -left-20 w-[440px] h-[440px] sm:w-[640px] sm:h-[640px] rounded-full bg-gradient-to-br blur-[115px] animate-blob ${style.orbA}`}
        />
        <div
          className={`absolute top-[18%] -right-24 w-[420px] h-[420px] sm:w-[600px] sm:h-[600px] rounded-full bg-gradient-to-bl blur-[120px] animate-blob-delayed ${style.orbB}`}
        />
        <div className="absolute -bottom-28 left-[22%] w-[460px] h-[460px] sm:w-[620px] sm:h-[620px] rounded-full bg-gradient-to-tr from-indigo-400/20 via-sky-400/18 to-violet-400/18 dark:from-indigo-600/18 dark:via-sky-600/14 dark:to-violet-600/15 blur-[130px] animate-drift-slow" />
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2.5 mb-4 sm:mb-8">
          <Link
            to={ROUTES.onboardingCategory}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-2.5 sm:py-2 rounded-full text-xs font-bold text-charcoal-700 dark:text-charcoal-200 bg-white/60 dark:bg-white/[0.06] hover:bg-white/85 dark:hover:bg-white/[0.12] border border-white/80 dark:border-white/15 backdrop-blur-xl shadow-sm transition-all"
          >
            <ArrowLeftIcon size={14} />
            <span>Categories</span>
          </Link>

          <div className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-full text-xs sm:text-[11px] font-bold tracking-wide uppercase bg-white/65 dark:bg-white/[0.07] border border-white/80 dark:border-white/15 backdrop-blur-xl text-charcoal-700 dark:text-charcoal-200 shadow-sm">
            <ShieldIcon size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Razorpay Secured</span>
          </div>
        </div>

        {/* Compact Mobile Header + Horizontal Stepper (keeps form immediately above the fold) */}
        <div className="lg:hidden mb-4 rounded-[22px] p-4 backdrop-blur-2xl bg-white/65 dark:bg-charcoal-900/55 border border-white/85 dark:border-white/15 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center shadow-md shrink-0 ${style.iconBg}`}>
                <CategoryIcon name={category.icon} size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="text-[19px] font-extrabold tracking-tight text-charcoal-900 dark:text-white leading-tight truncate">
                  {category.title}
                </h1>
                <p className={`text-xs font-bold truncate ${style.accentText}`}>
                  {category.badge}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0 pl-2">
              <span className="text-[11px] font-bold text-charcoal-500 dark:text-charcoal-400 block leading-none">
                Fee
              </span>
              <span className="font-mono font-black text-lg text-charcoal-900 dark:text-white">
                ₹{feeRupees}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-charcoal-900/10 dark:border-white/10">
            {[
              { n: 1, label: 'Details' },
              { n: 2, label: `Pay ₹${feeRupees}` },
              { n: 3, label: 'Done' },
            ].map((s) => {
              const done = step > s.n || (s.n === 3 && step === 3);
              const active = step === s.n && s.n < 3;
              return (
                <div
                  key={s.n}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-extrabold border transition-all ${
                    done
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                      : active
                        ? `bg-gradient-to-r text-white border-transparent shadow-sm ${style.cta}`
                        : 'bg-white/50 dark:bg-white/[0.05] text-charcoal-500 dark:text-charcoal-400 border-white/70 dark:border-white/10'
                  }`}
                >
                  {done ? <CheckIcon size={13} /> : <span>{s.n}.</span>}
                  <span>{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2-Column Glassmorphic Layout (Form first on mobile, Info left on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          {/* LEFT: Category Info, Progress Tracker & Fee Card */}
          <aside className="order-2 lg:order-1 lg:col-span-5 space-y-4 sm:space-y-5">
            <div className="hidden lg:block relative rounded-[28px] p-6 sm:p-8 backdrop-blur-2xl bg-white/60 dark:bg-charcoal-900/55 border border-white/80 dark:border-white/15 shadow-[0_24px_80px_-24px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_80px_-24px_rgba(0,0,0,0.75)] overflow-hidden">
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white dark:via-white/35 to-transparent"
                aria-hidden="true"
              />

              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r border text-[11px] font-extrabold tracking-wider uppercase mb-5 ${style.badge}`}
              >
                <CategoryIcon name={category.icon} size={14} />
                <span>{category.badge}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.12] text-charcoal-900 dark:text-white">
                {category.title}{' '}
                <span className={`bg-gradient-to-r bg-clip-text text-transparent ${style.gradientText}`}>
                  onboarding
                </span>
              </h1>

              <p className="text-sm text-charcoal-600 dark:text-charcoal-300 mt-3.5 leading-relaxed">
                {category.description}
              </p>

              <div className="mt-7 pt-6 border-t border-charcoal-900/10 dark:border-white/10 space-y-5">
                <StepItem
                  number="1"
                  title={`${category.short_title} Profile Details`}
                  subtitle="Tailored fields for your business & contact channels"
                  state={step > 1 ? 'done' : step === 1 ? 'active' : 'upcoming'}
                  accentStyle={style}
                />
                <StepItem
                  number="2"
                  title={`Verification Payment (₹${feeRupees})`}
                  subtitle="Pay securely via UPI, Card, NetBanking or Wallet"
                  state={step > 2 ? 'done' : step === 2 ? 'active' : 'upcoming'}
                  accentStyle={style}
                />
                <StepItem
                  number="3"
                  title="Verified & Active"
                  subtitle="Instant confirmation with Payment Done status & receipt"
                  state={step === 3 ? 'done' : 'upcoming'}
                  accentStyle={style}
                />
              </div>
            </div>

            <div className={`relative rounded-[24px] p-5 sm:p-6 backdrop-blur-2xl bg-gradient-to-br border shadow-sm ${style.summaryCard}`}>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-charcoal-500 dark:text-charcoal-400">
                    One-Time Onboarding Fee
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-3xl font-black font-mono text-charcoal-900 dark:text-white">
                      ₹{feeRupees}
                    </span>
                    <span className="text-xs font-semibold text-charcoal-500 dark:text-charcoal-400">
                      INR • Inclusive of taxes
                    </span>
                  </div>
                </div>
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${style.iconBg} text-white flex items-center justify-center shadow-lg shrink-0`}>
                  <CategoryIcon name={category.icon} size={22} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-4 sm:mt-5 text-[12.5px] sm:text-[11px] font-semibold text-charcoal-700 dark:text-charcoal-300">
                {(category.perks || []).map((perk) => (
                  <div
                    key={perk}
                    className="flex items-center gap-2 sm:gap-1.5 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-white/55 dark:bg-white/[0.06] border border-white/70 dark:border-white/10"
                  >
                    <CheckCircleIcon size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="truncate">{perk}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* RIGHT: Dynamic Form / Review & Checkout / Confirmation */}
          <section className="order-1 lg:order-2 lg:col-span-7">
            <div className="relative rounded-[24px] sm:rounded-[32px] p-5 sm:p-8 lg:p-10 backdrop-blur-2xl bg-white/70 dark:bg-charcoal-900/60 border border-white/85 dark:border-white/15 shadow-[0_30px_90px_-24px_rgba(15,23,42,0.22)] dark:shadow-[0_30px_90px_-24px_rgba(0,0,0,0.8)] overflow-hidden">
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white dark:via-white/35 to-transparent"
                aria-hidden="true"
              />

              {bannerError && (
                <div
                  role="alert"
                  className="mb-6 rounded-2xl px-4 py-3.5 text-xs font-semibold flex items-start gap-2.5 bg-rose-50/85 dark:bg-rose-950/50 border border-rose-300/80 dark:border-rose-500/40 text-rose-700 dark:text-rose-200 animate-fade-in"
                >
                  <span className="text-base leading-none mt-0.5">⚠️</span>
                  <span className="flex-1 leading-relaxed">{bannerError}</span>
                  <button
                    type="button"
                    onClick={() => setBannerError('')}
                    className="font-bold"
                    aria-label="Dismiss error"
                  >
                    ✕
                  </button>
                </div>
              )}

              {infoNotice && (
                <div className="mb-6 rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/15 text-charcoal-700 dark:text-charcoal-200 animate-fade-in">
                  <span>{infoNotice}</span>
                  <button
                    type="button"
                    onClick={() => setInfoNotice('')}
                    className="font-bold"
                    aria-label="Dismiss notice"
                  >
                    ✕
                  </button>
                </div>
              )}

              {verifying ? (
                <div className="py-16 flex flex-col items-center justify-center gap-4 text-center animate-fade-in">
                  <div className="relative w-16 h-16">
                    <div className="absolute inset-0 rounded-full border-4 border-charcoal-200/40 dark:border-white/10" />
                    <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-emerald-500 border-r-cyan-500 animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                      <ShieldIcon size={24} />
                    </div>
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-charcoal-900 dark:text-white">
                      Verifying your payment...
                    </h2>
                    <p className="text-xs text-charcoal-500 dark:text-charcoal-400 mt-1.5 max-w-xs mx-auto">
                      Confirming Razorpay signature securely on our servers. Please keep this page open.
                    </p>
                  </div>
                </div>
              ) : step === 1 ? (
                /* ─────────────────── STEP 1: DYNAMIC FORM ─────────────────── */
                <form onSubmit={handleSaveDetails} noValidate className="space-y-6 animate-fade-in">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className={`text-xs sm:text-[11px] font-extrabold uppercase tracking-widest ${style.accentText}`}>
                        Step 1 of 2
                      </span>
                      <h2 className="text-[22px] sm:text-2xl font-extrabold tracking-tight text-charcoal-900 dark:text-white mt-0.5">
                        {category.short_title} Details
                      </h2>
                      <p className="text-[13.5px] sm:text-xs text-charcoal-600 dark:text-charcoal-400 mt-1 leading-relaxed">
                        Fields marked with <span className={`font-bold ${style.accentText}`}>*</span> are required. Review before paying.
                      </p>
                    </div>
                    {submission?.onboarding_number && (
                      <span className="text-xs sm:text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/15 text-charcoal-700 dark:text-charcoal-200">
                        Draft {submission.onboarding_number}
                      </span>
                    )}
                  </div>

                  {/* Core Section */}
                  {groupedFields.core.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                      {groupedFields.core.map((field) => (
                        <DynamicGlassField
                          key={field.name}
                          field={field}
                          value={values[field.name] ?? ''}
                          onChange={handleFieldChange(field)}
                          error={fieldErrors[field.name]}
                          accentStyle={style}
                        />
                      ))}
                    </div>
                  )}

                  {/* Category-Specific Details Section */}
                  {groupedFields.details.length > 0 && (
                    <div className="pt-4 border-t border-charcoal-900/10 dark:border-white/10 space-y-4">
                      <div className="text-xs sm:text-[11px] font-bold uppercase tracking-widest text-charcoal-500 dark:text-charcoal-400">
                        {category.short_title} Profile Details
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                        {groupedFields.details.map((field) => (
                          <DynamicGlassField
                            key={field.name}
                            field={field}
                            value={values[field.name] ?? ''}
                            onChange={handleFieldChange(field)}
                            error={fieldErrors[field.name]}
                            accentStyle={style}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Optional Channels Section */}
                  {groupedFields.optional.length > 0 && (
                    <div className="pt-4 border-t border-charcoal-900/10 dark:border-white/10 space-y-4">
                      <div className="text-xs sm:text-[11px] font-bold uppercase tracking-widest text-charcoal-500 dark:text-charcoal-400">
                        Additional Channels (Optional)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                        {groupedFields.optional.map((field) => (
                          <DynamicGlassField
                            key={field.name}
                            field={field}
                            value={values[field.name] ?? ''}
                            onChange={handleFieldChange(field)}
                            error={fieldErrors[field.name]}
                            accentStyle={style}
                            sameAsActive={!!sameAsMap[field.name]}
                            onToggleSameAs={field.same_as ? handleToggleSameAs(field) : null}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
                    <div className="flex items-center justify-center sm:justify-start gap-2 text-xs sm:text-[11px] text-charcoal-500 dark:text-charcoal-400 font-medium">
                      <LockIcon size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Your data is encrypted & stored securely.</span>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className={`w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 sm:py-3.5 rounded-2xl font-extrabold text-[15px] sm:text-sm text-white bg-gradient-to-r hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shrink-0 ${style.cta}`}
                    >
                      <span>
                        {submitting ? 'Saving Details...' : `Continue to Payment (₹${feeRupees})`}
                      </span>
                      {!submitting && <ArrowRightIcon size={17} />}
                    </button>
                  </div>
                </form>
              ) : step === 2 && submission ? (
                /* ─────────────────── STEP 2: REVIEW & RAZORPAY ─────────────────── */
                <div className="space-y-6 animate-fade-in">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className={`text-[11px] font-extrabold uppercase tracking-widest ${style.accentText}`}>
                        Step 2 of 2
                      </span>
                      <h2 className="text-2xl font-extrabold tracking-tight text-charcoal-900 dark:text-white mt-0.5">
                        Review & Complete Payment
                      </h2>
                      <p className="text-xs text-charcoal-500 dark:text-charcoal-400 mt-1">
                        Confirm your details below and finish onboarding with Razorpay.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBannerError('');
                        setInfoNotice('');
                        setStep(1);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-charcoal-700 dark:text-charcoal-200 bg-white/65 dark:bg-white/[0.08] hover:bg-white/90 dark:hover:bg-white/[0.14] border border-white/80 dark:border-white/15 backdrop-blur-xl transition-all cursor-pointer"
                    >
                      <EditIcon size={13} />
                      <span>Edit Details</span>
                    </button>
                  </div>

                  <div className="rounded-3xl p-5 sm:p-6 bg-white/55 dark:bg-white/[0.05] border border-white/80 dark:border-white/12 backdrop-blur-xl space-y-4">
                    <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-charcoal-900/10 dark:border-white/10">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center shadow-md shrink-0 ${style.iconBg}`}>
                          <CategoryIcon name={category.icon} size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-extrabold text-base text-charcoal-900 dark:text-white truncate">
                            {submittedData.name}
                          </div>
                          <div className="text-xs font-semibold text-charcoal-500 dark:text-charcoal-400 truncate">
                            {submittedData.business_name}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border shrink-0 ${
                          submission.payment_status === 'FAILED'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {submission.payment_status === 'FAILED' ? 'Retry Payment' : 'Pending Payment'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[14px] sm:text-xs">
                      <div className="space-y-0.5">
                        <span className="text-xs sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
                          Reference ID
                        </span>
                        <div className="font-mono font-bold text-charcoal-800 dark:text-charcoal-100">
                          {submission.onboarding_number}
                        </div>
                      </div>
                      {displayFields.map((f) => {
                        const val = submittedData[f.name];
                        return (
                          <div key={f.name} className="space-y-0.5">
                            <span className="text-xs sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
                              {f.label}
                            </span>
                            <div className={`font-semibold text-charcoal-800 dark:text-charcoal-100 break-all ${f.type === 'tel' || f.type === 'number' ? 'font-mono' : ''}`}>
                              {val === null || val === undefined || val === '' ? (
                                <span className="text-charcoal-400 font-sans font-normal">
                                  Not provided
                                </span>
                              ) : f.type === 'url' ? (
                                <a
                                  href={val}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`hover:underline ${style.accentText}`}
                                >
                                  {val}
                                </a>
                              ) : (
                                String(val)
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`rounded-3xl p-5 sm:p-6 bg-gradient-to-br border space-y-3 ${style.summaryCard}`}>
                    <div className="flex items-center justify-between text-xs font-semibold text-charcoal-600 dark:text-charcoal-300">
                      <span>{category.title} Onboarding Fee</span>
                      <span className="font-mono">₹{feeRupees}.00</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold text-charcoal-600 dark:text-charcoal-300">
                      <span>Platform Processing & Verification</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">FREE</span>
                    </div>
                    <div className="pt-3 border-t border-charcoal-900/10 dark:border-white/10 flex items-center justify-between">
                      <span className="text-sm font-extrabold text-charcoal-900 dark:text-white">
                        Total Payable
                      </span>
                      <span className="text-2xl font-black font-mono text-charcoal-900 dark:text-white">
                        ₹{feeRupees}.00
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handlePayNow}
                    disabled={paying}
                    className={`w-full inline-flex items-center justify-center gap-3 px-6 py-4 rounded-2xl font-extrabold text-base text-white bg-gradient-to-r hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer ${style.cta}`}
                  >
                    <CreditCardIcon size={20} />
                    <span>
                      {paying
                        ? 'Opening Secure Razorpay Checkout...'
                        : `Pay ₹${feeRupees} Securely with Razorpay`}
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-charcoal-400">
                    {['UPI / GPay', 'PhonePe', 'Credit & Debit Cards', 'NetBanking', 'Wallets'].map(
                      (method) => (
                        <span
                          key={method}
                          className="px-2.5 py-1 rounded-full bg-white/55 dark:bg-white/[0.05] border border-white/75 dark:border-white/10"
                        >
                          {method}
                        </span>
                      )
                    )}
                  </div>
                </div>
              ) : (
                /* ─────────────────── STEP 3: PAYMENT DONE ─────────────────── */
                <div className="space-y-6 animate-fade-in text-center sm:text-left">
                  <div className="flex flex-col sm:flex-row items-center gap-4 pb-5 border-b border-charcoal-900/10 dark:border-white/10">
                    <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center shadow-[0_16px_40px_-10px_rgba(16,185,129,0.65)] shrink-0">
                      <CheckCircleIcon size={36} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 mb-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Payment Done • Verified</span>
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-charcoal-900 dark:text-white">
                        Welcome aboard, {submittedData.name}!
                      </h2>
                      <p className="text-xs text-charcoal-500 dark:text-charcoal-400 mt-1">
                        Your ₹{feeRupees} {category.title.toLowerCase()} onboarding payment is verified and saved.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-3xl p-5 sm:p-6 bg-white/60 dark:bg-white/[0.06] border border-white/85 dark:border-white/15 backdrop-blur-xl space-y-3 text-left">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-charcoal-900/10 dark:border-white/10">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                          Onboarding Reference
                        </span>
                        <span className="font-mono font-black text-lg text-charcoal-900 dark:text-white">
                          {submission?.onboarding_number}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyRef}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-white/85 dark:border-white/15 text-charcoal-700 dark:text-charcoal-200 transition-all cursor-pointer"
                      >
                        {copied ? <CheckIcon size={13} className="text-emerald-600" /> : <CopyIcon size={13} />}
                        <span>{copied ? 'Copied!' : 'Copy ID'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[14px] sm:text-xs pt-1">
                      <div>
                        <span className="text-xs sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                          Category
                        </span>
                        <span className="font-bold text-charcoal-900 dark:text-white">
                          {category.title}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                          Status
                        </span>
                        <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                          {submission?.payment_status}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                          Business / Studio
                        </span>
                        <span className="font-bold text-charcoal-900 dark:text-white">
                          {submittedData.business_name}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                          Amount Paid
                        </span>
                        <span className="font-mono font-extrabold text-charcoal-900 dark:text-white">
                          ₹{feeRupees}.00 INR
                        </span>
                      </div>
                      {displayFields.map((f) => {
                        const val = submittedData[f.name];
                        if (val === null || val === undefined || val === '') return null;
                        return (
                          <div key={f.name}>
                            <span className="text-xs sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                              {f.label}
                            </span>
                            {f.type === 'url' ? (
                              <a
                                href={val}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`font-semibold hover:underline break-all ${style.accentText}`}
                              >
                                {val}
                              </a>
                            ) : (
                              <span className={`font-semibold text-charcoal-800 dark:text-charcoal-200 break-all ${f.type === 'tel' || f.type === 'number' ? 'font-mono' : ''}`}>
                                {String(val)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                          Razorpay Payment ID
                        </span>
                        <span className="font-mono font-semibold text-charcoal-800 dark:text-charcoal-200 break-all">
                          {submission?.razorpay_payment_id || '—'}
                        </span>
                      </div>
                      {submission?.paid_at && (
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                            Verified On
                          </span>
                          <span className="font-semibold text-charcoal-800 dark:text-charcoal-200">
                            {new Date(submission.paid_at).toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm text-charcoal-800 dark:text-white bg-white/70 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.15] border border-white/85 dark:border-white/15 backdrop-blur-xl transition-all cursor-pointer"
                    >
                      <span>Print Receipt</span>
                    </button>
                    <Link
                      to={ROUTES.onboardingCategory}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm text-charcoal-800 dark:text-white bg-white/70 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.15] border border-white/85 dark:border-white/15 backdrop-blur-xl transition-all"
                    >
                      <span>All Categories</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleStartNew}
                      className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-extrabold text-sm text-white bg-gradient-to-r shadow-lg transition-all cursor-pointer ${style.cta}`}
                    >
                      <span>Add Another</span>
                      <ArrowRightIcon size={15} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

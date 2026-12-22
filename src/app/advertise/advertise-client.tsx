"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Sparkles,
  CheckCircle2,
  Building2,
  Briefcase,
  ArrowRight,
  Copy,
  Check,
  Zap,
  Rocket,
  Star,
  Upload,
  X,
  Loader2,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";

// ─── Plan Configuration ───────────────────────────────────────────────────────

const SPONSOR_PLANS = [
  {
    id: "STARTER_1DAY",
    label: "1-Day Promotion",
    price: 149,
    days: 1,
    icon: Zap,
    popular: false,
    color: "text-amber-500",
    colorBg: "bg-amber-500/10",
    colorBorder: "border-amber-500/30",
    features: [
      "24-hour spotlight in city directory",
      "Sponsored label on your listing",
      "Banner in relevant city section",
      "Mobile & desktop optimized",
    ],
    cta: "Book 1-Day Slot",
  },
  {
    id: "GROWTH_7DAY",
    label: "7-Day Promotion",
    price: 399,
    days: 7,
    icon: Rocket,
    popular: true,
    color: "text-primary",
    colorBg: "bg-primary/10",
    colorBorder: "border-primary/30",
    features: [
      "7-day featured placement",
      "Sponsored badge in directory & map",
      "Highlighted card with border accent",
      "Visible across city pages",
      "Mobile & desktop optimized",
    ],
    cta: "Book 7-Day Slot",
  },
  {
    id: "PRO_30DAY",
    label: "30-Day Promotion",
    price: 1499,
    days: 30,
    icon: Star,
    popular: false,
    color: "text-violet-500",
    colorBg: "bg-violet-500/10",
    colorBorder: "border-violet-500/30",
    features: [
      "30-day maximum visibility",
      "Top-pinned featured placement",
      "Sponsored badge across all city pages",
      "Highlighted in map & directory",
      "Priority review on submission",
      "Mobile & desktop optimized",
    ],
    cta: "Book 30-Day Slot",
  },
] as const;

const EXISTING_PLANS = [
  {
    title: "Featured Startup",
    price: "₹2,999",
    period: "per month",
    description: "Maximum visibility for high-growth startups looking for talent, clients, and investors.",
    features: [
      "Pinned placement in Sector & Homepage directories",
      "Gold 'Featured' badge & visual highlight",
      "Sponsored external link",
      "Social spotlight on LinkedIn & Twitter",
      "Priority support & direct profile claim",
    ],
    cta: "Feature Your Company",
    href: "/contact?subject=sponsorship",
    popular: true,
    icon: Building2,
  },
  {
    title: "Featured Job Opening",
    price: "₹999",
    period: "per 30 days",
    description: "Put your job directly in front of thousands of active developers, designers, and students.",
    features: [
      "Top pinned position on Jobs directory for 30 days",
      "Highlighted job card with special border",
      "Included in weekly Tech Job Alert email",
      "Direct link to your application portal or ATS",
      "Social share to 2,000+ local tech members",
    ],
    cta: "Post Featured Job",
    href: "/submit/job",
    popular: false,
    icon: Briefcase,
  },
  {
    title: "Ecosystem Partner",
    price: "₹9,999",
    period: "per quarter",
    description: "For VC funds, law firms, cloud providers, and accelerators seeking deep footprint in Central India.",
    features: [
      "Logo in header & footer across entire platform",
      "Dedicated Ecosystem Partner profile & article",
      "Quarterly sponsored newsletter placement",
      "VIP invitations to Demo Days & Meetups",
      "Access to verified talent & startup directory data",
    ],
    cta: "Become a Partner",
    href: "/contact?subject=partnership",
    popular: false,
    icon: Sparkles,
  },
];

const CITIES = ["Nagpur", "Indore", "Bhopal", "All Cities (Platform-Wide)"];

// ─── UPI Details ──────────────────────────────────────────────────────────────

const UPI_ID = "centralindiatec@nyes";
const UPI_NAME = "Mr YESH JARBADE";

// ─── Form Validation ─────────────────────────────────────────────────────────

function validateUrl(url: string): boolean {
  try {
    const u = new URL(url.startsWith("http") ? url : "https://" + url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function validateFile(file: File, maxMb: number, allowedTypes: string[]): string | null {
  if (file.size > maxMb * 1024 * 1024) return `File must be under ${maxMb}MB`;
  if (!allowedTypes.some((t) => file.type === t)) return `Allowed types: ${allowedTypes.join(", ")}`;
  return null;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function AdvertisePage() {
  const [selectedPlan, setSelectedPlan] = React.useState<(typeof SPONSOR_PLANS)[number] | null>(null);
  const [formStep, setFormStep] = React.useState<"plans" | "form" | "success">("plans");
  const [upiCopied, setUpiCopied] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitResult, setSubmitResult] = React.useState<{ requestId: string } | null>(null);

  // Form fields
  const [companyName, setCompanyName] = React.useState("");
  const [websiteUrl, setWebsiteUrl] = React.useState("");
  const [cityTarget, setCityTarget] = React.useState(CITIES[0]);
  const [tagline, setTagline] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [utrNumber, setUtrNumber] = React.useState("");
  const [agreed, setAgreed] = React.useState(false);
  const [bannerFile, setBannerFile] = React.useState<File | null>(null);
  const [paymentFile, setPaymentFile] = React.useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(UPI_ID).then(() => {
      setUpiCopied(true);
      setTimeout(() => setUpiCopied(false), 2000);
    });
  };

  const handleSelectPlan = (plan: (typeof SPONSOR_PLANS)[number]) => {
    setSelectedPlan(plan);
    setFormStep("form");
    setSubmitError(null);
    setFieldErrors({});
    // Scroll to form smoothly
    setTimeout(() => {
      document.getElementById("booking-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateFile(file, 2, ["image/png", "image/jpeg", "image/webp"]);
    if (err) {
      setFieldErrors((prev) => ({ ...prev, banner: err }));
      return;
    }
    setFieldErrors((prev) => { const n = { ...prev }; delete n.banner; return n; });
    setBannerFile(file);
    const reader = new FileReader();
    reader.onload = () => setBannerPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handlePaymentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateFile(file, 5, ["image/png", "image/jpeg", "image/webp", "application/pdf"]);
    if (err) {
      setFieldErrors((prev) => ({ ...prev, payment: err }));
      return;
    }
    setFieldErrors((prev) => { const n = { ...prev }; delete n.payment; return n; });
    setPaymentFile(file);
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!companyName.trim()) errs.companyName = "Company name is required";
    if (!websiteUrl.trim()) errs.websiteUrl = "Website URL is required";
    else if (!validateUrl(websiteUrl)) errs.websiteUrl = "Enter a valid URL (e.g. https://yoursite.com)";
    if (!contactName.trim()) errs.contactName = "Contact name is required";
    if (!contactEmail.trim()) errs.contactEmail = "Contact email is required";
    else if (!/\S+@\S+\.\S+/.test(contactEmail)) errs.contactEmail = "Enter a valid email address";
    if (!bannerFile) errs.banner = "Banner image is required";
    if (!paymentFile) errs.payment = "Payment screenshot is required";
    if (!utrNumber.trim()) errs.utrNumber = "UTR/Transaction reference is required";
    if (!agreed) errs.agreed = "You must confirm you have permission to promote this company";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      formData.append("companyName", companyName.trim());
      formData.append("websiteUrl", websiteUrl.trim());
      formData.append("cityTarget", cityTarget);
      formData.append("tagline", tagline.trim());
      formData.append("contactName", contactName.trim());
      formData.append("contactEmail", contactEmail.trim());
      formData.append("planId", selectedPlan.id);
      formData.append("planLabel", selectedPlan.label);
      formData.append("planPrice", selectedPlan.price.toString());
      formData.append("planDays", selectedPlan.days.toString());
      formData.append("utrNumber", utrNumber.trim());
      if (bannerFile) formData.append("bannerImage", bannerFile);
      if (paymentFile) formData.append("paymentScreenshot", paymentFile);

      const res = await fetch("/api/advertise/submit", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setSubmitError(data.error || "Submission failed. Please try again.");
        return;
      }

      setSubmitResult({ requestId: data.requestId });
      setFormStep("success");
    } catch {
      setSubmitError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const upiPaymentLink = selectedPlan
    ? `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(UPI_NAME)}&am=${selectedPlan.price}&cu=INR&tn=${encodeURIComponent(`CentralIndiaTech Ad - ${selectedPlan.label}`)}`
    : "";

  return (
    <div className="container-page py-8 max-w-6xl mx-auto">
      <Breadcrumbs items={[{ label: "Advertise" }]} />

      {/* ─── Hero Section ─── */}
      <div className="my-8 text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
          <Sparkles className="h-3.5 w-3.5" /> Sponsor a Startup Slot
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
          Reach Central India&apos;s Tech &amp; Startup Leaders
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base max-w-xl mx-auto">
          Promote your startup or company to thousands of verified tech founders, engineers, and entrepreneurs across Nagpur, Indore, and Bhopal.
        </p>
      </div>

      {/* ─── Sponsor Plans Section ─── */}
      <section className="mb-16">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold tracking-tight">Quick Sponsor Slots</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Affordable pay-per-duration advertising. Pay via UPI, upload proof, and we&apos;ll activate your slot after verification.
          </p>
          <p className="text-xs text-muted-foreground mt-2 italic">
            All sponsored placements are clearly labelled. Paid external links are marked as sponsored and do not influence organic search rankings. Payment does not guarantee approval or imply company verification.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {SPONSOR_PLANS.map((plan) => {
            const Icon = plan.icon;
            const isSelected = selectedPlan?.id === plan.id;
            return (
              <div
                key={plan.id}
                className={`relative p-6 rounded-2xl border bg-card flex flex-col justify-between transition-all hover:shadow-md ${
                  plan.popular ? "ring-2 ring-primary/30 border-primary/50" : ""
                } ${isSelected ? "ring-2 ring-primary border-primary shadow-md" : ""}`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider rounded-full shadow-sm">
                    Most Popular
                  </span>
                )}

                <div>
                  <div className={`inline-flex items-center justify-center h-10 w-10 rounded-xl ${plan.colorBg} mb-3`}>
                    <Icon className={`h-5 w-5 ${plan.color}`} />
                  </div>
                  <h3 className="text-lg font-bold">{plan.label}</h3>
                  <div className="my-4">
                    <span className="text-4xl font-extrabold">₹{plan.price}</span>
                    <span className="text-xs text-muted-foreground ml-2">for {plan.days} day{plan.days > 1 ? "s" : ""}</span>
                  </div>

                  <div className="space-y-2 border-t pt-4">
                    {plan.features.map((f) => (
                      <div key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => handleSelectPlan(plan)}
                  className={`mt-6 w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold text-sm transition-colors shadow-sm ${
                    plan.popular
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : `border ${plan.colorBorder} ${plan.colorBg} ${plan.color} hover:opacity-80`
                  }`}
                >
                  {plan.cta} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── Booking Form ─── */}
      {formStep === "form" && selectedPlan && (
        <section id="booking-form" className="mb-16 scroll-mt-20">
          <div className="rounded-3xl border bg-card p-6 sm:p-10 max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold">Book Your Ad Slot</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Selected: <strong>{selectedPlan.label}</strong> — ₹{selectedPlan.price} for {selectedPlan.days} day{selectedPlan.days > 1 ? "s" : ""}
                </p>
              </div>
              <button
                onClick={() => { setFormStep("plans"); setSelectedPlan(null); }}
                className="rounded-xl border bg-muted p-2 hover:bg-accent transition-colors"
                aria-label="Close form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid lg:grid-cols-[1fr_280px] gap-8">
              {/* Left: Form */}
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {/* Company Name */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-company-name">
                    Company / Startup Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ad-company-name"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. We360.ai"
                    className={`w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                      fieldErrors.companyName ? "border-red-500" : ""
                    }`}
                  />
                  {fieldErrors.companyName && <p className="text-xs text-red-500 mt-1">{fieldErrors.companyName}</p>}
                </div>

                {/* Website URL */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-website">
                    Website / Destination URL <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ad-website"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://yourwebsite.com"
                    className={`w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                      fieldErrors.websiteUrl ? "border-red-500" : ""
                    }`}
                  />
                  {fieldErrors.websiteUrl && <p className="text-xs text-red-500 mt-1">{fieldErrors.websiteUrl}</p>}
                </div>

                {/* City Target */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-city">
                    Target City / Placement <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="ad-city"
                    value={cityTarget}
                    onChange={(e) => setCityTarget(e.target.value)}
                    className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Tagline */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-tagline">
                    Short Tagline / Ad Description
                    <span className="text-muted-foreground font-normal ml-1">(max 150 chars)</span>
                  </label>
                  <textarea
                    id="ad-tagline"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value.slice(0, 150))}
                    placeholder="e.g. India's leading employee monitoring & analytics platform"
                    rows={2}
                    className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
                  />
                  <p className="text-xs text-muted-foreground mt-1">{tagline.length}/150</p>
                </div>

                {/* Contact Details */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-contact-name">
                      Your Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ad-contact-name"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Full name"
                      className={`w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                        fieldErrors.contactName ? "border-red-500" : ""
                      }`}
                    />
                    {fieldErrors.contactName && <p className="text-xs text-red-500 mt-1">{fieldErrors.contactName}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-contact-email">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="ad-contact-email"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@company.com"
                      className={`w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                        fieldErrors.contactEmail ? "border-red-500" : ""
                      }`}
                    />
                    {fieldErrors.contactEmail && <p className="text-xs text-red-500 mt-1">{fieldErrors.contactEmail}</p>}
                  </div>
                </div>

                {/* Banner Upload */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-banner">
                    Banner Image <span className="text-red-500">*</span>
                    <span className="text-muted-foreground font-normal ml-1">(Square PNG/JPG/WebP, max 2MB)</span>
                  </label>
                  <div className={`relative rounded-xl border-2 border-dashed ${fieldErrors.banner ? "border-red-500" : "border-muted-foreground/30"} p-4 hover:border-primary/50 transition-colors`}>
                    <input
                      id="ad-banner"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleBannerChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    {bannerPreview ? (
                      <div className="flex items-center gap-3">
                        <Image
                          src={bannerPreview}
                          alt="Banner preview"
                          width={64}
                          height={64}
                          className="rounded-lg object-cover border"
                        />
                        <div>
                          <p className="text-sm font-semibold text-foreground">{bannerFile?.name}</p>
                          <p className="text-xs text-muted-foreground">{bannerFile ? (bannerFile.size / 1024).toFixed(1) + " KB" : ""}</p>
                          <p className="text-xs text-emerald-600 flex items-center gap-1 mt-1">
                            <CheckCircle2 className="h-3 w-3" /> Ready to upload
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Click or drag & drop your banner image</p>
                        <p className="text-xs text-muted-foreground mt-1">Square format recommended • PNG/JPG/WebP • Max 2MB</p>
                      </div>
                    )}
                  </div>
                  {fieldErrors.banner && <p className="text-xs text-red-500 mt-1">{fieldErrors.banner}</p>}
                </div>

                {/* UTR Number */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-utr">
                    UPI Transaction / Reference Number (UTR) <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ad-utr"
                    type="text"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="e.g. T2410291234567890"
                    className={`w-full rounded-xl border bg-background px-3 py-2.5 text-sm font-mono outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${
                      fieldErrors.utrNumber ? "border-red-500" : ""
                    }`}
                  />
                  {fieldErrors.utrNumber && <p className="text-xs text-red-500 mt-1">{fieldErrors.utrNumber}</p>}
                  <p className="text-xs text-muted-foreground mt-1">Find this in your UPI app under transaction history</p>
                </div>

                {/* Payment Screenshot */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5" htmlFor="ad-payment">
                    Payment Screenshot <span className="text-red-500">*</span>
                    <span className="text-muted-foreground font-normal ml-1">(PNG/JPG/PDF, max 5MB)</span>
                  </label>
                  <div className={`relative rounded-xl border-2 border-dashed ${fieldErrors.payment ? "border-red-500" : "border-muted-foreground/30"} p-4 hover:border-primary/50 transition-colors`}>
                    <input
                      id="ad-payment"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      onChange={handlePaymentChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    {paymentFile ? (
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                          <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{paymentFile.name}</p>
                          <p className="text-xs text-muted-foreground">{(paymentFile.size / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Upload your UPI payment screenshot</p>
                        <p className="text-xs text-muted-foreground mt-1">PNG/JPG/WebP/PDF • Max 5MB • Stored securely</p>
                      </div>
                    )}
                  </div>
                  {fieldErrors.payment && <p className="text-xs text-red-500 mt-1">{fieldErrors.payment}</p>}
                </div>

                {/* Agreement */}
                <div>
                  <label className={`flex items-start gap-3 cursor-pointer ${fieldErrors.agreed ? "text-red-500" : ""}`}>
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border accent-primary"
                    />
                    <span className="text-xs text-muted-foreground leading-relaxed">
                      I confirm I have the right to promote this company and the uploaded creative, and I understand that submission does not guarantee approval or guarantee any specific reach, Google rankings, or impressions.
                    </span>
                  </label>
                  {fieldErrors.agreed && <p className="text-xs text-red-500 mt-1">{fieldErrors.agreed}</p>}
                </div>

                {/* Submit Error */}
                {submitError && (
                  <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/5 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" />
                    <p className="text-sm text-red-600 dark:text-red-400">{submitError}</p>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-sm hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Rocket className="h-4 w-4" />
                      Submit Ad Request
                    </>
                  )}
                </button>

                <p className="text-xs text-muted-foreground text-center">
                  Your ad will not go live until we manually verify payment and approve your creative. You&apos;ll receive an email confirmation.
                </p>
              </form>

              {/* Right: Payment Panel */}
              <div className="space-y-5">
                {/* Order Summary */}
                <div className="rounded-2xl border bg-muted/30 p-4">
                  <h3 className="text-sm font-bold mb-3">Order Summary</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Plan</span>
                      <span className="font-semibold">{selectedPlan.label}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duration</span>
                      <span className="font-semibold">{selectedPlan.days} day{selectedPlan.days > 1 ? "s" : ""}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2 mt-2">
                      <span className="font-bold">Total</span>
                      <span className="text-xl font-extrabold text-primary">₹{selectedPlan.price}</span>
                    </div>
                  </div>
                </div>

                {/* UPI QR Code */}
                <div className="rounded-2xl border bg-white dark:bg-card p-4 text-center">
                  <p className="text-xs font-semibold text-muted-foreground mb-3">Scan to Pay ₹{selectedPlan.price}</p>
                  <div className="relative mx-auto w-48 h-48">
                    <Image
                      src="/upi-qr.jpg"
                      alt={`UPI QR code to pay ₹${selectedPlan.price} for ${selectedPlan.label}`}
                      fill
                      className="object-contain"
                      priority
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-3">
                    Pay using <strong>Google Pay, PhonePe, Paytm, Navi</strong> or any UPI app
                  </p>
                </div>

                {/* UPI ID Copy */}
                <div className="rounded-2xl border bg-muted/30 p-4">
                  <p className="text-xs font-semibold mb-2">UPI ID</p>
                  <div className="flex items-center gap-2 rounded-xl border bg-background px-3 py-2">
                    <code className="flex-1 text-xs font-mono truncate">{UPI_ID}</code>
                    <button
                      onClick={handleCopyUPI}
                      className="shrink-0 p-1.5 rounded-lg hover:bg-muted transition-colors"
                      aria-label="Copy UPI ID"
                    >
                      {upiCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                  {upiCopied && <p className="text-xs text-emerald-600 mt-1">Copied!</p>}
                </div>

                {/* Pay via UPI app link */}
                <a
                  href={upiPaymentLink}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border bg-primary/10 text-primary font-semibold text-sm hover:bg-primary/20 transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open UPI App to Pay ₹{selectedPlan.price}
                </a>

                <p className="text-[10px] text-muted-foreground text-center leading-relaxed">
                  After payment, upload the screenshot and enter your UTR number in the form.
                  Your ad will only go live after manual payment verification.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ─── Success State ─── */}
      {formStep === "success" && submitResult && (
        <section className="mb-16">
          <div className="rounded-3xl border bg-emerald-500/5 border-emerald-500/30 p-8 sm:p-12 max-w-2xl mx-auto text-center">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-emerald-500/10 mb-4">
              <CheckCircle2 className="h-8 w-8 text-emerald-500" />
            </div>
            <h2 className="text-2xl font-bold">Ad Request Submitted!</h2>
            <p className="text-muted-foreground mt-2 text-sm">
              Your request ID is <strong>{submitResult.requestId}</strong>. We&apos;ll review your payment and creative and notify you at <strong>{contactEmail}</strong> once approved.
            </p>
            <div className="mt-6 p-4 rounded-xl bg-muted/50 text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-semibold">{selectedPlan?.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-semibold">₹{selectedPlan?.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="text-amber-600 font-semibold">Pending Payment Review</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4 italic">
              Note: Submission does not confirm successful payment. Your ad will only go live after manual verification by the platform team.
            </p>
            <button
              onClick={() => { setFormStep("plans"); setSelectedPlan(null); setSubmitResult(null); }}
              className="mt-6 inline-flex items-center gap-2 rounded-xl border bg-card px-6 py-2.5 text-sm font-semibold hover:bg-accent transition-colors"
            >
              Back to Plans
            </button>
          </div>
        </section>
      )}

      {/* ─── Existing Advertising Plans ─── */}
      <section className="border-t pt-12 mb-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold">Premium Advertising Packages</h2>
          <p className="text-sm text-muted-foreground mt-1">
            For deeper, long-term visibility across Central India&apos;s tech ecosystem.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {EXISTING_PLANS.map((plan) => (
            <div
              key={plan.title}
              className={`p-6 sm:p-8 rounded-2xl border bg-card flex flex-col justify-between relative shadow-sm hover:shadow-md transition-all ${
                plan.popular ? "border-primary ring-2 ring-primary/20" : ""
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider rounded-full shadow-sm">
                  Most Popular
                </span>
              )}

              <div>
                <plan.icon className="h-8 w-8 text-primary mb-3" />
                <h3 className="text-xl font-bold">{plan.title}</h3>
                <p className="text-xs text-muted-foreground mt-1 min-h-[36px]">{plan.description}</p>

                <div className="my-6">
                  <span className="text-3xl font-extrabold">{plan.price}</span>
                  <span className="text-xs text-muted-foreground ml-1.5">{plan.period}</span>
                </div>

                <div className="space-y-2.5 pt-4 border-t text-xs">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-start gap-2 text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-8">
                <Link
                  href={plan.href}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold text-xs transition-colors shadow-sm ${
                    plan.popular
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border hover:bg-accent"
                  }`}
                >
                  {plan.cta} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

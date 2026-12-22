"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Mail, MapPin, MessageSquare, Send, CheckCircle2 } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SITE } from "@/lib/constants";

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@centralindiatech.com";

function ContactFormInner() {
  const searchParams = useSearchParams();
  const initialSubject = searchParams.get("subject") || "general";
  const listingRef = searchParams.get("listing") || "";

  const [subject, setSubject] = React.useState(
    ["general", "partnership", "sponsorship", "data"].includes(initialSubject)
      ? initialSubject
      : "general"
  );
  const [message, setMessage] = React.useState(
    listingRef ? `Regarding listing: ${listingRef}\n\n` : ""
  );
  const [sent, setSent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 600);
  };

  return (
    <div className="container-page py-8 max-w-3xl mx-auto">
      <Breadcrumbs items={[{ label: "Contact" }]} />

      <div className="my-8 text-center space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          Get in Touch
        </h1>
        <p className="text-muted-foreground text-sm max-w-lg mx-auto">
          Have feedback, want to partner with {SITE.name}, advertise across Nagpur, Indore, or Bhopal, or submit a data correction? We would love to hear from you.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-6 mb-8 text-sm">
        <div className="p-4 rounded-xl border bg-card text-center space-y-1">
          <Mail className="h-5 w-5 text-primary mx-auto mb-2" />
          <p className="font-semibold text-xs">Email Us</p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-muted-foreground text-xs hover:text-primary transition-colors break-all"
          >
            {CONTACT_EMAIL}
          </a>
        </div>
        <div className="p-4 rounded-xl border bg-card text-center space-y-1">
          <MapPin className="h-5 w-5 text-primary mx-auto mb-2" />
          <p className="font-semibold text-xs">Coverage</p>
          <p className="text-muted-foreground text-xs">Nagpur, Indore &amp; Bhopal, India</p>
        </div>
        <div className="p-4 rounded-xl border bg-card text-center space-y-1">
          <MessageSquare className="h-5 w-5 text-primary mx-auto mb-2" />
          <p className="font-semibold text-xs">Editorial &amp; Corrections</p>
          <p className="text-muted-foreground text-xs">Company, job &amp; event updates</p>
        </div>
      </div>

      {sent ? (
        <div className="p-8 rounded-2xl border bg-card text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold">Inquiry Prepared</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Thank you for reaching out to {SITE.name}. For urgent updates or direct follow-up, you can also email us at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">
              {CONTACT_EMAIL}
            </a>.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-2xl border bg-card shadow-sm space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold block mb-1.5" htmlFor="contact-name">
                Your Name *
              </label>
              <input
                id="contact-name"
                type="text"
                required
                placeholder="e.g. Anand"
                className="w-full px-3.5 py-2 text-sm rounded-xl border bg-background outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1.5" htmlFor="contact-email">
                Email Address *
              </label>
              <input
                id="contact-email"
                type="email"
                required
                placeholder="you@domain.com"
                className="w-full px-3.5 py-2 text-sm rounded-xl border bg-background outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1.5" htmlFor="contact-subject">
              Subject *
            </label>
            <select
              id="contact-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border bg-background outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="general">General Feedback or Suggestion</option>
              <option value="partnership">Incubator / University Partnership</option>
              <option value="sponsorship">Promotions &amp; Advertising Inquiries</option>
              <option value="data">Data Correction or Listing Update</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1.5" htmlFor="contact-message">
              Message *
            </label>
            <textarea
              id="contact-message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help?"
              className="w-full px-3.5 py-2 text-sm rounded-xl border bg-background outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all shadow-md disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Message"} <Send className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}

export default function ContactPage() {
  return (
    <React.Suspense
      fallback={
        <div className="container-page py-16 text-center text-sm text-muted-foreground">
          Loading contact form...
        </div>
      }
    >
      <ContactFormInner />
    </React.Suspense>
  );
}

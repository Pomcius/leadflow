"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { BUDGET_OPTIONS, SERVICE_OPTIONS, TIMELINE_OPTIONS } from "@/lib/constants";
import { InquiryInputSchema } from "@/lib/schemas";

interface FormState {
  fullName: string;
  email: string;
  company: string;
  phone: string;
  serviceRequested: string;
  budgetRange: string;
  timeline: string;
  message: string;
  consent: boolean;
  honeypot: string;
}

const INITIAL_STATE: FormState = {
  fullName: "",
  email: "",
  company: "",
  phone: "",
  serviceRequested: "",
  budgetRange: "",
  timeline: "",
  message: "",
  consent: false,
  honeypot: "",
};

type Status = "idle" | "submitting" | "success" | "error";

export function InquiryForm() {
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const honeypotId = useId();

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const parsed = InquiryInputSchema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Partial<Record<keyof FormState, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormState;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setStatus("submitting");

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setStatus("error");
        setServerError(payload?.error?.message ?? "Something went wrong. Please try again.");
        return;
      }

      setStatus("success");
      setForm(INITIAL_STATE);
    } catch {
      setStatus("error");
      setServerError("We couldn't reach the server. Check your connection and try again.");
    }
  }

  if (status === "success") {
    return (
      <div className="border-border bg-surface mt-8 flex flex-col items-center gap-3 rounded-lg border px-6 py-12 text-center">
        <CheckCircle2 className="text-success size-10" aria-hidden />
        <h2 className="text-lg font-semibold">Thanks - your inquiry was received</h2>
        <p className="text-foreground-muted max-w-sm text-sm">
          A member of the team will review it and get back to you personally. Nothing is sent automatically
          without a human reviewing it first.
        </p>
        <Button variant="secondary" size="sm" onClick={() => setStatus("idle")}>
          Submit another inquiry
        </Button>
      </div>
    );
  }

  return (
    <form className="mt-8 flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <Banner tone="danger" aria-live="assertive">
          {serverError}
        </Banner>
      )}

      {/* Honeypot: hidden from real visitors, only a bot filling every field will populate this. */}
      <div className="absolute top-auto -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor={honeypotId}>Leave this field blank</label>
        <input
          id={honeypotId}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={form.honeypot}
          onChange={(e) => update("honeypot", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field id="fullName" label="Full name" error={errors.fullName}>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            required
            invalid={Boolean(errors.fullName)}
            value={form.fullName}
            onChange={(e) => update("fullName", e.target.value)}
          />
        </Field>
        <Field id="email" label="Email address" error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            invalid={Boolean(errors.email)}
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
          />
        </Field>
        <Field id="company" label="Company" optional error={errors.company}>
          <Input
            id="company"
            name="company"
            autoComplete="organization"
            value={form.company}
            onChange={(e) => update("company", e.target.value)}
          />
        </Field>
        <Field id="phone" label="Phone number" optional error={errors.phone}>
          <Input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
          />
        </Field>
        <Field id="serviceRequested" label="Requested service" error={errors.serviceRequested}>
          <Select
            id="serviceRequested"
            name="serviceRequested"
            required
            invalid={Boolean(errors.serviceRequested)}
            value={form.serviceRequested}
            onChange={(e) => update("serviceRequested", e.target.value)}
          >
            <option value="" disabled>
              Select a service
            </option>
            {SERVICE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="budgetRange" label="Estimated budget" error={errors.budgetRange}>
          <Select
            id="budgetRange"
            name="budgetRange"
            required
            invalid={Boolean(errors.budgetRange)}
            value={form.budgetRange}
            onChange={(e) => update("budgetRange", e.target.value)}
          >
            <option value="" disabled>
              Select a range
            </option>
            {BUDGET_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="timeline" label="Desired timeline" error={errors.timeline} className="sm:col-span-2">
          <Select
            id="timeline"
            name="timeline"
            required
            invalid={Boolean(errors.timeline)}
            value={form.timeline}
            onChange={(e) => update("timeline", e.target.value)}
          >
            <option value="" disabled>
              Select a timeline
            </option>
            {TIMELINE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        id="message"
        label="Tell us about your project"
        error={errors.message}
        hint="At least 20 characters."
      >
        <Textarea
          id="message"
          name="message"
          required
          rows={5}
          invalid={Boolean(errors.message)}
          value={form.message}
          onChange={(e) => update("message", e.target.value)}
        />
      </Field>

      <div className="flex flex-col gap-1.5">
        <label className="text-foreground flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="border-border-strong mt-0.5 size-4 rounded"
            checked={form.consent}
            aria-invalid={Boolean(errors.consent) || undefined}
            onChange={(e) => update("consent", e.target.checked)}
          />
          <span>
            I consent to being contacted about this inquiry and understand my details will be reviewed by a
            human before any response is sent. See our data-retention notes for details.
          </span>
        </label>
        {errors.consent && (
          <p role="alert" className="text-danger text-xs font-medium">
            {errors.consent}
          </p>
        )}
      </div>

      <Button type="submit" disabled={status === "submitting"} className="self-start">
        {status === "submitting" && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {status === "submitting" ? "Submitting..." : "Submit inquiry"}
      </Button>
    </form>
  );
}

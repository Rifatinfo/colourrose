"use client";

import { useEffect, useMemo, useState } from "react";
import { BotIcon, CheckIcon, Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";

import * as api from "@/services/support/support";
import type { WindeeKnowledge as Knowledge } from "@/services/support/support";

const EMPTY: Knowledge = {
  about: "",
  delivery: "",
  returns: "",
  payment: "",
  hours: "",
  extra: "",
  faqs: [],
};

/** The free-text sections, in the order Windee reads them. Limits match the server. */
const FIELDS: {
  key: Exclude<keyof Knowledge, "faqs">;
  label: string;
  hint: string;
  placeholder: string;
  max: number;
  rows: number;
}[] = [
  {
    key: "about",
    label: "About the shop",
    hint: "Who you are and what you sell.",
    placeholder: "Colourrose is a Bangladeshi fashion brand for men, women and kids…",
    max: 1500,
    rows: 3,
  },
  {
    key: "delivery",
    label: "Delivery",
    hint: "How long delivery takes and how it works. Charges come from Settings automatically.",
    placeholder: "Inside Dhaka: 1–2 days. Outside Dhaka: 3–5 days. We deliver through Steadfast and Pathao…",
    max: 1500,
    rows: 3,
  },
  {
    key: "returns",
    label: "Returns and exchanges",
    hint: "Your policy. Without this, Windee sends returns questions to the team.",
    placeholder: "Exchanges within 7 days of delivery, unworn with tags. Refunds within 5 working days…",
    max: 1500,
    rows: 3,
  },
  {
    key: "payment",
    label: "Payment",
    hint: "Ways customers can pay.",
    placeholder: "Cash on delivery, bKash, Nagad and cards through SSLCommerz…",
    max: 1000,
    rows: 2,
  },
  {
    key: "hours",
    label: "Opening hours and contact",
    hint: "Shop or support hours, showroom address.",
    placeholder: "Support: Sat–Thu, 10am–8pm. Showroom: House 12, Road 5, Dhanmondi…",
    max: 600,
    rows: 2,
  },
  {
    key: "extra",
    label: "Anything else",
    hint: "Size advice, care instructions, current offers — whatever customers often ask.",
    placeholder: "Our t-shirts run slightly large; most customers size down…",
    max: 3000,
    rows: 4,
  },
];

const MAX_FAQS = 40;

const label = "block text-[12.5px] font-medium text-[#1b2033]";
const input =
  "w-full rounded-lg border border-[#e0e3ea] bg-white px-3 py-2 text-[12.5px] leading-relaxed text-[#1b2033] outline-none transition-colors placeholder:text-[#b3b9c6] focus:border-[#1b2033]";

/**
 * Windee knowledge: what the team tells the chatbot about the shop.
 *
 * Saved text is read into Windee's instructions on its next reply, so a change
 * here is live straight away. Prices, stock and order details are not set
 * here — Windee always reads those from the live catalogue and orders.
 */
export function WindeeKnowledge() {
  const [saved, setSaved] = useState<Knowledge>(EMPTY);
  const [draft, setDraft] = useState<Knowledge>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .getWindeeKnowledge()
      .then((data) => {
        if (!alive) return;
        const value = { ...EMPTY, ...data, faqs: data?.faqs ?? [] };
        setSaved(value);
        setDraft(value);
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const dirty = useMemo(() => JSON.stringify(saved) !== JSON.stringify(draft), [saved, draft]);

  // A half-filled question would be rejected by the server; say so up front.
  const incompleteFaq = draft.faqs.findIndex((f) => !f.question.trim() || !f.answer.trim());

  const save = async () => {
    if (incompleteFaq !== -1) {
      setError(`Question ${incompleteFaq + 1} needs both a question and an answer.`);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const data = await api.saveWindeeKnowledge(draft);
      const value = { ...EMPTY, ...data };
      setSaved(value);
      setDraft(value);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2500);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const setFaq = (index: number, patch: Partial<Knowledge["faqs"][number]>) =>
    setDraft((d) => ({
      ...d,
      faqs: d.faqs.map((f, i) => (i === index ? { ...f, ...patch } : f)),
    }));

  if (loading) {
    return (
      <div className="space-y-3 rounded-xl border border-[#e8eaf0] bg-white p-5">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-16 animate-pulse rounded-lg bg-[#f4f5f8]" />
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#e8eaf0] bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f1f2f6] px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1EDFD] text-[#6B4EE6]">
            <BotIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-[14px] font-semibold text-[#1b2033]">Teach Windee about your shop</h2>
            <p className="mt-0.5 max-w-[620px] text-[12px] leading-relaxed text-[#6f7585]">
              Windee answers customers from what you write here, from its next reply on. Prices,
              stock, delivery charges and orders always come from the live shop, so you never type
              those here. Leave a section empty if it doesn&apos;t apply.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 px-5 py-5 @min-[900px]:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.key} className={field.key === "extra" ? "@min-[900px]:col-span-2" : ""}>
            <label htmlFor={`wk-${field.key}`} className={label}>
              {field.label}
            </label>
            <p className="mb-1.5 mt-0.5 text-[11.5px] text-[#8b93a7]">{field.hint}</p>
            <textarea
              id={`wk-${field.key}`}
              rows={field.rows}
              maxLength={field.max}
              value={draft[field.key]}
              placeholder={field.placeholder}
              onChange={(e) => setDraft((d) => ({ ...d, [field.key]: e.target.value }))}
              className={`${input} resize-y`}
            />
            <p className="mt-1 text-right text-[10.5px] text-[#b3b9c6]">
              {draft[field.key].length}/{field.max}
            </p>
          </div>
        ))}
      </div>

      <div className="border-t border-[#f1f2f6] px-5 py-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[13px] font-semibold text-[#1b2033]">Frequently asked questions</h3>
            <p className="mt-0.5 text-[11.5px] text-[#8b93a7]">
              Windee uses these answers when a customer asks something similar.
            </p>
          </div>
          <button
            type="button"
            disabled={draft.faqs.length >= MAX_FAQS}
            onClick={() =>
              setDraft((d) => ({ ...d, faqs: [...d.faqs, { question: "", answer: "" }] }))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e0e3ea] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1b2033] transition-colors hover:bg-[#f7f8fb] disabled:opacity-40"
          >
            <PlusIcon className="h-3.5 w-3.5" /> Add question
          </button>
        </div>

        {draft.faqs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#e0e3ea] px-4 py-6 text-center text-[12px] text-[#8b93a7]">
            No questions yet. Add the ones customers ask most.
          </p>
        ) : (
          <ol className="space-y-3">
            {draft.faqs.map((faq, index) => (
              <li key={index} className="rounded-lg border border-[#eef0f4] bg-[#fafbfc] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#8b93a7]">Question {index + 1}</span>
                  <button
                    type="button"
                    aria-label={`Remove question ${index + 1}`}
                    onClick={() =>
                      setDraft((d) => ({ ...d, faqs: d.faqs.filter((_, i) => i !== index) }))
                    }
                    className="rounded p-1 text-[#9aa1b1] transition-colors hover:bg-[#fdf0f0] hover:text-[#b21f1f]"
                  >
                    <Trash2Icon className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  aria-label={`Question ${index + 1}`}
                  value={faq.question}
                  maxLength={300}
                  placeholder="Do you have a showroom?"
                  onChange={(e) => setFaq(index, { question: e.target.value })}
                  className={`${input} mb-2`}
                />
                <textarea
                  aria-label={`Answer ${index + 1}`}
                  rows={2}
                  value={faq.answer}
                  maxLength={1500}
                  placeholder="Yes — House 12, Road 5, Dhanmondi, open 10am–9pm every day."
                  onChange={(e) => setFaq(index, { answer: e.target.value })}
                  className={`${input} resize-y`}
                />
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 rounded-b-xl border-t border-[#f1f2f6] bg-white/95 px-5 py-3 backdrop-blur">
        {error && <p className="mr-auto text-[12px] text-[#b21f1f]">{error}</p>}
        {justSaved && !dirty && (
          <span className="inline-flex items-center gap-1 text-[12px] text-[#047857]">
            <CheckIcon className="h-3.5 w-3.5" /> Saved — Windee uses this from its next reply
          </span>
        )}
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={() => setDraft(saved)}
          className="rounded-lg px-3 py-2 text-[12px] font-medium text-[#5b6274] transition-colors hover:bg-[#f7f8fb] disabled:opacity-40"
        >
          Discard changes
        </button>
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={() => void save()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b2033] px-4 py-2 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {saving && <Loader2Icon className="h-3.5 w-3.5 animate-spin" />}
          Save
        </button>
      </div>
    </div>
  );
}

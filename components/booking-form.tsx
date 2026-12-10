"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { wa, waBooking } from "@/lib/content";
import { sanitizeServiceNames } from "@/lib/service-catalog";
import { readSelection, writeSelection, SELECTION_EVENT } from "@/lib/selection";
import { ArrowUpRight, Check, Close, WhatsApp } from "./icons";
import { ServicePicker } from "./service-picker";

const fieldClass =
  "h-12 w-full min-w-0 rounded-[14px] border border-white/10 bg-white/[0.04] px-4 text-[16px] text-ink outline-none transition-colors placeholder:text-ink/55 focus:border-white/25";

export function BookingForm() {
  const [sent, setSent] = useState(false);
  const [waHref, setWaHref] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const sync = () => setPicked(sanitizeServiceNames(readSelection()));
    sync();
    window.addEventListener(SELECTION_EVENT, sync);
    return () => window.removeEventListener(SELECTION_EVENT, sync);
  }, []);

  const updatePicked = (next: string[]) => {
    const clean = sanitizeServiceNames(next);
    setPicked(clean);
    writeSelection(clean);
    if (error) setError("");
  };

  const removePicked = (title: string) => {
    updatePicked(picked.filter((item) => item !== title));
  };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const data = new FormData(event.currentTarget);

    // Honeypot: bots fill hidden fields, humans don't.
    if (String(data.get("company") ?? "").trim()) return;

    const name = String(data.get("name") ?? "")
      .replace(/\s+/g, " ")
      .trim();
    const phone = String(data.get("phone") ?? "")
      .replace(/[\r\n]+/g, " ")
      .trim();
    const comment = String(data.get("comment") ?? "").trim();

    if (name.length < 2) {
      setError("Укажите имя — как к вам обращаться.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Укажите телефон в формате +7 (___) ___-__-__.");
      return;
    }
    if (picked.length === 0) {
      setError("Выберите хотя бы одну услугу или «Другое / консультация».");
      return;
    }

    const message = [
      "Здравствуйте! Хочу записаться в Akrapro.",
      `Имя: ${name}`,
      `Телефон: ${phone}`,
      "Нужны услуги:",
      ...picked.map((item) => `• ${item}`),
      comment ? `Комментарий: ${comment}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const href = wa(message);
    setWaHref(href);

    const popup = window.open(href, "_blank");
    if (popup) {
      // Never let the opened tab keep a reference back to our page.
      try {
        popup.opener = null;
      } catch {
        // Some browsers already isolate the new tab.
      }
      setNotice("WhatsApp открыт в новой вкладке с готовым сообщением.");
      writeSelection([]);
      setPicked([]);
    } else {
      setNotice("Браузер заблокировал новую вкладку — откройте WhatsApp кнопкой ниже.");
    }

    setSent(true);
  }

  return (
    <div className="min-w-0 rounded-[24px] border border-white/10 bg-[#141416] p-5 sm:rounded-[28px] sm:p-8">
      <h3 className="text-[21px] font-semibold leading-tight text-ink sm:text-[23px]">
        Оставьте заявку
      </h3>
      <p className="mt-2 text-[14px] leading-[1.6] text-ink/50">
        Откроем WhatsApp с готовым сообщением. Подскажем по услуге, срокам и стоимости.
      </p>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-7">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block min-w-0">
            <span className="block text-[12.5px] font-medium text-ink/55">Имя</span>
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              placeholder="Как к вам обращаться"
              aria-invalid={error.includes("имя") || undefined}
              className={`mt-2 ${fieldClass}`}
            />
          </label>

          <label className="block min-w-0">
            <span className="block text-[12.5px] font-medium text-ink/55">Телефон</span>
            <input
              name="phone"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              pattern="[+0-9()\-\s]{7,20}"
              title="Телефон в формате +7 (___) ___-__-__"
              placeholder="+7 (___) ___-__-__"
              aria-invalid={error.includes("телефон") || undefined}
              className={`mt-2 ${fieldClass}`}
            />
          </label>
        </div>

        <div className="mt-5">
          <ServicePicker
            selected={picked}
            onChange={updatePicked}
            label="Какие услуги нужны?"
            hint="Можно выбрать несколько услуг из разных категорий."
          />

          {picked.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2" aria-label="Выбранные услуги">
              {picked.map((title) => (
                <span
                  key={title}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/[0.07] py-1.5 pl-3 pr-1.5 text-[12.5px] text-ink/80"
                >
                  <span className="truncate">{title}</span>
                  <button
                    type="button"
                    onClick={() => removePicked(title)}
                    aria-label={`Убрать ${title}`}
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-ink/40 transition-colors hover:bg-white/10 hover:text-ink"
                  >
                    <Close className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <label className="mt-5 block">
          <span className="block text-[12.5px] font-medium text-ink/55">Комментарий</span>
          <textarea
            name="comment"
            rows={3}
            maxLength={600}
            placeholder="Марка авто, что хотите сделать"
            className="mt-2 block w-full min-w-0 resize-none rounded-[14px] border border-white/10 bg-white/[0.04] px-4 py-3 text-[16px] text-ink outline-none transition-colors placeholder:text-ink/55 focus:border-white/25"
          />
        </label>

        {/* Honeypot — visually hidden, must stay empty. */}
        <div className="sr-only" aria-hidden="true">
          <label>
            Компания
            <input name="company" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-[12px] border border-red-400/25 bg-red-500/10 px-3.5 py-3 text-[13px] leading-[1.5] text-red-200"
          >
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary mt-5 w-full">
          {sent ? "Сформировать заявку ещё раз" : "Записаться"}
          {sent ? <Check className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
        </button>

        {sent && waHref && (
          <div
            role="status"
            className="mt-3 rounded-[16px] border border-emerald-400/20 bg-emerald-500/[0.08] p-4"
          >
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-emerald-200">
              <Check className="h-4 w-4" />
              Заявка сформирована
            </div>
            <p className="mt-1.5 text-[12.5px] leading-[1.55] text-ink/55">{notice}</p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm mt-3 w-full sm:w-auto"
            >
              <WhatsApp className="h-4 w-4" />
              Открыть WhatsApp
            </a>
          </div>
        )}

        <div className="mt-3 flex flex-col items-center justify-between gap-2 sm:flex-row">
          <span className="text-[12.5px] leading-[1.5] text-ink/50">
            Нажимая кнопку, вы соглашаетесь на обработку данных
          </span>
          <a
            href={waBooking}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[12.5px] text-ink/55 transition-colors hover:text-ink"
          >
            <WhatsApp className="h-3.5 w-3.5" />
            Написать напрямую
          </a>
        </div>
      </form>
    </div>
  );
}

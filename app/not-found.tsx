import Link from "next/link";
import { wa } from "@/lib/content";
import { ArrowUpRight, WhatsApp } from "@/components/icons";
import { Wordmark } from "@/components/wordmark";

export default function NotFound() {
  return (
    <main className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-base px-5">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-40" />
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,107,26,0.16) 0%, rgba(8,9,10,0) 70%)",
        }}
        aria-hidden
      />

      <div className="relative w-full max-w-3xl py-20 text-center">
        <Link href="/" className="mx-auto inline-block" aria-label="Akrapro Detailing — на главную">
          <Wordmark />
        </Link>

        <div className="eyebrow mt-14 text-muted-dark">Ошибка 404</div>
        <h1 className="display mt-3 text-[clamp(6.5rem,24vw,15rem)] leading-[0.8] tracking-[-0.06em] text-ink/10">
          404
        </h1>

        <p className="mx-auto mt-6 max-w-md text-[14px] leading-relaxed text-muted sm:text-[15px]">
          Такой страницы нет — возможно, она переехала или адрес набран с ошибкой. Вернитесь на
          главную или напишите нам.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn btn-primary w-full sm:w-auto">
            На главную
            <ArrowUpRight className="h-[18px] w-[18px]" />
          </Link>
          <a
            href={wa("Здравствуйте! Не нашёл нужную страницу на сайте Akrapro.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline w-full sm:w-auto"
          >
            <WhatsApp className="h-[18px] w-[18px]" />
            Написать в WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}

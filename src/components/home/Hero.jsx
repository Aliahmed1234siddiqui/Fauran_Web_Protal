import { useEffect, useMemo, useState } from "react";
import { Box, ChevronLeft, ChevronRight, Percent, Timer } from "lucide-react";
import { BRAND } from "../../utils/brand.js";
import { prefersReducedMotion } from "../../utils/capability.js";

function Slider({ slides }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || prefersReducedMotion()) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % slides.length), 6000);
    return () => clearInterval(id);
  }, [paused, slides.length]);

  return (
    <section aria-roledescription="carousel" aria-label="Highlights" className="relative overflow-hidden rounded-[22px] shadow-card" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
        {slides.map((s, idx) => (
          <div key={s.key} className={`hero-animated relative flex min-h-[260px] w-full shrink-0 items-center overflow-hidden bg-gradient-to-br ${s.bg} px-7 py-10 text-white sm:min-h-[340px] sm:px-14`} aria-hidden={idx !== i} role="group" aria-roledescription="slide">
            <div className={`relative z-10 max-w-md ${idx === i ? "animate-[rise_.7s_.1s_cubic-bezier(.2,.8,.2,1)_both]" : "opacity-0"}`}>
              <span className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">{s.tag}</span>
              <h2 className="text-[28px] font-extrabold leading-tight !text-white sm:text-[40px]">{s.title}</h2>
              <p className="mt-3 text-sm text-white/85 sm:text-base">{s.text}</p>
              <button onClick={s.action} tabIndex={idx === i ? 0 : -1} className="btn-amber btn-lg mt-6">{s.cta}</button>
            </div>
            <s.Icon aria-hidden className="float-slower absolute -right-8 -top-8 h-64 w-64 text-white/10 sm:right-12 sm:top-1/2 sm:h-80 sm:w-80 sm:-translate-y-1/2" strokeWidth={1.1} />
            <div aria-hidden className="float-slow absolute bottom-[-70px] right-[-40px] h-56 w-56 rounded-full bg-white/10" />
            <div aria-hidden className="float-slower absolute right-[34%] top-6 hidden h-16 w-16 rounded-full bg-white/15 sm:block" />
            <div aria-hidden className="float-slow absolute bottom-10 right-[22%] hidden h-8 w-8 rounded-full bg-white/20 sm:block" />
          </div>
        ))}
      </div>
      <button onClick={() => setI((i - 1 + slides.length) % slides.length)} className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/25 p-1.5 text-white hover:bg-black/40 sm:block" aria-label="Previous slide"><ChevronLeft size={18} /></button>
      <button onClick={() => setI((i + 1) % slides.length)} className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/25 p-1.5 text-white hover:bg-black/40 sm:block" aria-label="Next slide"><ChevronRight size={18} /></button>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
        {slides.map((s, idx) => <button key={s.key} onClick={() => setI(idx)} aria-label={`Slide ${idx + 1}`} aria-current={idx === i} className={`h-1.5 rounded-full transition-all ${idx === i ? "w-6 bg-white" : "w-1.5 bg-white/50"}`} />)}
      </div>
    </section>
  );
}

function PromoTile({ title, text, cta, onClick, Icon, className }) {
  return (
    <button onClick={onClick} className={`group relative flex min-h-[160px] flex-col items-start justify-center overflow-hidden rounded-[22px] p-6 text-left text-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-pop ${className}`}>
      <h3 className="text-xl font-extrabold !text-white">{title}</h3>
      <p className="mt-1 max-w-[16rem] text-sm text-white/85">{text}</p>
      <span className="mt-3 text-sm font-extrabold underline-offset-4 group-hover:underline">{cta} &rarr;</span>
      <Icon aria-hidden className="absolute -bottom-4 -right-3 h-28 w-28 text-white/15 transition group-hover:scale-110" strokeWidth={1.2} />
    </button>
  );
}

/** Banner slider on the left, two promo tiles on the right (stacked below on phones). */
export default function Hero({ etaMin, maxOff, onShopDeals, onStart, onOpen3D }) {
  const slides = useMemo(
    () => [
      { key: "fast", tag: "Quick delivery", title: <>Groceries in <em className="not-italic text-[#ffc4ad]">~{etaMin} minutes</em></>, text: `Fresh from ${BRAND}, delivered to your door.`, cta: "Start shopping", action: onStart, Icon: Timer, bg: "from-[#0f9488] via-[#0b766d] to-[#095e57]" },
      { key: "deals", tag: "Today's offers", title: maxOff > 0 ? <>Up to <em className="not-italic text-[#ffc4ad]">{maxOff}% off</em> today</> : <>Great prices, <em className="not-italic text-[#ffc4ad]">every day</em></>, text: "Pick up the best offers before they are gone.", cta: "See offers", action: onShopDeals, Icon: Percent, bg: "from-[#e8825a] via-[#f19a74] to-[#fdae8b]" },
    ],
    [etaMin, maxOff, onShopDeals, onStart]
  );
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Slider slides={slides} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <PromoTile title="Best offers" text={maxOff > 0 ? `Save up to ${maxOff}% on selected items.` : "Fresh deals added through the day."} cta="Shop offers" onClick={onShopDeals} Icon={Percent} className="bg-gradient-to-br from-[#e8825a] to-[#f4a07e]" />
        <PromoTile title="Walk the store in 3D" text="Step inside and pick items off the shelf." cta="Open Store View" onClick={onOpen3D} Icon={Box} className="bg-gradient-to-br from-[#0e6f65] to-[#083f39]" />
      </div>
    </div>
  );
}

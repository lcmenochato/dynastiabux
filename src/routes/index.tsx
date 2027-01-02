import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Plus, Minus, Trash2, User, Lock, Check, Loader2, Menu, ShoppingCart, Search, Star, Mail, MessageCircle, Crown, BadgeCheck } from "lucide-react";
import logoImg from "@/assets/logo.png.asset.json";
import rv17 from "@/assets/review-17.jpg.asset.json";
import rv18 from "@/assets/review-18.jpg.asset.json";
import rv19 from "@/assets/review-19.jpg.asset.json";
import rv20 from "@/assets/review-20.jpg.asset.json";
import rv21 from "@/assets/review-21.jpg.asset.json";
import banner from "@/assets/banner.png.asset.json";
import img700 from "@/assets/robux-700.png.asset.json";
import img1200 from "@/assets/robux-1200.png.asset.json";
import img1700 from "@/assets/robux-1700.png.asset.json";
import img2100 from "@/assets/robux-2100.png.asset.json";
import img3600 from "@/assets/robux-3600.png.asset.json";
import img4500 from "@/assets/robux-4500.png.asset.json";
import img7000 from "@/assets/robux-7000.png.asset.json";
import img10000 from "@/assets/robux-10000.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Kingdom Robux — Robux barato e entrega rápida" },
      { name: "description", content: "Compre Robux com os melhores preços do Brasil. 10% OFF na primeira compra." },
      { property: "og:title", content: "Kingdom Robux — Robux barato" },
      { property: "og:description", content: "Os melhores preços em Robux. 10% OFF na primeira compra." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const products = [
  { amount: 700, price: 0, old: 0, img: "/images/robux-700.png?v=prata-esgotado-20261029", soldOut: true },
  { amount: 1200, price: 19.9, old: 24, img: "/images/robux-1200.jpg?v=prata-20261029" },
  { amount: 1700, price: 24.9, old: 32, img: "/images/robux-1700.jpg?v=prata-20261029" },
  { amount: 2100, price: 29.9, old: 39, img: "/images/robux-2100.jpg?v=prata-20261029" },
  { amount: 3600, price: 44.9, old: 59, img: "/images/robux-3600.jpg?v=prata-20261029" },
  { amount: 4500, price: 59.9, old: 79, img: "/images/robux-4500.jpg?v=prata-20261029" },
  { amount: 7000, price: 89.9, old: 119, img: "/images/robux-7000.jpg?v=prata-20261029" },
  { amount: 10000, price: 119.9, old: 159, img: "/images/robux-10000.jpg?v=prata-20261029" },
];
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const digitsOnly = (v: string) => v.replace(/\D/g, "");
const maskDocument = (v: string) => {
  const d = digitsOnly(v).slice(0, 14);
  if (d.length <= 11) return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return d.replace(/(\d{2})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1/$2").replace(/(\d{4})(\d{1,2})$/, "$1-$2");
};
const maskPhone = (v: string) => {
  const d = digitsOnly(v).slice(0, 11);
  if (d.length <= 2) return d.length ? "(" + d : "";
  if (d.length <= 6) return "(" + d.slice(0,2) + ") " + d.slice(2);
  return "(" + d.slice(0,2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4);
};

function Reveal({ children, className = "" }: { children: import("react").ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShown(true);
        observer.disconnect();
      }
    }, { rootMargin: "0px 0px 100px 0px", threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`scroll-reveal ${shown ? "is-visible" : ""} ${className}`}>{children}</div>;
}


function ProductCard({ p, onAdd }: { p: (typeof products)[0]; onAdd: () => void }) {
  const soldOut = "soldOut" in p && p.soldOut;
  return (
    <div
      onClick={soldOut ? undefined : onAdd}
      onKeyDown={soldOut ? undefined : (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onAdd(); } }}
      role={soldOut ? undefined : "button"}
      tabIndex={soldOut ? undefined : 0}
      aria-label={soldOut ? undefined : `Comprar ${p.amount.toLocaleString("pt-BR")} Robux`}
      className={`relative flex flex-col w-60 sm:w-64 md:w-72 shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card shadow-gold ${soldOut ? "" : "cursor-pointer transition-shadow hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"}`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden">
        <img src={p.img} alt={`${p.amount} Robux`} width={1024} height={1536} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <img src="https://i.postimg.cc/YqXVCYZX/1797809225277.png" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full object-cover" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="font-display text-sm font-bold leading-tight">{p.amount.toLocaleString("pt-BR")} ROBUX</h3>
        <div className="flex items-center gap-1 text-primary">
          {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < (r.rating ?? 5) ? "fill-current" : "fill-transparent"}`} />)}
          <span className="ml-1 text-sm text-muted-foreground">({40 + p.amount % 97})</span>
        </div>
        <div className="mt-auto flex items-baseline gap-2">
          {soldOut ? (
            <span className="font-display text-xl font-extrabold text-muted-foreground">Esgotado</span>
          ) : (
            <>
              <span className="font-display text-xl font-extrabold text-primary">{brl(p.price)}</span>
              <span className="text-sm text-muted-foreground line-through">{brl(p.old)}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Logo({ big }: { big?: boolean }) {
  if (big) return <div className="flex h-32 w-60 max-w-full items-center justify-center overflow-hidden"><img src="https://i.postimg.cc/bN2y8Q5X/35-Sem-Titulo-20261230152407.png" alt="Kingdom Robux" className="h-full w-full object-contain" /></div>;
  return <img src="https://i.postimg.cc/bN2y8Q5X/35-Sem-Titulo-20261230152407.png" alt="Kingdom Robux" className="h-24 w-auto max-w-[320px] object-contain sm:h-28" />;
}

const reviews: { name: string; text: string; img?: string; rating?: number }[] = [
  { name: "gui_rbx", text: "Chegou certinho, olha meus robux aí! 5,7 mil na conta 🔥", img: "/images/review-17.jpg?v=20261016b" },
  { name: "nyx.dark", text: "Já comprei várias vezes, 27,3 mil robux e nunca tive problema!", img: "/images/review-18.jpg?v=20261016b" },
  { name: "davizinho", text: "18K na conta, entrega rapidinha. Melhor loja!", img: "/images/review-19.jpg?v=20261016b" },
  { name: "mari_cute", text: "Recebi meus robux em minutos, super confiável 💛", img: "/images/review-20.jpg?v=20261016b" },
  { name: "lari.rblx", text: "Caiu tudo certinho, já tô comprando roupa nova kkkk", img: "/images/review-21.jpg?v=20261016b" },
  { name: "manunana", text: "Melhorrrrr loja pqp não aguentava mais só golpe e golpe, recomendo pessoal" },
  { name: "igabriel", text: "Pedido demorou poucos minutos e meu robux caiu certinho, muito confiável!" },
  { name: "luana_rbx", text: "Preço muito bom, já comprei 3 vezes e sempre chega rápido." },
  { name: "pedrinho77", text: "Atendimento top no Discord, me ajudaram em tudo. Nota 10!" },
  { name: "julinhaxx", text: "Comprei 1.700 e chegou em menos de 10 minutos, amei demais!" },
  { name: "kauã_br", text: "Achei que era golpe mas veio certinho kkkk virei cliente fiel" },
  { name: "biazinha.rbx", text: "Melhor preço que achei, usei o cupom e ficou mais barato ainda." },
  { name: "matheusgamer", text: "Já é minha quinta compra, nunca tive problema. Recomendo!" },
  { name: "sofia_2012", text: "Suporte respondeu super rápido, entrega perfeita 💛" },
  { name: "lucasrblx", text: "Pix caiu na hora e os robux vieram logo depois. Top demais." },
  { name: "dB******yy", text: "Comprei 2 vezes com eles, top top topppp só queria deixar uma sugestão poderiam fazer um cupom de 50% de desconto de algum pacote de robux", rating: 4 },
];

const faqs = [
  { q: "Como posso saber que é confiável?", a: "Temos milhares de clientes satisfeitos e uma comunidade enorme no Discord. Confira as avaliações reais logo acima." },
  { q: "Em quanto tempo vou receber meu pedido?", a: "A maioria dos pedidos é entregue em poucos minutos após a confirmação do pagamento." },
  { q: "Posso cancelar minha compra após o pagamento?", a: "Se o pedido ainda não foi entregue, você pode solicitar o cancelamento pelo suporte. Veja nossa Política de reembolso." },
  { q: "Como entro em contato com o suporte?", a: "Pelo e-mail suporte@kingdomrobux.com ou pelo nosso servidor no Discord." },
];

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button onClick={() => setOpen(!open)} className="w-full rounded-3xl border border-border bg-card p-6 text-left shadow-gold">
      <div className="flex items-center justify-between gap-4">
        <span className="text-lg font-semibold">{q}</span>
        {open ? <Minus className="h-5 w-5 shrink-0 text-primary" /> : <Plus className="h-5 w-5 shrink-0 text-primary" />}
      </div>
      {open && <p className="mt-3 text-muted-foreground">{a}</p>}
    </button>
  );
}


function SupportPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerDocument, setCustomerDocument] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [order, setOrder] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const field = "mt-2 w-full rounded-2xl border border-white/10 bg-[#141414] px-4 py-4 text-white outline-none transition-colors focus:border-slate-400";
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = `Nome: ${name}\nE-mail: ${email}\nCódigo do pedido: ${order || "Não informado"}\nAssunto: ${subject}\n\nMensagem:\n${message}`;
    window.location.href = `mailto:suporte@kingdombuxoficial.com?subject=${encodeURIComponent("Suporte Kingdom Robux - " + subject)}&body=${encodeURIComponent(body)}`;
  };
  return (
    <main className="min-h-[75vh] bg-[#0b0b0c] px-5 pb-24 pt-10 text-white">
      <div className="mx-auto max-w-xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">ATENDIMENTO</p>
        <h1 className="mt-3 text-4xl font-semibold">Abrir ticket</h1>
        <p className="mt-5 leading-7 text-slate-400">Preencha os dados abaixo para entrar em contato com nossa equipe de suporte.</p>
        <form onSubmit={submit} className="mt-9 space-y-6 rounded-[2rem] border border-white/10 bg-[#161616] p-6 sm:p-9">
          <label className="block font-semibold">Nome<input className={field} value={name} onChange={e => setName(e.target.value)} required autoComplete="name" /></label>
          <label className="block font-semibold">E-mail<input className={field} type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
          <label className="block font-semibold">Código do pedido (opcional)<input className={field} value={order} onChange={e => setOrder(e.target.value)} placeholder="KING-..." /></label>
          <label className="block font-semibold">Assunto<input className={field} value={subject} onChange={e => setSubject(e.target.value)} required /></label>
          <label className="block font-semibold">Mensagem<textarea className={field + " min-h-40 resize-y"} value={message} onChange={e => setMessage(e.target.value)} required rows={5} /></label>
          <button type="submit" className="w-full rounded-2xl bg-gradient-to-r from-slate-300 via-white to-slate-400 px-6 py-4 text-lg font-bold text-[#17191c]">Enviar mensagem</button>
          <p className="text-center text-xs leading-5 text-slate-400">O botão abre seu aplicativo de e-mail com a mensagem preenchida. O envio é concluído no aplicativo de e-mail.</p>
        </form>
      </div>
    </main>
  );
}

function ReviewCarousel() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let previous = 0;
    const animate = (now: number) => {
      if (previous) {
        viewport.scrollLeft += Math.min(now - previous, 40) * 0.035;
        const loopWidth = track.scrollWidth / 2;
        if (loopWidth > 0 && viewport.scrollLeft >= loopWidth) {
          viewport.scrollLeft -= loopWidth;
        }
      }
      previous = now;
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      ref={viewportRef}
      aria-label="Avaliações de clientes"
      className="pointer-events-none -mx-4 mt-8 overflow-hidden px-4 pb-4"
      style={{ maskImage: "linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)", WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)" }}
    >
      <div ref={trackRef} className="flex w-max gap-5">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 gap-5">
            {reviews.map((r) => (
              <div key={r.name} className="min-h-56 w-72 shrink-0 rounded-3xl border border-border bg-card p-6 opacity-95 shadow-gold">
                <div className="flex items-center justify-between">
                  <p className="font-display text-lg font-bold">{r.name}</p>
                  <div className="flex text-primary">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}</div>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">{r.text}</p>
                {r.img && <img src={r.img} alt={`Robux recebidos por ${r.name}`} loading="lazy" className="mt-4 aspect-[4/3] w-full rounded-2xl border border-border object-cover" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Index() {
  const [items, setItems] = useState<Record<number, number>>({});
  const [view, setView] = useState<"home" | "checkout" | "pix" | "support">("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const cart = Object.values(items).reduce((a, b) => a + b, 0);
  const add = (amount: number) => { setItems((it) => ({ ...it, [amount]: (it[amount] || 0) + 1 })); setView("checkout"); window.scrollTo(0, 0); };
  const [q, setQ] = useState("");
  const list = products.filter((p) => `${p.amount} robux`.includes(q.toLowerCase().replace(/\./g, "")));
  const productScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = productScrollRef.current;
    if (!el || list.length === 0) return;
    el.scrollLeft = el.scrollWidth / 3;
  }, [q, view]);
  useEffect(() => {
    if (view !== "home" || list.length === 0) return;
    const el = productScrollRef.current;
    if (!el) return;
    let frame = 0;
    let previous = 0;
    let pausedUntil = 0;
    const pause = () => { pausedUntil = performance.now() + 3500; };
    el.addEventListener("pointerdown", pause);
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("wheel", pause, { passive: true });
    const animate = (now: number) => {
      if (previous && now - previous < 150 && now > pausedUntil && !document.hidden) {
        el.scrollLeft += (now - previous) * 0.045;
      }
      previous = now;
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerdown", pause);
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("wheel", pause);
    };
  }, [q, view]);

  const loopProductScroll = () => {
    const el = productScrollRef.current;
    if (!el || list.length === 0) return;
    const third = el.scrollWidth / 3;
    if (el.scrollLeft < third * 0.5) el.scrollLeft += third;
    else if (el.scrollLeft > third * 1.5) el.scrollLeft -= third;
  };
  const marquee = <>👑 KINGDOM ROBUX — 10% OFF NA SUA PRIMEIRA COMPRA!　　</>;

  return (
    <div className="min-h-screen bg-kingdom font-sans">
      
      <div className="kingdom-snowfall" aria-hidden="true" />
      <div className="overflow-hidden bg-gold py-2 text-primary-foreground">
        <div className="flex w-max animate-marquee whitespace-pre font-display text-sm font-extrabold">
          {Array.from({ length: 6 }, (_, i) => <span key={i}>{marquee}</span>)}
        </div>
      </div>

      <header className="relative z-10 border-b-2 border-primary/60 bg-background/90 px-4 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <button type="button" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><Menu className="h-7 w-7" /></button>
          <button onClick={() => setView("home")} aria-label="Início" className="flex min-w-0 items-center justify-center"><img src="https://i.postimg.cc/bN2y8Q5X/35-Sem-Titulo-20261230152407.png" alt="Kingdom Robux" className="h-20 w-auto max-w-[270px] object-contain sm:h-24" /></button>
          <button onClick={() => setView("checkout")} aria-label="Carrinho" className="relative grid h-12 w-12 place-items-center rounded-full bg-gold text-primary-foreground shadow-gold">
            <ShoppingCart className="h-5 w-5" />
            {cart > 0 && <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-foreground text-xs font-bold text-background">{cart}</span>}
          </button>
        </div>
        <div className={`mx-auto max-w-6xl overflow-hidden transition-[max-height,opacity,margin] duration-500 ease-in-out ${menuOpen ? "mt-4 max-h-64 opacity-100" : "mt-0 max-h-0 opacity-0 pointer-events-none"}`} aria-hidden={!menuOpen}>
          <nav className="flex flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#25282d] text-white shadow-xl" aria-label="Menu de navegação">
            <button type="button" className="border-b border-white/10 px-6 py-4 text-left font-semibold hover:bg-white/10" onClick={() => { setMenuOpen(false); setView("home"); window.scrollTo(0, 0); }}>Início</button>
            <button type="button" className="border-b border-white/10 px-6 py-4 text-left font-semibold hover:bg-white/10" onClick={() => { setMenuOpen(false); setView("support"); window.scrollTo(0, 0); }}>Suporte</button>
            <button type="button" className="px-6 py-4 text-left font-semibold hover:bg-white/10" onClick={() => { setMenuOpen(false); document.getElementById("politicas-kingdom")?.scrollIntoView({ behavior: "smooth" }); }}>Termos</button>
          </nav>
        </div>
        <div className="mx-auto mt-4 flex max-w-6xl items-center rounded-full border border-border bg-muted pl-5 pr-1.5">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produtos..." className="flex-1 bg-transparent py-3 outline-none placeholder:text-muted-foreground" />
          <span className="grid h-10 w-10 place-items-center rounded-full bg-gold text-primary-foreground"><Search className="h-5 w-5" /></span>
        </div>
      </header>

      {view === "support" ? (
        <SupportPage />
      ) : view !== "home" ? (
        <Checkout view={view} setView={setView} items={items} setItems={setItems} onAdd={add} />
      ) : (<>

      <div className="banner-light-frame mx-auto w-full max-w-6xl">
        <div className="banner-light-bar" aria-hidden="true"><span /></div>
        <img src="https://i.postimg.cc/XYfnBn3r/IMG-20261230-WA0081.jpg" alt="Kingdom Robux — banner de Natal" className="block h-[165px] w-full object-cover object-center sm:h-[195px] lg:h-[240px]" />
        <div className="banner-light-bar" aria-hidden="true"><span /></div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-12 pt-6">
        <h2 className="font-display text-4xl font-extrabold text-gold-grad">Promoções</h2>
        <div className="mt-2 h-1 w-48 rounded-full bg-gold" />
        <div ref={productScrollRef} onScroll={loopProductScroll} className="-mx-4 mt-8 flex gap-5 overflow-x-auto px-4 pb-4">
          {(list.length ? [0, 1, 2].flatMap((copy) => list.map((p) => ({ p, copy }))) : []).map(({ p, copy }) => <ProductCard key={`${copy}-${p.amount}`} p={p} onAdd={() => add(p.amount)} />)}
          {list.length === 0 && <p className="text-muted-foreground">Nenhum produto encontrado.</p>}
        </div>

        <Reveal><section className="mt-16 text-center">
          <h2 className="font-display text-3xl font-extrabold">
            Somos quase <span className="text-gold-grad">200 mil seguidores</span>
          </h2>
          <div className="mx-auto mt-3 h-1 w-64 rounded-full bg-gold" />
          <p className="mx-auto mt-5 max-w-md text-lg text-muted-foreground">
            Venha fazer parte da nossa comunidade. O que você está esperando?
          </p>
          <div className="mx-auto mt-8 max-w-md overflow-hidden rounded-2xl border-2 border-primary">
            <img src="https://i.postimg.cc/DZpq2P56/file-000000007ec0820e8028a62b890adbbb.png" alt="Perfil Kingdom Robux" className="block h-auto w-full" loading="lazy" />
          </div>
        </section></Reveal>

        <Reveal><section className="mt-20">
          <h2 className="font-display text-4xl font-extrabold text-gold-grad">Últimas avaliações</h2>
          <div className="mt-2 h-1 w-48 rounded-full bg-gold" />
          <ReviewCarousel />
        </section></Reveal>

        <Reveal><section className="mt-20">
          <h2 className="text-center font-display text-5xl font-extrabold text-gold-grad">Perguntas Frequentes</h2>
          <div className="mx-auto mt-3 h-1 w-64 rounded-full bg-gold" />
          <div className="mx-auto mt-8 max-w-3xl space-y-5">
            {faqs.map((f) => <Faq key={f.q} {...f} />)}
          </div>
        </section></Reveal>
      </main>
      </>)}

      <div className="fixed bottom-5 right-5 z-50">            <a href="https://discord.gg/KwD6GuqdEJ" target="_blank" rel="noopener noreferrer" aria-label="Entrar no servidor Discord da Kingdom" className="kingdom-discord-link kingdom-discord-floating inline-flex items-center justify-center">
              <span className="kingdom-discord-pulse" aria-hidden="true">
                <span className="kingdom-discord-ring kingdom-discord-ring-one" />
                <span className="kingdom-discord-ring kingdom-discord-ring-two" />
                <span className="kingdom-discord-ring kingdom-discord-ring-three" />
                <span className="kingdom-discord-orb">
                  <svg viewBox="0 0 127.14 96.36" role="img" aria-label="Discord" className="h-7 w-7" fill="currentColor">
                    <path d="M107.7 8.07A105.15 105.15 0 0 0 81.47 0a72.06 72.06 0 0 0-3.36 6.95 97.68 97.68 0 0 0-29.1 0A72.37 72.37 0 0 0 45.65 0a105.89 105.89 0 0 0-26.25 8.09C2.78 32.65-1.71 56.6.54 80.2a105.73 105.73 0 0 0 32.12 16.16 77.7 77.7 0 0 0 6.89-11.16 68.42 68.42 0 0 1-10.85-5.18c.91-.67 1.8-1.37 2.66-2.08 20.91 9.78 43.59 9.78 64.25 0 .87.71 1.76 1.41 2.67 2.08a68.68 68.68 0 0 1-10.87 5.19 77.1 77.1 0 0 0 6.89 11.15A105.25 105.25 0 0 0 126.52 80.2c2.64-27.36-4.52-51.09-18.82-72.13ZM42.45 65.69c-6.27 0-11.43-5.76-11.43-12.82s5.05-12.82 11.43-12.82 11.54 5.81 11.43 12.82c0 7.06-5.05 12.82-11.43 12.82Zm42.24 0c-6.27 0-11.43-5.76-11.43-12.82s5.05-12.82 11.43-12.82 11.54 5.81 11.43 12.82c0 7.06-5.05 12.82-11.43 12.82Z" />
                  </svg>
                </span>
              </span>
              
            </a></div>

      <footer className="border-t-2 border-primary/60 px-6 py-12">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3">
          <div className="flex flex-col items-center gap-3 md:items-start">
            <img src="https://i.postimg.cc/Sj0DPhFQ/selo-(2).png" alt="Selo de segurança" loading="lazy" className="h-auto max-h-40 w-auto max-w-[90%] object-contain" />
            <img src="https://i.postimg.cc/Sj0DPhFS/ra1000.webp" alt="Selo RA1000" loading="lazy" className="h-auto max-h-24 w-auto max-w-[75%] object-contain" />
          </div>
          <div>
            <h4 className="font-bold tracking-widest text-primary">ATENDIMENTO AO CLIENTE</h4>
            <p className="mt-4 flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" /> suporte@kingdomrobux.com</p>

          </div>
          <div>
            <h4 id="politicas-kingdom" className="font-bold tracking-widest text-primary">POLÍTICAS</h4>
            <ul className="mt-4 space-y-3 text-muted-foreground">
              <li>Sobre nós</li><li>Termos de serviço</li><li>Política de reembolso</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}

type Items = Record<number, number>;
function Checkout({ view, setView, items, setItems, onAdd }: { view: "checkout" | "pix"; setView: (v: "home" | "checkout" | "pix") => void; items: Items; setItems: (f: (i: Items) => Items) => void; onAdd: (a: number) => void }) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loadingPix, setLoadingPix] = useState(false);
  const [pixError, setPixError] = useState("");
  const [payment, setPayment] = useState<{id:string;code:string;qr:string;amount:number}|null>(null);
  const [paid, setPaid] = useState(false);
  const [pixCopied, setPixCopied] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [msg, setMsg] = useState("");
  const lines = products.filter((p) => items[p.amount]);
  const subtotal = lines.reduce((t, p) => t + p.price * (items[p.amount] ?? 0), 0);
  const total = subtotal * (1 - discount);
  const setQty = (a: number, d: number) => setItems((it) => { const n = { ...it, [a]: (it[a] || 0) + d }; if ((n[a] ?? 0) <= 0) delete n[a]; return n; });
  const api = "";
  async function copyPixCode() {
    if (!payment?.code) return;
    try {
      await navigator.clipboard.writeText(payment.code);
      setPixCopied(true);
      window.setTimeout(() => setPixCopied(false), 2500);
    } catch (error) {
      console.error("Não foi possível copiar o código Pix:", error);
      setPixCopied(false);
    }
  }
  async function generatePix() {
    if (loadingPix || !username.trim() || !lines.length || !acceptedTerms) return;
    setLoadingPix(true);
    setPixError("");
    try {
      // Save buyer details before Pix creation so the upsell can recover them after redirect.
      const idempotencyKey = window.localStorage.getItem("cloudpag_idempotency_key") || ("dynastia_" + crypto.randomUUID().replace(/-/g, ""));
      window.localStorage.setItem("cloudpag_idempotency_key", idempotencyKey);
      const checkoutPurchase = JSON.stringify({ paymentId: "", email: email.trim(), username: username.trim(), name: customerName.trim(), amount: total });
      window.localStorage.setItem("kingdom_original_purchase", checkoutPurchase);
      try { window.sessionStorage.setItem("kingdom_original_purchase", checkoutPurchase); } catch (_) {}
      const response = await fetch(api + "/api/create-pix", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          email: email.trim(), username: username.trim(),
          customer: { name: customerName.trim(), document: digitsOnly(customerDocument), phone: digitsOnly(customerPhone) },
          items: Object.fromEntries(lines.map(p => [String(p.amount), items[p.amount]])),
          coupon: discount > 0 ? coupon.trim().toUpperCase() : "",
          idempotencyKey,
          product: lines.map(p => String(p.amount) + " Robux x" + String(items[p.amount])).join(", "),
          source: "dynastiabux-cloudpag",
          metadata: {
            email: email.trim().toLowerCase(),
            username: username.trim(),
            amount: Number(total.toFixed(2)),
            product: lines.map(p => String(p.amount) + " Robux x" + String(items[p.amount])).join(", "),
            ttclid: new URLSearchParams(window.location.search).get("ttclid") || "",
            ttp: (document.cookie.match(/(?:^|;\s*)_ttp=([^;]+)/) || [])[1] || "",
            pageUrl: window.location.href,
            referrer: document.referrer
          }
        })
      });
      const data = await response.json();
      if (!response.ok || data.success === false) {
        const apiMessage = data.message;
        const readableMessage = typeof apiMessage === "string"
          ? apiMessage
          : apiMessage?.message || apiMessage?.description || apiMessage?.code || "Não foi possível gerar o Pix.";
        throw new Error(String(readableMessage));
      }
      const id = String(data.paymentId || data.transaction_id || data.transactionId || data.id || data.reference || "");
      const code = String(data.copyPaste || data.pix_copy_paste || data.copy_paste || data.pix_code || data.pixCode || data.qr_code || "");
      const qr = String(data.qrcodeUrl || data.qr_code_url || data.qrCodeUrl || data.qr_url || "");
      if (!id || (!code && !qr)) throw new Error("O servidor não retornou um Pix válido.");
      window.localStorage.removeItem("cloudpag_idempotency_key");
      const savedPurchase = JSON.stringify({ paymentId: id, email: email.trim(), username: username.trim(), name: customerName.trim(), amount: total });
      window.localStorage.setItem("kingdom_original_purchase", savedPurchase);
      try { window.sessionStorage.setItem("kingdom_original_purchase", savedPurchase); } catch (_) {}
      setPayment({id, code, qr, amount:total});
      setPaid(false);
      setView("pix");
      window.scrollTo(0,0);
    } catch (error) {
      setPixError(error instanceof Error ? error.message : "Falha ao gerar Pix.");
    } finally { setLoadingPix(false); }
  }
  useEffect(() => {
    if (view !== "pix" || !payment || paid) return;
    let active = true;
    async function check() {
      try {
        const ttclid = new URLSearchParams(window.location.search).get("ttclid") || "";
        const response = await fetch(api + "/api/status-pix", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            paymentId: payment!.id,
            email: email.trim(),
            amount: payment!.amount,
            ttclid
          })
        });
        if (!response.ok) return;
        const data = await response.json();
        const status = String(data.status || data.paymentStatus || data.payment_status || data.state || "").toUpperCase();
        if (
  active &&
  (data.paid === true ||
    ["PAID"].includes(status))
) {
  setPaid(true);
  try {
    const originalPurchase = JSON.stringify({
      paymentId: payment!.id,
      email: email.trim(),
      username: username.trim(),
      name: customerName.trim(),
      amount: payment!.amount
    });
    window.sessionStorage.setItem("kingdom_original_purchase", originalPurchase);
    window.localStorage.setItem("kingdom_original_purchase", originalPurchase);
  } catch (storageError) {
    console.error("Não foi possível salvar os dados do pedido para o upsell:", storageError);
  }
  window.location.assign("/upsell.html");
        }
      } catch (error) { console.error("Consulta Pix:",error); }
    }
    void check();
    const interval = window.setInterval(check, 5000);
    return () => {active = false; window.clearInterval(interval);};
  }, [view, payment?.id, paid]);
  const card = "rounded-3xl border border-border bg-card p-6 shadow-gold";

  if (view === "pix") {
    if (!payment) return <main className="mx-auto max-w-xl p-8"><p>Nenhuma cobrança gerada.</p><button onClick={() => setView("checkout")}>Voltar</button></main>;
    const qrSource = payment.qr || (payment.code ? "https://quickchart.io/qr?size=240&margin=2&text=" + encodeURIComponent(payment.code) : "");
    return (
      <main className="mx-auto max-w-xl space-y-6 px-4 py-8">
        <div className={card + " text-center"}>
          <h2 className="font-display text-2xl font-extrabold">Pague {brl(payment.amount)} via PIX</h2>
          {qrSource && <img src={qrSource} alt="QR Code Pix" onError={(event) => { const image = event.currentTarget; if (payment.code && image.dataset.fallback !== "used") { image.dataset.fallback = "used"; image.src = "https://quickchart.io/qr?size=240&margin=2&text=" + encodeURIComponent(payment.code); } }} className="mx-auto mt-5 h-56 w-56 rounded-xl bg-white p-3" />}
          {payment.code && <>
            <p className="mt-4 break-all rounded-xl bg-muted p-3 text-xs text-muted-foreground">{payment.code}</p>
            <button onClick={copyPixCode} className={"mt-3 w-full rounded-full bg-gold py-3 font-bold text-primary-foreground transition-all duration-200 hover:brightness-110 active:scale-[0.98] " + (pixCopied ? "scale-[0.98] shadow-lg" : "")}>{pixCopied ? "✓ Pix copiado com sucesso!" : "Copiar código PIX"}</button>
          </>}
        </div>
        <div className={card}>
          <h3 className="text-center text-lg font-bold">Como pagar:</h3>
          <ol className="mt-5 space-y-4">
            {["Abra o app do seu banco", "Escaneie o QR Code ou cole o código PIX", "Confirme o pagamento no seu banco", "Aguarde a confirmação automática"].map((t, i) => (
              <li key={t} className="flex items-center gap-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold font-bold text-primary-foreground">{i + 1}</span>{t}</li>
            ))}
          </ol>
        </div>
        <div className={card + " text-center"}>
          {paid ? <p className="font-bold text-success">Pagamento confirmado! Identificador: {payment.id}</p> :
            <p className="flex items-center justify-center gap-3 text-primary"><Loader2 className="h-5 w-5 animate-spin" /> Aguardando confirmação do pagamento...</p>}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-8">
      <nav aria-label="Etapas da compra" className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.2fr)_auto_minmax(0,1.15fr)] items-center gap-1 rounded-2xl border border-border bg-card px-2 py-5 shadow-gold sm:gap-3 sm:px-5">
        <div className="flex min-w-0 items-center justify-center gap-1 text-[10px] font-semibold sm:gap-2 sm:text-sm">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold text-primary-foreground sm:h-9 sm:w-9"><Check className="h-4 w-4 sm:h-5 sm:w-5" /></span>
          <span>Pacote</span>
        </div>
        <span className="h-px w-2 bg-border sm:w-5" />
        <div className="flex min-w-0 items-center justify-center gap-1 text-[10px] font-bold sm:gap-2 sm:text-sm" aria-current="step">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold bg-gold/15 text-gold sm:h-9 sm:w-9">2</span>
          <span>Seus dados</span>
        </div>
        <span className="h-px w-2 bg-border sm:w-5" />
        <div className="flex min-w-0 items-center justify-center gap-1 text-[10px] font-semibold text-muted-foreground sm:gap-2 sm:text-sm">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border sm:h-9 sm:w-9">3</span>
          <span className="min-w-0 break-words">Pagamento</span>
        </div>
      </nav>
      <div className={card}>
        <h2 className="flex items-center gap-3 font-display text-2xl font-extrabold"><User className="h-6 w-6" /> Seus Dados</h2>
        <label className="mt-5 block text-muted-foreground">Nome do pagador *</label>
        <input autoComplete="name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Nome completo" className="mt-2 w-full rounded-xl border border-border bg-muted px-4 py-3 outline-none focus:border-primary" />
        <label className="mt-5 block text-muted-foreground">CPF ou CNPJ *</label>
        <input inputMode="numeric" autoComplete="off" value={customerDocument} onChange={(e) => setCustomerDocument(maskDocument(e.target.value))} placeholder="000.000.000-00" className="mt-2 w-full rounded-xl border border-border bg-muted px-4 py-3 outline-none focus:border-primary" />
        <label className="mt-5 block text-muted-foreground">Telefone com DDD *</label>
        <input inputMode="tel" autoComplete="tel" value={customerPhone} onChange={(e) => setCustomerPhone(maskPhone(e.target.value))} placeholder="(00) 00000-0000" className="mt-2 w-full rounded-xl border border-border bg-muted px-4 py-3 outline-none focus:border-primary" />
        <label className="mt-5 block text-muted-foreground">Email *</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" className="mt-2 w-full rounded-xl border border-border bg-muted px-4 py-3 outline-none focus:border-primary" />
        <label className="mt-5 block text-muted-foreground">Usuário Roblox *</label>
        <input autoComplete="off" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Digite seu usuário Roblox" className="mt-2 w-full rounded-xl border border-border bg-muted px-4 py-3 outline-none transition-colors duration-200 focus:border-primary" />
      </div>
      <div className={card}>
        <h2 className="flex items-center gap-3 font-display text-2xl font-extrabold"><Lock className="h-6 w-6" /> Seus Produtos ({lines.length})</h2>
        <div className="mt-4 flex justify-center"><img src="https://i.postimg.cc/TY6p1Nvw/entrega.gif" alt="Entrega automática" className="h-auto w-full max-w-[440px] object-contain" style={{ filter: "grayscale(1) brightness(1.28) contrast(0.88)" }} /></div>
        {lines.length === 0 && <p className="mt-4 text-muted-foreground">Seu carrinho está vazio.</p>}
        {lines.map((p) => (
          <div key={p.amount} className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-muted p-3">
            <img src={p.img} alt="" className="h-16 w-12 rounded-lg object-cover" />
            <div className="flex-1"><p className="font-bold">{p.amount.toLocaleString("pt-BR")} ROBUX</p><p className="text-primary">{brl(p.price)}</p></div>
            <button aria-label="Menos" onClick={() => setQty(p.amount, -1)} className="grid h-8 w-8 place-items-center rounded-full bg-destructive text-destructive-foreground"><Minus className="h-4 w-4" /></button>
            <span className="w-5 text-center font-bold">{items[p.amount]}</span>
            <button aria-label="Mais" onClick={() => setQty(p.amount, 1)} className="grid h-8 w-8 place-items-center rounded-full bg-success text-success-foreground"><Plus className="h-4 w-4" /></button>
            <button aria-label="Remover" onClick={() => setQty(p.amount, -(items[p.amount] ?? 0))} className="grid h-8 w-8 place-items-center rounded-full bg-background"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}

      </div>
      <div className={card}>
        <h2 className="font-display text-2xl font-extrabold">Resumo do Pedido</h2>
        <div className="mt-5 flex justify-between text-muted-foreground"><span>Subtotal:</span><span className="text-primary">{brl(subtotal)}</span></div>
        {discount > 0 && <div className="mt-2 flex justify-between text-muted-foreground"><span>Cupom (10%):</span><span>-{brl(subtotal * discount)}</span></div>}
        <div className="my-4 h-px bg-border" />
        <div className="flex justify-between font-display text-3xl font-extrabold"><span>Total:</span><span className="text-gold-grad">{brl(total)}</span></div>
        <div className="mt-5 flex gap-3">
          <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Código do cupom" className="min-w-0 flex-1 rounded-xl border border-border bg-muted px-4 py-3 outline-none" />
          <button onClick={() => { const ok = coupon.trim().toUpperCase() === "ROBUXBARATO"; setDiscount(ok ? 0.1 : 0); setMsg(ok ? "Cupom aplicado: 10% OFF!" : "Cupom inválido"); }} className="rounded-xl bg-gold px-5 font-bold text-primary-foreground">Aplicar</button>
        </div>
        {msg && <p className="mt-2 text-sm text-primary">{msg}</p>}
        <div className="mt-6 space-y-4">
          <h3 className="text-lg font-bold">Forma de pagamento</h3>
          <div className="flex items-center gap-4 rounded-2xl border border-slate-400/60 bg-muted/70 p-4">
            <img src="https://i.postimg.cc/7PSMjd2t/1793328092385.png" alt="Ícone PIX" className="h-14 w-14 shrink-0 rounded-xl object-contain" />
            <div>
              <p className="font-bold">Pagamento instantâneo via PIX</p>
              <p className="mt-1 text-sm text-muted-foreground">QR Code e Pix Copia e Cola gerados na hora.</p>
            </div>
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-muted-foreground">
            <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-slate-400" />
            <span>Li e aceito os <a href="/#politicas-kingdom" target="_blank" rel="noopener noreferrer" className="text-foreground underline">termos</a> e a <a href="/#politicas-kingdom" target="_blank" rel="noopener noreferrer" className="text-foreground underline">política de privacidade</a>.</span>
          </label>
        </div>
        <button disabled={!acceptedTerms || loadingPix || !lines.length || !username.trim() || customerName.trim().length < 2 || ![11,14].includes(digitsOnly(customerDocument).length) || digitsOnly(customerPhone).length < 10 || digitsOnly(customerPhone).length > 11 || !/\S+@\S+\.\S+/.test(email)} onClick={generatePix} className="mt-5 w-full rounded-full bg-gold py-4 font-display text-lg font-extrabold text-primary-foreground disabled:opacity-50">{loadingPix ? "GERANDO PIX..." : "FINALIZAR COMPRA"}</button>
        {pixError && <p role="alert" className="mt-3 text-center text-destructive">{pixError}</p>}
        {lines.length > 0 && !/\S+@\S+\.\S+/.test(email) && <p className="mt-2 text-center text-sm text-muted-foreground">Preencha seu email para continuar</p>}
      </div>
      <section className="pt-6">
        <h2 className="text-center font-display text-3xl font-extrabold text-gold-grad">VOCÊ TAMBÉM PODE GOSTAR</h2>
        <div className="mx-auto mt-3 h-1 w-40 rounded-full bg-gold" />
        <div className="-mx-4 mt-6 flex snap-x gap-5 overflow-x-auto px-4 pb-4">
          {products.map((p) => <ProductCard key={p.amount} p={p} onAdd={() => onAdd(p.amount)} />)}
        </div>
      </section>
    </main>
  );
}

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import Chapters from './Chapters';
import Explore from './Explore';
import { CHAPTERS, N } from '@/lib/chapters';
import { S } from '@/lib/state';
import { detect, type Tier } from '@/scene/quality';
const Scene = dynamic(() => import('@/scene/Scene'), { ssr: false });

const fmt = (v: number, d: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
/** Still frames of the same world, used while loading and on weak devices. */
function Stills({ active, only }: { active: number; only: boolean }) {
  return <div className="stills" aria-hidden>{CHAPTERS.map((c, i) => (only ? Math.abs(i - active) < 2 : i === 0) && <img key={c.id} src={`/still/${i}.webp`} alt="" className={i === (only ? active : 0) ? 'on' : ''} />)}</div>;
}

export default function Experience() {
  const root = useRef<HTMLDivElement>(null), lenis = useRef<Lenis | null>(null), starts = useRef<number[]>([]);
  const [tier, setTier] = useState<Tier | null>(null), [ready, setReady] = useState(false), [open, setOpen] = useState(false), [active, setActive] = useState(0), [spot, setSpot] = useState<string | null>(null), [src, setSrc] = useState(false);
  useEffect(() => { document.fonts.load('700 40px "Thmanyah Sans"', 'الرياض').catch(() => 0).finally(() => setTier(detect())); }, []);
  useEffect(() => { if (tier === 'lite') setReady(true); if (tier) document.documentElement.dataset.tier = tier; }, [tier]);
  // Lift the curtain once there is something to see, but never hold a visitor for long.
  useEffect(() => { if (ready) { const id = setTimeout(() => setOpen(true), 350); return () => clearTimeout(id); } const id = setTimeout(() => setOpen(true), 9000); return () => clearTimeout(id); }, [ready]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); history.scrollRestoration = 'manual';
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const L = calm ? null : new Lenis({ lerp: .085, wheelMultiplier: .9, syncTouch: false }); lenis.current = L;
    const tick = (t: number) => L?.raf(t * 1000); if (L) { L.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); }
    const ctx = gsap.context(() => {
      const secs = gsap.utils.toArray<HTMLElement>('.ch'); const pins: ScrollTrigger[] = [];
      secs.forEach((sec, i) => {
        const len = +sec.dataset.len!, stage = sec.querySelector<HTMLElement>('.stage')!, last = i === N - 1, k = last ? 1 : len / (len + 1);
        const tl = gsap.timeline({ defaults: { ease: 'none' }, paused: true });
        sec.querySelectorAll<HTMLElement>('.beat').forEach(b => {
          const a = +b.dataset.in!, z = Math.min(+b.dataset.out!, 9) * (last ? 1 : Math.min(1, k * 1.12)), at = a * (last ? 1 : k * 1.12), fx = b.dataset.fx, D = .07;
          const from: gsap.TweenVars = calm || fx === 'fade' ? {} : fx === 'scale' ? { scale: 1.14 } : fx === 'slide' ? { xPercent: 22 } : fx === 'year' ? { yPercent: 40, scale: .96 } : { y: 70 };
          const out: gsap.TweenVars = calm || fx === 'fade' ? {} : fx === 'scale' ? { scale: .95 } : fx === 'slide' ? { xPercent: -10 } : { y: -56 };
          if (a >= 0) tl.fromTo(b, { autoAlpha: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, duration: D, ease: 'power2.out' }, at);
          if (z < 1.01) tl.to(b, { autoAlpha: 0, ...out, duration: D * .85, ease: 'power1.in' }, z - D * .85);
          const span = Math.min(z, 1) - at;
          b.querySelectorAll<HTMLElement>('[data-count]').forEach(n => { const o = { v: +n.dataset.from! }, d = +n.dataset.d!; const set = () => { n.textContent = fmt(o.v, d); }; tl.fromTo(o, { v: +n.dataset.from! }, { v: +n.dataset.count!, duration: b.classList.contains('altitude') ? Math.min(.42, span * .62) : Math.min(.16, span * .4), ease: 'power2.out', onUpdate: set }, at + .01); });
          b.querySelectorAll('.alt-bar').forEach(n => tl.fromTo(n, { scaleY: 0 }, { scaleY: 1, duration: Math.min(.42, span * .62), ease: 'power1.inOut' }, at + .01));
          b.querySelectorAll('.c-line').forEach(n => tl.fromTo(n, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .5 }, at + .04));
          b.querySelectorAll('.c-pt').forEach((n, j) => tl.fromTo(n, { autoAlpha: 0 }, { autoAlpha: 1, duration: .03 }, at + .04 + (GX[j]) * .5));
          b.querySelectorAll('.sil-g').forEach((n, j) => tl.fromTo(n.querySelectorAll('path,circle,text'), { autoAlpha: 0, y: calm ? 0 : 60 }, { autoAlpha: 1, y: 0, duration: .1, stagger: .006, ease: 'power2.out' }, at + .03 + j * .07));
          b.querySelectorAll('.sq .big').forEach(n => tl.fromTo(n, { scale: .0225 }, { scale: 1, duration: .3, ease: 'power2.inOut' }, at + .05));
        });
        tl.set({}, {}, 1);
        // Pinned while its scene plays; the text timeline and the camera read the same scroll span.
        pins.push(ScrollTrigger.create({ trigger: sec, start: 'top top', end: () => '+=' + innerHeight * len, pin: stage, anticipatePin: 1, invalidateOnRefresh: true }));
        ScrollTrigger.create({ trigger: sec, start: 'top top', end: () => '+=' + innerHeight * (len + (last ? 0 : 1)), scrub: calm ? true : .35, animation: tl });
      });
      const measure = () => { starts.current = pins.map(p => p.start); starts.current.push(pins[N - 1].end); };
      let was = -1;
      const read = () => { const y = scrollY, s = starts.current; if (s.length < 2) return; let i = 0; while (i < N - 1 && y >= s[i + 1]) i++; const t = Math.min(N, i + Math.max(0, (y - s[i]) / Math.max(1, s[i + 1] - s[i]))); S.target = t; document.documentElement.style.setProperty('--t', String(t / N)); document.documentElement.style.setProperty('--local', String(t - i)); const a = Math.min(N - 1, i); if (a !== was) { was = a; setActive(a); } };
      ScrollTrigger.addEventListener('refresh', () => { measure(); read(); }); ScrollTrigger.create({ start: 0, end: 'max', onUpdate: read }); ScrollTrigger.refresh(); measure(); read();
      (window as any).__riyadh = { S, go: (t: number) => { const s = starts.current, i = Math.min(N - 1, Math.floor(t)); const y = s[i] + (s[i + 1] - s[i]) * (t - i); L ? L.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); ScrollTrigger.update(); read(); S.jump = true; } };
      const p = new URLSearchParams(location.search).get('t'); if (p) setTimeout(() => (window as any).__riyadh.go(+p), 60); else scrollTo(0, 0);
    }, root);
    const mv = (e: PointerEvent) => { if (e.pointerType === 'mouse') S.mouse.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }; addEventListener('pointermove', mv, { passive: true });
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => { removeEventListener('pointermove', mv); gsap.ticker.remove(tick); L?.destroy(); ctx.revert(); };
  }, []);

  useEffect(() => { document.documentElement.style.overflow = open && !spot ? '' : 'hidden'; if (open && !spot) lenis.current?.start(); else lenis.current?.stop(); }, [open, spot]);
  const goTo = (i: number) => { const y = starts.current[i] + (i ? innerHeight * .35 : 0); lenis.current ? lenis.current.scrollTo(y, { duration: Math.min(5, 1.6 + Math.abs(i - active) * .5) }) : scrollTo(0, y); };
  const choose = (id: string | null) => { S.explore = id; if (id) { S.zoom = 1; } setSpot(id); };
  const quality = (q: Tier) => { try { localStorage.setItem('riyadh-q', q); } catch {} location.reload(); };
  const onReady = useCallback(() => setReady(true), []), tooSlow = useCallback(() => setTier('lite'), []);

  return <MotionConfig reducedMotion="user"><div ref={root} className={spot ? 'exploring' : ''}>
    <div className="world"><Stills active={active} only={tier === 'lite'} />{tier && tier !== 'lite' && <motion.div className="gl" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 1.4 }}><Scene tier={tier} onReady={onReady} onTooSlow={tooSlow} /></motion.div>}<div className="grade" /></div>
    <motion.div className="page" initial={false} animate={{ opacity: open ? 1 : 0 }} transition={{ duration: 1.2, delay: open ? .5 : 0 }}>
      <Chapters onExplore={() => choose('kingdom')} foot={<><button onClick={() => goTo(0)}>أعد الرحلة</button><button onClick={() => setSrc(true)}>مصادر الأرقام</button><button onClick={() => quality(tier === 'lite' ? 'high' : 'lite')}>{tier === 'lite' ? 'شغّل النسخة الكاملة' : 'النسخة الخفيفة'}</button></>} />
      <nav className="rail" aria-label="محطات الرحلة"><span className="rail-fill" /><ol>{CHAPTERS.map((c, i) => <li key={c.id}><button onClick={() => goTo(i)} aria-current={i === active ? 'step' : undefined}><span>{c.name}</span>{i === active && <motion.i layoutId="stop" transition={{ type: 'spring', stiffness: 260, damping: 30 }} />}</button></li>)}</ol></nav>
    </motion.div>
    <AnimatePresence>{!open && <motion.div key="load" className="curtain" exit={{ opacity: 0 }} transition={{ duration: 1.3 }} role="status"><svg viewBox="0 0 90 130" aria-hidden><path pathLength={1} d="M8 128V6H82V128M14 8C20 52 34 82 45 83C56 82 70 52 76 8" /></svg><span>تُضاء المدينة</span></motion.div>}</AnimatePresence>
    <AnimatePresence>{spot && <Explore key="ex" spot={spot} lite={tier === 'lite'} choose={choose} />}</AnimatePresence>
    <AnimatePresence>{src && <motion.div key="src" className="sheet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSrc(false)}><motion.div role="dialog" aria-label="مصادر الأرقام" initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} onClick={e => e.stopPropagation()}><h2>مصادر الأرقام</h2><ul>
      <li>السكان (<bdi>7,009,120</bdi>، تعداد <bdi>2022</bdi>): <a href="https://saudipedia.com/en/riyadh-city" target="_blank" rel="noreferrer">سعوديبيديا</a>. السنوات الأقدم مقرّبة من <a href="https://www.scirp.org/journal/paperinformation?paperid=75204" target="_blank" rel="noreferrer">دراسة تخطيط الرياض</a> و<a href="https://www.citypopulation.de/en/saudiarabia/riyad/" target="_blank" rel="noreferrer">City Population</a>.</li>
      <li>المساحة وارتفاع المدينة: <a href="https://en.wikipedia.org/wiki/Riyadh" target="_blank" rel="noreferrer">ويكيبيديا</a>. تختلف المساحة بين المصادر حسب حدود المدينة.</li>
      <li>السور والبلدة القديمة: <a href="https://en.wikipedia.org/wiki/Walled_town_of_Riyadh" target="_blank" rel="noreferrer">ويكيبيديا</a>.</li>
      <li>برج المملكة: <a href="https://en.wikipedia.org/wiki/Kingdom_Centre" target="_blank" rel="noreferrer">ويكيبيديا</a>. قطار الرياض: <a href="https://en.wikipedia.org/wiki/Riyadh_Metro" target="_blank" rel="noreferrer">ويكيبيديا</a>. المسار الرياضي: <a href="https://saudipedia.com/en/sports-boulevard" target="_blank" rel="noreferrer">سعوديبيديا</a>.</li>
      <li>المدينة هنا مرسومة بالحاسب: المعالم مبسّطة، والمسافات بينها مضغوطة، ومسارات القطار توضيحية.</li></ul><button className="go" onClick={() => setSrc(false)} autoFocus>إغلاق</button></motion.div></motion.div>}</AnimatePresence>
  </div></MotionConfig>;
}
const GX = [0, .375, .625, .75, 1];

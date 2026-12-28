import type { ReactNode } from 'react';
import { CHAPTERS } from '@/lib/chapters';
import { GROWTH } from '@/scene/path';

/** A piece of text that lives between two moments of its chapter. fx is how it arrives. */
function Beat({ from, to, fx = 'rise', className = '', children }: { from: number; to: number; fx?: string; className?: string; children: ReactNode }) {
  return <div className={`beat ${className}`} data-in={from} data-out={to} data-fx={fx}>{children}</div>;
}
const Num = ({ to, d = 0, from = 0 }: { to: number; d?: number; from?: number }) => <bdi className="num" data-count={to} data-from={from} data-d={d}>{to.toLocaleString('en-US', { minimumFractionDigits: d })}</bdi>;

const X = (y: number) => 40 + (y - 1974) / 48 * 920, Y = (m: number) => 300 - m / 7 * 260;
const curve = GROWTH.map(([, y, m], i) => `${i ? 'L' : 'M'}${X(y).toFixed(1)} ${Y(m).toFixed(1)}`).join(' ');

function Silhouettes() {
  // Drawn to one scale: 1 unit = 1 metre.
  return <svg className="sil" viewBox="0 0 600 430" role="img" aria-label="مقارنة ارتفاعات: برج الفيصلية 267 مترًا، برج المملكة 302 متر، برج صندوق الاستثمارات العامة 385 مترًا">
    <g className="sil-g" transform="translate(100 415)"><path d="M-23 0C-22-90-14-180 0-256C14-180 22-90 23 0Z" /><circle cx="0" cy="-203" r="10.5" className="gold" /><path d="M0-256V-267" className="ln" /><text y="-284">267</text></g>
    <g className="sil-g" transform="translate(300 415)"><path fillRule="evenodd" d="M-36 0V-150L-33-302H33L36-150V0ZM-25-284C-21-236-10-204 0-203C10-204 21-236 25-284Q0-291-25-284Z" /><path className="arch" d="M-29-300C-25-236-12-191 0-190C12-191 25-236 29-300" /><text y="-319">302</text></g>
    <g className="sil-g" transform="translate(500 415)"><path d="M-27 0L-34-95L-33-215L-26-318L-9-371L9-385L26-318L33-215L34-95L27 0Z" /><path className="facet" d="M-27 0L0-95L27 0M-34-95L-14-215L0-95L14-215L34-95M-14-215L0-318L14-215M-26-318L-14-215M26-318L14-215M0-318L9-385" /><text y="-400">385</text></g>
    <path className="base" d="M0 415H600" />
  </svg>;
}

const BODY: Record<string, ReactNode> = {
  start: <>
    <div className="beat hero" data-in="-1" data-out=".62" data-fx="none"><h1><span className="h-a">الريـاض..</span><span className="h-b">مدينة لا تتوقف عن الإبهار</span></h1></div>
    <div className="beat cue" data-in="-1" data-out=".22" data-fx="none"><i aria-hidden />مرّر للأسفل، والكاميرا تمشي معك</div>
  </>,
  approach: <>
    <Beat from={.06} to={.34} className="at-right"><h2 className="xl">برج المملكة</h2><p>علامة الرياض التي تُرى من كل طريق.</p></Beat>
    <Beat from={.44} to={.86} fx="fade" className="altitude"><div className="alt-n"><Num to={302} /><span>مترًا</span></div><i className="alt-bar" aria-hidden /><p>من الأرض إلى القمة. الواجهة زجاج يعكس أضواء المدينة.</p></Beat>
  </>,
  gate: <>
    <Beat from={.0} to={.2} className="at-right low"><p className="say">في أعلاه قوس مقلوب، وفوق القوس جسر معلّق.</p></Beat>
    <Beat from={.86} to={1.08} fx="scale" className="at-center"><h2 className="xl">وخلف القوس، مدينة كاملة</h2></Beat>
  </>,
  road: <>
    <Beat from={.3} to={.9} fx="slide" className="at-right"><h2 className="xl">طريق الملك فهد</h2><p>يشق المدينة من جنوبها إلى شمالها، ولا يهدأ ليلًا.</p></Beat>
  </>,
  skyline: <>
    <Beat from={.3} to={.92} className="at-left low"><h2 className="xl">مركز الملك عبدالله المالي</h2><p>حيّ أعمال كامل من الزجاج والفولاذ، أعلاه برج صندوق الاستثمارات العامة بارتفاع <bdi>385</bdi> مترًا.</p></Beat>
  </>,
  about: <>
    <Beat from={.06} to={.98} fx="scale" className="name-big" ><span aria-hidden>الرياض</span></Beat>
    <Beat from={.22} to={.98} className="name-note"><h2>جمعُ روضة</h2><p>أرضٌ تجتمع فيها مياه السيول فتخضرّ وسط صحراء نجد. من هذه الروضات أخذت المدينة اسمها.</p></Beat>
    <Beat from={.42} to={.98} className="name-note two"><p>عاصمة المملكة العربية السعودية وأكبر مدنها، على هضبة نجد، بارتفاع نحو <bdi>600</bdi> متر عن سطح البحر.</p></Beat>
  </>,
  history: <>
    {([['1902', 'يستعيد الملك عبدالعزيز الرياض من قصر المصمك.', .3, .56], ['1932', 'تتوحّد المملكة العربية السعودية، والرياض عاصمتها.', .6, .78], ['1950', 'يُهدم السور القديم، وتخرج المدينة إلى الصحراء.', .82, 1.06]] as const).map(([y, s, a, b]) =>
      <Beat key={y} from={a} to={b} fx="year" className="year"><bdi className="y-n">{y}</bdi><p>{s}</p></Beat>)}
  </>,
  people: <>
    <Beat from={.04} to={1.06} fx="fade" className="growth">
      <svg viewBox="0 0 1000 350" className="chart" role="img" aria-label="نمو سكان الرياض من 0.67 مليون عام 1974 إلى 7 ملايين عام 2022">
        <path className="c-base" d="M40 300H960" /><path className="c-line" pathLength={1} d={curve} />
        {GROWTH.map(([, y, m]) => <g key={y} className="c-pt"><circle cx={X(y)} cy={Y(m)} r="6" /><text x={X(y)} y={Y(m) - 22}>{m === .67 ? '0.67' : m.toFixed(m % 1 ? 1 : 0)}</text><text className="yr" x={X(y)} y="334">{y}</text></g>)}
      </svg><p className="c-note">بالمليون نسمة. حدود المدينة تغيّرت بين تعداد وآخر، فالمقارنة تقريبية.</p>
    </Beat>
    <Beat from={.5} to={1.06} className="people-n"><Num to={7009120} from={670000} /><p>نسمة في تعداد <bdi>2022</bdi></p></Beat>
  </>,
  area: <>
    <Beat from={.08} to={1.04} fx="fade" className="area">
      <div className="sq"><i className="big" /><i className="tiny" /><span className="t-tag"><b><bdi>1</bdi> كم<sup>2</sup></b>الرياض القديمة داخل السور</span></div>
      <div className="area-n"><div className="a-n"><Num to={1973} from={1} /><span>كم<sup>2</sup></span></div><p>مساحة الرياض اليوم. المربع الصغير في الزاوية هو المدينة القديمة بالمقياس نفسه.</p></div>
    </Beat>
  </>,
  landmarks: <>
    <Beat from={.06} to={1.02} fx="fade" className="marks"><Silhouettes />
      <ul className="names"><li>برج الفيصلية</li><li>برج المملكة</li><li>برج صندوق الاستثمارات العامة</li></ul></Beat>
    <Beat from={.3} to={1.02} className="marks-t"><h2>بالمتر، وبمقياس واحد</h2><dl><dt>حي الطريف في الدرعية</dt><dd>على قائمة اليونسكو للتراث العالمي منذ <bdi>2010</bdi>.</dd><dt>قصر المصمك</dt><dd>حصن الطين الذي بدأت منه قصة المدينة الحديثة.</dd></dl></Beat>
  </>,
  future: <>
    <Beat from={.0} to={.14} className="at-center"><h2 className="xl">المدينة القادمة تُرسم الآن</h2></Beat>
    <Beat from={.2} to={.44} className="at-right plan"><div className="f-n"><Num to={176} /><span>كم</span></div><h3>قطار الرياض</h3><p>ستة خطوط و<bdi>85</bdi> محطة.</p><ul className="lines" aria-label="ألوان الخطوط">{[['#2f7bff', 'الأزرق'], ['#ff3b46', 'الأحمر'], ['#ff9b2f', 'البرتقالي'], ['#ffd84a', 'الأصفر'], ['#35c46b', 'الأخضر'], ['#9a63ff', 'البنفسجي']].map(([c, n]) => <li key={c}><i style={{ background: c }} />{n}</li>)}</ul></Beat>
    <Beat from={.5} to={.76} className="at-left plan"><div className="f-n"><Num to={7.5} d={1} /><span>مليون شجرة</span></div><h3>الرياض الخضراء</h3><p>ومعها المسار الرياضي: <bdi>135</bdi> كم من وادي حنيفة غربًا إلى وادي السلي شرقًا.</p></Beat>
    <Beat from={.86} to={1.12} fx="scale" className="at-right low plan expo"><h3>إكسبو <bdi>2030</bdi></h3><p>من <bdi>1</bdi> أكتوبر <bdi>2030</bdi> إلى <bdi>31</bdi> مارس <bdi>2031</bdi>. تستقبل الرياض العالم ستة أشهر.</p></Beat>
  </>,
};

export default function Chapters({ onExplore, foot }: { onExplore: () => void; foot: ReactNode }) {
  return <main>{CHAPTERS.map(c => <section key={c.id} id={c.id} className="ch" data-len={c.len} aria-label={c.name}><div className="stage">
    {c.id === 'end' ? <><Beat from={.34} to={9} fx="scale" className="finale"><h2>الرياض ليست مجرد مدينة.. <br />إنها وجهة المستقبل.</h2><button className="go" onClick={onExplore}>استكشف المدينة</button></Beat><Beat from={.6} to={9} fx="fade" className="foot">{foot}</Beat></> : BODY[c.id]}
  </div></section>)}</main>;
}

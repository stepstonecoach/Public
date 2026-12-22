import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import { church } from "@/data/church";
import { graceSections } from "@/data/graceS";
import { eras, ministryText, week, type PhotoName } from "@/data/about";
import { Gallery, Photo, SectionNav } from "./StoryControls";
import styles from "./about.module.css";

export const metadata: Metadata = { title: "교회소개" };
export const revalidate = 3600;

const { intro } = church;
const topics = [
  { id: "gs-vision", label: "비전과 사명" },
  { id: "gs-logo", label: "이름과 로고" },
  { id: "gs-denomination", label: "교단" },
  { id: "gs-week", label: "교회의 한 주" },
  { id: "gs-ministry", label: "GRACE+S" },
  { id: "gs-history", label: "교회연혁" },
  { id: "gs-people", label: "섬기는 사람들" },
  { id: "gs-sunday", label: "주일예배 안내" },
];

/** 에스겔 47장의 강을 따라 두 고백을 하나의 풍경으로 잇습니다. */
function River() {
  return (
    <svg className={styles.river} viewBox="0 0 1440 165" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gs-water" x2="0" y2="1">
          <stop stopColor="var(--color-brand-100)" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
        <linearGradient id="gs-sun" x2="0" y2="1">
          <stop stopColor="var(--color-accent-300)" />
          <stop offset="1" stopColor="var(--color-accent-100)" />
        </linearGradient>
        <radialGradient id="gs-dawn">
          <stop stopColor="var(--color-accent-100)" />
          <stop offset="1" stopColor="var(--color-accent-100)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="720" cy="78" rx="243" ry="84" fill="url(#gs-dawn)" />
      <circle cx="720" cy="74" r="23" fill="url(#gs-sun)" />
      <g stroke="var(--color-brand-800)" strokeLinecap="round" strokeWidth="1.5" opacity=".68">
        <path d="M754 30q5-1 9 4 2-6 8-7M785 18q4 0 6 3 2-4 6-5M785 42q3-1 6 2 2-4 5-4" />
      </g>
      <path fill="var(--color-brand-200)" opacity=".32"
        d="M0 19Q70 11 138 39T273 56Q309 51 341 62T448 66Q491 61 534 74T612 76Q639 73 665 84L723 96Q761 89 815 74T889 69Q925 72 979 56T1082 60Q1147 70 1231 37T1340 29T1440 9V107H0Z" />
      <path fill="var(--color-brand-500)" opacity=".18"
        d="M0 7C57 21 85 50 145 53S243 42 305 69S433 63 490 78S553 74 613 90L711 98H0ZM1440 22Q1389 12 1335 44T1182 67C1108 62 1108 84 1047 77S944 89 910 86S848 78 770 97H1440Z" />
      <path fill="url(#gs-water)" d="M0 96H1440V165H0Z" />
      <path fill="var(--color-brand-600)" opacity=".23"
        d="M0 43C134 44 162 80 293 78S418 85 511 93Q584 98 661 97L523 103H0ZM1440 39Q1373 50 1330 64T1204 79C1118 83 1090 76 1029 87S911 92 790 98L937 103H1440Z" />
      <path fill="var(--color-brand-700)" opacity=".29"
        d="M0 62C61 61 82 80 170 80S283 90 374 96L534 107Q287 106 0 120ZM1440 70C1364 70 1354 86 1232 89Q1114 92 970 106L1440 115Z" />
      <g fill="white" opacity=".95">
        <path d="M520 100h320l-196 2zM619 116l241-2-89 3zM167 133l365-6-83 4zM919 124l387 7-167-1zM547 142l241-6-68 5z" />
      </g>
      <path fill="var(--color-accent-300)" opacity=".65" d="M691 99h59l-27 2zM707 104h29l-10 2zM697 111h48l-31 1.5zM701 121l35-1-14 2z" />
    </svg>
  );
}

function Vision() {
  return (
    <section id="gs-vision" aria-label="비전과 사명">
      <div className={styles.dawn}>
        <Container className={styles.purpose}>
          <div>
            <h2 className={styles.purposeLabel}>우리의 비전</h2>
            <p className={styles.vision}>하나님을 높이고<br /><strong>세상을 살리는</strong> 교회</p>
            <p lang="en" className={styles.english}>Where the river flows, everything will live.</p>
          </div>
          <div>
            <h2 className={styles.purposeLabel}>우리의 사명</h2>
            <p className={styles.mission}>
              <span>우리는 하나님을 예배하도록 부름받은<br /><strong>왕 같은 제사장</strong>이며,</span>
              <span>그리스도의 증인으로 보냄받은<br /><strong>세상의 빛과 소금</strong>입니다.</span>
            </p>
          </div>
        </Container>
        <River />
      </div>
      <Container>
        <div className={styles.visionStory}>
          <div>
            <p className={styles.reference}>에스겔 47장 9절</p>
            <h3 className={styles.serif}>{intro.verse.title}</h3>
          </div>
          <div className={styles.visionCopy}>
            {intro.verse.lines.map((line) => {
              const [body, citation] = line.split(/ (\([^()]+\))$/);
              return <p key={line}>{body}{citation && <> <span>{citation}</span></>}</p>;
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}

const symbols = [
  { title: "십자가", part: "흰 십자가", meaning: "십자가의 은혜", x: 60, y: 65, color: "text-brand-900",
    heading: "십자가를 지고 전하는 교회",
    text: <>
      우리 삶의 중심에는 <span>예수 그리스도의 십자가가 있습니다.</span><br />
      그 은혜를 붙들고 날마다 <span>자기 십자가를 지며</span> <span>십자가의 복음을 전합니다.</span>
    </> },
  { title: "말씀의 빛", part: "주황빛", meaning: "말씀의 빛", x: 48, y: 43, color: "text-accent-700",
    heading: "진리의 빛을 비추는 교회",
    text: <>등대가 뱃길을 밝히듯, <span>하나님의 풍성한 말씀으로</span> <span>이웃과 세상에 진리의 빛을 비춥니다.</span></> },
  { title: "성령의 역사", part: "푸른 물", meaning: "성령의 역사", x: 39, y: 85, color: "text-brand-700",
    heading: "생명의 강이 흐르는 교회",
    text: <>
      성소에서 생수의 강이 흘러나오듯,<br />
      성령께서 우리를 통해 메마른 땅과 <span>모든 민족을 살리시기를 기도합니다.</span>
    </> },
  { title: "새싹", part: "초록 새싹", meaning: "다음세대와 미전도 종족", x: 18, y: 92, color: "text-leaf-700",
    heading: "다음세대와 미전도 종족을 품는 교회",
    text: <>
      자녀에게 믿음을 물려주고, <span>복음을 듣지 못한 이들에게 예수님을 전하며</span><br />
      다시 오실 주님을 기다립니다.
    </> },
];

function Identity() {
  return (
    <Container>
      <section id="gs-logo" className={styles.columns}>
        <div>
          <p className={styles.label}>이름과 로고</p>
          <h2>그레이스, 하나님의 은혜</h2>
          <p className="mt-4 text-balance">
            그레이스(Grace)는 ‘은혜’라는 뜻입니다.{" "}
            <span className="max-sm:block">십자가의 은혜를 받은 우리가 어떤 교회로 살아갈지 네 가지 상징에 담았습니다.</span>
          </p>
          <div className="relative mx-auto mt-7 max-w-md">
            <img width="1048" height="282" className="absolute w-full" alt="그레이스교회" loading="lazy" src="/about/grace.png" />
            <svg role="img" aria-label={symbols.map((s) => s.part + " · " + s.meaning).join(", ")}
              className="relative w-full" viewBox="0 0 460 284">
              {symbols.map(({ title, part, meaning, x, y, color }, i) => (
                <g key={title} className={color} fill="currentColor" fontSize="19">
                  <path d={`M${x} ${y} V${138 + 40*i} q0 6 6 6 H97`} fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx={x} cy={y} r="3.8" stroke="white" strokeWidth="1.6" />
                  <text x="112" y={150 + 40*i}>{part}</text>
                  <text x="218" y={150 + 40*i} fontWeight="700">{meaning}</text>
                </g>
              ))}
            </svg>
          </div>
        </div>
        <dl className="divide-y divide-brand-100">
          {symbols.map(({ title, color, heading, text }) => (
            <div key={title} className="py-5 first:pt-0 last:pb-0">
              <dt className="flex items-baseline leading-normal font-bold text-balance min-[22rem]:text-lg">
                <span className={`mr-3 shrink-0 border-r border-brand-200 pr-3 text-base ${color}`}>{title}</span>
                {heading}
              </dt>
              <dd className={`mt-2 ${styles.symbolCopy}`}>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section id="gs-denomination" className={styles.denomination}>
        <h2>교단</h2>
        <img src="/about/hapshin.webp" width="1024" height="578" loading="lazy" alt="대한예수교장로회 합신 로고" />
        <div className="space-y-3">
          <p>그레이스교회는 한국 장로교의 정통 개혁주의 신학을 계승하는 <strong>대한예수교장로회(합신)</strong> 소속입니다.</p>
          <p>1980년 고(故) 박윤선 박사님을 중심으로 합동신학원이 문을 열었습니다. 1981년 9월에는 제66회 총회를 통해 오늘의 합신 교단이 출범했습니다.</p>
          <p>합신 교단은 <strong className="text-brand-800">‘바른 신학, 바른 교회, 바른 생활’</strong>이라는 3대 이념 아래 오직 성경의 권위를 따르며 한국교회의 건강성을 지키는 데 앞장서고 있습니다.</p>
          <a className={styles.action} href="https://www.hapshin.org/" target="_blank" rel="noopener noreferrer">
            <span>대한예수교장로회(합신)</span> <span>총회 바로가기 (hapshin.org)</span><span className="sr-only">새 창 열림</span>
          </a>
        </div>
      </section>
    </Container>
  );
}

/** PC에서 지정한 줄을 지키고, 휴대폰에서는 각 구절 안에서 길이를 맞춥니다. */
function ReadingLines({ text }: { text: string }) {
  return text.split("\n").map((line) => <span key={line} className="block text-balance">{line}</span>);
}

function Ministries() {
  return (
    <>
      <section id="gs-week" className="bg-brand-50/75">
        <Container className={styles.space}>
          <p className={styles.label}>교회의 한 주</p>
          <h2>주일에 들은 말씀이 일상으로 이어집니다</h2>
          <div className="mt-8 grid gap-9 md:grid-cols-3 md:gap-5 lg:gap-7">
            {week.map((item) => (
              <article className="flex flex-col" key={item.photo}>
                <Photo name={item.photo} />
                <p className="mt-5 text-sm font-bold text-brand-800">{item.time}</p>
                <h3 className="mt-1 text-xl leading-normal font-bold">{item.title}</h3>
                <p className="mt-2 mb-4">{item.text}</p>
                <Link href={item.href} className={`${styles.link} mt-auto self-start`}>{item.link}</Link>
              </article>
            ))}
          </div>
        </Container>
      </section>
      <section id="gs-ministry">
        <Container className={styles.space}>
          <p className={styles.label}>그레이스교회의 사역</p>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2>GRACE+S</h2>
            <Link href="/news/grace-s" className={styles.link}>사역 자세히 보기</Link>
          </div>
          <ul className="mt-7 grid gap-x-12 md:grid-cols-2">
            {graceSections.flatMap((s) => s.items).map((m) => (
              <li key={m.id} className="flex items-baseline gap-2 border-t border-brand-100 py-5 lg:gap-3">
                <b className="w-12 shrink-0 font-serif text-3xl text-brand-800 lg:w-14 lg:text-4xl">{m.letter}</b>
                <div>
                  <h3 className="text-xl font-bold">
                    <Link href={`/news/grace-s#${m.id}`}>{m.area} <small className="ml-2 font-serif text-base font-normal text-brand-800">{m.word}</small></Link>
                  </h3>
                  <p className="mt-1"><ReadingLines text={ministryText[m.id] ?? m.text} /></p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}

function HistorySummary() {
  return (
    <section id="gs-history" className="bg-brand-900 text-white" tabIndex={-1}>
      <Container className={`${styles.columns} ${styles.historyColumns}`}>
        <div>
          <p className="mb-3 font-bold text-accent-300">교회연혁</p>
          <h2>서울 강남에서 인천 주안까지</h2>
          {intro.paragraphs.map((p) => <p key={p} className="mt-4"><ReadingLines text={p} /></p>)}
          <Photo name="first" caption className="mt-6 text-brand-100" />
        </div>
        <div>
          <dl className="ml-1 space-y-6 border-l border-brand-300/60 pl-6">
            {intro.history.map(({ date, text }) => (
              <div key={date} className="relative grid grid-cols-[5.4rem_1fr] gap-2 leading-relaxed sm:grid-cols-[6rem_1fr]">
                <dt className="font-bold text-brand-200 tabular-nums">
                  <span className="absolute top-2 -left-[29px] size-2.5 rounded-full bg-brand-200 ring-4 ring-brand-900" />
                  {date}
                </dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <a href="#gs-photos" className={styles.lightAction}>사진으로 연혁 보기 <span aria-hidden="true">→</span></a>
        </div>
      </Container>
    </section>
  );
}

function PeopleAndWorship() {
  return (
    <>
      <section id="gs-people">
        <Container className="grid items-center gap-7 py-12 md:grid-cols-[1fr_2fr] lg:py-16">
          <h2>섬기는 사람들</h2>
          <dl className="grid divide-brand-100 max-md:divide-y md:grid-cols-5 md:divide-x md:text-center">
            {intro.staff.map(({ name, title }) => (
              <div key={name} className="max-md:flex max-md:items-center max-md:justify-between max-md:py-3">
                <dt className="text-lg font-bold md:text-xl">{name}</dt>
                <dd className="text-brand-800 md:mt-1">{title}</dd>
              </div>
            ))}
          </dl>
          {intro.pastor.message && <p className="whitespace-pre-line md:col-span-2">{intro.pastor.message}</p>}
        </Container>
      </section>
      <section id="gs-sunday" className="bg-brand-50">
        <Container className={styles.columns}>
          <div>
            <p className={styles.label}>주일예배 안내</p>
            <h2>이번 주일, 함께 예배드려요.</h2>
            <p className="mt-4">
              처음 교회에 오신 분도,{" "}
              <span className="block text-balance">오랜만에 다시 예배의 자리를 찾으신 분도 반갑습니다.</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/welcome" className={styles.action}>처음 오시는 분</Link>
              <Link href="/location" className={styles.lightAction}>오시는 길</Link>
            </div>
          </div>
          <div>
            <dl className="mb-5 divide-y divide-brand-200 border-y border-brand-200">
              {church.worship.filter((w) => w.day === "주일").map(({ name, time, place }) => (
                <div key={name} className="grid grid-cols-[1fr_2.5fr] items-baseline gap-2 py-4 max-sm:text-sm">
                  <dt className="font-bold text-brand-800">{name.replace(/ 예배$/, "")}</dt>
                  <dd className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <strong className="text-base sm:text-xl">{time.replace(":00", "시")}</strong>
                    <span>{place.replace(/^(.+) \((\d+층)\)$/, "$2 $1").replace("비젼홀", "비전홀")}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <Link href="/guide" className={styles.link}>전체 예배 안내</Link>
          </div>
        </Container>
      </section>
    </>
  );
}

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <div id="gs-front" className={styles.front}>
        <Gallery names={[...week.map((item) => item.photo), "first"]}>
          <div className={styles.banner}>
            <img src="/about/worship.jpg" alt="함께 일어나 찬양하는 그레이스교회 성도들" width="1280" height="853" fetchPriority="high" />
            <Container className="relative">
              <h1 className="text-[clamp(2rem,3.3vw,3.15rem)] leading-tight font-bold">교회소개</h1>
              <p className="mt-2 sm:text-xl">{church.denomination}({church.denominationShort}) {church.name}</p>
            </Container>
          </div>
          <SectionNav links={topics} />
          <Vision />
          <Identity />
          <Ministries />
          <HistorySummary />
          <PeopleAndWorship />
        </Gallery>
      </div>
      <PhotoHistory />
    </div>
  );
}

function PhotoHistory() {
  const periods = eras.map((era) => ({ label: era.range, id: "gs-y" + era.years[0].year }));
  const names = new Set<PhotoName>(["first", "anniversary", ...eras.flatMap((era) => era.photos)]);
  return (
    <div id="gs-photos" className={styles.history} tabIndex={-1}>
      <Gallery names={Array.from(names)}>
        <Container className="pt-7 pb-8 lg:pt-12">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <a href="#gs-history" className={styles.link}>← 교회소개로 돌아가기</a>
            <span className="font-semibold text-brand-800">{church.name} · {eras[0].years[0].year}–{eras.at(-1)?.years.at(-1)?.year}</span>
          </div>
          <h1 className={`${styles.serif} mt-7`}>교회연혁</h1>
          <p className="mt-3">서울 강남의 YBM the Biz 강의실에서 인천 주안의 예배당까지, 함께 예배하며 걸어온 길을 돌아봅니다.</p>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <Photo name="first" caption />
            <Photo name="anniversary" caption />
          </div>
        </Container>
        <SectionNav links={periods} years />
        {eras.map((era, i) => (
          <section id={periods[i].id} key={era.range} className={i % 2 === 0 ? "bg-brand-50/60" : undefined}>
            <Container className={styles.era}>
              <div className={styles.eraIntro}>
                <p className={styles.label}>{era.range}</p>
                <h2>{era.heading}</h2>
                <p className="mt-4">{era.intro}</p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  {era.photos.map((name, j) => (
                    <Photo key={name} name={name} caption={j === 0} className={j === 0 ? "basis-full" : "min-w-0 flex-1"} />
                  ))}
                </div>
              </div>
              <div className="ml-1.5 space-y-10 border-l border-brand-200 pl-5 sm:pl-8">
                {era.years.map(({ year, title, entries }, j) => (
                  <article key={year} id={j ? "gs-y" + year : undefined}>
                    <h3 className="relative flex flex-wrap items-center gap-x-4 gap-y-1 font-bold">
                      <span className="absolute top-3 -left-[27px] size-3 rounded-full bg-brand-700 ring-4 ring-brand-100 sm:-left-[39px]" />
                      <span className="font-serif text-3xl text-brand-800">{year}</span>
                      <span>{title}</span>
                    </h3>
                    <dl className="mt-3 divide-y divide-brand-100">
                      {entries.map(({ date, text, albums }) => (
                        <div key={date} className="grid gap-x-3 py-3.5 last:pb-0 sm:grid-cols-[7.3rem_1fr]">
                          <dt className="font-semibold text-brand-800 tabular-nums">{date}</dt>
                          <dd>
                            {text}
                            {albums?.map((id, n) => (
                              <Link key={id} href={`/news/album/${id}`} prefetch={false}
                                className={`${styles.link} ml-2 inline-block text-sm`}>
                                사진첩{albums.length > 1 ? " " + (n + 1) : ""}
                              </Link>
                            ))}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </article>
                ))}
              </div>
            </Container>
          </section>
        ))}
        <div className="flex flex-wrap justify-center gap-3 px-4 pb-10">
          <a href="#gs-history" className={styles.lightAction}>교회소개로 돌아가기</a>
          <Link href="/news?tab=album" className={styles.action}>그레이스 사진첩</Link>
        </div>
      </Gallery>
    </div>
  );
}

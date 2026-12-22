import type { ReactNode } from "react";
import Link from "next/link";
import { church } from "@/data/church";
import { icons } from "./GuideIcons";
import GuideDetails from "./GuideDetails";
import VisitActions from "./VisitActions";
import "./worship.css";

/** 두 화면은 사진과 인사말만 달리하고, 첫 방문부터 오시는 길까지 한 곳에서 관리합니다. */
export default function VisitorGuide({ children }: { children?: ReactNode }) {
  const welcome = !children;
  return (
    <div id="grace-worship" className={welcome ? "gw-welcome" : "gw-guide"}>
      <GuideDetails />
      <div className="gw-hero">
        <div className="gw-image">
          <img
            src={welcome ? "/about/worship.jpg" : "/about/sanctuary.jpg"}
            width={1280}
            height={853}
            alt={
              welcome
                ? "함께 찬양하는 그레이스교회 성도들"
                : "그레이스홀에서 함께 예배드리는 그레이스교회 성도들"
            }
            fetchPriority="high"
          />
        </div>
        <div className="gw-wrap gw-hero-content">
          {welcome ? (
            <>
              <p className="gw-label">처음 오시는 분</p>
              <h1>
                그레이스교회에 오신 것을
                <br />
                진심으로 환영합니다.
              </h1>
            </>
          ) : (
            <>
              <p className="gw-label">예배 안내</p>
              <h1>함께 예배드리는 기쁨</h1>
              <p className="gw-hello">
                그레이스교회의 예배 자리에 <span>여러분을 진심으로 환영합니다.</span>
              </p>
            </>
          )}
          <nav className="gw-quick" aria-label="방문 안내 바로가기">
            <a href={welcome ? "/guide#gw-times" : "#gw-times"}>
              {icons.clock}
              <span>예배 시간</span>
            </a>
            {!welcome && (
              <a href="#gw-arrival">
                {icons.door}
                <span>처음 오시는 분</span>
              </a>
            )}
            <a href="#gw-visit">
              {icons.pin}
              <span>오시는 길</span>
            </a>
          </nav>
        </div>
      </div>
      {children}
      <section className="gw-arrival gw-wrap" aria-labelledby="gw-arrival" id="gw-first">
        <h2 id="gw-arrival" className="gw-head" tabIndex={-1}>
          처음 오실 때 안내
        </h2>
        <div className="gw-cards">
          <article>
            {icons.desk}
            <h3>도착 및 안내</h3>
            <p>
              <strong>2층 안내데스크</strong>에서 “처음 왔어요”라고 말씀해 주세요. 예배드릴 자리까지 친절히
              안내해 드리겠습니다.
            </p>
          </article>
          <article>
            {icons.congregation}
            <h3>
              온 가족 예배 <span>주일 오전 11시</span>
            </h3>
            <dl>
              <div>
                <dt>어른</dt>
                <dd>2층 그레이스홀</dd>
              </div>
              <div>
                <dt>어린이</dt>
                <dd>3층 주일학교 예배실</dd>
              </div>
              <div>
                <dt>아기 동반</dt>
                <dd>2층 자모실</dd>
              </div>
            </dl>
          </article>
          <article>
            {icons.teaTime}
            <h3>부담 없는 방문</h3>
            <p>
              처음부터 등록을 권유하지 않습니다. 편안하게 예배드리시고, 마음이 열릴 때 언제든 새가족팀과 따뜻한{" "}
              <span className="gw-together">차 한 잔</span> 나누어 주세요.
            </p>
          </article>
        </div>
      </section>
      <section className="gw-join" aria-labelledby="gw-join">
        <div className="gw-wrap">
          <h2 className="gw-head" id="gw-join">
            새가족 등록 절차
          </h2>
          <p>그레이스교회의 가족이 되고 싶으실 때, 아래 순서로 함께하실 수 있습니다.</p>
          <ol className="gw-steps" role="list">
            <li>
              <span>{icons.card}</span>
              <div>
                <h3>방문 및 작성</h3>
                <p>2층 안내데스크에서 새가족 카드를 작성합니다.</p>
              </div>
            </li>
            <li>
              <span>{icons.tea}</span>
              <div>
                <h3>환영 및 교제</h3>
                <p>
                  예배 후 새가족팀과 <span className="gw-together">차 한 잔</span>을 나누며 인사합니다.
                </p>
              </div>
            </li>
            <li>
              <span>{icons.book}</span>
              <div>
                <h3>새가족 교육</h3>
                <p>담임목사님과 함께 복음의 핵심과 교회의 비전을 나눕니다.</p>
              </div>
            </li>
            <li>
              <span>{icons.family}</span>
              <div>
                <h3>공동체 정착</h3>
                <p>셀처치(소그룹)에 함께하며 따뜻한 신앙생활을 이어갑니다.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>
      <section className="gw-wrap gw-faq" aria-labelledby="gw-faq">
        <h2 id="gw-faq" className="gw-head">
          자주 묻는 질문
        </h2>
        <div>
          <details>
            <summary>
              <span className="gw-q" aria-hidden="true">
                Q.
              </span>
              <span>어떤 옷을 입고 가면 되나요?</span>
              <span className="gw-toggle" aria-hidden="true"></span>
            </summary>
            <p>정장이 아니어도 괜찮습니다. 평소 입으시는 편하고 단정한 옷차림으로 오세요.</p>
          </details>
          <details>
            <summary>
              <span className="gw-q" aria-hidden="true">
                Q.
              </span>
              <span>교회가 처음인데 예배를 따라가기 어렵지 않을까요?</span>
              <span className="gw-toggle" aria-hidden="true"></span>
            </summary>
            <p>
              걱정하지 마세요. 모든 찬양 가사와 성경 말씀이 화면에 나옵니다. 예배는 편안한 분위기에서{" "}
              <span className="gw-together">약 1시간</span> 동안 진행됩니다.
            </p>
          </details>
          <details>
            <summary>
              <span className="gw-q" aria-hidden="true">
                Q.
              </span>
              <span>차를 가지고 가도 괜찮을까요?</span>
              <span className="gw-toggle" aria-hidden="true"></span>
            </summary>
            <p>
              교회 앞에 도착하셔서 <strong>비상깜빡이</strong>를 켜 주시면, 주차팀이 반갑게 맞이해 주차를
              도와드립니다.
            </p>
          </details>
        </div>
      </section>
      <section className="gw-wrap gw-visit" aria-labelledby="gw-visit" id="gw-directions">
        <h2 id="gw-visit" tabIndex={-1}>
          오시는 길
        </h2>
        <p>궁금한 점이 있으시면 언제든 편하게 전화해 주세요. 기쁜 마음으로 안내해 드리겠습니다.</p>

        <dl>
          <div>
            <dt>주소</dt>
            <dd>{church.addressFull}</dd>
          </div>
          <div>
            <dt>방문 문의</dt>
            <dd>
              <a href={`tel:${church.visitPhone.replace(/-/g, "")}`}>{church.visitPhone}</a>
            </dd>
          </div>
          {church.directions.parking && (
            <div>
              <dt>주차</dt>
              <dd>{church.directions.parking}</dd>
            </div>
          )}
        </dl>
        <div className="gw-maps">
          <VisitActions />
        </div>
        <Link href="/location" className="gw-transit">
          지도와 대중교통 안내 보기
        </Link>
      </section>
    </div>
  );
}

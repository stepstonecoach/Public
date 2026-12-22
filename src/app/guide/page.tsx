import type { Metadata } from "next";
import CopyButton from "@/components/CopyButton";
import { icons } from "@/components/GuideIcons";
import VisitorGuide from "@/components/VisitorGuide";
import WorshipTable from "@/components/WorshipTable";
import { church } from "@/data/church";
import { onlineEtiquette, worshipEtiquette, worshipIntro } from "@/data/guide";

export const metadata: Metadata = { title: "예배 안내" };

export default function GuidePage() {
  const { bank, account, holder } = church.offering;
  return (
    <VisitorGuide>
      <section className="gw-wrap gw-intro" id="worship" aria-labelledby="gw-greeting">
        <div className="gw-message">
          <h2 id="gw-greeting">
            예배는 하나님을 만나는
            <br />
            <em>기쁘고 복된 시간</em>입니다.
          </h2>
          <p>
            {worshipIntro[0]} <span className="gw-response">{worshipIntro[1]}</span>
          </p>
          <p>{worshipIntro[2]}</p>
        </div>
        <WorshipTable />
      </section>

      <div className="gw-wrap gw-guide-extras">
        <details id="gw-ready">
          <summary>
            {icons.book}예배를 준비하는 마음
            <span className="gw-toggle" aria-hidden="true" />
          </summary>
          <div className="gw-extra">
            <h3>교회에서 예배드릴 때</h3>
            <ul>
              {worshipEtiquette.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <h3>온라인으로 예배드릴 때</h3>
            <ul>
              {onlineEtiquette.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </details>

        {/* /news/offering에서 이동하는 기존 #offering 주소도 유지 */}
        <div id="offering">
          <details id="gw-giving">
            <summary>
              {icons.gift}감사로 드리는 헌금
              <span className="gw-toggle" aria-hidden="true" />
            </summary>
            <div className="gw-extra">
              <h3>교회에서 헌금하실 때</h3>
              <p>예배 시작 전에 2층 본당 안쪽 뒤편에 마련된 헌금함에 준비하신 헌금을 넣어 주세요.</p>
              <h3>온라인으로 헌금하실 때</h3>
              <p>
                교회에 오시기 어려운 분은 아래 계좌를 이용하시거나 다음에 교회에 오실 때 헌금하실 수 있습니다.
              </p>
              <div className="gw-account">
                <div>
                  <strong>
                    {bank} <span>{account}</span>
                  </strong>
                  <span>예금주 {holder}</span>
                </div>
                <CopyButton text={account.replace(/-/g, "")} label="계좌번호 복사" className="gw-copy" />
              </div>
              <p>보내는 분의 이름 뒤에 헌금 종류를 적어 주세요.</p>
              <p className="gw-example">홍길동주일 · 홍길동십일조 · 홍길동벽돌</p>
            </div>
          </details>
        </div>
      </div>
    </VisitorGuide>
  );
}

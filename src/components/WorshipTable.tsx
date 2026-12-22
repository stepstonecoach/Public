import { church, type WorshipService } from "@/data/church";
import { icons } from "./GuideIcons";

function Schedule({ services, sunday = false }: { services: WorshipService[]; sunday?: boolean }) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  return (
    <>
      <dl className={sunday ? "gw-sun" : "gw-week"}>
        {services.map(({ name, time, place, day, startsOn, broadcast }) => (
          <div className="gw-time" key={name}>
            <dt>
              {name}
              {startsOn && today < startsOn && (
                <small className="text-leaf-700">
                  {startsOn.slice(0, 4)}년 {Number(startsOn.slice(5, 7))}월부터
                </small>
              )}
              {broadcast && (
                <span className="gw-stream">
                  {icons.stream}
                  {broadcast.replace("YouTube", "유튜브")}
                </span>
              )}
            </dt>
            <dd>
              {!sunday && <span className="gw-day">{day}</span>}
              <b>{time.replace(/ 0(\d):/, " $1:").replace(/:00$/, "시")}</b>
              <span>{place.replace(/^(.+) \((\d+층)\)$/, "$2 $1").replace("비젼홀", "주일학교 예배실")}</span>
            </dd>
          </div>
        ))}
      </dl>
      {services.map(
        ({ name, note }) =>
          note && (
            <p key={name} className="gw-aside">
              {name}는 {note.replace(/^\(|\)$/g, "").replace("새벽기도로", "새벽기도회로")}.
            </p>
          ),
      )}
    </>
  );
}

/** 주일 예배는 바로 표시하고 주중 모임은 펼쳐서 확인합니다. */
export default function WorshipTable() {
  return (
    <div className="gw-times" id="gw-times" tabIndex={-1}>
      <h2>{icons.clock}함께 드리는 예배</h2>
      <Schedule services={church.worship.filter((w) => w.day === "주일")} sunday />
      <details>
        <summary>
          {icons.calendar}주중 예배와 기도회
          <span className="gw-toggle" aria-hidden="true" />
        </summary>
        <Schedule services={church.worship.filter((w) => w.day !== "주일")} />
      </details>
    </div>
  );
}

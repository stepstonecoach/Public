import type { Metadata } from "next";
import type { ReactNode } from "react";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { church } from "@/data/church";

export const metadata: Metadata = { title: "오시는길" };

export default function LocationPage() {
  const q = encodeURIComponent(church.address);
  const { directions } = church;

  return (
    <>
      <PageHeader title="오시는길" description={`${church.address} ${church.addressDetail}`} />
      <Container className="mt-12 grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-gray-100 bg-gray-100">
            <iframe
              title="교회 위치 지도"
              src={`https://www.google.com/maps?q=${q}&output=embed`}
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <MapLink href={`https://map.naver.com/p/search/${q}`} label="네이버 지도" />
            <MapLink href={`https://map.kakao.com/?q=${q}`} label="카카오맵" />
          </div>
        </div>

        <div className="space-y-8 lg:col-span-2">
          <InfoBlock title="주소">
            <p>{church.address}</p>
            <p className="text-gray-500">
              {church.addressDetail} (우){church.postalCode}
            </p>
            <p className="text-gray-500">지번 | {church.addressJibun}</p>
            <p className="mt-2">전화 {church.phone}</p>
            <p>팩스 {church.fax}</p>
            <p>
              메일{" "}
              <a href={`mailto:${church.email}`} className="text-brand-700 hover:underline">
                {church.email}
              </a>
            </p>
          </InfoBlock>
          {directions.subway.length > 0 && (
            <InfoBlock title="지하철">
              {directions.subway.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </InfoBlock>
          )}
          {directions.bus.length > 0 && (
            <InfoBlock title="버스">
              {directions.bus.map((b) => (
                <p key={b}>{b}</p>
              ))}
            </InfoBlock>
          )}
          {directions.parking && (
            <InfoBlock title="주차">
              <p>{directions.parking}</p>
            </InfoBlock>
          )}
          <InfoBlock title="SNS">
            <p>
              <a href={church.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
                유튜브
              </a>
              {" · "}
              <a href={church.instagramUrl} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
                인스타그램
              </a>
            </p>
          </InfoBlock>
        </div>
      </Container>
    </>
  );
}

function InfoBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-bold tracking-wide text-brand-700">{title}</h2>
      <div className="space-y-1 text-gray-700">{children}</div>
    </section>
  );
}

function MapLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:border-brand-300 hover:text-brand-700"
    >
      {label}에서 보기
    </a>
  );
}

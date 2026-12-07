import { church } from "@/data/church";
import Container from "./Container";
import InstallAppButton from "./InstallAppButton";

export default function Footer() {
  return (
    <footer className="mt-20 bg-brand-900 text-brand-100">
      <Container className="grid gap-6 py-10 text-sm sm:grid-cols-2">
        <div>
          <p className="text-base font-semibold text-white">{church.fullName}</p>
          <p className="mt-2">
            {church.address} {church.addressDetail}
          </p>
          <p className="mt-1">
            전화 {church.phone} · 팩스 {church.fax}
          </p>
          <p className="mt-1">
            {church.email}
          </p>
        </div>
        <div className="sm:text-right">
          <div className="mb-3">
            <InstallAppButton variant="footer" />
          </div>
          <a
            href={church.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-md border border-brand-600 px-3 py-1.5 hover:bg-brand-800"
          >
            유튜브 채널
          </a>
          <a
            href={church.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-block rounded-md border border-brand-600 px-3 py-1.5 hover:bg-brand-800"
          >
            인스타그램
          </a>
          <p className="mt-4 text-brand-300">
            © {new Date().getFullYear()} {church.nameEn}. All rights reserved.
          </p>
        </div>
      </Container>
    </footer>
  );
}

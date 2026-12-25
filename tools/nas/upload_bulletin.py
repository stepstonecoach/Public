#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
그레이스교회 — NAS 주보 자동 올리기 (시놀로지 작업 스케줄러에서 토요일에 실행)

1) 다가오는 주일 날짜를 계산 (오늘이 주일이면 오늘)
2) NAS 폴더  {BASE}/0. {연도}년_예배_주일예배/주일예배({연도}-{월일})/주보  에서
   jpg·jpeg·png·pdf 파일을 이름순으로 찾음  (예: 12월 13일 주보001.jpg, 002.jpg …)
3) 홈페이지에 그 주일 주보가 이미 있으면 아무것도 하지 않음 (관리자가 먼저 올린 경우 포함)
4) 'NAS 주보 계정'으로 로그인 → 파일 올리기 → 주보 등록
5) (설정에 LETTERS_BASE 가 있으면) 선교편지 폴더도 확인
   {LETTERS_BASE}/{선교지 이름}/편지파일  — 아직 안 올린 편지만 올림 (선교지 이름 = 관리자 '선교기도제목' 이름)
6) (설정에 PRAYERS_BASE 가 있으면) 최근 화요일 저녁기도회 PPT 에서 '금주의 기도제목' 슬라이드를 읽어
   중보기도제목 게시판에 등록  {PRAYERS_BASE}/0. {연도}년/{연도-월-일} 저녁기도회/*.pptx
   그 주 기도제목이 이미 있으면(관리자가 먼저 넣은 경우 포함) 건드리지 않음

설정은 같은 폴더의 bulletin_upload.conf 에 적음 (비밀번호가 들어 있으니 이 파일은 공유하지 말 것)
표준 라이브러리만 사용 — 시놀로지 DSM 7 기본 python3 로 실행됨
"""
import datetime as dt
import hashlib
import zipfile
import xml.etree.ElementTree as ET
import json
import re
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CONF = os.path.join(HERE, "bulletin_upload.conf")
EXTS = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".pdf": "application/pdf"}
MAX_BYTES = 10 * 1024 * 1024  # 홈페이지 저장소 한도


def log(msg):
    print(f"[{dt.datetime.now():%Y-%m-%d %H:%M:%S}] {msg}", flush=True)


def load_conf():
    conf = {}
    with open(CONF, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                conf[k.strip()] = v.strip()
    for k in ("SUPABASE_URL", "ANON_KEY", "EMAIL", "PASSWORD", "BASE"):  # LETTERS_BASE 는 선택
        if not conf.get(k):
            sys.exit(f"설정 파일에 {k} 가 없습니다: {CONF}")
    conf["SUPABASE_URL"] = conf["SUPABASE_URL"].rstrip("/")
    return conf


def next_sunday(today=None):
    # 한국 시간 기준
    today = today or (dt.datetime.utcnow() + dt.timedelta(hours=9)).date()
    return today + dt.timedelta(days=(6 - today.weekday()) % 7)


def find_folder(base, sunday):
    """{BASE}/0. 2027년_예배_주일예배/주일예배(2027-0103)/주보
    이름이 조금 달라도(띄어쓰기·앞 번호 등) 연도와 '2027-0103'이 들어간 폴더를 찾아감"""
    y, md = str(sunday.year), f"{sunday:%m%d}"
    exact = os.path.join(base, f"0. {y}년_예배_주일예배", f"주일예배({y}-{md})", "주보")
    if os.path.isdir(exact):
        return exact
    try:
        years = [d for d in os.listdir(base) if f"{y}년" in d and os.path.isdir(os.path.join(base, d))]
        for yd in years:
            for wd in os.listdir(os.path.join(base, yd)):
                if f"{y}-{md}" in wd.replace(" ", ""):
                    cand = os.path.join(base, yd, wd, "주보")
                    if os.path.isdir(cand):
                        return cand
    except OSError:
        pass
    return exact


def request(method, url, headers, body=None):
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            data = r.read()
            return r.status, (json.loads(data) if data else None)
    except urllib.error.HTTPError as e:
        text = e.read().decode("utf-8", "replace")
        raise RuntimeError(f"{method} {url.split('?')[0]} → {e.code}: {text[:300]}")


def upload_bulletin(conf, login):
    sunday = next_sunday()
    if len(sys.argv) > 1:  # 시험용: python3 upload_bulletin.py 2026-12-13
        sunday = dt.date.fromisoformat(sys.argv[1])
    date = sunday.isoformat()
    folder = find_folder(conf["BASE"], sunday)
    log(f"주일 {date} 주보 폴더: {folder}")

    api = conf["SUPABASE_URL"]
    anon = {"apikey": conf["ANON_KEY"]}

    # 이미 등록된 주보가 있으면 끝
    _, rows = request("GET", f"{api}/rest/v1/bulletins?select=id&bulletin_date=eq.{date}", anon)
    if rows:
        log("홈페이지에 이미 이 주일 주보가 있습니다. 건너뜁니다.")
        return 0

    if not os.path.isdir(folder):
        log("주보 폴더가 아직 없습니다. 다음 실행 때 다시 확인합니다.")
        return 0
    files = sorted(
        f for f in os.listdir(folder)
        if os.path.splitext(f)[1].lower() in EXTS and not f.startswith(".")
    )
    if not files:
        log("주보 파일이 아직 없습니다. 다음 실행 때 다시 확인합니다.")
        return 0
    log(f"찾은 파일 {len(files)}개: {', '.join(files)}")

    bearer = login()

    # 올리기 (저장소 경로는 영문으로: 2026-12-13/nas-<시각>-01.jpg)
    stamp = int(time.time())
    uploaded = []
    for i, name in enumerate(files, 1):
        full = os.path.join(folder, name)
        size = os.path.getsize(full)
        if size > MAX_BYTES:
            log(f"건너뜀: {name} ({size // 1024 // 1024}MB, 10MB 넘음)")
            continue
        ext = os.path.splitext(name)[1].lower()
        ext = ".jpg" if ext == ".jpeg" else ext
        path = f"{date}/nas-{stamp}-{i:02d}{ext}"
        with open(full, "rb") as fh:
            request(
                "POST",
                f"{api}/storage/v1/object/bulletins/{urllib.parse.quote(path)}",
                {**bearer, "Content-Type": EXTS[ext], "Cache-Control": "max-age=31536000"},
                fh.read(),
            )
        uploaded.append({"path": path, "name": name})
        log(f"올림: {name} → {path}")
    if not uploaded:
        log("올릴 수 있는 파일이 없습니다.")
        return 1

    # 주보 등록
    _, result = request(
        "POST",
        f"{api}/rest/v1/rpc/nas_register_bulletin",
        {**bearer, "Content-Type": "application/json"},
        json.dumps({"p_date": date, "p_files": uploaded}).encode(),
    )
    log("주보를 홈페이지에 등록했습니다." if result == "created" else f"결과: {result}")
    return 0



LETTER_EXTS = {".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png"}
LETTER_MAX = 20 * 1024 * 1024
LETTER_PER_RUN = 30  # 처음 실행할 때 한꺼번에 너무 많이 올리지 않도록


def letter_date(name, full):
    """파일 이름의 날짜(2026-12-05, 20261205, 2026.12, 2026년 12월 …) → 없으면 파일 수정일"""
    m = re.search(r"(20\d{2})\s*[-._년]?\s*(\d{1,2})\s*[-._월]?\s*(\d{1,2})?", name)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3) or 1)
        try:
            return dt.date(y, mo, d).isoformat()
        except ValueError:
            pass
    return dt.date.fromtimestamp(os.path.getmtime(full)).isoformat()


def upload_letters(conf, login):
    base = conf.get("LETTERS_BASE", "")
    if not base:
        return 0
    if not os.path.isdir(base):
        log(f"[기도편지] 선교편지 폴더가 없습니다: {base}")
        return 0
    api = conf["SUPABASE_URL"]
    bearer = login()
    _, keys = request("POST", f"{api}/rest/v1/rpc/nas_letter_keys", {**bearer, "Content-Type": "application/json"}, b"{}")
    done = set(keys or [])
    count = 0
    for mission in sorted(os.listdir(base)):
        folder = os.path.join(base, mission)
        if mission.startswith(".") or mission.startswith("#") or not os.path.isdir(folder):
            continue
        tag = hashlib.md5(mission.encode("utf-8")).hexdigest()[:8]
        for name in sorted(os.listdir(folder)):
            ext = os.path.splitext(name)[1].lower()
            key = f"{mission}/{name}"
            if name.startswith(".") or ext not in LETTER_EXTS or key in done:
                continue
            if count >= LETTER_PER_RUN:
                log(f"[기도편지] 이번에는 {LETTER_PER_RUN}개까지만 올렸습니다. 나머지는 다음 실행 때 올립니다.")
                return 0
            full = os.path.join(folder, name)
            if os.path.getsize(full) > LETTER_MAX:
                log(f"[기도편지] 건너뜀(20MB 넘음): {key}")
                continue
            ext2 = ".jpg" if ext == ".jpeg" else ext
            path = f"nas/{tag}/{int(time.time())}-{count:02d}{ext2}"
            with open(full, "rb") as fh:
                request(
                    "POST",
                    f"{api}/storage/v1/object/mission-letters/{urllib.parse.quote(path)}",
                    {**bearer, "Content-Type": LETTER_EXTS[ext]},
                    fh.read(),
                )
            _, result = request(
                "POST",
                f"{api}/rest/v1/rpc/nas_register_mission_letter",
                {**bearer, "Content-Type": "application/json"},
                json.dumps({
                    "p_mission": mission,
                    "p_key": key,
                    "p_title": os.path.splitext(name)[0],
                    "p_date": letter_date(name, full),
                    "p_path": path,
                    "p_name": name,
                }).encode(),
            )
            if result == "no-mission":
                log(f"[기도편지] '{mission}' 이름의 선교지가 홈페이지에 없습니다. 폴더 이름을 관리자 '선교기도제목'의 이름과 같게 해 주세요.")
                break
            log(f"[기도편지] 올림: {key} ({result})")
            count += 1
    if count == 0:
        log("[기도편지] 새 편지가 없습니다.")
    return 0


A_NS = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
PRAYER_DAYS = 14  # 최근 2주 안의 화요일 폴더만 봄


def pptx_paragraphs(path):
    """pptx 슬라이드마다 문단 글자 목록 (표준 라이브러리만)"""
    slides = []
    with zipfile.ZipFile(path) as z:
        names = [n for n in z.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", n)]
        names.sort(key=lambda n: int(re.search(r"(\d+)\.xml$", n).group(1)))
        for n in names:
            root = ET.fromstring(z.read(n))
            paras = []
            for p in root.iter(A_NS + "p"):
                text = "".join(t.text or "" for t in p.iter(A_NS + "t")).strip()
                if text:
                    paras.append(text)
            slides.append(paras)
    return slides


def parse_prayers(path):
    """'금주의 기도제목' 슬라이드 → (표기 기간, [기도제목…]) 없으면 None"""
    for paras in pptx_paragraphs(path):
        head = next((i for i, t in enumerate(paras) if "금주의기도제목" in t.replace(" ", "")), None)
        if head is None:
            continue
        m = re.search(r"\(([^)]*\d[^)]*)\)", paras[head])
        period = m.group(1).strip() if m else ""
        items = []
        for t in paras[head + 1:]:
            t = re.sub(r"^\s*\d+\s*[.)]\s*", "", t).strip()
            if t:
                items.append(t[:300])
        if items:
            return period, items[:20]
    return None


def upload_prayers(conf, login):
    base = conf.get("PRAYERS_BASE", "")
    if not base:
        return 0
    if not os.path.isdir(base):
        log(f"[기도제목] 저녁기도회 폴더가 없습니다: {base}")
        return 0
    api = conf["SUPABASE_URL"]
    today = dt.date.today()
    for back in range(PRAYER_DAYS + 1):
        day = today - dt.timedelta(days=back)
        if day.weekday() != 1:  # 화요일만
            continue
        ydir = os.path.join(base, f"0. {day.year}년")
        if not os.path.isdir(ydir):
            continue
        folders = [d for d in os.listdir(ydir) if d.startswith(day.isoformat()) and os.path.isdir(os.path.join(ydir, d))]
        files = []
        for d in folders:
            files += [os.path.join(ydir, d, f) for f in sorted(os.listdir(os.path.join(ydir, d)))
                      if f.lower().endswith(".pptx") and not f.startswith((".", "~$"))]
        found = None
        for f in files:
            try:
                found = parse_prayers(f)
            except Exception as e:
                log(f"[기도제목] PPT 를 읽지 못함: {f} ({e})")
            if found:
                break
        if not found:
            if folders:
                log(f"[기도제목] {day} 폴더에서 '금주의 기도제목' 슬라이드를 찾지 못했습니다.")
            continue
        period, items = found
        monday = day - dt.timedelta(days=day.weekday())
        if not period:
            period = f"{day.year}.{day.month}.{day.day}."
        _, result = request(
            "POST",
            f"{api}/rest/v1/rpc/nas_register_prayer_topics",
            {**login(), "Content-Type": "application/json"},
            json.dumps({"p_week": monday.isoformat(), "p_period": period, "p_items": items}).encode(),
        )
        log(f"[기도제목] {day} ({period}) {len(items)}개 — {'등록' if result == 'created' else '이미 있음'}")
    return 0


def main():
    conf = load_conf()
    api = conf["SUPABASE_URL"]
    token = {}

    def login():
        if "h" not in token:
            _, auth = request(
                "POST",
                f"{api}/auth/v1/token?grant_type=password",
                {"apikey": conf["ANON_KEY"], "Content-Type": "application/json"},
                json.dumps({"email": conf["EMAIL"], "password": conf["PASSWORD"]}).encode(),
            )
            token["h"] = {"apikey": conf["ANON_KEY"], "Authorization": f"Bearer {auth['access_token']}"}
        return token["h"]

    code = 0
    for job in (upload_bulletin, upload_letters, upload_prayers):
        try:
            code |= job(conf, login) or 0
        except Exception as e:  # 한쪽이 실패해도 다른 쪽은 진행
            log(f"실패({job.__name__}): {e}")
            code = 1
    return code


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # 작업 스케줄러 메일로 받아볼 수 있게 출력
        log(f"실패: {e}")
        sys.exit(1)

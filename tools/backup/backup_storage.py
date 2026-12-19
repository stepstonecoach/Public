#!/usr/bin/env python3
"""
그레이스교회 홈페이지 — Supabase 저장소(Storage) 파일 백업

  python3 backup_storage.py <저장할 폴더>
  예) python3 backup_storage.py "D:/홈페이지백업/storage"
      python3 backup_storage.py /volume1/06_행정자료/홈페이지백업/storage

- 관리자 계정 이메일·비밀번호를 실행할 때 물어봅니다(어디에도 저장하지 않음).
- 버킷별 폴더(albums, albums-private, bulletins, member-photos, mission-letters, mission-photos)에
  홈페이지와 같은 경로로 내려받습니다.
- 이미 받은 파일(같은 크기)은 건너뛰므로, 다음에 다시 실행하면 새로 생긴 파일만 받습니다.
- 표준 라이브러리만 사용 (Python 3.8 이상, 추가 설치 없음)

주의: 성도 개인정보(교적 사진·새가족 사진·선교 편지)가 들어 있으니
      저장 폴더는 관리자만 접근하도록 권한을 걸어 두세요.
"""
import getpass
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://bkflevfcyghazdqjivbp.supabase.co")
# 공개(publishable) 키 — 홈페이지가 브라우저에 그대로 보내는 값이라 비밀이 아님
ANON_KEY = os.environ.get("ANON_KEY", "sb_publishable_cts4-VKJvK4yWqDX-7w6lA_D4rfgeqg")
BUCKETS = ["albums", "albums-private", "bulletins", "member-photos", "mission-letters", "mission-photos"]


class Session:
    def __init__(self, email, password):
        self.access = None
        self.refresh = None
        self._login({"email": email, "password": password}, "password")

    def _login(self, body, grant):
        data = self._req("POST", f"/auth/v1/token?grant_type={grant}", body, auth=False)
        self.access, self.refresh = data["access_token"], data["refresh_token"]

    def renew(self):
        self._login({"refresh_token": self.refresh}, "refresh_token")

    def _req(self, method, path, body=None, auth=True, raw=False):
        headers = {"apikey": ANON_KEY}
        if auth:
            headers["Authorization"] = f"Bearer {self.access}"
        payload = None
        if body is not None:
            payload = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(SUPABASE_URL + path, data=payload, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read() if raw else json.loads(r.read() or b"null")

    def call(self, method, path, body=None, raw=False):
        for attempt in range(4):
            try:
                return self._req(method, path, body, raw=raw)
            except urllib.error.HTTPError as e:
                if e.code in (400, 401, 403) and attempt == 0 and "/object/list" not in path:
                    self.renew()  # 로그인 만료 → 새로 받기
                    continue
                if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                    time.sleep(2 * (attempt + 1))
                    continue
                raise
            except urllib.error.URLError:
                if attempt < 3:
                    time.sleep(2 * (attempt + 1))
                    continue
                raise


def list_all(s, bucket, prefix=""):
    """버킷 안의 모든 파일 (하위 폴더까지)"""
    out, offset = [], 0
    while True:
        items = s.call("POST", f"/storage/v1/object/list/{bucket}",
                       {"prefix": prefix, "limit": 1000, "offset": offset, "sortBy": {"column": "name", "order": "asc"}}) or []
        for it in items:
            path = f"{prefix}{it['name']}"
            if it.get("id") is None:  # 폴더
                out += list_all(s, bucket, path + "/")
            else:
                out.append((path, int((it.get("metadata") or {}).get("size") or 0)))
        if len(items) < 1000:
            return out
        offset += 1000


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    dest = os.path.abspath(sys.argv[1])
    os.makedirs(dest, exist_ok=True)
    email = os.environ.get("BACKUP_EMAIL") or input("관리자 이메일: ").strip()
    password = getpass.getpass("비밀번호 (화면에 보이지 않음): ")
    try:
        s = Session(email, password)
    except urllib.error.HTTPError as e:
        print(f"로그인 실패 ({e.code}). 이메일·비밀번호를 확인하세요.")
        sys.exit(1)
    del password

    total_new = total_skip = total_fail = 0
    for bucket in BUCKETS:
        try:
            files = list_all(s, bucket)
        except urllib.error.HTTPError as e:
            print(f"[{bucket}] 목록을 읽지 못했습니다 ({e.code}) — 관리자 계정인지 확인하세요.")
            continue
        print(f"[{bucket}] {len(files)}개")
        for i, (path, size) in enumerate(files, 1):
            local = os.path.join(dest, bucket, *path.split("/"))
            if os.path.exists(local) and (size == 0 or os.path.getsize(local) == size):
                total_skip += 1
                continue
            os.makedirs(os.path.dirname(local), exist_ok=True)
            try:
                data = s.call("GET", f"/storage/v1/object/authenticated/{bucket}/{urllib.parse.quote(path)}", raw=True)
                tmp = local + ".part"
                with open(tmp, "wb") as f:
                    f.write(data)
                os.replace(tmp, local)
                total_new += 1
            except Exception as e:  # noqa: BLE001
                total_fail += 1
                print(f"  실패: {path} ({e})")
            if i % 200 == 0:
                print(f"  … {i}/{len(files)}")
    print(f"\n끝. 새로 받음 {total_new}개 · 이미 있음 {total_skip}개 · 실패 {total_fail}개")
    print(f"저장 위치: {dest}")


if __name__ == "__main__":
    main()

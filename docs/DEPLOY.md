# FREEFALL 배포

## 1. 로컬 확인

Node.js 22에서 다음 명령을 실행합니다. GitHub Actions에서도 동일한 검사를 실행하도록 설정했습니다.

```sh
npm ci
npm run check
```

브라우저 설치 방법은 [README](../README.md)를 참고하세요. 웹 빌드만 확인하려면 `npm run dev`를 사용합니다. `dist/index.html`은 HTTP 서버를 통해 열고, 인터넷 연결 없이 직접 실행할 때는 `npm run offline`으로 만든 `Freefall.html`을 사용합니다.

## 2. GitHub Pages

[저장소](https://github.com/coshaman/freefall)에서 Settings → Pages → Source는 **GitHub Actions**입니다. [Check FREEFALL](https://github.com/coshaman/freefall/actions/workflows/ci.yml)이 PR과 푸시를 검사합니다. main에서 검사에 성공하면 `dist/`만 [기존 GitHub Pages 주소](https://coshaman.github.io/freefall/)에 자동 배포합니다. Actions에서 main을 선택해 수동으로 다시 실행할 수도 있습니다. 별도 서버, Vercel 계정, 배포용 개인 토큰은 필요하지 않습니다.

```sh
git status
git diff --check
npm run check
git push origin main
```

변경 파일을 검토하고 커밋한 뒤 푸시합니다. 배포가 실패하면 Actions의 check와 deploy 로그를 확인합니다. 잘못된 버전을 되돌리려면 문제의 커밋을 `git revert`로 취소하고 다시 푸시합니다. 저장 데이터 형식을 변경했다면 이전 버전에서 복구되는지도 확인하세요.

### www.coshaman.com 배포

대표 주소 [www.coshaman.com/freefall/](https://www.coshaman.com/freefall/)는 [포트폴리오 저장소](https://github.com/coshaman/portfolio)의 master 브랜치에서 서비스합니다. 이쪽은 별도로 반영합니다. 포트폴리오 전체에 대한 쓰기 권한을 게임 CI에 부여하지 않습니다.

처음 한 번만 `git clone https://github.com/coshaman/portfolio.git .release-portfolio`를 실행합니다. 게임의 main 브랜치가 위 검사를 통과한 뒤 깨끗한 포트폴리오 작업 폴더에서 아래 순서로 반영합니다.

```sh
git -C .release-portfolio status --short
git -C .release-portfolio pull --ff-only
npm run stage:domain
git -C .release-portfolio add -- freefall
git -C .release-portfolio diff --cached --stat
git -C .release-portfolio commit -m "Update FREEFALL"
git -C .release-portfolio push origin master
```

이 과정은 빌드 파일만 복사합니다. 이전 번들은 캐시된 HTML이 동작하도록 유지합니다. 루트의 `robots.txt`는 홈페이지와 게임 사이트맵을 각각 안내합니다. `/parkour/`는 게임 기본 주소로 이동합니다. IndexNow 확인 파일의 적용 범위는 `/freefall/`입니다. 도메인과 기존 주소의 브라우저 저장소는 서로 독립적입니다.

## 3. 언어와 검색

- [기본 주소](https://www.coshaman.com/freefall/)에서만 언어를 고릅니다. 메뉴에서 선택해 저장한 값, 대표 지역 시간대, 브라우저의 지원 언어 순으로 확인하고 모두 일치하지 않으면 영어를 사용합니다. 위치 권한이나 외부 IP 조회 서비스는 사용하지 않습니다. 여행 중이거나 기기 설정이 다르면 실제 지역과 다를 수 있습니다.
- 특정 언어로 공유하려면 주소 끝에 `ko/`, `en/`, `ja/`, `es/`, `pt/`, `fr/`를 넣습니다. 직접 연 주소는 자동 전환하지 않습니다. 언어를 바꿔도 동일한 도메인에 저장한 게임 진행도는 유지됩니다.
- `i18n/pages.json`은 제목, 요약, 플레이 가이드를 담습니다. `i18n/guides.json`의 공략은 언어별 `guide/`에서 게임을 실행하지 않고 읽을 수 있습니다. `i18n/chases.json`은 언어별 `police-chase/`에서 두 모드를 비교합니다. 게임 주소 뒤에 `#story` 또는 `#parkour`를 붙이면 해당 모드가 선택됩니다. 게임 문구는 `i18n/labels.json`에서 한국어, 영어, 일본어, 스페인어, 포르투갈어, 프랑스어 순으로 관리합니다. 게임 규칙이나 조작이 바뀌면 두 파일을 함께 확인하세요.
- [사이트맵](https://www.coshaman.com/freefall/sitemap.xml)과 각 페이지의 canonical, hreflang, 공유 이미지, VideoGame 데이터를 빌드할 때 생성합니다. 검색 노출 현황은 소유권을 확인한 Google Search Console URL 접두어 속성에서 사이트맵을 제출하고 추적할 수 있습니다.
- 기본 공개 주소를 바꾸면 빌드 환경의 `SITE_URL`을 새 HTTPS 주소로 지정하고 README와 GitHub의 홈페이지도 수정합니다. 다른 경로에서도 실행되도록 에셋은 상대 경로로 연결합니다. Vercel을 이용할 경우 `vercel.json`에 있는 빌드 설정을 사용할 수 있습니다.

## 4. 배포 후 확인

- 새 브라우저 프로필에서 튜토리얼이 선택되는지, 이동 입력과 오디오가 동작하는지 확인합니다.
- 스토리에서 첫 장비를 얻은 뒤 새로고침하여 이어하기를 확인합니다.
- 파쿠르에서 추격자를 끄고 켜 봅니다. 고층 구간에서는 V로 저사양 모드 전환을 확인합니다.
- 브라우저 개발자 도구에서 HTML과 `../assets/game-*.js`가 정상 응답하는지 확인합니다. 소스 파일, 환경 파일과 테스트는 배포에 포함되지 않습니다.
- 각 언어 페이지의 플레이 가이드와 언어 선택 메뉴를 열고 기본 주소 재방문 시 선택이 유지되는지 확인합니다.

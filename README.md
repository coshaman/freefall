# FREEFALL

[**Play FREEFALL**](https://www.coshaman.com/freefall/) · [한국어](https://www.coshaman.com/freefall/ko/) · [English](https://www.coshaman.com/freefall/en/) · [日本語](https://www.coshaman.com/freefall/ja/) · [Español](https://www.coshaman.com/freefall/es/) · [Português](https://www.coshaman.com/freefall/pt/) · [Français](https://www.coshaman.com/freefall/fr/)

[경찰차 도주와 옥상 추격전](https://www.coshaman.com/freefall/ko/police-chase/) · [Escape the police on foot or by car](https://www.coshaman.com/freefall/en/police-chase/)

[파쿠르 조작과 탈출 공략](https://www.coshaman.com/freefall/ko/guide/) · [Parkour controls & police escape guide](https://www.coshaman.com/freefall/en/guide/)

A first-person browser game built with Three.js. Leap between skyscrapers, slide down sloping glass roofs, escape a police chase or skydive through nine rings. Use a desktop browser with WebGL 2, a keyboard and a mouse. Open the guide in the main menu for controls.

빌딩 사이를 뛰어넘고, 경사진 유리 지붕을 미끄러져 내려가고, 도심 위를 활강하는 1인칭 3D 웹 게임입니다. 키보드와 마우스, WebGL 2를 지원하는 PC 브라우저가 필요합니다.

![유리 지붕 위 낙하산 장비](docs/rooftop.jpg)

## 시작하기

Node.js 22와 npm을 설치한 뒤 프로젝트 루트에서 실행합니다.

```sh
npm ci
npm run dev
```

[로컬 게임 열기](http://127.0.0.1:4173) · [GitHub Pages 배포 가이드](docs/DEPLOY.md)

처음 방문하면 튜토리얼이 선택됩니다. **Space**로 시작하세요. 연습을 마치면 스토리로 이어지고 다음 방문부터 스토리가 기본 선택됩니다. 스토리 진행 기록이 이미 있는 플레이어도 이어서 플레이할 수 있습니다. 메뉴에서 튜토리얼을 다시 선택할 수 있습니다.

## 모드와 조작

| 모드 | 플레이 방법 |
| --- | --- |
| 스토리 | 옥상과 거리, 지하를 연결하는 21개 목표에 도전합니다. 완료한 목표까지 자동 저장됩니다. |
| 자유 파쿠르 | 추격 여부, 인원, 추격 난이도를 선택할 수 있습니다. |
| 링 코스 | 1,200m에서 낙하하며 링을 통과하고 착륙합니다. 200m 이하에서 E로 낙하산을 엽니다. |
| 자유 비행 | E 낙하산, G 패러글라이더, J 제트팩, Q 장비 해제 |
| 튜토리얼 | 이동, 체포 탈출, 하수도, 운전, 등반, 낙하산을 순서대로 연습합니다. |

| 스토리 및 파쿠르 | 키 |
| --- | --- |
| 이동 및 시점 | WASD 또는 방향키, 마우스, C 시점 정렬, [ / ] 감도 |
| 질주 · 점프 · 슬라이드 | Shift · Space · F |
| 파이프 | E 길게 잡기, W / S 등반과 하강, Q 놓기 |
| 낙하산 확보 후 전개 | B |
| 넘어지거나 붙잡혔을 때 | Space |
| 맨홀 출입 · 순찰차 탑승과 하차 | Q |
| 하수도 은신 | 파란 벽감에서 Z 유지 |
| 운전 | W / S 가감속, A / D 조향, Space 제동 |
| 일시정지 · 재시작 | P 또는 Esc · R |
| 표시와 소리 | T 날씨, V 저사양 모드, M 음소거, G 전체 화면, H 스토리 사진 모드 |

Easy에서는 자동 낙하산과 벽차기를 사용할 수 있습니다. Normal과 Hard에서는 낙하산을 직접 펼쳐야 합니다. Hard는 세 번째 체포 시 실패합니다.

마우스 잠금이 허용되지 않으면 화면을 드래그해 시점을 움직일 수 있습니다. 브라우저가 그래픽 가속을 지원하지 않으면 시작 화면의 안내를 확인하세요. 빠른 낙하, 화면 흔들림, 번개 효과가 포함됩니다.

## 그래픽과 성능

자유 파쿠르에서 첫 경사로를 내려가면 유리에 맞은편 빌딩이 비칩니다. 비가 오면 옥상과 차도에도 반사가 생깁니다. T로 날씨를 바꿔 야간 사무실의 불빛과 역광에서 보이는 대기 효과를 비교할 수 있습니다.

- `surfaces.js`는 재질별 요철과 거칠기 지도를 한 번 만들어 공유합니다. `parkour.js`의 옥상 부품은 카메라 근처의 건물에만 인스턴스로 배치합니다.
- `reflection.js`는 가까운 반사면 하나를 선택합니다. 보조 카메라는 경사에 맞춰 이동하고 384 × 216 크기의 반사 지도를 재사용합니다.
- `cinema.js`는 축소한 화면과 깊이 정보를 이용해 빛 번짐과 대기 중 빛 산란을 계산합니다. 마지막에 날씨별 색 보정과 하이라이트 압축을 적용합니다. 메뉴와 HUD는 이 과정의 영향을 받지 않습니다.
- 파쿠르에서 V를 누르면 저사양 모드가 전환됩니다. 이 모드는 반사와 후처리를 생략하고 원거리 디테일을 줄입니다. 프레임이 계속 낮으면 자동으로도 전환됩니다.

## 개발 및 검증

| 명령 | 용도 |
| --- | --- |
| `npm run build` | 언어별 HTML, 공용 게임 번들, 공유 이미지, 사이트맵을 `dist/`에 생성 |
| `npm run preview` | 빌드된 결과만 127.0.0.1에서 제공. 기본 포트는 4173 |
| `npm run offline` | 한국어 오프라인 실행 파일 `Freefall.html` 생성 |
| `npm test` | 7개 플레이 시뮬레이션과 회귀 검사 |
| `npm run check` | 시뮬레이션, 두 빌드, 실제 브라우저 실행 검사 |

`npm run dev`는 빌드 후 미리보기를 시작합니다. 소스를 수정했다면 다시 빌드하고 새로고침하세요. 서버를 종료하려면 Ctrl+C를 누릅니다. 브라우저 검사는 Windows에서 Edge, 다른 환경에서 Playwright Chromium을 사용합니다. 필요한 경우 `npx playwright install chromium`을 먼저 실행하세요. Windows에서 설치된 Chrome을 사용하려면 PowerShell에서 `$env:BROWSER_CHANNEL="chrome"`으로 설정합니다.

### 소스 구조

- `boot.js`, `game.js`, `shell.html`은 시작 처리, 입력과 렌더링, 메뉴와 HUD를 담당합니다.
- `campaign.js`, `mission.js`, `tutorial.js`는 진행 조건, 저장, 목표 안내와 연습 코스를 관리합니다.
- `parkour.js`, `chase.js`, `routes.js`는 이동, 충돌, 추격을 처리합니다.
- `streets.js`, `operations.js`, `sewer.js`는 지상과 지하, 차량 상호작용을 연결합니다.
- `skyline.js`, `visibility.js`는 고층 지구 배치와 화면에 그릴 건물을 관리합니다.
- `equipment.js`, `extraction.js`, `soundscape.js`는 장비, 컷씬, 합성 효과음을 담당합니다.
- `i18n/`에는 지역 선택, 화면 번역, 검색 메타데이터와 언어별 플레이 가이드가 있습니다.
- `tests/`에는 현재 버전의 검증 코드가 있습니다. 저장 단계나 경로를 바꿀 때는 기존 저장 데이터 변환과 완주 테스트를 함께 확인하세요.

### 저장과 라이선스

[기존 GitHub Pages 주소](https://coshaman.github.io/freefall/)와 개인 도메인의 진행 기록은 서로 분리됩니다. 예전 기록을 이어가려면 기존 주소를 이용하세요.

게임 코드가 스토리 진행도, 연습 완료 여부, 최고점, 선택한 언어와 설정을 브라우저의 localStorage에 저장합니다. 계정이나 별도 게임 서버는 사용하지 않습니다. 브라우저의 사이트 데이터를 삭제하면 기록이 지워집니다. 로컬 파일, 개발 서버, 미리보기 URL, 실제 배포 도메인은 저장 기록을 공유하지 않습니다.

런타임 라이브러리 [Three.js](https://github.com/mrdoob/three.js)는 MIT 라이선스로 제공됩니다. 빌드 시 설치된 패키지의 저작권 및 라이선스 전문을 웹 번들과 오프라인 HTML에 포함합니다.

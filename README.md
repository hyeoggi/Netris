# Netris (Neon + Tetris)

> **네온 감성의 웹 테트리스 — T-스핀을 직접 연습하며 배우는 싱글 플레이 게임**

<p align="center">
  <img src="docs/screenshots/play-2-action.jpg" alt="Netris 게임 플레이 화면 (B2B T-SPIN DOUBLE)" width="720">
</p>

| 항목 | 내용 |
|---|---|
| 프로젝트명 | **Netris** (Neon + Tetris) — 게임 화면 로고도 `NETRIS`로 통일 (2026-12-09 확정) |
| 한 줄 소개 | 네온 디자인의 웹 테트리스. 표준 규칙 + T-스핀 연습 모드 |
| 유형 | 웹 게임 (PC 브라우저 전용) |
| 기간 | 2026년 12월 (기획 → PRD → 개발 → 디자인 적용) |
| 기술 | HTML · CSS · JavaScript (프레임워크·설치 없음), Canvas |
| 협업 방식 | 기획·결정·검수는 직접, 구현은 Claude Code와 함께 |
| 실행 | `game/index.html` 더블클릭 (설치 없음) |
| 배포 링크 | _(아직 없음 — 멀티 모드 오픈 시 Vercel 배포 예정)_ |

---

## 1. 프로젝트 소개

표준 테트리스 규칙(SRS 회전, 7-bag, 홀드, 고스트 블록)을 그대로 따르면서,
**T-스핀을 처음 접하는 사람도 연습할 수 있는 모드**를 넣은 웹 테트리스입니다.

- 브라우저에서 파일만 열면 바로 실행됩니다. (설치·서버 없음)
- 게임 규칙(엔진)과 화면 그리기를 분리해, 나중에 **멀티·봇을 엔진 수정 없이** 붙일 수 있게 설계했습니다.
- 색·글꼴·두께는 **디자인 토큰 파일 한 곳**에서 관리해 디자인을 언제든 바꿀 수 있습니다.

### 만든 이유
기획자가 "T-스핀이 어렵다"는 불편을 직접 느껴, 단순히 게임만 만드는 데서 그치지 않고
**연습 모드(검증된 예제 판 64개)** 까지 기획했습니다.

---

## 2. 스크린샷

### 게임 플레이
| 카운트다운 | 플레이 (ACTION 표시) |
|:---:|:---:|
| <img src="docs/screenshots/play-1-countdown.jpg" width="380"> | <img src="docs/screenshots/play-2-action.jpg" width="380"> |
| **일시정지** | **게임오버** |
| <img src="docs/screenshots/play-3-pause.jpg" width="380"> | <img src="docs/screenshots/play-4-gameover.jpg" width="380"> |

> 플레이 화면 왼쪽 ACTION 칸에 `B2B T-SPIN DOUBLE · 2 COMBO · +1900`처럼 점수 내역이 표시됩니다.

### T-스핀 연습 모드
| 스테이지 선택 | 성공 (SUCCESS!) | 실패 (FAIL!) |
|:---:|:---:|:---:|
| <img src="docs/screenshots/tspin-1-stage.jpg" width="250"> | <img src="docs/screenshots/tspin-2-success.jpg" width="250"> | <img src="docs/screenshots/tspin-3-fail.jpg" width="250"> |
| **라운드 완료** | **랜덤 실전** | **검증된 예제 판 (TRIPLE 16개)** |
| <img src="docs/screenshots/tspin-4-round-complete.jpg" width="250"> | <img src="docs/screenshots/tspin-5-random.jpg" width="250"> | <img src="docs/screenshots/tspin-examples-triple.png" width="250"> |

> 예제 판은 엔진이 직접 재생해 T-스핀이 **실제로 성공하는 것만** 골랐습니다. (초록 점 = 막힌 모서리)

### 디자인 시안 (※ 게임에 적용 전/일부 적용)
| 홈 | 싱글 모드 선택 |
|:---:|:---:|
| <img src="docs/screenshots/design-home.png" width="380"> | <img src="docs/screenshots/design-single-select.png" width="380"> |

**메뉴별 네온 색 + 호버 효과 시안 (14색 팔레트)**

<img src="docs/screenshots/design-home-hover.png" width="760">

**멀티 모드 시안 (※ 화면 설계만 완료, 미구현)**

| 로비 | 대기실 | 대전 | 결과 |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/design-multi-1-lobby.png" width="180"> | <img src="docs/screenshots/design-multi-2-room.png" width="180"> | <img src="docs/screenshots/design-multi-3-battle.png" width="180"> | <img src="docs/screenshots/design-multi-4-result.png" width="180"> |

### 데모 영상
- 모드 카드 호버(핑크) → 선택(보라 5번 깜박임) → 화면 이동: [`demo-mode-card-hover.mp4`](docs/screenshots/demo-mode-card-hover.mp4)

---

## 3. 주요 기능

| 구분 | 내용 | 상태 |
|---|---|---|
| 엔진 | 7종 블록, SRS 회전(월킥), 7-bag(시드), 홀드, 고스트, 바닥 고정 0.5초·15회 | ✅ |
| 점수 | 줄 삭제, T-스핀·미니 T-스핀, 백투백, 콤보, 퍼펙트 클리어 | ✅ |
| 모드 | TETRIS(무한) / 60 SEC / T-SPIN PRACTICE(스테이지 7개) | ✅ |
| 화면 | 홈, 싱글 선택, 게임, 일시정지·게임오버 팝업, 설정 창 | ✅ |
| 설정 | 소닉 드롭, 고스트, NEXT 개수, 효과음, 배경음, 볼륨 | ✅ |
| 저장 | 닉네임·최고 점수·설정 (브라우저에 저장) | ✅ |
| 소리 | 파일 없이 코드로 만든 효과음·배경음 | ✅ (소리는 직접 청취 확인 전) |
| 안전장치 | 모바일 기기는 "PC에서 실행해 주세요" 안내 후 차단 | ✅ |
| 디자인 시스템 | 토큰 파일 + 컴포넌트 파일 + 스타일 뷰어(`game/design-viewer.html`) | ✅ |
| 모드 카드 효과 | 호버 핑크 → 선택 보라 깜박임(0.5초 5번) | ✅ |
| 키 변경 · DAS/ARR 설정 화면 | | ⏳ 예정 |
| 메뉴별 14색 팔레트 적용 | 시안 완료, 승인 대기 | ⏳ 예정 |
| 멀티(1:1) · 리더보드 | 화면 시안 완료 / 서버(Vercel + Supabase) 연결 후 | ⏳ 예정 |

조작키: `← →` 이동 · `↓` 소프트 드롭 · `Space` 소닉/하드 드롭 · `↑/X` 시계 회전 · `Z` 반시계 회전 · `C` 홀드 · `Esc` 일시정지 · `R` 다시하기

---

## 4. 내가 맡은 부분

> ✍️ **직접 확인·수정하세요.** 아래는 작업 기록(history)에서 정리한 초안입니다.
> 본인이 실제로 한 일과 다르면 고쳐 주세요. 구현 코드는 Claude Code가 작성했다는 점을 솔직하게 적는 편이 면접에서 더 신뢰를 줍니다.

### 역할 한 줄 요약
**기획 · 요구사항 정의 · 디자인 방향 결정 · 검수** (구현은 Claude Code와 협업)

### 담당 영역별 정리
| 영역 | 내가 한 일 |
|---|---|
| 기획 | 화이트보드로 기획 시작 → 싱글모드 범위·화면 흐름 직접 수정, 멀티·봇·리더보드는 백로그로 분리 |
| 문서 | PRD v0.1 → v0.2 검토·수정, 열린 질문(Q1~Q8)에 답변해 범위 확정 |
| 규칙 결정 | 미니 T-스핀·퍼펙트 클리어 포함, 60초 모드 속도 고정, 최대 레벨 없음, DAS/ARR 값은 tetr.io 설정 화면에서 직접 확인 |
| 디자인 | 와이어프레임 배치 수정(HOLD/NEXT 묶기, 정보 칸 순서), 네온 디자인 시스템 적용, 테두리·빛번짐·호버 효과 방향 결정 |
| 검수 | 플레이 테스트 후 피드백(소닉 드롭, 콤보 이어가기 삭제 등), 시안 이미지 확인 후 승인·반려 |
| 프로세스 | "코드 전 설명 → 승인 → 작성 → 테스트" 순서, 모든 작업을 history에 기록, 실패는 원인까지 기록 |

### 내가 요청·결정한 내용 (시간순)
| # | 요청·결정 | 반영 결과 |
|---|---|---|
| 1 | 화이트보드로 테트리스 기획, PRD 작성, 코드 전 설명 후 승인 | PRD v0.1, 작업 흐름 확립 |
| 2 | "40줄 모드는 필요 없음" | 기능 목록에서 제외 |
| 3 | "1:n은 경쟁이 아니라 **레이드**야" | PRD에 1:n 레이드 / n:n 경쟁으로 구분 |
| 4 | 위쪽 버튼은 일시정지만, 나머지는 팝업 안으로 / HOLD를 NEXT 위로 | 와이어프레임 수정 |
| 5 | 카운트다운 뒤 "GAME START!" 추가 | PRD F10 반영 |
| 6 | 모바일 터치 조작 삭제 → 모바일은 실행 차단 | `device.js` 차단 안내 |
| 7 | 자체 디자인 시스템(NEON GRAY) 적용 요청 | 원래 순서(테스트 후)보다 앞당겨 적용 |
| 8 | 테두리·선을 더 진하게(최대 4배), 빛번짐 4배 | 토큰 값 조정 (2회 반복) |
| 9 | 미니 T-스핀·퍼펙트 클리어 점수 포함 | PRD v0.2 점수 규칙 확정 |
| 10 | T-스핀이 어려우니 **연습 모드**를 만들어 달라 | 예제 판 64개 + 스테이지 7개 |
| 11 | 튜토리얼 삭제, 싱글 안에 60초·T-스핀 연습 배치 | 싱글 선택 화면 확정 |
| 12 | 소닉 드롭(Space 한 번 → 바닥, 회전 가능) | 전 모드 기본 ON, 설정으로 끄기 |
| 13 | 멀티는 1:1부터, 방 목록·코드 입장 | 멀티 화면 시안 4장 |
| 14 | 피그마 없이 디자인을 통일하는 방법 문의 | 토큰·컴포넌트 CSS + 뷰어 페이지 |
| 15 | 모드 카드 호버 핑크, 선택 시 보라 깜박임 → "**2배 빠르게**" | 0.5초 5번 깜박임 적용 + 영상 촬영 |
| 16 | 호버 테두리가 안 보임 → 3배 두께·네온 색 시안 요청 | 비교 시안 이미지 제작 |
| 17 | "심플해서 네온 느낌이 안 살아" → 추천안 요청, 메뉴별 블록 색 | 메뉴별 색 시안 |
| 18 | 네온 팔레트가 좁다 / MULTI 파랑이 안 보임 → azure 15% 밝게 | 14색 팔레트, `#65b5ff` |
| 19 | "실패한 시도는 **원인까지** history에 남겨 줘" | 이후 모든 기록에 실패 표 추가 |

---

## 5. 문제 해결 사례

| 문제 | 원인 | 해결 |
|---|---|---|
| 모드 카드 제목이 위쪽에서 잘림 | 카드 높이를 균등 분할(85px)했는데 설명이 두 줄인 카드는 내용이 89px | 카드가 내용만큼 커지도록 `flex: 1 0 auto` + 안쪽 여백 14px (119/119/102px, 잘림 없음) |
| 보라 깜박임이 안 깜박임 | 크롬이 CSS 변수 값을 애니메이션으로 바꾸지 않음 (실측으로 판단) | 변수 대신 `background-color`·`color`를 직접 깜박이게 변경 |
| 예제 판에 가짜 TRIPLE 발생 | 이미 꽉 찬 줄이 있어 지운 줄 수가 부풀려짐 | "이미 꽉 찬 줄" 제외 조건 추가 → 64개, 재생 불일치 0 |
| 녹화 영상이 두 번 검게 나옴 | 크롬 탭 캡처가 간헐적으로 실패 (**정확한 원인은 확정 못 함**) | 녹화 직후 밝은 픽셀 수를 검사해 검은 화면이면 자동 재촬영 |
| 뷰어에서 블록 색이 비어 보임 | 미리보기 창이 외부 스크립트를 막음 | 블록 색의 원본을 `tokens.css`로 이동 |

---

## 6. 기술 구조

```
game/
├─ index.html · single.html · play.html · practice.html   화면
├─ design-viewer.html        디자인 부품 확인용 뷰어
├─ css/                      layout.css(배치) · menu.css
├─ themes/neon-gray/         tokens.css(값) · components.css(부품) · theme.js
├─ js/engine/                pieces · randomizer(7-bag) · rules(점수) · game(상태 계산)  ← 화면과 분리
├─ js/input/keyboard.js      DAS / ARR / DCD / SDF
├─ js/render/                renderer(Canvas) · ui
├─ js/practice/              solver · examples(64개) · practice
└─ tests/                    test.html(규칙 자동 검사) · tspin_examples.html
```

핵심 설계 원칙
1. **엔진은 "입력 → 게임 상태"만 계산** — 사람·봇·네트워크 상대가 같은 방식으로 조작 가능
2. **1초 60번 고정 간격 계산** + 화면 주사율 그리기 분리 — 모니터 Hz와 상관없이 같은 게임 속도
3. **같은 시드 = 같은 블록 순서** — 멀티에서 모두가 같은 순서를 받기 위한 준비
4. **색·글꼴·두께는 토큰 파일에서만 관리** — 디자인 교체 시 코드 수정 불필요

### 검증
- 규칙 자동 검사 **50/50 통과** (4단계 완료 시점 기준) — T-스핀 예제 64개 정답 재생, 소닉 드롭, 설정 저장 등
- 1프레임 계산 평균 0.0001ms (허용 16.7ms)
- 한계: 소리는 귀로 확인하지 못함, FPS·입력 지연은 숨겨진 미리보기 창에서 측정 불가 → `play.html?dev=1`로 직접 확인 필요

---

## 7. 만들면서 배운 점

> ✍️ **직접 작성하는 칸입니다.** 무엇을 쓸지 막막하면 [`portfolio/LEARNINGS_GUIDE.md`](portfolio/LEARNINGS_GUIDE.md)의 질문과 근거 목록을 참고하세요.

- (여기에 직접 작성)
- (여기에 직접 작성)
- (여기에 직접 작성)

---

## 8. 다음 계획
- [ ] 키 변경 · DAS/ARR 설정 화면
- [ ] 소프트 드롭 속도 조절 (요청은 했으나 설정 항목에는 아직 없음)
- [ ] 메뉴별 네온 팔레트와 굵은 호버 테두리 적용
- [ ] 멀티 1:1 대전, 리더보드 (Vercel 배포 + Supabase 연결)
- [x] 로고를 이전 이름에서 `NETRIS`로 통일 (2026-12-09 확정, 화면·시안·PRD 반영)

---

## 프로젝트 카드
포트폴리오 사이트용 카드는 [`portfolio/project-card.html`](portfolio/project-card.html)을 브라우저로 열어 확인하세요.
카드 문구는 파일 맨 위 `PROJECT` 객체만 고치면 됩니다.

## 참고 문서
- 기획서: [`PRD_테트리스_v0.2.md`](PRD_테트리스_v0.2.md) (v0.1은 보관)
- 작업 기록: `01.history/테트리스_프로젝트_history.md` (프로젝트 폴더 밖)
- 점수 규칙 출처: tetris.wiki/Scoring, harddrop.com/wiki/Scoring (2026-12-01 확인)
- 조작감 기준: tetr.io

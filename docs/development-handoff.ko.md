# Track 개발 인수인계

**기준점** · [PR #12를 머지한 main](https://github.com/redsunjin/track/commit/562db3a2f41d3ef9c6c3271fdc8a66b996de588b) · [GitHub Pages 배포본](https://github.com/redsunjin/track/commit/07092e3)

## 다음 대화에서 바로 시작하기

> https://github.com/redsunjin/track 의 최신 main을 기준으로 AGENTS.md와 docs/development-handoff.ko.md를 읽고, PR #12 이후 변경 사항을 확인해 줘. 피트월 서킷에서 같은 저장소를 다시 조회했을 때 무엇이 바뀌었는지 보여 주는 기능부터 설계하자. 기존 CLI와 공개 데모의 데이터 경계를 유지하고, 구현 전에 비교 기준과 테스트 사례를 정리해 줘.

위 문구는 피트월 개발을 계속할 때 쓰는 예시다. 다른 기능을 진행하려면 두 번째 문장을 바꾸면 된다. 새 작업을 시작할 때는 `git status -sb`, `git fetch origin`, `git log --oneline 562db3a..origin/main`으로 로컬 변경과 후속 작업을 먼저 확인한다.

[TODO](../TODO.md)와 [다음 세션 계획](../NEXT_SESSION_PLAN.md)의 공식 활성 작업은 **TRK-062 사용자 인수 검증**이다. 깨끗한 프로젝트에서 [설치 검증](pre-publish-user-acceptance-report.md)은 통과했다. **npm 공개 배포와 릴리스 태그 생성은 보류 중**이다. 릴리스 담당자가 승인하면 TRK-058을 재개한다. GitHub Pages 배포는 별도다. 아래 제안은 공식 작업 대기열과 구분한다. 활성 작업을 바꾸면 두 문서와 [작업 기록](worksheets/)을 함께 갱신한다.

## 지금 사용할 수 있는 기능

Track은 CLI와 코딩 에이전트가 프로젝트 진행 상태를 관리하는 도구다. Pitwall은 여러 프로젝트에서 다음에 손볼 일을 찾는 모니터다. 세 게임은 Git 이력을 각기 다른 방식으로 활용한다.

| 목적 | 공개 화면과 구현 위치 | 확인할 동작 | 개발 이력 |
| --- | --- | --- | --- |
| Git 교육 | [Merge Run](https://redsunjin.github.io/track/) · [가이드](../games/race/RUN.md) | 출구 연습 후 직접 분기 도로로 진입하고 병합 지점에서 제동한다. 커밋 표지판과 전체 그래프에서 현재 위치를 확인한다. 공개 URL 입력과 레트로 사운드를 지원한다. | [#1](https://github.com/redsunjin/track/pull/1)–[#4](https://github.com/redsunjin/track/pull/4) |
| 개발 전략 비교 | [Pit Strategy](https://redsunjin.github.io/track/strategy/) · [가이드](../games/strategy/README.md) | Merge Run에서 분리한 탑뷰 게임이다. 같은 커밋에서 중간 검사와 마지막 검사의 비용을 비교한다. 결함과 소요 턴은 시뮬레이션 값이다. | [#5](https://github.com/redsunjin/track/pull/5)–[#6](https://github.com/redsunjin/track/pull/6) |
| 자유 주행 | [Track Rush](https://redsunjin.github.io/track/rush/) · [가이드](../games/rush/README.md) | 탑뷰에서 실제 병합 이력으로 생긴 지름길을 고르고 드리프트와 부스트로 랩 기록에 도전한다. | [#7](https://github.com/redsunjin/track/pull/7)–[#8](https://github.com/redsunjin/track/pull/8) |
| 프로젝트 관리 | [Pitwall Circuit](https://redsunjin.github.io/track/pitwall/) · [로컬](worksheets/HW-040-pitwall-circuit.md) · [공개 웹](worksheets/HW-041-pitwall-github.md) | 불완전한 스캔 경고와 JSON 큐 필터를 수정했다. 터미널 서킷, 오프라인 HTML, 가상 프로젝트 6개 데모, 공개 GitHub 비교를 추가했다. | [#9](https://github.com/redsunjin/track/pull/9)–[#12](https://github.com/redsunjin/track/pull/12) |

## 가장 최근 작업을 재현하는 법

[피트월](https://redsunjin.github.io/track/pitwall/)에서 아래 두 줄을 붙여 넣고 **트랙에 표시**를 누른다.

```text
https://github.com/redsunjin/track
HKUDS/Game-Anything
```

1. 공개 저장소 1~10개를 브라우저에서 읽기 전용으로 조회한다. 주소 저장은 선택 사항이다. 저장소를 추가하거나 빼려면 입력 목록을 수정하고 다시 표시한다.
2. 자동 선택은 기본 브랜치의 `.track/state.yaml`, `.yml` 또는 `.json` 상태를 우선한다. 없으면 기한순 열린 마일스톤 첫 100개 중 작업이 있는 첫 항목을 사용한다. 이때 PR도 집계한다.
3. 둘 다 없으면 최근 생성된 이슈와 PR 총 100건에서 PR을 뺀 뒤 이슈 종료율을 계산한다. 같은 기준으로 비교하려면 모두 이슈 종료율로 바꾼다. **종료율은 전체 프로젝트 완성도나 개발자 생산성을 뜻하지 않는다.** 표본이 없으면 미산정으로 남고 차는 배치되지 않는다.
4. 차량이나 목록에서 프로젝트를 선택하고 필터, 고정, 후속 작업 내보내기, 새로고침을 확인한다. 전체 조회 실패나 취소 시 직전 보드가 유지되어야 한다.

[GitHub 조회와 지표 계산](../scripts/pitwall-github.mjs) → [입력과 새로고침](../scripts/pitwall-client.mjs) → [공통 보드 렌더링](../src/pitwall-html.ts) 순으로 읽는다. [테스트](../tests/pitwall-github.test.ts)와 [공개 페이지 생성기](../scripts/pitwall-demo.mjs)도 함께 확인한다.

## 다음 개발 방향 제안

**우선 추천하는 작업은 피트월 새로고침 전후 비교다.** 현재 위치만 보면 어제보다 진전됐는지, 비교 대상이 바뀌었는지 구분하기 어렵다. 첫 버전은 열린 탭 안에서 직전 성공 결과만 기억하면 된다.

- 같은 저장소와 같은 지표를 비교한다. 같은 마일스톤이 40%에서 55%로 바뀌면 목록에 **+15%p**와 완료 건수 변화를 함께 표시한다.
- 마일스톤이나 지표가 바뀌면 **기준 변경**으로 표시한다. 최근 이슈 표본의 구성도 달라질 수 있으므로 종료율 변화에는 표본 수를 병기한다.
- 첫 조회, 미산정, 실패, 취소를 0%로 처리하지 않는다. 한 저장소만 실패했을 때 다른 저장소의 변화는 표시하고 실패한 쪽의 이전 성공 기록은 유지한다.
- 고정된 응답으로 증가·감소·동일·기준 변경·부분 실패를 검증한다. 모바일에서도 차량을 선택해 변화 근거를 읽을 수 있으면 첫 버전을 마친다.

그다음에는 차단되거나 오래 갱신되지 않은 프로젝트를 모아 담당자와 다음 작업을 확인하는 흐름을 개선한다. 게임은 각 목적을 유지하며 별도로 발전시킨다.

| 게임 | 다음 실험 | 성공 기준 |
| --- | --- | --- |
| Merge Run | 주행 직후 선택한 분기와 병합을 그래프에서 다시 보여 주기 | 처음 플레이한 사람이 어느 커밋에서 갈라지고 합쳐졌는지 찾을 수 있다. |
| Pit Strategy | 동일한 결함 조건에서 검사 비용과 재작업 비용을 분리해 표시하기 | 승패가 바뀐 원인을 턴 수로 설명할 수 있다. |
| Track Rush | 같은 코스의 개인 최고 기록과 고스트 주행 추가하기 | 코스가 달라지면 기록을 분리하고 같은 코스에서만 재대결한다. |

## 검증과 배포

Node.js 20 이상에서 저장소 루트 기준으로 실행한다.

```bash
npm ci
npm run typecheck
npm run vscode:build
npm test
node --test games/*.test.mjs
git diff --check
```

PR #12 당시 일반 테스트 142개와 게임 테스트 20개가 통과했다. 공개 페이지에서 위 두 저장소 비교와 지표 전환, 새로고침을 검증했고 1360px와 375px 화면도 확인했다. 실제 수치는 계속 바뀌므로 고정된 퍼센트 대신 계산 근거와 화면 동작을 확인한다.

- **로컬 모니터** · `npm run pitwall -- --root /path/to/workspace --circuit --watch`로 실행한다. CLI의 `--html` 보고서에는 실제 담당자와 차단 사유가 들어갈 수 있으므로 로컬에서만 사용한다.
- **공개 피트월** · 기능 브랜치에서 검증하고 PR로 머지한다. 머지된 main에서 `npm run build` 후 `node scripts/pitwall-demo.mjs > /tmp/track-pitwall-preview.html`로 가상 데이터 기반 HTML을 만든다. 토큰이나 로컬 보고서를 포함하지 않는다.
- **Pages 반영** · 별도 작업 디렉터리의 최신 `gh-pages` 브랜치에 생성본을 `pitwall/index.html`로 복사한다. 다른 게임이 바뀌지 않았는지 diff를 확인하고 푸시한다. 공개 URL의 HTML을 생성본과 대조하고 위 재현 절차를 반복한다.
- **인수인계 갱신** · 다음 머지 후 기준 커밋, 배포 여부, 검증 결과, 남은 작업을 이 문서에 반영한다.

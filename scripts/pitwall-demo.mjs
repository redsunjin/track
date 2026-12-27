// Public Pages fixture. Never scan a workspace or include local state here.
// After npm run build, redirect node scripts/pitwall-demo.mjs to pitwall/index.html.
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { renderCircuitHtml } from "../dist/pitwall-circuit.js";

const now = new Date("2026-05-08T01:00:00Z");
const samples = [
  [
    "결제 API",
    32,
    "red",
    "민호",
    "결제 연동",
    "샌드박스 승인",
    "결제사에 승인 요청",
    35,
    "결제사 테스트 키 발급 대기",
  ],
  [
    "지도 검색",
    54,
    "yellow",
    "수현",
    "검색 품질",
    "주소 검색 정확도",
    "검색 실패 사례 분류",
    90,
  ],
  [
    "데이터 수집",
    12,
    "green",
    "준호",
    "설계",
    "스키마 작성",
    "테이블 키 정리",
    2880,
  ],
  [
    "운영 콘솔",
    72,
    "green",
    "다연",
    "사용자 관리",
    "권한 설정",
    "접근 권한 테스트",
    23,
  ],
  [
    "예약 도구",
    72,
    "green",
    "지우",
    "캘린더",
    "일정 동기화",
    "테스트 일정 동기화 확인",
    12,
  ],
  [
    "웹 클라이언트",
    93,
    "green",
    "수현",
    "출시 준비",
    "접근성 검사",
    "키보드 탐색 확인",
    8,
  ],
];

const entries = samples.map(
  ([
    name,
    percent,
    health,
    owner,
    lap,
    checkpoint,
    next,
    age,
    blocked = null,
  ]) => ({
    repoPath: name,
    summary: {
      projectName: name,
      percentComplete: percent,
      health,
      currentOwner: owner,
      activeLapLabel: lap,
      activeCheckpointTitle: checkpoint,
      nextAction: next,
      blockedReason: blocked,
    },
    metrics: {
      activeTaskCount: 1,
      blockedTaskCount: blocked ? 1 : 0,
      lastEventAt: new Date(now.getTime() - age * 60000).toISOString(),
      updateAgeMinutes: age,
      staleState: age >= 1440 ? "stale" : "fresh",
      paceDeltaPercent: null,
    },
  }),
);
const file = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const bundle = await build({
  entryPoints: [fileURLToPath(new URL("pitwall-client.mjs", import.meta.url))],
  platform: "browser",
  bundle: true,
  minify: true,
  write: false,
  banner: { js: "/*! yaml\n" + file("../node_modules/yaml/LICENSE") + "*/" },
});
const html = renderCircuitHtml(entries, [], now)
  .replace(
    "default-src 'none';",
    "default-src 'none'; connect-src https://api.github.com;",
  )
  .replace(
    "<title>Track · Pitwall</title>",
    "<title>Pitwall Circuit · GitHub 프로젝트 비교</title>",
  )
  .replace("</style>", () => file("pitwall-controls.css") + "</style>")
  .replace("</header>", () => "</header>" + file("pitwall-controls.html"))
  .replace(
    '<input id="search"',
    '<select id="source" aria-label="진행률 기준" hidden><option value="">모든 지표</option><option>Track</option><option>마일스톤</option><option>이슈 종료율</option><option>미산정</option></select><input id="search"',
  )
  .replace(
    '<small id="feedback"',
    '<a hidden id="remote" rel="noopener noreferrer" target="_blank"></a><small id="feedback"',
  )
  .replace(
    "</body>",
    () => "<script>" + bundle.outputFiles[0].text + "</script></body>",
  );
if (
  !html.includes("가상 프로젝트 6개") ||
  !html.includes('id="source"') ||
  !html.includes('id="remote"')
)
  throw Error("Pitwall template changed");
process.stdout.write(html);

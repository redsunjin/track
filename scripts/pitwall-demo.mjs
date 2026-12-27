// Public Pages fixture. Never scan a workspace or include local state here.
// After npm run build, redirect node scripts/pitwall-demo.mjs to pitwall/index.html.
import { renderCircuitHtml } from "../dist/pitwall-circuit.js";

const now = new Date("2026-05-08T01:00:00Z");
const samples = [
  ["결제 API", 32, "red", "민호", "결제 연동", "샌드박스 승인", "결제사에 승인 요청", 35, "결제사 테스트 키 발급 대기"],
  ["지도 검색", 54, "yellow", "수현", "검색 품질", "주소 검색 정확도", "검색 실패 사례 분류", 90],
  ["데이터 수집", 12, "green", "준호", "설계", "스키마 작성", "테이블 키 정리", 2880],
  ["운영 콘솔", 72, "green", "다연", "사용자 관리", "권한 설정", "접근 권한 테스트", 23],
  ["예약 도구", 72, "green", "지우", "캘린더", "일정 동기화", "테스트 일정 동기화 확인", 12],
  ["웹 클라이언트", 93, "green", "수현", "출시 준비", "접근성 검사", "키보드 탐색 확인", 8],
];

const entries = samples.map(([name, percent, health, owner, lap, checkpoint, next, age, blocked = null]) => ({
  repoPath: name,
  summary: {
    projectName: name, percentComplete: percent, health, currentOwner: owner,
    activeLapLabel: lap, activeCheckpointTitle: checkpoint, nextAction: next, blockedReason: blocked,
  },
  metrics: {
    activeTaskCount: 1, blockedTaskCount: blocked ? 1 : 0,
    lastEventAt: new Date(now.getTime() - age * 60000).toISOString(),
    updateAgeMinutes: age, staleState: age >= 1440 ? "stale" : "fresh", paceDeltaPercent: null,
  },
}));
const html = renderCircuitHtml(entries, [], now)
  .replace("<title>Track · Pitwall</title>", "<title>Pitwall Circuit · 다중 프로젝트 데모</title>")
  .replace("</h1>", " <i>DEMO</i></h1>")
  .replace("</header>", "</header><p class=\"foot\">가상 프로젝트 6개로 만든 데모입니다. 트랙의 번호를 눌러 보세요. ×2 표시는 클릭할 때마다 두 프로젝트가 번갈아 표시됩니다.</p>");
if (!html.includes("가상 프로젝트 6개")) throw new Error("Missing public demo label");
process.stdout.write(html);

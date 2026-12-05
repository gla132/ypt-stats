"""누구나 볼 수 있는 예시 데이터(demo.json)를 만드는 도구.

진짜 열품타 기록은 하나도 쓰지 않고, 그럴듯한 가짜 기록을 만들어요.
그래서 공개 저장소에 올려도 괜찮고, 주소 뒤에 ?demo 를 붙이면 이 데이터로 앱을 볼 수 있어요.

사용법:  python tools/make_demo.py            (오늘 날짜 기준)
        python tools/make_demo.py 2026-12-05 (그 날짜를 '오늘'로)
"""
from __future__ import annotations

import json
import random
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KST = timezone(timedelta(hours=9))
WD = "월화수목금토일"
SUBJECTS = ["단어", "문법", "독해", "수학"]
WEIGHT = {"단어": 4, "문법": 3, "독해": 3, "수학": 1.5}
TODO_TITLES = {
    "단어": ["단어장 2회독", "어휘 테스트 50개", "틀린 단어 다시 외우기"],
    "문법": ["문법 기출 20문제", "관계사 정리", "오답 노트 정리"],
    "독해": ["독해 지문 5개", "빈칸 추론 연습", "요약 문제 3개"],
    "수학": ["미적분 기본 문제", "개념 다시 보기"],
}


def study_today() -> date:
    now = datetime.now(KST) - timedelta(hours=5)   # 하루는 오전 5시에 시작
    return now.date()


def label(d: date) -> str:
    return f"{d.isoformat()} ({WD[d.weekday()]})"


def make_day(rng: random.Random, d: date, today: date, now_min: int | None) -> dict:
    """하루치 공부 블록. now_min 이 있으면(오늘) 그 시각까지만."""
    if rng.random() < 0.08 and d != today:
        return {"date": d.isoformat(), "study_minutes": 0, "break_minutes": 0, "app_minutes": 0, "longest_focus_minutes": 0, "subjects": [], "timeline": []}
    weekend = d.weekday() >= 5
    start = rng.choice([9, 10, 11, 13, 14]) * 60 + rng.randrange(0, 50) + (60 if weekend else 0)   # 자정 기준 분
    blocks, t = [], start
    target = rng.randrange(180, 560)
    total = 0
    while total < target and t < 25 * 60 + 30:
        sub = rng.choices(SUBJECTS, weights=[WEIGHT[s] for s in SUBJECTS])[0]
        dur = max(10, int(rng.gauss(50, 22)))
        if now_min is not None and t + dur > now_min:
            break
        st = datetime(d.year, d.month, d.day, tzinfo=KST) + timedelta(minutes=t)
        blocks.append({"type": "study", "subject": sub, "start_at": st.isoformat(), "end_at": (st + timedelta(minutes=dur)).isoformat(), "duration_min": dur})
        total += dur
        gap = rng.choice([5, 10, 10, 15, 20, 30]) + (rng.choice([0, 0, 50, 60]) if 12 * 60 <= t <= 19 * 60 else 0)
        t += dur + gap
    subs: dict[str, int] = {}
    for b in blocks:
        subs[b["subject"]] = subs.get(b["subject"], 0) + b["duration_min"]
    return {
        "date": d.isoformat(), "study_minutes": total, "break_minutes": 0, "app_minutes": rng.randrange(10, 90),
        "longest_focus_minutes": max([b["duration_min"] for b in blocks] or [0]),
        "subjects": [{"subject": k, "study_minutes": v, "days_studied": 1} for k, v in sorted(subs.items(), key=lambda x: -x[1])],
        "timeline": blocks,
    }


def hhmm(iso: str) -> str:
    return iso[11:16]


def main() -> None:
    today = date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else study_today()
    rng = random.Random(20261205)
    now = datetime.now(KST)
    now_min = 17 * 60 + 10 if len(sys.argv) > 1 else now.hour * 60 + now.minute + (1440 if now.hour < 5 else 0)

    first = date(today.year, today.month, 1) - timedelta(days=62)
    days = {}
    d = first
    while d <= today:
        days[d] = make_day(rng, d, today, now_min if d == today else None)
        d += timedelta(days=1)

    tl_days = [v for k, v in days.items() if k > today - timedelta(days=35)]
    week_start = today - timedelta(days=today.weekday())
    week = [v for k, v in days.items() if k >= week_start]
    wk_total = sum(x["study_minutes"] for x in week)
    tday = days[today]

    def summary(lst):
        subs: dict[str, list[int]] = {}
        for x in lst:
            for s in x["subjects"]:
                subs.setdefault(s["subject"], [0, 0])
                subs[s["subject"]][0] += s["study_minutes"]; subs[s["subject"]][1] += 1
        tot = sum(x["study_minutes"] for x in lst)
        return {
            "daily": [{"date": label(date.fromisoformat(x["date"])), "study_minutes": x["study_minutes"], "break_minutes": 0} for x in lst],
            "subjects": [{"subject": k, "study_minutes": v[0], "days_studied": v[1]} for k, v in subs.items()],
            "total_study_minutes": tot, "total_break_minutes": 0,
            "days_studied": sum(1 for x in lst if x["study_minutes"]), "total_days": len(lst),
            "daily_avg_minutes": round(tot / max(1, len(lst))),
            "start_date": lst[0]["date"], "end_date": lst[-1]["date"],
        }

    # 그룹: 가짜 친구들 + 나
    def member(name, is_me, rng2):
        daily = []
        for x in week:
            if is_me:
                tl = x["timeline"]
                m = x["study_minutes"]
                s, e = (hhmm(tl[0]["start_at"]), hhmm(tl[-1]["end_at"])) if tl else (None, None)
            else:
                m = rng2.randrange(0, 720)
                s, e = f"{rng2.randrange(6, 14):02d}:{rng2.randrange(60):02d}", f"{rng2.randrange(18, 24):02d}:{rng2.randrange(60):02d}"
            daily.append({"date": label(date.fromisoformat(x["date"])), "started_at": s if m else None, "stopped_at": e if m else None,
                          "study_minutes": m, "max_focus_minutes": min(m, 120), "break_minutes": 0, "cam_minutes": 0, "is_day_off": False})
        tot = sum(x["study_minutes"] for x in daily)
        return {"name": name, "category": "편입", "is_me": is_me, "total_study_minutes": tot, "best_focus_minutes": max([x["max_focus_minutes"] for x in daily] or [0]),
                "days_attended": sum(1 for x in daily if x["study_minutes"]), "total_days": len(daily), "total_cam_minutes": 0,
                "challenge_success": 0, "challenge_total": 0, "daily": daily, "rank": 0}

    rng2 = random.Random(7)
    members = [member("나", True, rng2)] + [member(f"공부친구{i}", False, rng2) for i in range(1, 16)]
    members.sort(key=lambda m: -m["total_study_minutes"])
    for i, m in enumerate(members, 1):
        m["rank"] = i
    group = {
        "detail": {"group_id": 1, "group_name": "예시 편입 공부방", "member_count": len(members), "members": members, "challenges": [],
                   "notice": "예시 그룹이에요", "premium_status": "active", "start_date": week_start.isoformat(), "end_date": today.isoformat(),
                   "current_time": now.isoformat()},
        "group_info": {"group_id": 1, "group_name": "예시 편입 공부방", "member_count": len(members), "my_nickname_in_group": "나",
                       "owner": "방장", "notice": "예시 그룹이에요", "challenges_of_the_day": [], "members": "",
                       "start_date": week_start.isoformat(), "end_date": today.isoformat()},
    }

    todos = []
    for x in week:
        dd = date.fromisoformat(x["date"])
        for sub in rng.sample(SUBJECTS[:3], 2):
            todos.append({"type": "todo", "subject": sub, "title": rng.choice(TODO_TITLES[sub]), "duration": None, "plan_start_at": None,
                          "status": "done" if dd < today and rng.random() < 0.6 else "not_done", "date": label(dd)})

    recent = [days[today - timedelta(days=i)]["study_minutes"] for i in range(1, 4)]
    out = {
        "synced_at": now.isoformat(),
        "date_range": {"start": week_start.isoformat(), "end": today.isoformat()},
        "profile": {"nickname": "예시", "category": "편입", "country": "SOUTH KOREA", "language": "ko",
                    "subjects": [{"name": s, "archived": False} for s in SUBJECTS], "features": {"d_day": True, "study_timer": True}},
        "grades": [],
        "study_summary": summary(week),
        "todos": {"items": todos, "total": len(todos), "completed": sum(1 for t in todos if t["status"] == "done"),
                  "start_date": week_start.isoformat(), "end_date": today.isoformat()},
        "challenges": {"items": [], "total": 0, "completed": 0},
        "d_days": [{"title": "편입 시험", "target_date": (today + timedelta(days=300)).isoformat(), "days_remaining": 300,
                    "is_past": False, "is_today": False, "goal": None, "preparation_start_date": None}],
        "ranking": {"category": "편입", "note": "예시 순위",
                    "category_ranking": {"rank": 812, "total_users": 2900, "study_time_min": tday["study_minutes"],
                                         "top_rankers": [{"rank": 1, "nickname": "1등", "study_time_min": 900}]},
                    "overall": {"rank": 52000, "total_users": 210000, "study_time_min": tday["study_minutes"],
                                "top_rankers": [{"rank": 1, "nickname": "1등", "study_time_min": 1100}]},
                    "nearby": [], "school": None},
        "realtime": {"is_studying": False, "current_subject": None, "study_minutes_so_far": tday["study_minutes"],
                     "recent_paces": {"studied_days": [], "average_minutes_at_this_time": round(sum(recent) / 3 * 0.7)}},
        "full_timeline_today": tday,
        "groups": [group],
        "school": None,
        "premium_status": "active",
        "timelines": {"days": tl_days, "start_date": tl_days[0]["date"], "end_date": today.isoformat(), "total_days": len(tl_days)},
        "wide_trend": {"start_date": first.isoformat(), "daily": [{"date": k.isoformat(), "study_minutes": v["study_minutes"]} for k, v in days.items()]},
    }
    dest = ROOT / "demo.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"만듦: demo.json ({today} 기준, {len(days)}일치, 이번 주 {wk_total // 60}시간 {wk_total % 60}분)")


if __name__ == "__main__":
    main()

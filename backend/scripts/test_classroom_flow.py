"""E2E test: teacher save courseware -> session -> page push -> practice push -> student session"""
import json
import urllib.request

BASE = "http://127.0.0.1:3000/api/v1"
WB = "http://127.0.0.1:3000/api/whiteboard"


def req(method, path, body=None, token=None, base=BASE):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body else None
    r = urllib.request.Request(f"{base}{path}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(r, timeout=15) as res:
        return json.loads(res.read().decode())


def main():
    teacher = req("POST", "/auth/login", {"account": "wangsy", "password": "bubu123", "deviceType": "teacher"})
    t_token = teacher["accessToken"]
    print("Teacher login OK")

    me = req("GET", "/me", token=t_token)
    class_id = me["classes"][0]["id"]

    cw = req("POST", "/coursewares", {
        "title": "E2E课堂课件",
        "subject": "数学",
        "classId": class_id,
        "pages": [{"title": "第1页", "elements": []}, {"title": "第2页", "elements": []}],
        "hasInteraction": False,
    }, token=t_token)
    cw_id = cw["id"]
    print(f"Courseware saved: {cw_id}")

    wb_sess = req("GET", "/sessions/current", token=t_token, base=WB)
    session_id = wb_sess["sessionId"]
    print(f"Class session: {session_id}")

    page = req("POST", f"/courseware/{cw_id}/page", {"pageNo": 2}, token=t_token, base=WB)
    assert page.get("receipt"), "page push failed"
    print("Page push OK")

    practice = req("POST", "/practices/live/push", {
        "targetMode": "all",
        "questions": [{"no": 1, "stem": "1+1=?", "type": "填空题", "answer": "2"}],
    }, token=t_token, base=WB)
    practice_id = practice["sessionId"]
    print(f"Practice pushed: {practice_id}")

    student = req("POST", "/auth/login", {"account": "stu001", "password": "bubu123", "deviceType": "student"})
    s_token = student["accessToken"]
    s_me = req("GET", "/student/me", token=s_token)
    student_id = s_me.get("id")
    classroom = req("GET", "/student/classroom/session", token=s_token)
    assert classroom.get("active"), "student should see active classroom"
    print(f"Student classroom session: {classroom.get('sessionId')}")

    # 学生作答提交 -> AI/Mock 批阅
    submit = req("POST", "/student/classroom/practice/submit", {
        "practiceSessionId": practice_id,
        "answers": {"1": "2"},
        "mediaUrls": [],
    }, token=s_token)
    assert submit.get("ok"), "practice submit failed"
    print(f"Student practice submit OK: score={submit.get('score')} grader={submit.get('grader')}")

    # 教师看板进度应包含该学生作答
    progress = req("GET", f"/practices/{practice_id}/progress", token=t_token, base=WB)
    assert progress["sessionId"] == practice_id
    assert progress.get("submitted", 0) >= 1, "progress should reflect 1 submission"
    subs = progress.get("submissions", [])
    assert any(x.get("studentId") == student_id for x in subs), "submission not in progress"
    print(f"Practice progress OK: submitted={progress['submitted']} graded={progress.get('graded')} correctRate={progress.get('correctRate')}")

    # 教师人工评阅（改判正确）
    review = req("POST", f"/practices/{practice_id}/review", {
        "studentId": student_id, "isCorrect": True,
    }, token=t_token, base=WB)
    assert review.get("ok"), "review failed"
    print(f"Teacher review OK: isCorrect={review.get('isCorrect')}")

    # 教师进入讲解阶段（带典型案例）
    lecture = req("POST", f"/practices/{practice_id}/lecture", {
        "studentId": student_id, "phase": "explaining",
    }, token=t_token, base=WB)
    assert lecture.get("ok"), "lecture failed"
    print(f"Teacher lecture OK: phase={lecture.get('phase')}")
    print("CLASSROOM E2E PASS")


if __name__ == "__main__":
    main()

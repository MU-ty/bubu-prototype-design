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
    classroom = req("GET", "/student/classroom/session", token=s_token)
    assert classroom.get("active"), "student should see active classroom"
    print(f"Student classroom session: {classroom.get('sessionId')}")

    progress = req("GET", f"/practices/{practice_id}/progress", token=t_token, base=WB)
    assert progress["sessionId"] == practice_id
    print("Practice progress OK")
    print("CLASSROOM E2E PASS")


if __name__ == "__main__":
    main()

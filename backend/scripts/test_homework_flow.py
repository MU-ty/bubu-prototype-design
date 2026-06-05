"""E2E test: teacher publish homework -> student submit -> auto grade"""
import json
import urllib.request

BASE = "http://127.0.0.1:3000/api/v1"


def req(method, path, body=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body else None
    r = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(r, timeout=15) as res:
        return json.loads(res.read().decode())


def main():
    teacher = req("POST", "/auth/login", {"account": "wangsy", "password": "bubu123", "deviceType": "teacher"})
    t_token = teacher["accessToken"]
    print("Teacher login OK")

    questions = req("GET", "/questions?pageSize=5", token=t_token)
    qids = [q["id"] for q in questions["items"][:3]]
    assert qids, "no questions"
    print(f"Questions OK: {len(qids)}")

    classes = req("GET", "/me/classes", token=t_token)
    student_me = req("GET", "/student/me", token=req("POST", "/auth/login", {"account": "stu001", "password": "bubu123", "deviceType": "student"})["accessToken"])
    class_id = student_me.get("classId") or classes[0]["id"]
    hw = req("POST", "/homeworks", {"name": "E2E测试作业", "classId": class_id}, token=t_token)
    hw_id = hw["id"]
    req("PUT", f"/homeworks/{hw_id}/questions?mode=replace", {"questionIds": qids}, token=t_token)
    req("POST", f"/homeworks/{hw_id}/publish", token=t_token)
    print(f"Homework published: {hw_id}")

    student = req("POST", "/auth/login", {"account": "stu001", "password": "bubu123", "deviceType": "student"})
    s_token = student["accessToken"]
    print("Student login OK")

    list_hw = req("GET", "/student/homework", token=s_token)
    found = next((i for i in list_hw["items"] if i["id"] == hw_id), None)
    assert found, "student homework list missing published hw"
    print("Student sees homework")

    detail = req("GET", f"/student/homework/{hw_id}", token=s_token)
    answers = []
    for q in detail["questions"]:
        ans = "A" if q["type"] == "选择题" else "错" if q["type"] == "判断题" else "test"
        answers.append({"questionNo": q["no"], "questionId": q["id"], "answer": ans})
    sub = req("POST", "/student/homework/submit", {"homeworkId": hw_id, "answers": answers}, token=s_token)
    print(f"Student submitted: status={sub['status']} score={sub.get('totalScore')}")

    subs = req("GET", f"/homeworks/{hw_id}/submissions", token=t_token)
    assert any(s["status"] in ("submitted", "reviewed", "needs_review") for s in subs), "teacher no submissions"
    print("Teacher sees submission")

    result = req("GET", f"/student/homework/{hw_id}/result", token=s_token)
    print(f"Student result: totalScore={result.get('totalScore')} status={result.get('status')}")
    print("E2E PASS")


if __name__ == "__main__":
    main()

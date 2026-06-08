"""扫描 Gemini 可用模型列表，确认 3.5 flash 的确切 model id 及是否支持 generateContent。

运行（在 backend 目录下）：
    python scripts/scan_gemini_models.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import httpx  # noqa: E402

from app.config import settings  # noqa: E402


def main() -> int:
    if not settings.gemini_api_key:
        print("[scan] 缺少 GEMINI_API_KEY，请在 backend/.env 配置后重试。")
        return 1

    base = settings.gemini_base_url.rstrip("/")
    url = f"{base}/models"
    print(f"[scan] GET {url}")
    try:
        resp = httpx.get(url, headers={"x-goog-api-key": settings.gemini_api_key}, timeout=30.0)
        resp.raise_for_status()
    except httpx.HTTPError as exc:
        print(f"[scan] 请求失败：{exc!r}")
        print("[scan] 若是网络/区域问题（国内直连 Google 常被拦），告诉我，我改用中转地址。")
        return 2

    models = resp.json().get("models", [])
    gen = [m for m in models if "generateContent" in (m.get("supportedGenerationMethods") or [])]
    print(f"[scan] 支持 generateContent 的模型共 {len(gen)} 个：")
    for m in gen:
        name = m.get("name", "")
        mark = "  <== 候选(flash)" if "flash" in name else ""
        print(f"  - {name} | {m.get('displayName', '')}{mark}")

    flash35 = [m["name"] for m in gen if "3.5-flash" in m.get("name", "")]
    print("\n[scan] 3.5-flash 命中：", flash35 or "未找到，请确认型号名")
    print(f"[scan] 当前 .env 配置的 GEMINI_MODEL = {settings.gemini_model}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

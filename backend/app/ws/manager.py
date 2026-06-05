from __future__ import annotations

import json
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect

from app.security import decode_token


class ConnectionManager:
    def __init__(self):
        self._rooms: dict[str, dict[str, WebSocket]] = {}

    async def connect(self, session_id: str, client_id: str, ws: WebSocket):
        await ws.accept()
        self._rooms.setdefault(session_id, {})[client_id] = ws

    def disconnect(self, session_id: str, client_id: str):
        room = self._rooms.get(session_id, {})
        room.pop(client_id, None)
        if not room:
            self._rooms.pop(session_id, None)

    async def broadcast(self, session_id: str, message: dict[str, Any]):
        room = self._rooms.get(session_id, {})
        dead = []
        for cid, ws in room.items():
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(cid)
        for cid in dead:
            room.pop(cid, None)

    def connection_count(self, session_id: str) -> int:
        return len(self._rooms.get(session_id, {}))

    def connected_student_ids(self, session_id: str) -> set[str]:
        room = self._rooms.get(session_id, {})
        return {cid for cid in room if cid.startswith("student:")}


ws_manager = ConnectionManager()

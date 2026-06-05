from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query

from app.ws.manager import ws_manager

router = APIRouter()


@router.websocket("/ws/v1/sessions/{session_id}")
async def session_ws(
    websocket: WebSocket,
    session_id: str,
    token: str = Query(""),
    clientId: str = Query(""),
):
    client_id = clientId or "anonymous"
    try:
        if token:
            from app.security import decode_token
            payload = decode_token(token)
            role = payload.get("role", "")
            sub = payload.get("sub", "")
            client_id = f"{role}:{sub}"
    except Exception:
        await websocket.close(code=4401)
        return

    await ws_manager.connect(session_id, client_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # echo ack for heartbeat
            if data == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        ws_manager.disconnect(session_id, client_id)

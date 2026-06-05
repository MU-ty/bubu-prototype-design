@echo off
cd /d "%~dp0"
echo.
echo [步步白板] 桌面版启动：先起 dev 服务，再打开 Electron 悬浮层
echo 完整演示地址: http://127.0.0.1:5174/?view=C02^&demo=latest^&clean=1
echo.

REM 若 5174 未被占用则后台启动 Vite
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5174" ^| findstr "LISTENING"') do set PID5174=%%a
if not defined PID5174 (
  start "bubu-whiteboard-dev" cmd /c "npm run dev:demo"
  echo 等待 Vite 启动...
  timeout /t 3 /nobreak >nul
) else (
  echo Vite 已在 5174 运行，跳过启动
)

REM 让 Electron 加载完整演示页（而非空白 index）
set WHITEBOARD_FLOATING_DEV_URL=http://127.0.0.1:5174/?view=C02^&demo=latest^&clean=1
start "" "http://127.0.0.1:5174/?view=C02&demo=latest&clean=1"
wscript.exe "%~dp0start-desktop-hidden.vbs"

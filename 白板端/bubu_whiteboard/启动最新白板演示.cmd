@echo off
cd /d "%~dp0"
echo.
echo [步步白板] 启动最新完整演示（非桌面悬浮球旧入口）
echo 地址: http://127.0.0.1:5174/?view=C02^&demo=latest^&clean=1
echo.
start "" "http://127.0.0.1:5174/?view=C02&demo=latest&clean=1"
npm run dev:demo

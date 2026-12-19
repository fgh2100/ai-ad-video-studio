@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动固定数字人带货广告本地 API 控制台...
start "" "http://localhost:3200/ad-api"
node studio-cn.mjs
pause

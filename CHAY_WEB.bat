@echo off
rem ADP Boc Tach PM - chay web tren may nay + tu ghi du lieu vao thu muc data\ (can Node.js LTS)
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Chua cai Node.js. Cai ban LTS tu nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)
start "" http://127.0.0.1:8792
node "cong-cu\may_chu_local.js" 8792
pause

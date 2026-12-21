@echo off
rem ADP Boc Tach PM - chay web tren may + TU GHI du lieu (Thu vien, Kho, Du an) vao thu muc code data\  (can Node.js)
cd /d "%~dp0.."
start "" http://127.0.0.1:8792
node "cong-cu\may_chu_local.js" 8792
pause

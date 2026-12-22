@echo off
cd /d "%~dp0"
for /f "delims=" %%i in ('where codex.exe') do set "WIKI_CLI=%%i"
start "" http://127.0.0.1:4391/student
node school.mjs
pause

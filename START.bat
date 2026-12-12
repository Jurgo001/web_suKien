@echo off
chcp 65001 >nul
cd /d "%~dp0"
title EVENTORA V3 — Server SQLite + JSON Sync

echo ====================================================================
echo   EVENTORA V3 - KHOI DONG MAY CHU LOCAL (SQLITE + JSON SYNC)
echo ====================================================================
echo   URL          : http://localhost:8000/
echo   Database     : data\eventora.sqlite
echo   JSON Sync    : data\products.json, packages.json, users.json, orders.json
echo   Luu y        : Giu cua so nay mo trong khi su dung website.
echo                  Nhan Ctrl + C de dung may chu.
echo ====================================================================
echo.

start "" /b cmd /c "timeout /t 1 /nobreak >nul && start http://localhost:8000/"
python server.py
pause

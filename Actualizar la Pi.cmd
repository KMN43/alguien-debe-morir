@echo off
chcp 65001 >nul
title Actualizar la Pi
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js en este PC. & pause & exit /b 1)
node pi\actualizar.mjs %*
set R=%errorlevel%
echo.
pause
exit /b %R%

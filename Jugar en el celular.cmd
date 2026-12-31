@echo off
chcp 65001 >nul
title Dorsal en el celular
cd /d "%~dp0"
node scripts\celular.ts
pause

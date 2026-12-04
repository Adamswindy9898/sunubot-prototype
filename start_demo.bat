@echo off
title SunuBot — Demarrage Demo
color 0A
echo.
echo  ============================================
echo    SunuBot v2.0 — Demarrage pour la demo
echo  ============================================
echo.

:: 1. Demarrer le backend NLP (port 8000)
echo [1/2] Demarrage Backend NLP (mBERT + Mistral)...
start "SunuBot NLP :8000" cmd /k "cd /d %~dp0nlp\src && python api.py"

:: Attendre que le backend charge (mBERT prend ~15s)
echo     Chargement du modele mBERT... (15 secondes)
timeout /t 15 /nobreak >nul

:: 2. Demarrer le frontend Next.js (port 4000)
echo [2/2] Demarrage Frontend Next.js...
start "SunuBot Frontend :4000" cmd /k "cd /d %~dp0frontend && npx next dev -p 4000"

echo.
echo  Attente du frontend... (10 secondes)
timeout /t 10 /nobreak >nul

echo.
echo  ============================================
echo    Tout est pret !
echo  ============================================
echo.
echo    Chatbot   : http://localhost:4000
echo    Admin     : http://localhost:4000/admin
echo    Suivi     : http://localhost:4000/suivi
echo    Statut    : http://localhost:4000/status
echo    API Docs  : http://localhost:4000/api-docs
echo.
echo    Mot de passe admin : admin2024
echo.

:: Ouvrir le navigateur
start http://localhost:4000

pause

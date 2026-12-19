@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Edu+ : demarrage de la demonstration ===

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js est introuvable. Installez Node.js 22.13 ou plus recent ^(version LTS^) sur nodejs.org, puis relancez ce fichier.
  pause
  exit /b 1
)
for /f "tokens=1 delims=." %%v in ('node -v') do set MAJ=%%v
set MAJ=%MAJ:v=%
if %MAJ% LSS 22 (
  echo.
  echo Votre Node.js est trop ancien ^(version %MAJ%^). Installez la version 22.13 ou plus recente sur nodejs.org.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installation des dependances, une seule fois ^(Internet requis^)...
  call npm.cmd install
  if errorlevel 1 goto erreur
)
if not exist dist (
  echo Construction de l'application...
  call npm.cmd run build
  if errorlevel 1 goto erreur
)

set SEED=0
if not exist data\educi.db set SEED=1
set CODE_ETABLISSEMENT=DEMO2026

echo Demarrage du serveur dans une nouvelle fenetre ^(ne pas la fermer^)...
start "Serveur Edu+" cmd /k node server\index.js
timeout /t 4 >nul

if "%SEED%"=="1" (
  echo Creation de la classe fictive de demonstration...
  node scripts\donnees-demo.mjs http://localhost:3000 DEMO2026
)

start http://localhost:3000
echo.
echo Edu+ est ouvert sur http://localhost:3000
echo Compte enseignant de demonstration : demo.prof / demo-motdepasse
echo.
pause
exit /b 0

:erreur
echo.
echo Une etape a echoue. Verifiez la connexion Internet puis relancez ce fichier.
pause
exit /b 1

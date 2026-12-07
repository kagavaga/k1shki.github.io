@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PAGES=..\ttrizz-site"
where node >nul 2>nul || (echo Нужен Node.js & pause & exit /b)
if not exist node_modules call npm install
call npm run build || (echo Сборка упала & pause & exit /b)
if not exist "%PAGES%\.git" (echo Клонируй публичный репо в %PAGES% & pause & exit /b)
xcopy /E /Y /I "dist\*" "%PAGES%\" >nul
pushd "%PAGES%"
git add -A
git commit -m "build" >nul 2>nul
git push
popd
echo ГОТОВО. Pages обновится в течение ~10 минут.
pause
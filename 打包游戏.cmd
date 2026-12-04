@echo off
setlocal
pushd "%~dp0" || exit /b 1
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; [void][IO.Directory]::CreateDirectory('release'); Compress-Archive -LiteralPath 'index.html','assets','css','js' -DestinationPath 'release/PinDou-solo.zip' -Force"
set "result=%errorlevel%"
popd
if /i not "%~1"=="--no-pause" pause
exit /b %result%

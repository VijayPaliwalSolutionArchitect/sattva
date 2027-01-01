# Sattva Local Dev Launcher — starts Core API (:8000), AI Sidecar (:8001), Kokoro TTS (:8002), Web (:5173), and Expo Metro (:8081)
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\services\api'; ..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\services\ai'; ..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8001"
if (Test-Path "$Root\services\tts\.venv\Scripts\python.exe") {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\services\tts'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8002"
}
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root'; npm run dev --workspace=@sattva/web -- --host 127.0.0.1 --port 5173"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\apps\mobile'; `$env:EXPO_NO_TELEMETRY='1'; npx expo start --lan --max-workers 1 --port 8081"

Write-Host "Launched Core API (:8000), AI Sidecar (:8001), Kokoro TTS (:8002), Web (:5173), and Expo Metro (:8081)." -ForegroundColor Cyan

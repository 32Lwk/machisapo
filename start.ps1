Write-Host "========================================" -ForegroundColor Cyan
Write-Host "まちサポ - 困りごとマップアプリ" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "起動中..." -ForegroundColor Yellow
Write-Host "- サーバー: http://localhost:3001" -ForegroundColor Green
Write-Host "- ユーザーアプリ: http://localhost:3000" -ForegroundColor Green
Write-Host "- 管理者ダッシュボード: http://localhost:3002" -ForegroundColor Green
Write-Host ""
Write-Host "すべてのサービスが起動するまでお待ちください..." -ForegroundColor Yellow
Write-Host ""

npm run start

Read-Host "Enterキーを押して終了"

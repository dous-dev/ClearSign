# ClearSign AI — GitHub Push Script
# Run this in PowerShell: Right-click → "Run with PowerShell"
# OR paste into terminal: .\push-to-github.ps1

Set-Location "C:\Users\docze\Desktop\ClearSign_AI"

Write-Host "`n[1/5] Initializing git repository..." -ForegroundColor Cyan
git init

Write-Host "`n[2/5] Adding remote origin..." -ForegroundColor Cyan
git remote remove origin 2>$null
git remote add origin https://github.com/dous-dev/ClearSign.git

Write-Host "`n[3/5] Checking .env.local is NOT tracked (must not appear below)..." -ForegroundColor Cyan
git status

Write-Host "`n[4/5] Staging all files and committing..." -ForegroundColor Cyan
git add .
git commit -m "feat: initial release - ClearSign AI v0.1.0

- Desktop split-screen PDF analysis app (Next.js 15, TypeScript)
- Drag-and-drop PDF upload with animated progress bar
- Server-side PDF text extraction via pdf-parse with magic byte validation
- OpenRouter AI integration (Gemini 2.5 Pro) with structured JSON analysis
- Red Flags, Hidden Costs, Pros analysis output in Polish
- pdfjs-dist canvas renderer with amber quote highlight overlay
- Word-window fuzzy search for in-PDF quote navigation
- Supabase backend with RLS policies and 24h auto-expiry PostgreSQL triggers
- Privacy-first: documents never stored permanently without explicit user consent"

Write-Host "`n[5/5] Pushing to GitHub..." -ForegroundColor Cyan
git branch -M main
git push -u origin main

Write-Host "`nDone! Check your repo at: https://github.com/dous-dev/ClearSign" -ForegroundColor Green

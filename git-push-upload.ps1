# ============================================================================
# 2. UPLOAD YOUR CHANGES TO GITHUB (Run this when you finish working on a PC)
# ============================================================================
param(
  [string]$Message = "feat: mise a jour du projet StudentGo"
)

Set-Location $PSScriptRoot
Write-Host "==> Ajout de tous les fichiers modifiés (git add .)..." -ForegroundColor Cyan
git add .

Write-Host "==> Enregistrement de la version locale (git commit)..." -ForegroundColor Cyan
git commit -m $Message

Write-Host "==> Envoi des modifications vers GitHub (git push)..." -ForegroundColor Cyan
git push origin main

Write-Host "==> Modifications envoyées sur GitHub avec succès !" -ForegroundColor Green


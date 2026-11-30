# ============================================================================
# 1. DOWNLOAD LATEST CHANGES FROM GITHUB (Run this when you start on a PC)
# ============================================================================

Set-Location $PSScriptRoot
Write-Host "==> Téléchargement des dernières modifications depuis GitHub (git pull)..." -ForegroundColor Cyan
git pull origin main
Write-Host "==> Votre PC est maintenant 100% à jour avec GitHub !" -ForegroundColor Green


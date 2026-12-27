# Cria o icone "Chess Coach" na Area de Trabalho e no menu Iniciar.
# Rode de novo se mudar a pasta do projeto de lugar.

$root = Split-Path $PSScriptRoot -Parent
$pythonw = "$root\backend\venv\Scripts\pythonw.exe"
if (-not (Test-Path $pythonw)) {
    Write-Host "ERRO: backend\venv nao existe. Rode .\dev.ps1 uma vez antes." -ForegroundColor Red
    exit 1
}

$shell = New-Object -ComObject WScript.Shell
foreach ($folder in "Desktop", "Programs") {
    $path = Join-Path ([Environment]::GetFolderPath($folder)) "Chess Coach.lnk"
    $link = $shell.CreateShortcut($path)
    $link.TargetPath = $pythonw
    $link.Arguments = "`"$root\backend\desktop.py`""
    $link.WorkingDirectory = $root
    $link.IconLocation = "$PSScriptRoot\chess-coach.ico,0"
    $link.Description = "Chess Coach"
    $link.Save()
    Write-Host "Atalho criado: $path" -ForegroundColor Green
}

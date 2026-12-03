# Obsidian Web Clone - Script de Inicialização Rápida

Write-Host "====================================================" -ForegroundColor Magenta
Write-Host "       INICIANDO OBSIDIAN WEB CLONE" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Magenta

$Port = 3000
$Url = "http://localhost:$Port"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Libera a porta 3000 caso haja uma instância antiga travada
try {
    $existing = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    if ($existing) {
        $existing | ForEach-Object {
            Write-Host "[INFO] Liberando porta $Port do processo antigo (PID: $($_.OwningProcess))..." -ForegroundColor Yellow
            Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
        }
        Start-Sleep -Milliseconds 600
    }
} catch {}

# Atualiza a variavel PATH da sessao atual para localizar novos binarios instalados
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

# Verifica se o DuckDB esta disponivel na maquina; se nao estiver, instala automaticamente via winget
$duckDbFound = $false
try {
    if (Get-Command duckdb -ErrorAction SilentlyContinue) {
        $duckDbFound = $true
    } elseif (Test-Path "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\DuckDB.cli_Microsoft.Winget.Source_8wekyb3d8bbwe\duckdb.exe") {
        $duckDbFound = $true
    } elseif (Test-Path "$ScriptDir\duckdb.exe") {
        $duckDbFound = $true
    }
} catch {}

if (-not $duckDbFound) {
    Write-Host "[AVISO] DuckDB CLI nao foi detectado nesta maquina." -ForegroundColor Yellow
    Write-Host "[INFO] Instalando DuckDB CLI automaticamente via winget..." -ForegroundColor Cyan
    try {
        winget install DuckDB.cli --accept-source-agreements --accept-package-agreements --silent
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
        Write-Host "[OK] DuckDB CLI instalado com sucesso!" -ForegroundColor Green
    } catch {
        Write-Host "[AVISO] Nao foi possivel instalar DuckDB automaticamente. Execute: winget install DuckDB.cli" -ForegroundColor Red
    }
}

# Procura o runtime do Node.js ou o runtime embutido do VS Code
$NodeCmd = $null
if (Get-Command node -ErrorAction SilentlyContinue) {
    $NodeCmd = "node"
} elseif (Test-Path "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe") {
    $NodeCmd = "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe"
}

if ($NodeCmd) {
    Write-Host "[OK] Executando servidor HTTP Node.js..." -ForegroundColor Green
    $env:ELECTRON_RUN_AS_NODE = "1"
    
    # Abre o navegador automaticamente após 1 segundo
    Start-Job -ScriptBlock {
        Start-Sleep -Seconds 1
        Start-Process $using:Url
    } | Out-Null

    & $NodeCmd "$ScriptDir\server.js"
} else {
    Write-Host "[OK] Iniciando servidor web nativo do PowerShell..." -ForegroundColor Green
    $Listener = New-Object System.Net.HttpListener
    $Listener.Prefixes.Add("http://127.0.0.1:$Port/")
    $Listener.Start()
    Write-Host "Acesse: $Url" -ForegroundColor Cyan
    Start-Process $Url

    $Mimes = @{
        ".html" = "text/html; charset=utf-8"
        ".css"  = "text/css; charset=utf-8"
        ".js"   = "application/javascript; charset=utf-8"
        ".json" = "application/json; charset=utf-8"
        ".svg"  = "image/svg+xml"
    }

    try {
        while ($Listener.IsListening) {
            $Context = $Listener.GetContext()
            $Request = $Context.Request
            $Response = $Context.Response

            $ReqPath = $Request.Url.LocalPath.TrimStart('/')
            if ([string]::IsNullOrWhiteSpace($ReqPath)) { $ReqPath = "index.html" }
            $FilePath = Join-Path $ScriptDir $ReqPath

            if (Test-Path $FilePath -PathType Leaf) {
                $Ext = [System.IO.Path]::GetExtension($FilePath).ToLower()
                $ContentType = if ($Mimes.ContainsKey($Ext)) { $Mimes[$Ext] } else { "application/octet-stream" }
                $Bytes = [System.IO.File]::ReadAllBytes($FilePath)
                $Response.ContentType = $ContentType
                $Response.ContentLength64 = $Bytes.Length
                $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
            } else {
                $Response.StatusCode = 404
                $ErrBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Nao Encontrado")
                $Response.OutputStream.Write($ErrBytes, 0, $ErrBytes.Length)
            }
            $Response.OutputStream.Close()
        }
    } finally {
        $Listener.Stop()
    }
}


# SAGO x BOSOL AI — Cầu nối an toàn Ollama (RTX 5050) -> VPS anphuwindow.vn
# Không cần mật khẩu, chỉ chuyển tiếp riêng cổng 127.0.0.1:11434, tự động nối lại khi rớt mạng.

$ErrorActionPreference = 'SilentlyContinue'
$VpsHost = 'root@14.225.254.18'
$KeyPath = Join-Path $env:USERPROFILE '.ssh\sago_ollama_tunnel'
$SshExe  = 'C:\WINDOWS\System32\OpenSSH\ssh.exe'
$LogFile = Join-Path $PSScriptRoot 'ollama_bridge.log'

# Tránh mở trùng nhiều tiến trình cầu nối
$mutexName = 'Global\SAGO_Ollama_Bridge_Mutex'
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, $mutexName, [ref]$createdNew)
if (-not $createdNew) {
    exit 0
}

function Write-Log([string]$msg) {
    $ts = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    Add-Content -Path $LogFile -Value "[$ts] $msg" -Encoding UTF8
    # Giữ file log nhỏ gọn (< 500 dòng)
    if ((Test-Path $LogFile) -and ((Get-Content $LogFile | Measure-Object -Line).Lines -gt 500)) {
        Get-Content $LogFile -Tail 200 | Set-Content $LogFile -Encoding UTF8
    }
}

Write-Log "Khoi dong cau noi Ollama -> $VpsHost"

while ($true) {
    # 1. Đảm bảo Ollama local đang chạy (port 11434)
    $ollamaUp = $false
    try {
        Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2 | Out-Null
        $ollamaUp = $true
    } catch {
        $ollamaUp = $false
    }

    if (-not $ollamaUp) {
        $ollamaCmd = Get-Command ollama -ErrorAction SilentlyContinue
        if ($ollamaCmd) {
            Write-Log "Ollama chua chay -> tu dong khoi dong ollama serve"
            Start-Process -FilePath $ollamaCmd.Source -ArgumentList 'serve' -WindowStyle Hidden
            Start-Sleep -Seconds 4
        } else {
            Write-Log "Khong tim thay lenh ollama. Thu lai sau 15s..."
            Start-Sleep -Seconds 15
            continue
        }
    }

    # 2. Mở SSH reverse tunnel (chỉ bind loopback 127.0.0.1:11434 trên VPS)
    Write-Log "Dang ket noi SSH reverse tunnel..."
    $args = @(
        '-N', '-T',
        '-i', $KeyPath,
        '-o', 'BatchMode=yes',
        '-o', 'StrictHostKeyChecking=accept-new',
        '-o', 'ExitOnForwardFailure=yes',
        '-o', 'ServerAliveInterval=25',
        '-o', 'ServerAliveCountMax=3',
        '-R', '127.0.0.1:11434:127.0.0.1:11434',
        $VpsHost
    )
    $proc = Start-Process -FilePath $SshExe -ArgumentList $args -NoNewWindow -Wait -PassThru
    Write-Log "Tunnel da ngat (exit=$($proc.ExitCode)). Tu dong ket noi lai sau 5s..."
    Start-Sleep -Seconds 5
}

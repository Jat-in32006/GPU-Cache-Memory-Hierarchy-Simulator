Param(
    [string]$Configuration = "Release"
)

$ErrorActionPreference = "Stop"

Write-Host "Building GPU Cache Simulator (C++) ..."

# Resolve paths relative to this script directory
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Root = Split-Path -Parent $ScriptDir
$Src = Join-Path $Root 'src'
$BuildDir = Join-Path $Root 'build'
if (-not (Test-Path $BuildDir)) { New-Item -ItemType Directory -Path $BuildDir | Out-Null }

# Prefer gcc if available
$gpp = Get-Command g++ -ErrorAction SilentlyContinue
if ($gpp) {
    & g++ -std=c++11 -O2 -Wall -Wextra -I $Src `
        (Join-Path $Src 'main.cpp') `
        (Join-Path $Src 'cache_layer.cpp') `
        (Join-Path $Src 'policies.cpp') `
        (Join-Path $Src 'queue.cpp') `
        (Join-Path $Src 'deque.cpp') `
        (Join-Path $Src 'hash_table.cpp') `
        (Join-Path $Src 'priority_queue.cpp') `
        (Join-Path $Src 'gpu_memory_system.cpp') `
        (Join-Path $Src 'utils.cpp') `
        -o (Join-Path $BuildDir 'gpu_cache_sim.exe')
    Write-Host ("Build complete: {0}" -f (Join-Path $BuildDir 'gpu_cache_sim.exe'))
    exit 0
}

Write-Error "g++ not found. Please install MinGW-w64 or MSYS2 and ensure g++ is on PATH."




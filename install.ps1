param(
  [string]$TargetDir = (Get-Location).Path,
  [string]$Platform = "all",
  [switch]$Force
)

$ErrorActionPreference = "Stop"
$ScriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js (>=18) is required. Install Node.js and re-run."
  exit 1
}

$forceFlag = if ($Force) { @("--force") } else { @() }

Write-Host "Installing Senior Engineering Skills into: $TargetDir (platform: $Platform)"
& node (Join-Path $ScriptRoot "bin\cli.js") init $TargetDir @forceFlag
& node (Join-Path $ScriptRoot "bin\cli.js") install --platform $Platform --target $TargetDir @forceFlag
Write-Host "Installation complete. Run 'node scripts/repo-map.js' inside your project to generate a fast symbol map."

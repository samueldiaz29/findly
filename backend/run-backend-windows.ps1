Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$EnvFile = Join-Path $ScriptDir "..\.env"
$EnvVars = @{}

if (Test-Path $EnvFile) {
  Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if (-not [string]::IsNullOrWhiteSpace($line) -and -not $line.StartsWith("#")) {
      $parts = $line.Split("=", 2)
      if ($parts.Length -eq 2) {
        $name = $parts[0].Trim()
        $value = $parts[1].Trim().Trim('"').Trim("'")

        foreach ($key in $EnvVars.Keys) {
          $value = $value.Replace("${$key}", $EnvVars[$key])
        }
        foreach ($procVar in [Environment]::GetEnvironmentVariables().GetEnumerator()) {
          $value = $value.Replace("${$($procVar.Key)}", [string]$procVar.Value)
        }

        $EnvVars[$name] = $value
        [Environment]::SetEnvironmentVariable($name, $value, "Process")
      }
    }
  }
} else {
  Write-Warning "No se encontró el archivo .env en $EnvFile"
}

Write-Host "Iniciando backend de findly (.NET)..."
Set-Location $ScriptDir
dotnet run
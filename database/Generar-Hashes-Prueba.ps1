$ErrorActionPreference = 'Stop'

function New-FindlyPasswordHash([string] $Password) {
    $salt = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(16)
    $iterations = 100000
    $subkey = [System.Security.Cryptography.Rfc2898DeriveBytes]::Pbkdf2(
        $Password, $salt, $iterations, [System.Security.Cryptography.HashAlgorithmName]::SHA512, 32)

    $buffer = [System.Collections.Generic.List[byte]]::new()
    $buffer.Add(1)
    foreach ($value in @(2, $iterations, $salt.Length)) {
        $binary = [BitConverter]::GetBytes([Net.IPAddress]::HostToNetworkOrder([int] $value))
        $buffer.AddRange([byte[]] $binary)
    }
    $buffer.AddRange($salt)
    $buffer.AddRange($subkey)
    [Convert]::ToBase64String($buffer.ToArray())
}

$admin = Read-Host 'Contraseña local de admin@findly.test' -MaskInput
$cliente = Read-Host 'Contraseña local de cliente@findly.test' -MaskInput
if ([string]::IsNullOrWhiteSpace($admin) -or [string]::IsNullOrWhiteSpace($cliente) -or $admin -ceq $cliente) {
    throw 'Usa dos contraseñas de prueba distintas y no vacías.'
}
"FINDLY_ADMIN_HASH=$(New-FindlyPasswordHash $admin)"
"FINDLY_CLIENTE_HASH=$(New-FindlyPasswordHash $cliente)"

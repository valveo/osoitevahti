param([Parameter(Mandatory)][string]$KeyPath)
$ErrorActionPreference = 'Stop'
$encrypted = [IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $KeyPath).Path)
$keyBytes = [Security.Cryptography.ProtectedData]::Unprotect($encrypted, $null, 'CurrentUser')
try {
    [Convert]::ToBase64String($keyBytes) | node "$PSScriptRoot/release.cjs" --sign
    if ($LASTEXITCODE) { throw 'Signing failed' }
} finally {
    [Array]::Clear($keyBytes, 0, $keyBytes.Length)
}

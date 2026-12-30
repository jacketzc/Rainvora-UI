# Validate the seven unsigned files of the Windows candidate. No writes, installation or network.
[CmdletBinding()]
param([Parameter(Mandatory)][string]$Directory)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$release = '0c6ef27fdfcef9024ffa4b04936e27e298ec4e42'
$expected = @(Import-Csv -LiteralPath (Join-Path $PSScriptRoot 'windows-files.csv') -Encoding UTF8)
$root = Get-Item -LiteralPath $Directory -Force
if (-not $root.PSIsContainer -or ($root.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw 'Choose a normal distribution directory.'
}
$actual = @(Get-ChildItem -LiteralPath $root.FullName -Force)
$names = @('SOURCE','SHA256SUMS')
$names += @('standard.exe','full.exe','full.zip','database.zip','ssh.zip') |
    ForEach-Object { "Rainvora-v0.1.0-windows-x64-$_" }
if ($actual.Count -ne 7 -or $expected.Count -ne 7 -or
    (Compare-Object $names $actual.Name -CaseSensitive) -or
    (Compare-Object $names $expected.name -CaseSensitive)) {
    throw 'Unexpected files or incomplete candidate index.'
}
foreach ($item in $actual) {
    if ($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Expected regular files only.'
    }
    $ref = @($expected | Where-Object { $_.name -ceq $item.Name })
    if ($ref.Count -ne 1 -or $ref[0].sha256 -cnotmatch '^[a-f0-9]{64}$' -or
        [long]$ref[0].bytes -ne $item.Length -or
        $ref[0].sha256 -ine (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash) {
        throw "Size or digest mismatch for $($item.Name)"
    }
}
if ([IO.File]::ReadAllText((Join-Path $root.FullName 'SOURCE')) -cne $release) {
    throw 'Source revision mismatch.'
}
Write-Output "Seven files match $release. No release signature was checked."

param([string]$Out)
Add-Type -AssemblyName System.Windows.Forms
$t = [System.Windows.Forms.Clipboard]::GetText()
if (-not $t.StartsWith('ADPXLSX|')) { "CLIPBOARD KHONG DUNG (dai $($t.Length))"; exit 1 }
$p = $t.Split('|', 3)
New-Item -ItemType Directory -Force (Split-Path $Out) | Out-Null
[IO.File]::WriteAllBytes($Out, [Convert]::FromBase64String($p[2]))
[System.Windows.Forms.Clipboard]::Clear()
"TEN GOC: $($p[1])"
Get-Item $Out | Select-Object FullName, Length

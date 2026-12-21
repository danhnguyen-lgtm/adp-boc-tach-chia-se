@echo off
rem ADP Boc Tach PM - doi file Excel xuat tu web sang PDF bang Excel tren may (PDF giong Excel 100%%).
rem Cach dung: bam dup (doi cac file HSGC_ / BOM-SX_ / LIST-CAT_ / BOQ_ moi trong Downloads)
rem            hoac keo tha 1 hay nhieu file .xlsx vao file nay.
setlocal
set "ADP_BAT=%~f0"
set "ADP_ARGS=%*"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=[IO.File]::ReadAllText($env:ADP_BAT,[Text.Encoding]::UTF8); $i=$s.LastIndexOf('#PS'+'_BAT#'); Invoke-Expression $s.Substring($i)"
echo.
pause
exit /b
#PS_BAT#
$ErrorActionPreference = 'Stop'
Write-Host 'ADP - DOI EXCEL SANG PDF (dung Excel tren may)' -ForegroundColor Cyan
$ds = @()
if ($env:ADP_ARGS) { $ds = @([regex]::Matches($env:ADP_ARGS, '"[^"]+"|\S+') | ForEach-Object { $_.Value.Trim('"') } | Where-Object { $_ -match '\.xlsx$' -and (Test-Path -LiteralPath $_) } | ForEach-Object { Get-Item -LiteralPath $_ }) }
else {
  $dl = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path
  # file ADP chua co PDF hoac PDF cu hon file Excel
  $ds = @(Get-ChildItem -LiteralPath $dl -Filter *.xlsx | Where-Object { $_.Name -match '^(HSGC|BOM-SX|LIST-CAT|BOQ)_' } | Where-Object { $p = [IO.Path]::ChangeExtension($_.FullName, '.pdf'); -not (Test-Path -LiteralPath $p) -or (Get-Item -LiteralPath $p).LastWriteTime -lt $_.LastWriteTime })
}
if (-not $ds.Count) { Write-Host 'Khong co file Excel ADP moi can doi.'; return }
Add-Type @"
using System; using System.Runtime.InteropServices;
public class AdpW { [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int p); }
"@
$xl = New-Object -ComObject Excel.Application; $xl.Visible = $false; $xl.DisplayAlerts = $false
$pid0 = 0; [void][AdpW]::GetWindowThreadProcessId([IntPtr]$xl.Hwnd, [ref]$pid0)
$cuoi = $null
try {
  foreach ($f in $ds) {
    $pdf = [IO.Path]::ChangeExtension($f.FullName, '.pdf')
    try { $wb = $xl.Workbooks.Open($f.FullName, 0, $true); $wb.ExportAsFixedFormat(0, $pdf); $wb.Close($false); Write-Host ('  OK  ' + [IO.Path]::GetFileName($pdf)) -ForegroundColor Green; $cuoi = $pdf }
    catch { Write-Host ('  LOI ' + $f.Name + ' : ' + $_.Exception.Message + ' (file PDF dang mo?)') -ForegroundColor Yellow }
  }
} finally {
  # chi dong Excel do cong cu nay mo (theo PID), khong dong Excel anh dang dung
  $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl); Start-Sleep -Milliseconds 600
  if ($pid0 -and (Get-Process -Id $pid0 -ErrorAction SilentlyContinue)) { Stop-Process -Id $pid0 -Force }
}
if ($cuoi) { Start-Process explorer.exe ('/select,"' + $cuoi + '"') }

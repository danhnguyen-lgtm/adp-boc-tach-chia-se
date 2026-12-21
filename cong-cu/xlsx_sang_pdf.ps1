param([Parameter(Mandatory = $true)][string]$Dir)
# Đổi mọi file .xlsx trong thư mục sang PDF bằng Excel của máy (bản in giống Excel 100 %).
# Gọi từ máy chủ local (nút "Xuất trọn bộ hồ sơ đợt" – mục 2.7). Chỉ đóng Excel do script mở (theo PID), không đụng Excel anh đang mở.
$ErrorActionPreference = 'Stop'; [Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
Add-Type @"
using System; using System.Runtime.InteropServices;
public class XlPid { [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int p); }
"@
$ds = Get-ChildItem -LiteralPath $Dir -Filter *.xlsx | Where-Object { $_.Name -notlike '~$*' }
if (-not $ds) { Write-Output 'KHONG CO FILE XLSX'; exit 0 }
$xl = New-Object -ComObject Excel.Application; $xl.Visible = $false; $xl.DisplayAlerts = $false
$p0 = 0; [void][XlPid]::GetWindowThreadProcessId([IntPtr]$xl.Hwnd, [ref]$p0)
try {
  foreach ($f in $ds) {
    $wb = $xl.Workbooks.Open($f.FullName, 0, $true); $loi = 0
    foreach ($ws in $wb.Worksheets) { try { $loi += $ws.UsedRange.SpecialCells(-4123, 16).Count } catch { } }
    $pdf = [IO.Path]::ChangeExtension($f.FullName, '.pdf'); $wb.ExportAsFixedFormat(0, $pdf); $n = $wb.Worksheets.Count; $wb.Close($false)
    Write-Output ("OK|{0}|{1} sheet|{2} o loi" -f [IO.Path]::GetFileName($pdf), $n, $loi)
  }
} catch { Write-Output ("LOI|" + $_.Exception.Message) }
finally { $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl); Start-Sleep -Milliseconds 600; if (Get-Process -Id $p0 -ErrorAction SilentlyContinue) { Stop-Process -Id $p0 -Force } }

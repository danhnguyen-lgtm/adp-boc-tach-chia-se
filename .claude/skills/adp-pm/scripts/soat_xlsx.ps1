param([string]$File)
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W { [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int p); }
"@
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
$pid0 = 0; [void][W]::GetWindowThreadProcessId([IntPtr]$xl.Hwnd, [ref]$pid0)
try {
  $wb = $xl.Workbooks.Open($File, 0, $true)
  foreach ($ws in $wb.Worksheets) {
    $ur = $ws.UsedRange
    $nF = 0; try { $nF = $ur.SpecialCells(-4123).Count } catch { }
    "=== $($ws.Name) | vung $($ur.Address(0,0)) | cong thuc: $nF | in: $($ws.PageSetup.Orientation)"
    $r1 = $ur.Row; $c1 = $ur.Column; $nr = [Math]::Min($ur.Rows.Count, 40); $nc = [Math]::Min($ur.Columns.Count, 10)
    for ($r = 0; $r -lt $nr; $r++) {
      $vals = @(); for ($c = 0; $c -lt $nc; $c++) { $v = $ws.Cells($r1 + $r, $c1 + $c).Text; $vals += $v }
      $line = ($vals -join ' | ').Trim(' |')
      if ($line) { "  R$($r1+$r): $line" }
    }
  }
  $wb.Close($false)
} finally {
  $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl)
  Start-Sleep -Milliseconds 500
  $p = Get-Process -Id $pid0 -ErrorAction SilentlyContinue; if ($p) { Stop-Process -Id $pid0 -Force }
}

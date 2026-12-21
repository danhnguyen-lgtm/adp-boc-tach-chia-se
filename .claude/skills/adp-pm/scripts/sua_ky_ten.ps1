param([string]$File, [string]$Pdf)
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W4 { [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int p); }
"@
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
$pid0 = 0; [void][W4]::GetWindowThreadProcessId([IntPtr]$xl.Hwnd, [ref]$pid0)
try {
  $wb = $xl.Workbooks.Open($File)
  foreach ($ws in $wb.Worksheets) {
    $ur = $ws.UsedRange; $last = $ur.Row + $ur.Rows.Count - 1
    for ($r = 1; $r -le $last; $r++) {
      $c = $ws.Cells($r, 1)
      if ([string]$c.Text -like 'Người lập*') { $c.HorizontalAlignment = -4131; $c.IndentLevel = 0; "$($ws.Name)!A$r căn trái: '$($c.Text)' merge=$($c.MergeCells)" }
    }
  }
  $wb.Save(); $wb.ExportAsFixedFormat(0, $Pdf); $wb.Close($false)
} finally {
  $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl)
  Start-Sleep -Milliseconds 500
  $p = Get-Process -Id $pid0 -ErrorAction SilentlyContinue; if ($p) { Stop-Process -Id $pid0 -Force }
}

param([string]$File)
# Thêm công thức sống vào BOM SX xuất từ web ADP: cột tính theo tên tiêu đề + dòng TỔNG = SUM. So giá trị trước/sau.
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W2 { [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int p); }
"@
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
$pid0 = 0; [void][W2]::GetWindowThreadProcessId([IntPtr]$xl.Hwnd, [ref]$pid0)
$log = @(); $lech = 0
function ColL($n) { $s = ''; while ($n -gt 0) { $m = ($n - 1) % 26; $s = [char](65 + $m) + $s; $n = [int](($n - $m) / 26) }; $s }
try {
  $wb = $xl.Workbooks.Open($File)
  foreach ($ws in $wb.Worksheets) {
    $ur = $ws.UsedRange; $last = $ur.Row + $ur.Rows.Count - 1; $nc = $ur.Column + $ur.Columns.Count - 1
    $hdr = 0
    for ($r = 1; $r -le $last; $r++) {
      $a = [string]$ws.Cells($r, 1).Text
      if ($a -eq 'STT') { $hdr = $r; $H = @{}; for ($c = 1; $c -le $nc; $c++) { $H[[string]$ws.Cells($r, $c).Text] = $c }; continue }
      if ($hdr -eq 0) { continue }
      $isTong = ($a -eq 'TỔNG')
      if (-not $isTong -and -not ($a -match '^\d+$')) { $hdr = 0; continue }
      if (-not $isTong) {
        $f = $null; $col = 0
        if ($H.ContainsKey('Tổng chiều dài (m)') -and $H.ContainsKey('Quy cách dài (mm)')) { $col = $H['Tổng chiều dài (m)']; $f = "=$(ColL $H['Quy cách dài (mm)'])$r*$(ColL $H['Số lượng (thanh)'])$r/1000" }
        elseif ($H.ContainsKey('Diện tích (m²)')) { $col = $H['Diện tích (m²)']; $f = "=$(ColL $H['Rộng (mm)'])$r*$(ColL $H['Cao (mm)'])$r*$(ColL $H['Số lượng (tấm)'])$r/1000000" }
        elseif ($H.ContainsKey('DT (m²)')) { $col = $H['DT (m²)']; $f = "=$(ColL $H['Rộng (mm)'])$r*$(ColL $H['Cao (mm)'])$r*$(ColL $H['SL (bộ)'])$r/1000000" }
        if ($f) { $old = [double]$ws.Cells($r, $col).Value2; $ws.Cells($r, $col).Formula = $f; $new = [double]$ws.Cells($r, $col).Value2
          $ok = [Math]::Abs($old - $new) -lt 0.006; if (-not $ok) { $lech++ }; $log += "$($ws.Name)!$(ColL $col)$r $f  cu=$old moi=$([Math]::Round($new,3)) $(if($ok){'KHOP'}else{'LECH'})" }
      } else {
        for ($c = 2; $c -le $nc; $c++) {
          $v = $ws.Cells($r, $c).Value2
          if ($v -is [double]) { $old = [double]$v; $f = "=SUM($(ColL $c)$($hdr+1):$(ColL $c)$($r-1))"; $ws.Cells($r, $c).Formula = $f; $new = [double]$ws.Cells($r, $c).Value2
            $ok = [Math]::Abs($old - $new) -lt 0.006; if (-not $ok) { $lech++ }; $log += "$($ws.Name)!$(ColL $c)$r $f  cu=$old moi=$([Math]::Round($new,3)) $(if($ok){'KHOP'}else{'LECH'})" }
        }
        $hdr = 0
      }
    }
  }
  $wb.Save(); $wb.Close($true)
} finally {
  $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl)
  Start-Sleep -Milliseconds 500
  $p = Get-Process -Id $pid0 -ErrorAction SilentlyContinue; if ($p) { Stop-Process -Id $pid0 -Force }
}
$log; "SO O LECH: $lech / $($log.Count)"

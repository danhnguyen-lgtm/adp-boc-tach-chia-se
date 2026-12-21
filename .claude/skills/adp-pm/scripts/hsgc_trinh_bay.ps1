param([string]$File, [string]$Png, [string]$Pdf)
Add-Type -AssemblyName System.Drawing
# HSGC xuất từ web ADP: công thức SL tổng = SL/bộ × SL bộ, chèn hình mặt đứng, A4 dọc đen trắng 1 trang/bộ, xuất PDF.
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W3 { [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int p); }
"@
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
$pid0 = 0; [void][W3]::GetWindowThreadProcessId([IntPtr]$xl.Hwnd, [ref]$pid0)
try {
  $wb = $xl.Workbooks.Open($File)
  foreach ($ws in $wb.Worksheets) {
    $ur = $ws.UsedRange; $last = $ur.Row + $ur.Rows.Count - 1
    if ($ws.Name -ne 'COVER') {
      # SL bộ: chữ "1 bộ" -> số 1 hiển thị "1 bộ" để công thức dùng được
      $sl = 0
      for ($r = 1; $r -le 15; $r++) { if ([string]$ws.Cells($r,1).Text -like 'Số lượng*') { $txt = [string]$ws.Cells($r,3).Text; $sl = [double](($txt -split ' ')[0]); $ws.Cells($r,3).Value2 = $sl; $ws.Cells($r,3).NumberFormat = '0 "bộ"'; $ws.Cells($r,3).HorizontalAlignment = -4131; $slAddr = '$C$' + $r } }
      # cột "SL / bộ" và "SL tổng" theo tiêu đề từng bảng
      $cB = 0; $cT = 0; $n = 0; $lech = 0
      for ($r = 16; $r -le $last; $r++) {
        $a = [string]$ws.Cells($r,1).Text
        if ($a -eq 'STT') { $cB = 0; $cT = 0; for ($c = 1; $c -le 8; $c++) { $h = [string]$ws.Cells($r,$c).Text; if ($h -eq 'SL / bộ') { $cB = $c }; if ($h -eq 'SL tổng') { $cT = $c } }; continue }
        if ($a -match '^\d+$' -and $cB -and $cT) {
          $old = [double]$ws.Cells($r,$cT).Value2
          $colB = [char](64 + $cB)
          $ws.Cells($r,$cT).Formula = "=$colB$r*$slAddr"
          $new = [double]$ws.Cells($r,$cT).Value2; $n++; if ([Math]::Abs($old - $new) -gt 0.0001) { $lech++ }
        } elseif (-not ($a -match '^\d+$')) { $cB = 0; $cT = 0 }
      }
      "$($ws.Name): SL bo = $sl, $n cong thuc SL tong, lech $lech"
      # hình mặt đứng: góc phải khối thông tin (E3 → hết dòng 14), căn phải mép cột G
      foreach ($s0 in @($ws.Shapes)) { if ($s0.Name -like 'MAT_DUNG_*') { $s0.Delete() } }
      $top = $ws.Range('E3').Top; $hgt = $ws.Range('E16').Top - $top
      $img = [System.Drawing.Image]::FromFile($Png); $wid = $hgt * $img.Width / $img.Height; $img.Dispose()
      $right = $ws.Range('G1').Left + $ws.Range('G1').Width
      $left = [Math]::Max($ws.Range('D1').Left, $right - $wid)
      $sh = $ws.Shapes.AddPicture($Png, 0, -1, $left, $top, $wid, $hgt)
      $sh.Name = 'MAT_DUNG_' + $ws.Name; $sh.Placement = 2
      "  hinh: left=$([int]$left) top=$([int]$top) w=$([int]$wid) h=$([int]$hgt)"
    }
    # trang in: A4 dọc, đen trắng, vừa 1 trang ngang + 1 trang dọc, căn giữa, số trang
    $ps = $ws.PageSetup
    $ps.PrintArea = $ws.UsedRange.Address()
    $ps.PaperSize = 9; $ps.Orientation = 1; $ps.Zoom = $false; $ps.FitToPagesWide = 1; $ps.FitToPagesTall = 1
    $ps.BlackAndWhite = $true; $ps.CenterHorizontally = $true
    $ps.LeftMargin = $xl.CentimetersToPoints(1.2); $ps.RightMargin = $xl.CentimetersToPoints(1.0)
    $ps.TopMargin = $xl.CentimetersToPoints(1.2); $ps.BottomMargin = $xl.CentimetersToPoints(1.4)
    $ps.CenterFooter = 'HSGC · &A · Trang &P/&N'
  }
  $wb.Save()
  $wb.ExportAsFixedFormat(0, $Pdf)
  $wb.Close($false)
  "PDF: $Pdf"
} finally {
  $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl)
  Start-Sleep -Milliseconds 500
  $p = Get-Process -Id $pid0 -ErrorAction SilentlyContinue; if ($p) { Stop-Process -Id $pid0 -Force }
}

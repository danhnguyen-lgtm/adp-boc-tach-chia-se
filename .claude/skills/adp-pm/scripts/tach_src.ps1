param([string]$Dich)
Add-Type -AssemblyName System.Windows.Forms
$t = [System.Windows.Forms.Clipboard]::GetText()
if (-not $t.StartsWith('ADPSRC')) { "CLIPBOARD KHONG PHAI SRC (dai $($t.Length))"; exit 1 }
$tmp = Join-Path $env:TEMP 'adp_src_goc.json'
[IO.File]::WriteAllText($tmp, $t.Substring(6), (New-Object Text.UTF8Encoding($false)))
$js = @"
const fs=require('fs'),path=require('path');
const f=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const d=process.argv[3];
for(const [k,v] of Object.entries(f)){const o=path.join(d,k);fs.mkdirSync(path.dirname(o),{recursive:true});fs.writeFileSync(o,v,'utf8');console.log(k,v.length);}
"@
$jsf = Join-Path $env:TEMP 'tach_src.js'
[IO.File]::WriteAllText($jsf, $js)
node $jsf $tmp $Dich
Remove-Item $tmp, $jsf
[System.Windows.Forms.Clipboard]::Clear()

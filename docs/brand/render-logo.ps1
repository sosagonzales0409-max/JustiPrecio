# Genera los PNG del logo desde logo-source.html con Chrome headless.
# Uso: powershell -File docs/brand/render-logo.ps1  (los deja en docs/brand/out; luego copiarlos a assets/images)
param([string]$Only = "")
$d = Split-Path -Parent $MyInvocation.MyCommand.Path
$out = Join-Path $d "out"
New-Item -ItemType Directory -Force $out | Out-Null
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$url = "file:///" + ($d.Replace('\', '/')) + "/logo-source.html"

$assets = @(
  @{ id = "icon";       file = "icon.png";                        w = 1024; h = 1024 },
  @{ id = "fg";         file = "android-icon-foreground.png";     w = 1024; h = 1024 },
  @{ id = "bgimg";      file = "android-icon-background.png";     w = 1024; h = 1024 },
  @{ id = "monochrome"; file = "android-icon-monochrome.png";     w = 1024; h = 1024 },
  @{ id = "splash";     file = "splash-icon.png";                 w = 1024; h = 1024 },
  @{ id = "feature";    file = "feature-graphic.png";             w = 1024; h = 500 },
  @{ id = "social";     file = "social-preview.png";              w = 1280; h = 640 }
)

foreach ($a in $assets) {
  if ($Only -and $a.id -ne $Only) { continue }
  $png = Join-Path $out $a.file
  Remove-Item $png -ErrorAction SilentlyContinue
  $args = @(
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
    "--default-background-color=00000000", "--virtual-time-budget=3000",
    "--allow-file-access-from-files", "--user-data-dir=$d\chrome-profile",
    "--window-size=$($a.w),$($a.h)", "--screenshot=$png", "$url#$($a.id)"
  )
  Start-Process -FilePath $chrome -ArgumentList $args -Wait | Out-Null
  "{0,-34} {1}" -f $a.file, (Test-Path $png)
}

# 读取 HTML 中的本地依赖并内联，生成不依赖服务器的离线版本。
$ErrorActionPreference = 'Stop'
$utf8 = [System.Text.UTF8Encoding]::new($false)
function Read-CampusFile([string]$name) {
    return [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot $name), $utf8)
}
$html = Read-CampusFile 'index.html'
# 以页面中的实际引用为准，避免增加脚本时忘记同步第二份清单。
$assets = [regex]::Matches($html, '<script src="([\w.-]+\.js)"></script>|<link rel="stylesheet" href="([\w.-]+\.css)">')
foreach ($asset in $assets) {
    $scriptFile = $asset.Groups[1].Value
    if ($scriptFile) {
        $inline = "<script>`n$(Read-CampusFile $scriptFile)`n</script>"
    } else {
        $inline = "<style>`n$(Read-CampusFile $asset.Groups[2].Value)`n</style>"
    }
    $html = $html.Replace($asset.Value, $inline)
}
# 仅在离线依赖完整时写入，出错不会覆盖上一份可用页面。
if ($html -match '<script\b[^>]*\bsrc\s*=|<link\b[^>]*\bstylesheet\b') {
    throw '页面中仍有未打包的脚本或样式，请检查 index.html 中的引用。'
}
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot '像素华农.html'), $html, $utf8)


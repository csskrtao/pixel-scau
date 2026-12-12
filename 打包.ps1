# 读取 HTML 中的本地依赖并内联，生成不依赖服务器的离线版本。
$ErrorActionPreference = 'Stop'
$utf8 = [System.Text.UTF8Encoding]::new($false)
function Read-CampusFile([string]$name) {
    return [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot $name), $utf8)
}
$html = Read-CampusFile 'index.html'
$html = $html.Replace('<link rel="stylesheet" href="style.css">', "<style>`n$(Read-CampusFile 'style.css')`n</style>")
foreach ($file in @('people.js','scenery.js','buildings.js','geodata.js','architecture.js','facade.js','sports.js','accents.js','campus.js','main.js','render.js')) {
    $html = $html.Replace(('<script src="' + $file + '"></script>'), "<script>`n$(Read-CampusFile $file)`n</script>")
}
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot '像素华农.html'), $html, $utf8)


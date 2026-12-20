param(
  [string]$Destination = (Join-Path (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)) 'EcoNexus_Deployment_Preparation.zip')
)
$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
$destinationPath = [System.IO.Path]::GetFullPath($Destination)
if (Test-Path -LiteralPath $destinationPath) {
  throw 'The destination already exists. Choose a new path or move the existing archive first.'
}

$fixedFiles = @(
  'README.md','ARCHITECTURE.md','.gitignore','render.yaml',
  'backend/package.json','backend/package-lock.json','backend/.env.example','backend/.env.production.example',
  'frontend/package.json','frontend/package-lock.json','frontend/index.html','frontend/vite.config.js','frontend/eslint.config.js'
)
$files = @($fixedFiles | ForEach-Object { Get-Item -LiteralPath (Join-Path $root $_) })
$requiredSources = @(
  'frontend/src/App.jsx','frontend/src/app.css','frontend/src/WorkspaceHeader.jsx',
  'frontend/src/TextileReuse.jsx','frontend/src/TextileChart.jsx','frontend/src/textiles.css',
  'backend/src/app.js','backend/src/data.js','backend/src/textiles.js','backend/src/web.js',
  'backend/test/textiles.test.js','backend/test/web.test.js',
  'docs/TEXTILES.md','docs/VERIFICATION.md','docs/DEPLOYMENT.md'
)
foreach ($relative in $requiredSources) {
  if (-not (Test-Path -LiteralPath (Join-Path $root $relative) -PathType Leaf)) {
    throw "Required source file is missing: $relative"
  }
}
$sourceFolders = @{
  'backend/src' = @('.js')
  'backend/test' = @('.js')
  'frontend/src' = @('.js','.jsx','.css','.svg')
  'frontend/public' = @('.svg','.png','.jpg','.jpeg','.webp','.ico','.woff2')
  'docs' = @('.md')
  'scripts' = @('.ps1')
}
foreach ($folder in $sourceFolders.Keys) {
  $files += Get-ChildItem -LiteralPath (Join-Path $root $folder) -File -Recurse |
    Where-Object { $sourceFolders[$folder] -contains $_.Extension }
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$hashes = @{}
$stream = [System.IO.File]::Open($destinationPath,[System.IO.FileMode]::CreateNew)
try {
  $archive = [System.IO.Compression.ZipArchive]::new($stream,[System.IO.Compression.ZipArchiveMode]::Create,$false)
  try {
    foreach ($file in ($files | Sort-Object FullName -Unique)) {
      $full = [System.IO.Path]::GetFullPath($file.FullName)
      if (-not $full.StartsWith($root + [System.IO.Path]::DirectorySeparatorChar,[System.StringComparison]::OrdinalIgnoreCase)) {
        throw 'A source file is outside the project.'
      }
      $relative = $full.Substring($root.Length + 1).Replace('\','/')
      $entryName = 'EcoNexus/' + $relative
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$full,$entryName,[System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
      $hashes[$entryName] = (Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash
    }
  } finally { $archive.Dispose() }
} finally { $stream.Dispose() }

$verification = [System.IO.Compression.ZipFile]::OpenRead($destinationPath)
try {
  if ($verification.Entries.Count -ne $hashes.Count) { throw 'Archive entry count differs.' }
  foreach ($entry in $verification.Entries) {
    if (-not $hashes.ContainsKey($entry.FullName)) { throw 'Unexpected archive entry.' }
    $entryStream = $entry.Open()
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
      $actual = [System.BitConverter]::ToString($sha.ComputeHash($entryStream)).Replace('-','')
      if ($actual -ne $hashes[$entry.FullName]) { throw 'Archive content differs from source.' }
    } finally { $sha.Dispose(); $entryStream.Dispose() }
  }
  Write-Output ("Verified {0} files, {1} bytes at {2}" -f $hashes.Count,(Get-Item -LiteralPath $destinationPath).Length,$destinationPath)
} finally { $verification.Dispose() }

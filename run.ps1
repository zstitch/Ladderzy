$pythonPath = "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"

if (Test-Path $pythonPath) {
    & $pythonPath "$PSScriptRoot\main.py"
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    py "$PSScriptRoot\main.py"
} else {
    python "$PSScriptRoot\main.py"
}

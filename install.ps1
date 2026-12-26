# ==============================================================================
# Bowfin v0.0.1 (Goldfish) Installer for Windows (PowerShell 5.1+ and 7)
# ==============================================================================
#
# Usage:
#   irm https://bowfin-lang.com/install.ps1 | iex
#
# Uninstall:
#   $env:BOWFIN_UNINSTALL = '1'; irm https://bowfin-lang.com/install.ps1 | iex
#   .\install.ps1 -Uninstall
#
# Security & Design Invariants:
#   1. All execution is wrapped inside Invoke-BowfinInstall and called on the
#      final line so a truncated download never runs half a script.
#   2. Enables TLS 1.2 for Windows 10 PowerShell 5.1 compatibility.
#   3. Verifies 64-bit x86_64 Windows and fails closed on unsupported hosts.
#   4. Downloads pinned Bowfin v0.0.1 release assets and verifies SHA256SUMS.txt
#      strictly before extraction or installation.
#   5. Zero administrator privileges required; installs to $HOME\.bowfin\bin and
#      always cleans up the temporary directory in a finally block.
# ==============================================================================

param(
    [switch]$Uninstall
)

function Invoke-BowfinInstall {
    param(
        [switch]$Uninstall
    )

    $ErrorActionPreference = 'Stop'
    # Suppress the PowerShell 5.1 progress bar locally so Invoke-WebRequest runs at full speed
    # without mutating the caller's session $ProgressPreference.
    $ProgressPreference = 'SilentlyContinue'

    # Pinned release version and official GitHub release base URL.
    $BowfinVersion = '0.0.1'
    $BowfinRepo = 'gregkrsak/bowfin'
    $ReleaseBaseUrl = "https://github.com/$BowfinRepo/releases/download/v$BowfinVersion"
    $DocsUrl = 'https://bowfin-lang.com/#start'
    $Target = 'x86_64-pc-windows-msvc'
    $ArchiveName = "bowfin-$BowfinVersion-$Target.zip"
    $ChecksumsName = 'SHA256SUMS.txt'

    # Ensure HOME is resolved reliably across PowerShell 5.1 and 7.
    $UserHome = $HOME
    if ([string]::IsNullOrWhiteSpace($UserHome)) {
        $UserHome = $env:USERPROFILE
    }
    if ([string]::IsNullOrWhiteSpace($UserHome)) {
        throw 'Could not determine your home directory (HOME and USERPROFILE are unset).'
    }

    $InstallRoot = Join-Path $UserHome '.bowfin'
    $InstallDir = Join-Path $InstallRoot 'bin'
    $InstallPath = Join-Path $InstallDir 'bowfin.exe'

    # Support piped uninstall via $env:BOWFIN_UNINSTALL = '1' or -Uninstall switch.
    $ShouldUninstall = $Uninstall.IsPresent -or ($env:BOWFIN_UNINSTALL -eq '1')
    if ($ShouldUninstall) {
        if (Test-Path -LiteralPath $InstallPath) {
            Remove-Item -LiteralPath $InstallPath -Force
            Write-Host "Removed $InstallPath."
        } else {
            Write-Host "Bowfin is not installed at $InstallPath."
        }

        # Remove .bowfin\bin and .bowfin only if they are completely empty.
        if (Test-Path -LiteralPath $InstallDir) {
            $RemainingBin = Get-ChildItem -LiteralPath $InstallDir -Force -ErrorAction SilentlyContinue
            if (-not $RemainingBin) {
                Remove-Item -LiteralPath $InstallDir -Force -ErrorAction SilentlyContinue
            }
        }
        if (Test-Path -LiteralPath $InstallRoot) {
            $RemainingRoot = Get-ChildItem -LiteralPath $InstallRoot -Force -ErrorAction SilentlyContinue
            if (-not $RemainingRoot) {
                Remove-Item -LiteralPath $InstallRoot -Force -ErrorAction SilentlyContinue
            }
        }

        # Cleanly remove $InstallDir from User Path if present.
        $NormalizedInstallDir = $InstallDir.TrimEnd('\')
        $CurrentUserPath = [Environment]::GetEnvironmentVariable('Path', 'User')
        if (-not [string]::IsNullOrWhiteSpace($CurrentUserPath)) {
            $FilteredEntries = @(
                $CurrentUserPath -split ';' | Where-Object {
                    (-not [string]::IsNullOrWhiteSpace($_)) -and
                    ($_.Trim().TrimEnd('\') -ine $NormalizedInstallDir)
                }
            )
            $UpdatedUserPath = $FilteredEntries -join ';'
            if ($UpdatedUserPath -ne $CurrentUserPath) {
                [Environment]::SetEnvironmentVariable('Path', $UpdatedUserPath, 'User')
            }
        }

        # Cleanly remove $InstallDir from the current session Path if present.
        if (-not [string]::IsNullOrWhiteSpace($env:Path)) {
            $FilteredSession = @(
                $env:Path -split ';' | Where-Object {
                    (-not [string]::IsNullOrWhiteSpace($_)) -and
                    ($_.Trim().TrimEnd('\') -ine $NormalizedInstallDir)
                }
            )
            $env:Path = $FilteredSession -join ';'
        }

        # Clear BOWFIN_UNINSTALL so a piped uninstall does not block a subsequent install in the same session.
        Remove-Item -Path Env:BOWFIN_UNINSTALL -ErrorAction SilentlyContinue
        Write-Host 'Uninstall complete.'
        return
    }

    # Verify this host is 64-bit x86_64 Windows (fail closed on ARM64, 32-bit, or non-Windows).
    if ((Test-Path Variable:IsWindows) -and (-not $IsWindows)) {
        throw "install.ps1 is for Windows x86_64 only. For macOS or Linux, use install.sh or see $DocsUrl"
    }

    if (-not [Environment]::Is64BitOperatingSystem) {
        throw "Prebuilt Bowfin v$BowfinVersion Windows binaries require 64-bit x86_64 Windows. To build from source, see $DocsUrl"
    }

    $DetectedArch = $null
    try {
        # Available on .NET Framework 4.7.1+ and .NET Core / PowerShell 7.
        $DetectedArch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
    } catch {
        $DetectedArch = $null
    }

    $EnvArch = $env:PROCESSOR_ARCHITEW6432
    if ([string]::IsNullOrWhiteSpace($EnvArch)) {
        $EnvArch = $env:PROCESSOR_ARCHITECTURE
    }

    $IsX64 = $false
    if (-not [string]::IsNullOrWhiteSpace($DetectedArch)) {
        $IsX64 = ($DetectedArch -ieq 'X64')
    } elseif (-not [string]::IsNullOrWhiteSpace($EnvArch)) {
        $IsX64 = ($EnvArch -ieq 'AMD64')
    }

    if (-not $IsX64) {
        $ArchLabel = if ($DetectedArch) { $DetectedArch } elseif ($EnvArch) { $EnvArch } else { 'unknown' }
        throw "Prebuilt Bowfin v$BowfinVersion Windows binaries are currently available for x86_64 (AMD64) only. Detected architecture: $ArchLabel. To build from source, see $DocsUrl"
    }

    # Enable TLS 1.2 without disabling newer protocols such as TLS 1.3.
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

    # Create an isolated temporary working directory and guarantee cleanup via try/finally.
    $TempDir = Join-Path ([IO.Path]::GetTempPath()) ('bowfin-install-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

    try {
        $ArchivePath = Join-Path $TempDir $ArchiveName
        $ChecksumsPath = Join-Path $TempDir $ChecksumsName
        $ArchiveUrl = "$ReleaseBaseUrl/$ArchiveName"
        $ChecksumsUrl = "$ReleaseBaseUrl/$ChecksumsName"

        # Download the release archive and SHA256SUMS.txt over HTTPS.
        Write-Host "Downloading Bowfin v$BowfinVersion ($Target)..."
        Invoke-WebRequest -Uri $ArchiveUrl -OutFile $ArchivePath -UseBasicParsing
        Invoke-WebRequest -Uri $ChecksumsUrl -OutFile $ChecksumsPath -UseBasicParsing

        # Parse SHA256SUMS.txt strictly for a unique matching entry.
        Write-Host 'Verifying SHA-256 checksum...'
        $ExpectedHashes = @()
        $Lines = Get-Content -LiteralPath $ChecksumsPath -Encoding UTF8
        foreach ($Line in $Lines) {
            $Trimmed = $Line.Trim()
            if ([string]::IsNullOrWhiteSpace($Trimmed)) {
                continue
            }
            if ($Trimmed -match '^([0-9a-fA-F]{64})\s+\*?(.+)$') {
                $EntryHash = $Matches[1].ToLowerInvariant()
                $EntryFile = $Matches[2].Trim()
                if ($EntryFile -ceq $ArchiveName) {
                    $ExpectedHashes += $EntryHash
                }
            }
        }

        if ($ExpectedHashes.Count -ne 1) {
            throw "Could not find a unique SHA-256 entry for $ArchiveName in $ChecksumsName. Aborting without installing."
        }

        $ExpectedHash = $ExpectedHashes[0]
        $ActualHash = (Get-FileHash -LiteralPath $ArchivePath -Algorithm SHA256).Hash.ToLowerInvariant()

        if ($ActualHash -cne $ExpectedHash) {
            throw "SHA-256 checksum mismatch for $ArchiveName. Expected $ExpectedHash, got $ActualHash. Aborting without installing."
        }

        # Extract the verified archive and validate the expected binary path.
        $ExtractDir = Join-Path $TempDir 'extract'
        New-Item -ItemType Directory -Path $ExtractDir -Force | Out-Null
        Expand-Archive -LiteralPath $ArchivePath -DestinationPath $ExtractDir -Force

        $ExtractedBin = Join-Path (Join-Path $ExtractDir "bowfin-$BowfinVersion-$Target") 'bowfin.exe'
        if (-not (Test-Path -LiteralPath $ExtractedBin -PathType Leaf)) {
            throw "Expected binary was not found inside the verified archive: bowfin-$BowfinVersion-$Target\bowfin.exe"
        }

        # Install into $HOME\.bowfin\bin\bowfin.exe without administrator rights.
        New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
        Copy-Item -LiteralPath $ExtractedBin -Destination $InstallPath -Force
        Unblock-File -LiteralPath $InstallPath -ErrorAction SilentlyContinue

        # Idempotently add $InstallDir to the User Path (handling null/empty Path cleanly).
        $NormalizedInstallDir = $InstallDir.TrimEnd('\')
        $CurrentUserPath = [Environment]::GetEnvironmentVariable('Path', 'User')
        $UserPathEntries = @()
        if (-not [string]::IsNullOrWhiteSpace($CurrentUserPath)) {
            $UserPathEntries = @(
                $CurrentUserPath -split ';' | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
            )
        }

        $AlreadyInUserPath = $false
        foreach ($Entry in $UserPathEntries) {
            if ($Entry.Trim().TrimEnd('\') -ieq $NormalizedInstallDir) {
                $AlreadyInUserPath = $true
                break
            }
        }

        if (-not $AlreadyInUserPath) {
            if ($UserPathEntries.Count -eq 0) {
                $NewUserPath = $InstallDir
            } else {
                $NewUserPath = "$InstallDir;$($UserPathEntries -join ';')"
            }
            [Environment]::SetEnvironmentVariable('Path', $NewUserPath, 'User')
        }

        # Idempotently update $env:Path for the current PowerShell session.
        $SessionEntries = @()
        if (-not [string]::IsNullOrWhiteSpace($env:Path)) {
            $SessionEntries = @(
                $env:Path -split ';' | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
            )
        }

        $AlreadyInSessionPath = $false
        foreach ($Entry in $SessionEntries) {
            if ($Entry.Trim().TrimEnd('\') -ieq $NormalizedInstallDir) {
                $AlreadyInSessionPath = $true
                break
            }
        }

        if (-not $AlreadyInSessionPath) {
            if ($SessionEntries.Count -eq 0) {
                $env:Path = $InstallDir
            } else {
                $env:Path = "$InstallDir;$env:Path"
            }
        }

        Write-Host ''
        Write-Host "Bowfin v$BowfinVersion installed to $InstallPath."
        Write-Host 'Run: bowfin --version'
        Write-Host 'New terminals will automatically include Bowfin on your User PATH.'
    } finally {
        if (Test-Path -LiteralPath $TempDir) {
            Remove-Item -LiteralPath $TempDir -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
}

# Execute the installer and remove the helper function from the caller's session afterward.
try {
    Invoke-BowfinInstall -Uninstall:$Uninstall
} finally {
    Remove-Item -Path Function:\Invoke-BowfinInstall -ErrorAction SilentlyContinue
}

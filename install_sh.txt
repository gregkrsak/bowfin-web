#!/bin/sh
# ==============================================================================
# Bowfin v0.0.1 (Goldfish) Installer for macOS and Linux
# ==============================================================================
#
# Usage:
#   curl -fsSL https://bowfin-lang.com/install.sh | sh
#
# Uninstall:
#   curl -fsSL https://bowfin-lang.com/install.sh | BOWFIN_UNINSTALL=1 sh
#   sh install.sh --uninstall
#
# Security & Design Invariants:
#   1. Strict POSIX sh (set -eu, zero bashisms) for dash, bash, and zsh.
#   2. All execution is wrapped inside main() and invoked on the final line so
#      a truncated download never runs half a script.
#   3. Downloads are pinned to Bowfin v0.0.1 over HTTPS (TLS 1.2+) and verified
#      against SHA256SUMS.txt before extraction or installation.
#   4. Zero sudo/root privileges required; installs into $HOME/.bowfin/bin and
#      symlinks into a user-writable directory already on $PATH when available
#      so bowfin works immediately in the current terminal.
#   5. Temporary directories are always removed on EXIT, INT, and TERM.
# ==============================================================================

set -eu

# Pinned release version and official GitHub release base URL.
BOWFIN_VERSION="0.0.1"
BOWFIN_REPO="gregkrsak/bowfin"
BOWFIN_RELEASE_BASE_URL="https://github.com/${BOWFIN_REPO}/releases/download/v${BOWFIN_VERSION}"
BOWFIN_DOCS_URL="https://bowfin-lang.com/#start"

# Global paths tracked for trap cleanup and symlink reporting (empty until set).
BOWFIN_TMP_DIR=""
BOWFIN_STAGING_BIN=""
BOWFIN_LINKED_PATH=""

# Print an informational message to stdout.
say() {
    printf '%s\n' "$1"
}

# Print an error message to stderr and exit non-zero.
die() {
    printf 'Error: %s\n' "$1" >&2
    exit 1
}

# Remove any temporary working directory or incomplete staging binary.
cleanup() {
    if [ -n "$BOWFIN_STAGING_BIN" ] && [ -e "$BOWFIN_STAGING_BIN" ]; then
        rm -f "$BOWFIN_STAGING_BIN" 2>/dev/null || true
    fi
    if [ -n "$BOWFIN_TMP_DIR" ] && [ -d "$BOWFIN_TMP_DIR" ]; then
        rm -rf "$BOWFIN_TMP_DIR" 2>/dev/null || true
    fi
}

# Print plain-text usage instructions (no Markdown backticks).
print_usage() {
    cat <<'EOF'
Bowfin v0.0.1 Installer for macOS and Linux

Usage:
  sh install.sh              Install Bowfin v0.0.1 to $HOME/.bowfin/bin
  sh install.sh --uninstall  Remove the Bowfin binary and any installer symlink
  sh install.sh --help       Show this help message

Piped uninstall:
  BOWFIN_UNINSTALL=1 sh install.sh
EOF
}

# Validate that a string is a 64-character lowercase hexadecimal SHA-256 digest.
is_valid_sha256() {
    sha_candidate="$1"
    if [ "${#sha_candidate}" -ne 64 ]; then
        return 1
    fi
    case "$sha_candidate" in
        *[!0-9a-f]*)
            return 1
            ;;
        *)
            return 0
            ;;
    esac
}

# Download a remote HTTPS file using curl (preferred) or wget as a fallback.
download_file() {
    dl_url="$1"
    dl_dest="$2"

    # Enforce HTTPS strictly regardless of which download client is used.
    case "$dl_url" in
        https://*)
            ;;
        *)
            die "Refusing non-HTTPS download URL: ${dl_url}"
            ;;
    esac

    if command -v curl >/dev/null 2>&1; then
        curl --proto '=https' --tlsv1.2 -fsSL -o "$dl_dest" "$dl_url" \
            || die "Failed to download ${dl_url} using curl."
    elif command -v wget >/dev/null 2>&1; then
        # GNU wget supports --https-only and --secure-protocol=TLSv1_2;
        # BusyBox/Alpine wget does not, so probe before passing GNU-only flags.
        if wget --help 2>&1 | grep -Fq -- '--https-only'; then
            wget --https-only --secure-protocol=TLSv1_2 -qO "$dl_dest" "$dl_url" \
                || die "Failed to download ${dl_url} using wget."
        else
            wget -qO "$dl_dest" "$dl_url" \
                || die "Failed to download ${dl_url} using wget."
        fi
    else
        die "Neither curl nor wget was found. Install curl or wget and re-run."
    fi
}

# Compute the lowercase SHA-256 hex digest of a local file.
compute_sha256() {
    hash_file="$1"

    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$hash_file" | awk '{print $1}' | tr 'A-F' 'a-f'
    elif command -v shasum >/dev/null 2>&1; then
        shasum -a 256 "$hash_file" | awk '{print $1}' | tr 'A-F' 'a-f'
    else
        die "Neither sha256sum nor shasum was found. Cannot verify archive integrity."
    fi
}

# Extract the expected SHA-256 digest for a specific archive from SHA256SUMS.txt.
lookup_expected_sha256() {
    sums_file="$1"
    target_archive="$2"

    # Match the second whitespace-delimited field strictly (stripping any
    # leading binary-mode '*' marker used by some sha256sum implementations).
    matched_lines="$(
        awk -v target="$target_archive" '
            NF >= 2 {
                file = $2
                sub(/^\*/, "", file)
                if (file == target) {
                    print $1
                }
            }
        ' "$sums_file"
    )"

    # Fail closed if the archive is missing or listed more than once.
    match_count="$(printf '%s\n' "$matched_lines" | awk 'NF > 0 { n++ } END { print n + 0 }')"
    if [ "$match_count" -ne 1 ]; then
        die "Could not find a unique SHA-256 entry for ${target_archive} in SHA256SUMS.txt."
    fi

    printf '%s\n' "$matched_lines" | tr 'A-F' 'a-f'
}

# Idempotently append the Bowfin PATH export to a shell profile with a leading newline.
add_path_to_profile() {
    profile_path="$1"

    # Skip if the profile already references .bowfin/bin.
    if [ -f "$profile_path" ] && grep -Fq '.bowfin/bin' "$profile_path"; then
        return 0
    fi

    # Append with a leading newline so we never glue onto an unterminated final line.
    # Literal $HOME and $PATH are intentionally written unexpanded into the profile.
    # shellcheck disable=SC2016
    printf '\nexport PATH="$HOME/.bowfin/bin:$PATH"\n' >> "$profile_path"
}

# Check whether a directory is already listed in the current $PATH.
dir_in_path() {
    case ":${PATH:-}:" in
        *":$1:"*)
            return 0
            ;;
        *)
            return 1
            ;;
    esac
}

# If $HOME/.bowfin/bin is not yet on $PATH, symlink bowfin into a user-writable
# directory already on $PATH (preferring $HOME/.local/bin, then /usr/local/bin)
# without sudo so bowfin works immediately in the current terminal.
try_link_on_writable_path() {
    target_bin="$1"
    BOWFIN_LINKED_PATH=""

    for cand_dir in "${HOME}/.local/bin" "/usr/local/bin"; do
        if ! dir_in_path "$cand_dir"; then
            continue
        fi
        if [ ! -d "$cand_dir" ] || [ ! -w "$cand_dir" ]; then
            continue
        fi

        cand_link="${cand_dir}/bowfin"

        # Never overwrite an unrelated regular file or symlink pointing elsewhere.
        if [ -L "$cand_link" ]; then
            existing_target="$(readlink "$cand_link" 2>/dev/null || true)"
            if [ "$existing_target" != "$target_bin" ]; then
                continue
            fi
        elif [ -e "$cand_link" ]; then
            continue
        fi

        if ln -sf "$target_bin" "$cand_link" 2>/dev/null; then
            BOWFIN_LINKED_PATH="$cand_link"
            return 0
        fi
    done

    return 0
}

# Remove any installer-managed symlink that points to $HOME/.bowfin/bin/bowfin.
remove_managed_symlinks() {
    target_bin="$1"

    for cand_dir in "${HOME}/.local/bin" "/usr/local/bin"; do
        cand_link="${cand_dir}/bowfin"
        if [ -L "$cand_link" ]; then
            existing_target="$(readlink "$cand_link" 2>/dev/null || true)"
            if [ "$existing_target" = "$target_bin" ]; then
                if rm -f "$cand_link" 2>/dev/null; then
                    say "Removed symlink ${cand_link}."
                fi
            fi
        fi
    done
}

# Remove the installed Bowfin binary, managed symlinks, and empty .bowfin directories.
uninstall_bowfin() {
    if [ -z "${HOME:-}" ]; then
        die "HOME environment variable is not set."
    fi

    install_root="${HOME}/.bowfin"
    install_dir="${install_root}/bin"
    install_path="${install_dir}/bowfin"

    # Clean up any writable-PATH symlink pointing to $HOME/.bowfin/bin/bowfin.
    remove_managed_symlinks "$install_path"

    if [ -e "$install_path" ] || [ -L "$install_path" ]; then
        rm -f "$install_path"
        say "Removed ${install_path}."
    else
        say "Bowfin is not installed at ${install_path}."
    fi

    # Remove parent directories only if they are now completely empty.
    if [ -d "$install_dir" ]; then
        rmdir "$install_dir" 2>/dev/null || true
    fi
    if [ -d "$install_root" ]; then
        rmdir "$install_root" 2>/dev/null || true
    fi

    say "Uninstall complete. You may remove the .bowfin/bin PATH line from your shell profile if desired."
}

# Main entrypoint: parse arguments, validate platform, verify checksum, install.
main() {
    uninstall_mode=0

    # Support piped uninstall via BOWFIN_UNINSTALL=1.
    if [ "${BOWFIN_UNINSTALL:-0}" = "1" ]; then
        uninstall_mode=1
    fi

    # Parse CLI arguments strictly; fail closed on unknown flags.
    while [ "$#" -gt 0 ]; do
        case "$1" in
            --uninstall)
                uninstall_mode=1
                ;;
            -h|--help)
                print_usage
                exit 0
                ;;
            *)
                die "Unknown argument: $1 (use --help for usage)."
                ;;
        esac
        shift
    done

    if [ "$uninstall_mode" -eq 1 ]; then
        uninstall_bowfin
        exit 0
    fi

    # Require HOME to be set before touching user directories.
    if [ -z "${HOME:-}" ]; then
        die "HOME environment variable is not set."
    fi

    # Strict OS and CPU architecture detection.
    os_name="$(uname -s)"
    arch_name="$(uname -m)"
    target=""

    case "${os_name}:${arch_name}" in
        Linux:x86_64)
            target="x86_64-unknown-linux-musl"
            ;;
        Darwin:arm64|Darwin:aarch64)
            target="aarch64-apple-darwin"
            ;;
        *)
            die "Prebuilt Bowfin v${BOWFIN_VERSION} binaries are currently available for Linux x86_64 and Apple Silicon macOS (arm64). Detected ${os_name} (${arch_name}). To build from source, see ${BOWFIN_DOCS_URL}"
            ;;
    esac

    # Verify required extraction and verification tools exist before downloading.
    if ! command -v tar >/dev/null 2>&1; then
        die "Required tool tar was not found. Install tar and re-run."
    fi
    if ! command -v sha256sum >/dev/null 2>&1 && ! command -v shasum >/dev/null 2>&1; then
        die "Neither sha256sum nor shasum was found. Cannot verify archive integrity."
    fi

    archive_name="bowfin-${BOWFIN_VERSION}-${target}.tar.gz"
    checksums_name="SHA256SUMS.txt"
    archive_url="${BOWFIN_RELEASE_BASE_URL}/${archive_name}"
    checksums_url="${BOWFIN_RELEASE_BASE_URL}/${checksums_name}"

    # Create an isolated temporary working directory and guarantee cleanup.
    BOWFIN_TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/bowfin-install.XXXXXX")"
    trap 'cleanup' EXIT
    trap 'cleanup; exit 130' INT
    trap 'cleanup; exit 143' TERM

    archive_path="${BOWFIN_TMP_DIR}/${archive_name}"
    checksums_path="${BOWFIN_TMP_DIR}/${checksums_name}"

    say "Downloading Bowfin v${BOWFIN_VERSION} (${target})..."
    download_file "$archive_url" "$archive_path"
    download_file "$checksums_url" "$checksums_path"

    # Mandatory SHA-256 verification before extracting or installing anything.
    say "Verifying SHA-256 checksum..."
    expected_sha="$(lookup_expected_sha256 "$checksums_path" "$archive_name")"
    if ! is_valid_sha256 "$expected_sha"; then
        die "Invalid expected SHA-256 format in SHA256SUMS.txt."
    fi

    actual_sha="$(compute_sha256 "$archive_path")"
    if ! is_valid_sha256 "$actual_sha"; then
        die "Failed to compute a valid SHA-256 digest for ${archive_name}."
    fi

    if [ "$actual_sha" != "$expected_sha" ]; then
        die "SHA-256 checksum mismatch for ${archive_name}. Expected ${expected_sha}, got ${actual_sha}. Aborting without installing."
    fi

    # Extract archive into temp dir and verify the expected binary path.
    extract_dir="${BOWFIN_TMP_DIR}/extract"
    mkdir -p "$extract_dir"
    tar -xzf "$archive_path" -C "$extract_dir"

    extracted_bin="${extract_dir}/bowfin-${BOWFIN_VERSION}-${target}/bowfin"
    if [ ! -f "$extracted_bin" ] || [ -L "$extracted_bin" ]; then
        die "Expected binary was not found inside the verified archive: bowfin-${BOWFIN_VERSION}-${target}/bowfin"
    fi

    # Install atomically into $HOME/.bowfin/bin/bowfin without sudo.
    install_dir="${HOME}/.bowfin/bin"
    install_path="${install_dir}/bowfin"
    mkdir -p "$install_dir"

    BOWFIN_STAGING_BIN="${install_dir}/.bowfin.tmp.$$"
    cp "$extracted_bin" "$BOWFIN_STAGING_BIN"
    chmod 0755 "$BOWFIN_STAGING_BIN"
    mv -f "$BOWFIN_STAGING_BIN" "$install_path"
    BOWFIN_STAGING_BIN=""

    # Idempotently configure shell PATH profiles per platform.
    if [ "$os_name" = "Darwin" ]; then
        add_path_to_profile "${HOME}/.zshrc"
    else
        # Update both .bashrc and .profile on Linux so non-login desktop
        # terminals (Ubuntu/Lubuntu) and login shells both pick up Bowfin.
        add_path_to_profile "${HOME}/.bashrc"
        add_path_to_profile "${HOME}/.profile"
        # Also wire .zshrc on Linux when the user already has one or runs zsh.
        case "${SHELL:-}" in
            zsh|*/zsh)
                add_path_to_profile "${HOME}/.zshrc"
                ;;
            *)
                if [ -f "${HOME}/.zshrc" ]; then
                    add_path_to_profile "${HOME}/.zshrc"
                fi
                ;;
        esac
    fi

    # If $HOME/.bowfin/bin is not yet on the current $PATH, link into a
    # user-writable directory already on $PATH so bowfin works right away.
    if ! dir_in_path "$install_dir"; then
        try_link_on_writable_path "$install_path"
    fi

    say ""
    say "Bowfin v${BOWFIN_VERSION} installed to ${install_path}."
    if [ -n "$BOWFIN_LINKED_PATH" ]; then
        say "Linked ${BOWFIN_LINKED_PATH} -> ${install_path} (already on your PATH)."
    fi

    # Provide a dedicated one-line hint for fish shell users.
    case "${SHELL:-}" in
        fish|*/fish)
            say "Fish shell detected. Run: fish_add_path ~/.bowfin/bin"
            ;;
    esac

    # Print immediate next-step guidance (never tell the user to restart their terminal).
    if dir_in_path "$install_dir" || [ -n "$BOWFIN_LINKED_PATH" ]; then
        say "Bowfin is ready right now. Run: bowfin --version"
    else
        say "Activate Bowfin in this terminal right now by running:"
        # Literal $HOME and $PATH are intended for the user's current shell.
        # shellcheck disable=SC2016
        say '  export PATH="$HOME/.bowfin/bin:$PATH" && bowfin --version'
    fi
}

main "$@"

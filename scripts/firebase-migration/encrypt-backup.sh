#!/bin/sh
# Encrypts a Payload export directory to YOUR public GPG key (AES-256 session cipher).
# No passphrase ever leaves your machine: only you hold the private key that can decrypt it.
# The whole tar stream is encrypted, so filenames are hidden too.
#
# Usage: scripts/firebase-migration/encrypt-backup.sh <backup-dir> <your-public-key.asc> [out-dir]
# Decrypt (on your machine):  gpg --decrypt payload-export.tar.gpg | tar -x
set -eu
BACKUP_DIR="${1:?backup directory required}"
PUBKEY="${2:?public key file (.asc) required}"
OUT_DIR="${3:-.tmp-backup/encrypted}"

[ -d "$BACKUP_DIR" ] || { echo "Backup directory not found" >&2; exit 1; }
grep -q "BEGIN PGP PUBLIC KEY BLOCK" "$PUBKEY" || { echo "That file is not an armored PGP PUBLIC key" >&2; exit 1; }
grep -q "PRIVATE KEY" "$PUBKEY" && { echo "Refusing: this file contains a PRIVATE key. Send only the public key." >&2; exit 1; }

TMPHOME="$(mktemp -d)"; chmod 700 "$TMPHOME"
trap 'rm -rf "$TMPHOME"' EXIT
export GNUPGHOME="$TMPHOME"
gpg --batch --quiet --import "$PUBKEY"
FPR="$(gpg --batch --with-colons --list-keys | awk -F: '/^fpr:/ {print $10; exit}')"
[ -n "$FPR" ] || { echo "Could not read key fingerprint" >&2; exit 1; }

mkdir -p "$OUT_DIR"; chmod 700 "$OUT_DIR"
OUT="$OUT_DIR/payload-export.tar.gpg"
[ -e "$OUT" ] && { echo "Refusing to overwrite $OUT" >&2; exit 1; }
tar -C "$(dirname "$BACKUP_DIR")" -cf - "$(basename "$BACKUP_DIR")" \
  | gpg --batch --quiet --trust-model always --recipient "$FPR" \
        --cipher-algo AES256 --personal-cipher-preferences AES256 \
        --compress-algo none --encrypt --output "$OUT"
chmod 600 "$OUT"
sha256sum "$OUT" | awk '{print $1}' > "$OUT.sha256"
echo "Encrypted archive: $OUT"
echo "Recipient key fingerprint: $FPR"
echo "SHA-256: $(cat "$OUT.sha256")"

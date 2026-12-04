#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# Esportazione Completa per Migrazione su PC Server (Ubuntu)
# Crea un unico archivio .tar.gz con: Database + uploads/ + .env
# ─────────────────────────────────────────────────────────────

set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
cd "$DIR"

mkdir -p backups
TIMESTAMP=$(date +"%Y%m%d_%H%M")
TMP_DIR="backups/tmp_migrazione_${TIMESTAMP}"
OUT_ARCHIVE="backups/migrazione_studio_${TIMESTAMP}.tar.gz"

mkdir -p "$TMP_DIR"

echo "======================================================================="
echo "     ESPORTAZIONE COMPLETA PER MIGRAZIONE SU SERVER - STUDIO TUZIO"
echo "======================================================================="
echo ""

echo "[1/3] Esportazione Database PostgreSQL..."
if docker ps >/dev/null 2>&1; then
    docker exec fattura-studio-db pg_dump -U postgres -d fattura_studio --clean --if-exists > "$TMP_DIR/database.sql"
else
    sudo docker exec fattura-studio-db pg_dump -U postgres -d fattura_studio --clean --if-exists > "$TMP_DIR/database.sql"
fi
echo "[OK] Database esportato ($(du -h "$TMP_DIR/database.sql" | cut -f1))."

echo "[2/3] Copia file caricati (uploads/) e configurazione (.env)..."
if [ -d "uploads" ]; then
    cp -r uploads "$TMP_DIR/uploads"
    echo "[OK] Cartella uploads/ inclusa."
else
    mkdir -p "$TMP_DIR/uploads"
fi

if [ -f ".env" ]; then
    cp .env "$TMP_DIR/.env"
    echo "[OK] File .env incluso."
fi

echo "[3/3] Creazione pacchetto compresso unico..."
tar -czf "$OUT_ARCHIVE" -C "$TMP_DIR" .
rm -rf "$TMP_DIR"

echo ""
echo "======================================================================="
echo "  [SUCCESSO] Pacchetto migrazione creato!"
echo "  File: $DIR/$OUT_ARCHIVE"
echo "  Dimensione: $(du -h "$OUT_ARCHIVE" | cut -f1)"
echo ""
echo "  Copia questo file sul nuovo PC Server (chiavetta USB o scp) ed esegui:"
echo "  ./ripristina-migrazione-server.sh $(basename "$OUT_ARCHIVE")"
echo "======================================================================="

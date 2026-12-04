#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# Ripristino Completo su PC Server (Ubuntu)
# Ripristina Database + uploads/ + .env da un pacchetto .tar.gz
# ─────────────────────────────────────────────────────────────

set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
cd "$DIR"

ARCHIVE="$1"

if [ -z "$ARCHIVE" ] || [ ! -f "$ARCHIVE" ]; then
    echo "Uso: ./ripristina-migrazione-server.sh <percorso-file-migrazione.tar.gz>"
    echo "Esempio: ./ripristina-migrazione-server.sh backups/migrazione_studio_20261204_1930.tar.gz"
    exit 1
fi

TMP_DIR="backups/tmp_restore_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$TMP_DIR"

echo "======================================================================="
echo "        RIPRISTINO COMPLETO SU PC SERVER - STUDIO TUZIO"
echo "======================================================================="
echo ""
echo "[!] ATTENZIONE: Questo comando sostituira' il database attuale con"
echo "    quello contenuto in: $ARCHIVE"
read -p "Vuoi continuare? (digita SI per confermare): " CONFERMA
if [ "$CONFERMA" != "SI" ]; then
    echo "Operazione annullata."
    rm -rf "$TMP_DIR"
    exit 0
fi

echo "[1/4] Estrazione archivio..."
tar -xzf "$ARCHIVE" -C "$TMP_DIR"

echo "[2/4] Ripristino configurazione (.env) e allegati (uploads/)..."
if [ -f "$TMP_DIR/.env" ]; then
    cp "$TMP_DIR/.env" ".env"
    echo "[OK] File .env ripristinato."
fi
if [ -d "$TMP_DIR/uploads" ]; then
    mkdir -p uploads
    cp -rn "$TMP_DIR/uploads/." "uploads/" 2>/dev/null || cp -r "$TMP_DIR/uploads/." "uploads/"
    echo "[OK] Cartella uploads/ ripristinata."
fi

echo "[3/4] Verifica container PostgreSQL..."
if docker compose ps >/dev/null 2>&1; then
    docker compose up -d postgres
else
    sudo docker compose up -d postgres
fi
sleep 3

echo "[4/4] Ripristino Database PostgreSQL..."
if [ -f "$TMP_DIR/database.sql" ]; then
    if docker ps >/dev/null 2>&1; then
        docker exec -i fattura-studio-db psql -U postgres -d fattura_studio < "$TMP_DIR/database.sql"
    else
        sudo docker exec -i fattura-studio-db psql -U postgres -d fattura_studio < "$TMP_DIR/database.sql"
    fi
    echo "[OK] Database ripristinato completamente!"
else
    echo "[ERRORE] database.sql non trovato nell'archivio!"
    rm -rf "$TMP_DIR"
    exit 1
fi

rm -rf "$TMP_DIR"

echo ""
echo "Allineamento schema Prisma..."
npx prisma db push --skip-generate || true

echo ""
echo "======================================================================="
echo "  [SUCCESSO] Migrazione completata sul PC Server!"
echo "  Ora puoi avviare il gestionale con: ./avvia-ubuntu.sh"
echo "======================================================================="

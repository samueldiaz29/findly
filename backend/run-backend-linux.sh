#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env"

if [ -f "$ENV_FILE" ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    # Quita retorno de carro de Windows (\r) y espacios al inicio/final
    line="${line%$'\r'}"
    line="${line#"${line%%[![:space:]]*}"}"
    line="${line%"${line##*[![:space:]]}"}"

    [[ -z "$line" || "$line" == \#* || "$line" != *=* ]] && continue

    key="${line%%=*}"
    val="${line#*=}"

    # Quita comillas envolventes si las hay
    if [[ "$val" == \"*\" && "$val" == *\" ]]; then
      val="${val:1:${#val}-2}"
    elif [[ "$val" == \'*\' && "$val" == *\' ]]; then
      val="${val:1:${#val}-2}"
    fi

    # Expande referencias ${VAR} usando variables ya exportadas
    while [[ "$val" =~ \$\{([A-Za-z_][A-Za-z0-9_]*)\} ]]; do
      ref_name="${BASH_REMATCH[1]}"
      ref_val="${!ref_name:-}"
      val="${val/\$\{$ref_name\}/$ref_val}"
    done

    export "$key=$val"
  done < "$ENV_FILE"
else
  echo "Aviso: no se encontró el archivo .env en $ENV_FILE"
fi

echo "Iniciando backend de findly (.NET)..."
cd "$SCRIPT_DIR"
dotnet run
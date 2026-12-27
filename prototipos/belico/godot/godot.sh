#!/bin/sh
# Atajo: sh godot.sh --fotos | --mide | --prueba (sin nada, abre la escena)
cd "$(dirname "$0")" && "../../../../../Godot_v4.5.1-stable_win64.exe/Godot_v4.5.1-stable_win64_console.exe" --path . -- "$@"

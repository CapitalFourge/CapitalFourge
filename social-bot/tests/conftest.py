import sys
from pathlib import Path

# social-bot/ no es un paquete (lleva guion): se añade al path para importar publicar.py.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

"""Verify that the bundled visual models exactly match AtlasForge catalog hashes."""
import hashlib,json,struct
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'arcade'
for m in [m for name in ('assets.json','scenery.json','base-assets.json','exhibit-assets.json') for m in json.loads((root/name).read_text())]:
 p=root/m['local'];b=p.read_bytes()
 assert hashlib.sha256(b).hexdigest()==m['sha256'],p
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b)),p
 print('OK',m['numericId'],m.get('role',m['name']))

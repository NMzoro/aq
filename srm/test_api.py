import os
os.chdir('backend')

import traceback
try:
    from backend.routers.training_router import train_models
    import asyncio
    print("=== Appel train_models ===")
    result = asyncio.run(train_models())
    print(f"Result: {result}")
except Exception as e:
    print(f"ERREUR: {e}")
    traceback.print_exc()

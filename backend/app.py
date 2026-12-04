"""
Minimal app file for ASGI servers.
This file avoids problematic imports that cause issues with Python 3.9.
"""
import sys
import os
from backend.schemas.metric_model import MetricEventModel  # noqa: F401
# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

try:
    # Try to import create_app directly
    from backend.app_utils import create_app
    app = create_app()
    
    # Add basic routes if needed
    from fastapi import FastAPI, HTTPException
    from fastapi.staticfiles import StaticFiles
    from fastapi.responses import FileResponse
    
    # Ensure app is FastAPI instance
    if not isinstance(app, FastAPI):
        print("Warning: create_app() did not return a FastAPI instance")
        app = FastAPI()
    
    print("✓ App created successfully")
    
    # Serve React frontend build (for HuggingFace deployment)
    frontend_build_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "build")
    
    if os.path.exists(frontend_build_path):
        print(f"✓ Frontend build found at: {frontend_build_path}")
        
        # Serve static files (CSS, JS, images)
        static_path = os.path.join(frontend_build_path, "static")
        if os.path.exists(static_path):
            app.mount("/static", StaticFiles(directory=static_path), name="static")
            print("✓ Static files mounted at /static")
        
        # Serve images and other public assets from build root
        # (logo.png, images/, etc.)
        @app.get("/images/{file_path:path}")
        async def serve_images(file_path: str):
            image_path = os.path.join(frontend_build_path, "images", file_path)
            if os.path.exists(image_path):
                return FileResponse(image_path)
            raise HTTPException(status_code=404, detail="Image not found")
        
        @app.get("/logo.png")
        async def serve_logo():
            logo_path = os.path.join(frontend_build_path, "logo.png")
            if os.path.exists(logo_path):
                return FileResponse(logo_path)
            raise HTTPException(status_code=404, detail="Logo not found")
        
        # Serve React app for all non-API routes
        @app.get("/{full_path:path}")
        async def serve_react_app(full_path: str):
            # API routes - let them pass through
            api_prefixes = (
                "auth/", "session/", "search/", "history/", 
                "add_documents/", "admin/", "health/", "billing/", 
                "system/", "docs", "openapi.json", "redoc"
            )
            
            if full_path.startswith(api_prefixes):
                raise HTTPException(status_code=404, detail="Not found")
            
            # Serve index.html for all other routes (React Router handles routing)
            index_path = os.path.join(frontend_build_path, "index.html")
            if os.path.exists(index_path):
                return FileResponse(index_path)
            else:
                raise HTTPException(status_code=404, detail="Frontend not found")
        
        print("✓ React app routes configured")
    else:
        print(f"⚠ Frontend build not found at: {frontend_build_path}")
        print("⚠ API-only mode (no frontend)")
    
except Exception as e:
    print(f"✗ Error creating app: {e}")
    # Create a minimal app as fallback
    from fastapi import FastAPI
    app = FastAPI()
    
    @app.get("/")
    def root():
        return {"message": "App is running but some imports failed", "error": str(e)}
    
    @app.get("/health")
    def health():
        return {"status": "ok"}

# Export app for ASGI
__all__ = ["app"]
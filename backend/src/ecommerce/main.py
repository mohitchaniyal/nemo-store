from fastapi import FastAPI, status
from fastapi.staticfiles import StaticFiles

from ecommerce.apps.account.routes import account_router
from ecommerce.apps.catalog.routes import catalog_router


app = FastAPI(
    title="Ecommerce API",
    description="Ecommerce API for Everyone",
    version="0.0.1",
)


app.mount(
    "/static",
    StaticFiles(directory="src/ecommerce/static/"),
    name="static",
)

app.include_router(account_router, prefix="/api")
app.include_router(catalog_router, prefix="/api")


@app.get("/health", status_code=status.HTTP_200_OK)
def health():
    return {"status": "Healthy"}

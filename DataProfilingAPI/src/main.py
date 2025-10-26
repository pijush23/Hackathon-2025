import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.api.dataprofiling_api import router as dataprofiling_router


appmain =FastAPI()

appmain.include_router(dataprofiling_router)

# Adding CORS middleware
appmain.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],       # Allow requests from these origins
    allow_credentials=True,      # Allow cookies, authorization headers
    allow_methods=["*"],         # Allow all HTTP methods (GET, POST, etc.)
    allow_headers=["*"],         # Allow all headers
)


# Press the green button in the gutter to run the script.
if __name__ == '__main__':
    uvicorn.run("src.main:appmain",host="127.0.0.1", port=8090)




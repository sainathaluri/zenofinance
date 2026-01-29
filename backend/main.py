from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine
from routers import bank_transactions, modisoft_data, pl_report, pending_transactions

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Finance Dashboard API")

origins = ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(bank_transactions.router)
app.include_router(modisoft_data.router)
app.include_router(pl_report.router)
app.include_router(pending_transactions.router)

@app.get("/")
def root():
    return {"message": "Finance Dashboard API Running 🚀"}

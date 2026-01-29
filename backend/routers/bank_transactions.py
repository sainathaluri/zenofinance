from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from pydantic import BaseModel
import models, schemas

class CategoryUpdate(BaseModel):
    category: str

router = APIRouter(prefix="/api/bank-transactions", tags=["Bank Transactions"])

@router.post("/", response_model=schemas.BankTransactionOut)
def create_transaction(transaction: schemas.BankTransactionCreate, db: Session = Depends(get_db)):
    db_txn = models.BankTransaction(**transaction.dict())
    db.add(db_txn)
    db.commit()
    db.refresh(db_txn)
    return db_txn

@router.get("/", response_model=list[schemas.BankTransactionOut])
def get_transactions(db: Session = Depends(get_db)):
    return db.query(models.BankTransaction).all()

@router.get("/{id}", response_model=schemas.BankTransactionOut)
def get_transaction(id: int, db: Session = Depends(get_db)):
    """Get a specific bank transaction"""
    txn = db.query(models.BankTransaction).filter(models.BankTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return txn

@router.put("/{id}", response_model=schemas.BankTransactionOut)
def update_transaction(id: int, update: schemas.BankTransactionUpdate, db: Session = Depends(get_db)):
    """Update a bank transaction"""
    txn = db.query(models.BankTransaction).filter(models.BankTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(txn, key, value)
    
    db.commit()
    db.refresh(txn)
    return txn

@router.delete("/{id}")
def delete_transaction(id: int, db: Session = Depends(get_db)):
    """Delete a bank transaction"""
    txn = db.query(models.BankTransaction).filter(models.BankTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    db.delete(txn)
    db.commit()
    return {"message": "Transaction deleted successfully"}

@router.patch("/{id}/category", response_model=schemas.BankTransactionOut)
def change_category(id: int, category_update: CategoryUpdate, db: Session = Depends(get_db)):
    """Change the category of a bank transaction"""
    txn = db.query(models.BankTransaction).filter(models.BankTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    txn.category = category_update.category
    db.commit()
    db.refresh(txn)
    return txn

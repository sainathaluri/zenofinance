from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from typing import Optional
import models, schemas

router = APIRouter(prefix="/api/transaction-categories", tags=["Transaction Categories"])

@router.post("/", response_model=schemas.TransactionCategoryOut)
def create_transaction_category(category: schemas.TransactionCategoryCreate, db: Session = Depends(get_db)):
    """Create a new transaction category - global (available to all companies)"""
    # Check if category name already exists globally (company_id is null)
    existing = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.name == category.name,
        models.TransactionCategoryModel.company_id.is_(None)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category name already exists")
    
    # Validate transaction type
    if category.transaction_type not in ["Expense", "Income"]:
        raise HTTPException(status_code=400, detail="Transaction type must be 'Expense' or 'Income'")
    
    # Create category as global (company_id = null) so it's available to all companies
    db_category = models.TransactionCategoryModel(
        name=category.name,
        transaction_type=category.transaction_type,
        budget=category.budget or 0.0,
        company_id=None  # Global category - available to all companies
    )
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category

@router.get("/", response_model=list[schemas.TransactionCategoryOut])
def get_transaction_categories(
    company_id: Optional[int] = Query(None, description="Filter by company ID"),
    db: Session = Depends(get_db)
):
    """Get all transaction categories - global categories (available to all companies)"""
    # Return all global categories (company_id is null) - available to all companies
    query = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.company_id.is_(None)
    )
    return query.all()

@router.get("/{id}", response_model=schemas.TransactionCategoryOut)
def get_transaction_category(id: int, db: Session = Depends(get_db)):
    """Get a specific transaction category"""
    category = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.id == id
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Transaction category not found")
    return category

@router.put("/{id}", response_model=schemas.TransactionCategoryOut)
def update_transaction_category(id: int, update: schemas.TransactionCategoryUpdate, db: Session = Depends(get_db)):
    """Update a transaction category"""
    category = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.id == id
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Transaction category not found")
    
    # Check if name is being changed and if it conflicts with existing global category
    if update.name and update.name != category.name:
        existing = db.query(models.TransactionCategoryModel).filter(
            models.TransactionCategoryModel.name == update.name,
            models.TransactionCategoryModel.company_id.is_(None)
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Category name already exists")
    
    # Validate transaction type if provided
    if update.transaction_type and update.transaction_type not in ["Expense", "Income"]:
        raise HTTPException(status_code=400, detail="Transaction type must be 'Expense' or 'Income'")
    
    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(category, key, value)
    
    db.commit()
    db.refresh(category)
    return category

@router.delete("/{id}")
def delete_transaction_category(id: int, db: Session = Depends(get_db)):
    """Delete a transaction category"""
    category = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.id == id
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Transaction category not found")
    
    db.delete(category)
    db.commit()
    return {"message": "Transaction category deleted successfully"}

@router.get("/type/{transaction_type}", response_model=list[schemas.TransactionCategoryOut])
def get_categories_by_type(transaction_type: str, db: Session = Depends(get_db)):
    """Get all categories by transaction type (Expense or Income)"""
    if transaction_type not in ["Expense", "Income"]:
        raise HTTPException(status_code=400, detail="Transaction type must be 'Expense' or 'Income'")
    
    return db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.transaction_type == transaction_type
    ).all()

@router.post("/initialize-defaults")
def initialize_default_categories(db: Session = Depends(get_db)):
    """
    Initialize default categories - global (available to all companies):
    - Deposits (Income)
    - Purchases (Expense)
    - Expenses (Expense)
    - Other Expenses (Expense)
    - Revenue Category (Income) - for deposits
    """
    default_categories = [
        {"name": "Deposits", "transaction_type": "Income", "budget": 0.0},
        {"name": "Purchases", "transaction_type": "Expense", "budget": 0.0},
        {"name": "Expenses", "transaction_type": "Expense", "budget": 0.0},
        {"name": "Other Expenses", "transaction_type": "Expense", "budget": 0.0},
        {"name": "Revenue Category", "transaction_type": "Income", "budget": 0.0},
    ]
    
    created = []
    skipped = []
    
    for cat_data in default_categories:
        # Check if global category exists (company_id is null)
        existing = db.query(models.TransactionCategoryModel).filter(
            models.TransactionCategoryModel.name == cat_data["name"],
            models.TransactionCategoryModel.company_id.is_(None)
        ).first()
        if not existing:
            category = models.TransactionCategoryModel(
                name=cat_data["name"],
                transaction_type=cat_data["transaction_type"],
                budget=cat_data["budget"],
                company_id=None  # Global category
            )
            db.add(category)
            created.append(cat_data["name"])
        else:
            skipped.append(cat_data["name"])
    
    db.commit()
    
    return {
        "message": "Default categories initialized",
        "created": created,
        "skipped": skipped,
        "total_created": len(created)
    }


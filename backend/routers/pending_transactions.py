from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
from typing import Optional
import models, schemas
import pandas as pd
from datetime import datetime
from io import BytesIO

router = APIRouter(prefix="/api/pending-transactions", tags=["Pending Transactions"])

@router.post("/upload-excel")
def upload_excel(
    file: UploadFile = File(...),
    company_id: Optional[int] = Query(None, description="Company ID for the transactions"),
    db: Session = Depends(get_db)
):
    """
    Upload Excel file and create pending transactions.
    Expected columns: Date, Vendor/Description, Amount (or similar)
    """
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="File must be an Excel file (.xlsx or .xls)")
    
    try:
        # Read Excel file
        contents = file.file.read()
        df = pd.read_excel(BytesIO(contents))
        
        # Remove any completely empty rows/columns
        df = df.dropna(how='all')
        
        # Normalize column names (case-insensitive, handle common variations)
        # Convert to string first to handle any numeric column names
        df.columns = [str(col).strip().lower() if pd.notna(col) else f'col_{i}' for i, col in enumerate(df.columns)]
        
        # Remove unnamed columns after normalization
        df = df.loc[:, ~df.columns.str.contains('^unnamed', na=False)]
        
        # Map common column names
        date_col = None
        vendor_col = None
        amount_col = None
        description_col = None
        check_ref_col = None
        category_col = None
        
        for col in df.columns:
            if not isinstance(col, str):
                continue
            col_lower = str(col).lower()
            if 'date' in col_lower and date_col is None:
                date_col = col
            elif ('vendor' in col_lower or 'payee' in col_lower) and vendor_col is None:
                vendor_col = col
            elif 'description' in col_lower and description_col is None:
                description_col = col
            elif ('amount' in col_lower or 'value' in col_lower or 'total' in col_lower) and amount_col is None:
                amount_col = col
            elif ('ref' in col_lower or 'check' in col_lower) and check_ref_col is None:
                check_ref_col = col
            elif 'category' in col_lower and category_col is None:
                category_col = col
        
        # Use description as vendor if vendor not found
        if not vendor_col and description_col:
            vendor_col = description_col
        
        if not date_col or not vendor_col or not amount_col:
            raise HTTPException(
                status_code=400, 
                detail=f"Excel file must contain Date, Vendor/Description, and Amount columns. Found: {list(df.columns)}"
            )
        
        created_count = 0
        errors = []
        
        for index, row in df.iterrows():
            try:
                # Skip rows where all key columns are empty
                if pd.isna(row[date_col]) and pd.isna(row[vendor_col]) and pd.isna(row[amount_col]):
                    continue
                
                # Parse date (handle MM/DD/YY format) - fix timezone issue
                date_val = None
                if date_col in row.index and pd.notna(row[date_col]):
                    try:
                        if isinstance(row[date_col], pd.Timestamp):
                            # Convert to date without timezone conversion
                            date_val = row[date_col].normalize().date()
                        else:
                            # Try parsing common date formats
                            date_str = str(row[date_col])
                            # Try MM/DD/YY format first
                            if "/" in date_str:
                                date_val = pd.to_datetime(date_str, format='%m/%d/%y', errors='coerce')
                                if pd.isna(date_val):
                                    date_val = pd.to_datetime(date_str, format='%m/%d/%Y', errors='coerce')
                            else:
                                date_val = pd.to_datetime(row[date_col], errors='coerce')
                            
                            if pd.notna(date_val):
                                # Normalize to avoid timezone issues - use date() directly
                                if isinstance(date_val, pd.Timestamp):
                                    date_val = date_val.normalize().date()
                                else:
                                    date_val = date_val.date()
                    except:
                        pass
                
                # Get vendor and description
                vendor_val = ""
                description_val = ""
                
                if vendor_col in row.index and pd.notna(row[vendor_col]):
                    vendor_val = str(row[vendor_col]).strip()
                    description_val = vendor_val
                
                # If description column exists separately, use it
                if description_col and description_col in row.index and pd.notna(row[description_col]):
                    description_val = str(row[description_col]).strip()
                    # If vendor is empty but description has vendor/description format, extract vendor
                    if not vendor_val and "/" in description_val:
                        vendor_val = description_val.split("/")[0].strip()
                
                # Parse vendor/description format (e.g., "TITAN PEST SOLUT/TITAN PEST")
                # Extract vendor name (usually the part after the last "/" or before the first "/")
                if vendor_val and "/" in vendor_val:
                    parts = vendor_val.split("/")
                    # If there are multiple parts, use the last one as vendor (cleaner name)
                    if len(parts) > 1:
                        vendor_val = parts[-1].strip()
                        description_val = vendor_val  # Use the clean vendor name as description
                
                # Handle transaction IDs (numeric prefixes like "9373987 INVOICE CLOUD/WEBPAYMENT")
                # Extract the vendor name part after the numeric ID
                if vendor_val and not vendor_val.startswith("****"):
                    # Remove numeric prefixes if they exist
                    parts = vendor_val.split()
                    if parts and parts[0].isdigit():
                        vendor_val = " ".join(parts[1:]) if len(parts) > 1 else vendor_val
                
                # Clean up vendor name (remove asterisks, extra spaces)
                vendor_val = vendor_val.replace("*", "").strip()
                description_val = description_val.replace("*", "").strip()
                
                # Get Check/Ref number
                check_ref_val = ""
                if check_ref_col and check_ref_col in row.index and pd.notna(row[check_ref_col]):
                    check_ref_val = str(row[check_ref_col]).strip()
                
                # Get Bank Category from Excel
                bank_category_val = ""
                if category_col and category_col in row.index and pd.notna(row[category_col]):
                    bank_category_val = str(row[category_col]).strip()
                
                # Parse amount (handle negative for expenses)
                amount_val = 0.0
                if amount_col in row.index and pd.notna(row[amount_col]):
                    try:
                        amount_val = float(row[amount_col])
                    except (ValueError, TypeError):
                        amount_val = 0.0
                
                # Skip if amount is 0 and vendor is empty
                if amount_val == 0.0 and not vendor_val:
                    continue
                
                # Create pending transaction with no category (user will select manually)
                # Store raw data from Excel - no automatic categorization
                pending_txn = models.BankPending(
                    date=date_val,
                    vendor=vendor_val,
                    description=description_val,
                    amount=abs(amount_val),  # Store absolute value
                    category="Uncategorized",  # Default - user will select category
                    check_ref=check_ref_val if check_ref_val else None,
                    bank_category=bank_category_val if bank_category_val else None,
                    transaction_category_id=None,  # No category assigned yet
                    company_id=company_id,  # Assign to selected company
                    status="in_review"
                )
                db.add(pending_txn)
                created_count += 1
                
            except Exception as e:
                errors.append(f"Row {index + 2}: {str(e)}")  # +2 because Excel is 1-indexed and has header
        
        db.commit()
        
        return {
            "message": f"Successfully created {created_count} pending transactions",
            "created": created_count,
            "errors": errors if errors else None
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error processing Excel file: {str(e)}")

@router.get("/", response_model=list[schemas.BankPendingOut])
def get_pending_transactions(
    company_id: Optional[int] = Query(None, description="Filter by company ID"),
    db: Session = Depends(get_db)
):
    """Get all pending transactions, optionally filtered by company"""
    query = db.query(models.BankPending).filter(models.BankPending.status == "in_review")
    if company_id:
        query = query.filter(models.BankPending.company_id == company_id)
    return query.all()

@router.get("/{id}", response_model=schemas.BankPendingOut)
def get_pending_transaction(id: int, db: Session = Depends(get_db)):
    """Get a specific pending transaction"""
    txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    return txn

@router.put("/{id}", response_model=schemas.BankPendingOut)
def update_pending_transaction(
    id: int,
    update: schemas.BankPendingUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a pending transaction"""
    txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    
    # Verify user has access to this transaction's company
    if current_user.role != "Owner":
        if not txn.company_id or txn.company_id not in [c.id for c in current_user.assigned_companies]:
            raise HTTPException(status_code=403, detail="Not authorized to update this transaction")
    
    # Prevent changing company_id if user doesn't have access to new company
    if update.company_id and update.company_id != txn.company_id:
        if current_user.role != "Owner":
            if update.company_id not in [c.id for c in current_user.assigned_companies]:
                raise HTTPException(status_code=403, detail="Not authorized to assign transaction to this company")
    
    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(txn, key, value)
    
    db.commit()
    db.refresh(txn)
    return txn

@router.delete("/{id}")
def delete_pending_transaction(id: int, db: Session = Depends(get_db)):
    """Delete a pending transaction"""
    txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    
    db.delete(txn)
    db.commit()
    return {"message": "Pending transaction deleted successfully"}

@router.patch("/{id}/review", response_model=schemas.BankTransactionOut)
def review_pending_transaction(id: int, db: Session = Depends(get_db)):
    """
    Review a pending transaction - moves it to BankTransaction table with status "reviewed"
    This is called automatically when user selects a category
    """
    pending_txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not pending_txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    
    if pending_txn.status == "reviewed":
        raise HTTPException(status_code=400, detail="Transaction already reviewed")
    
    # Create bank transaction with reviewed status
    bank_txn = models.BankTransaction(
        date=pending_txn.date,
        vendor=pending_txn.vendor,
        description=pending_txn.description,
        amount=pending_txn.amount,
        category=pending_txn.category or "Uncategorized",
        company_name=pending_txn.company_name,
        company_id=pending_txn.company_id,  # Preserve company_id from pending transaction
        transaction_category_id=pending_txn.transaction_category_id,
        status="reviewed"  # Status is "reviewed" not "posted"
    )
    # Note: BankTransaction doesn't have check_ref and bank_category fields, 
    # but we preserve them in pending_txn for reference
    db.add(bank_txn)
    
    # Update pending transaction status
    pending_txn.status = "reviewed"
    
    db.commit()
    db.refresh(bank_txn)
    return bank_txn


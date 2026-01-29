from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models, schemas
import pandas as pd
from datetime import datetime
from io import BytesIO

router = APIRouter(prefix="/api/pending-transactions", tags=["Pending Transactions"])

@router.post("/upload-excel")
def upload_excel(file: UploadFile = File(...), db: Session = Depends(get_db)):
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
                
                # Parse date (handle MM/DD/YY format)
                date_val = None
                if date_col in row.index and pd.notna(row[date_col]):
                    try:
                        if isinstance(row[date_col], pd.Timestamp):
                            date_val = row[date_col].date()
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
                
                # Auto-categorize based on vendor name matching (exact vendor lists from BankTransactions)
                category = "Other Expenses"  # Default for unknown vendors
                vendor_upper = vendor_val.upper().strip()
                
                # Deposit categories (exact matches from BankTransactions)
                deposit_vendors = [
                    "CASH", "CREDIT CARD INTERNAL", "GAS DEPOSITS", "REWARDS"
                ]
                
                # Purchase vendors (exact matches from BankTransactions)
                purchase_vendors = [
                    "FISHER59", "ANHEUSER-BUSCH", "A & B BEVERAGE", "STEPHENSON WHOLE",
                    "ROLLING FRITO-LA/", "DR PEPPER", "PEPSI", "COCACOLA"
                ]
                
                # Expense vendors (exact matches from BankTransactions + common variations)
                expense_vendors = [
                    "TITAN PEST", "sparklightbillpa", "OK NATURAL GAS - 1", "OK NATURAL GAS - 2",
                    "OK NATURAL GAS", "OG&E - 1", "OG&E - 2", "OG&E", "OGE",
                    "ACTIVE MODISOFT INC/MODISOFT", "MODISOFT", "CITY OF ARDMORE/UTILITY/water",
                    "CITY OF ARDMORE", "AFCO/AFCO - INSURANCE", "AFCO", "OKLAHOMATAXPMTS/SALES TAX",
                    "OKLAHOMATAXPMTS", "OK TAX", "CINTAS CORPORATIO", "CINTAS",
                    "PAYROLL", "PAYROLL TAX", "BANK CHARGES", "RENT",
                    "prakash Naidu teller check", "ALERT 360/ACH", "ALERT 360",
                    "JR'S CORNER PAYCOMPASS", "IRS", "USATAXPYMT", "TAX", "TAX PMT", "TAX PM"
                ]
                
                # Helper function to check if vendor matches (case-insensitive, handles partial matches)
                def vendor_matches(vendor_name, vendor_list):
                    if not vendor_name:
                        return False
                    vendor_clean = vendor_name.upper().strip()
                    for vendor in vendor_list:
                        vendor_clean_list = vendor.upper().strip()
                        # Check exact match
                        if vendor_clean == vendor_clean_list:
                            return True
                        # Check if vendor name contains the list item (handles "TITAN PEST SOLUT/TITAN PEST")
                        if vendor_clean_list in vendor_clean:
                            return True
                        # Check if list item contains vendor name (handles abbreviations)
                        if vendor_clean in vendor_clean_list:
                            return True
                        # Handle partial matches (e.g., "OG&E" matches "OG&E - 1")
                        # Split by common separators and check
                        vendor_parts = vendor_clean.split()
                        list_parts = vendor_clean_list.split()
                        # Check if significant parts match (ignore numbers, dashes, etc.)
                        significant_vendor = " ".join([p for p in vendor_parts if p not in ["-", "1", "2", "/"]])
                        significant_list = " ".join([p for p in list_parts if p not in ["-", "1", "2", "/"]])
                        if significant_vendor and significant_list:
                            if significant_vendor in significant_list or significant_list in significant_vendor:
                                return True
                    return False
                
                # Check for deposits first (positive amounts are typically deposits)
                if amount_val > 0:
                    if vendor_matches(vendor_val, deposit_vendors):
                        category = "Deposits"
                    else:
                        # If positive but not in deposit list, might still be a deposit
                        if "DEPOSIT" in vendor_upper or "CASH" in vendor_upper or "CREDIT CARD" in vendor_upper:
                            category = "Deposits"
                        else:
                            category = "Other Expenses"
                # Check for purchase vendors
                elif vendor_matches(vendor_val, purchase_vendors):
                    category = "Purchases"
                # Check for expense vendors
                elif vendor_matches(vendor_val, expense_vendors):
                    category = "Expenses"
                # If negative amount and not matched, it's likely an expense
                elif amount_val < 0:
                    category = "Other Expenses"
                # Default to Other Expenses for unknown vendors
                
                # Create pending transaction
                pending_txn = models.BankPending(
                    date=date_val,
                    vendor=vendor_val,
                    description=description_val,
                    amount=abs(amount_val),  # Store absolute value
                    category=category,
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
def get_pending_transactions(db: Session = Depends(get_db)):
    """Get all pending transactions"""
    return db.query(models.BankPending).filter(models.BankPending.status == "in_review").all()

@router.get("/{id}", response_model=schemas.BankPendingOut)
def get_pending_transaction(id: int, db: Session = Depends(get_db)):
    """Get a specific pending transaction"""
    txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    return txn

@router.put("/{id}", response_model=schemas.BankPendingOut)
def update_pending_transaction(id: int, update: schemas.BankPendingUpdate, db: Session = Depends(get_db)):
    """Update a pending transaction"""
    txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    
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

@router.post("/{id}/post", response_model=schemas.BankTransactionOut)
def post_pending_transaction(id: int, db: Session = Depends(get_db)):
    """
    Post a pending transaction - moves it to BankTransaction table
    """
    pending_txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not pending_txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    
    if pending_txn.status == "posted":
        raise HTTPException(status_code=400, detail="Transaction already posted")
    
    # Create bank transaction
    bank_txn = models.BankTransaction(
        date=pending_txn.date,
        vendor=pending_txn.vendor,
        description=pending_txn.description,
        amount=pending_txn.amount,
        category=pending_txn.category or "Uncategorized",
        status="posted"
    )
    db.add(bank_txn)
    
    # Update pending transaction status
    pending_txn.status = "posted"
    
    db.commit()
    db.refresh(bank_txn)
    return bank_txn


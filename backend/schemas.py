from pydantic import BaseModel, ConfigDict
from datetime import date as DateType
from typing import Optional

class BankTransactionBase(BaseModel):
    vendor: str
    category: str
    amount: float
    status: Optional[str] = "Pending"
    date: Optional[DateType] = None

class BankTransactionCreate(BankTransactionBase):
    pass

class BankTransactionUpdate(BaseModel):
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    status: Optional[str] = None

class BankTransactionOut(BankTransactionBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

class ModisoftDataBase(BaseModel):
    type: str
    cash: float
    credit: float
    total: float
    date: Optional[DateType] = None

class ModisoftDataCreate(ModisoftDataBase):
    pass

class ModisoftDataOut(ModisoftDataBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

class BankPendingBase(BaseModel):
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = "Other Expenses"
    status: Optional[str] = "in_review"

class BankPendingCreate(BankPendingBase):
    pass

class BankPendingUpdate(BaseModel):
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    status: Optional[str] = None

class BankPendingOut(BankPendingBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

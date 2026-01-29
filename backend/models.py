from sqlalchemy import Column, Integer, String, Float, Date, Enum
from database import Base
import enum

class TransactionCategory(str, enum.Enum):
    deposits = "Deposits"
    purchases = "Purchases"
    expenses = "Expenses"

class BankPending(Base):
    __tablename__ = "bank_pending"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date)
    vendor = Column(String)                     # vendor name from Excel
    description = Column(String)
    amount = Column(Float)
    category = Column(String, default="Other Expenses")
    status = Column(String, default="in_review")  # in_review / posted

class BankTransaction(Base):
    __tablename__ = "bank_transactions"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date)
    vendor = Column(String)                     # keep for reference
    description = Column(String)
    amount = Column(Float)
    category = Column(String)
    status = Column(String, default="posted")

class ModisoftData(Base):
    __tablename__ = "modisoft_data"

    id = Column(Integer, primary_key=True, index=True)
    type = Column(String)  # inside_sales, gas_sales etc.
    cash = Column(Float, default=0)
    credit = Column(Float, default=0)
    total = Column(Float, default=0)
    date = Column(Date)



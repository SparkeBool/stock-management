import mongoose from 'mongoose';

const administratorSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, lowercase: true },
  email: { type: String, trim: true, lowercase: true },
  passwordHash: { type: String, required: true }
}, { timestamps: true });

const sessionSchema = new mongoose.Schema({
  administratorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Administrator', required: true },
  tokenHash: { type: String, required: true, unique: true, index: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, index: true },
  openingStock: { type: Number, required: true, min: 0, default: 0 },
  totalNewStock: { type: Number, required: true, min: 0, default: 0 },
  totalSales: { type: Number, required: true, min: 0, default: 0 },
  currentStock: { type: Number, required: true, min: 0, default: 0 },
  sellingPrice: { type: Number, min: 0, default: null },
  receiptNumber: { type: String, trim: true, default: '' },
  isArchived: { type: Boolean, default: false, index: true }
}, { timestamps: true });

const transactionSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  productNameSnapshot: { type: String, required: true },
  type: { type: String, enum: ['opening', 'stock-in', 'sale', 'adjustment'], required: true, index: true },
  quantity: { type: Number, required: true },
  unitPrice: { type: Number, min: 0, default: null },
  receiptNumber: { type: String, trim: true, default: '' },
  transactionDate: { type: Date, required: true, default: Date.now },
  notes: { type: String, trim: true, default: '' }
}, { timestamps: true });

const auditLogSchema = new mongoose.Schema({
  action: { type: String, enum: ['item-created', 'item-edited', 'item-archived', 'item-restored', 'password-changed'], required: true, index: true },
  subject: { type: String, required: true },
  details: { type: String, required: true },
  actor: { type: String, required: true },
  eventDate: { type: Date, required: true, default: Date.now, index: true }
}, { timestamps: true });

export const Administrator = mongoose.model('Administrator', administratorSchema);
export const Session = mongoose.model('Session', sessionSchema);
export const Product = mongoose.model('Product', productSchema);
export const StockTransaction = mongoose.model('StockTransaction', transactionSchema);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

// --- DATABASE CONNECTION CONFIG ---
export const connectDB = async () => {
  if (process.env.USE_MOCK_DB === 'true') {
    console.log(`[DB] USE_MOCK_DB is set to true. Bypassing MongoDB.`);
    console.log(`[DB] Running in Local JSON File Database Mock Mode (writing files inside ./uploads/db_local).`);
    global.useMockDB = true;
    return;
  }

  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/docusign';
    console.log(`[DB] Attempting to connect to MongoDB...`);
    
    // Connect with a 2.5 second fail-fast timeout
    const conn = await mongoose.connect(connStr, {
      serverSelectionTimeoutMS: 2500,
    });
    console.log(`[DB] MongoDB Connected: ${conn.connection.host}`);
    global.useMockDB = false;
  } catch (error) {
    console.error(`[DB] MongoDB Connection failed: ${error.message}`);
    console.log(`[DB] ----------------------------------------------------`);
    console.log(`[DB] Swapping database engine to Local JSON File Mode.`);
    console.log(`[DB] All records will write to local JSON files inside ./uploads/db_local.`);
    console.log(`[DB] You can run and record the application without running MongoDB.`);
    console.log(`[DB] ----------------------------------------------------`);
    global.useMockDB = true;
  }
};

// --- MOCK DATABASE ENGINE ---
const dbDir = './uploads/db_local';
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

class MockModel {
  constructor(name) {
    this.name = name;
    this.filePath = path.join(dbDir, `${name.toLowerCase()}s.json`);
    this.data = [];
    this.load();
  }

  load() {
    if (fs.existsSync(this.filePath)) {
      try {
        this.data = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      } catch (e) {
        console.error(`[MockDB] Error parsing database file ${this.filePath}:`, e.message);
        this.data = [];
      }
    } else {
      this.data = [];
      this.saveData();
    }
  }

  saveData() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
    } catch (e) {
      console.error(`[MockDB] Error writing database file ${this.filePath}:`, e.message);
    }
  }

  wrapItem(item) {
    if (!item) return null;
    
    if (this.name === 'User') {
      item.matchPassword = async function (enteredPassword) {
        return bcrypt.compareSync(enteredPassword, this.password);
      };
    }

    const self = this;
    item.save = async function () {
      const idx = self.data.findIndex((x) => x._id === this._id);
      const plainObj = { ...this };
      delete plainObj.save;
      delete plainObj.matchPassword;
      plainObj.updatedAt = new Date().toISOString();

      if (idx !== -1) {
        self.data[idx] = plainObj;
      } else {
        self.data.push(plainObj);
      }
      self.saveData();
      return self.wrapItem(plainObj);
    };

    return item;
  }

  find(query = {}) {
    this.load();
    let results = this.data.filter((item) => {
      for (let key in query) {
        if (key === 'ownerId' || key === 'documentId' || key === 'userId') {
          if (item[key] && item[key].toString() !== query[key].toString()) return false;
        } else if (item[key] !== query[key]) {
          return false;
        }
      }
      return true;
    });

    let finalResults = results.map((x) => this.wrapItem({ ...x }));

    const queryBuilder = {
      sort: (sortQuery) => {
        const key = Object.keys(sortQuery)[0];
        const order = sortQuery[key];
        finalResults.sort((a, b) => {
          if (a[key] < b[key]) return order === -1 ? 1 : -1;
          if (a[key] > b[key]) return order === -1 ? -1 : 1;
          return 0;
        });
        return queryBuilder;
      },
      select: () => queryBuilder,
      then: (resolve) => resolve(finalResults),
      catch: (reject) => {}
    };

    return queryBuilder;
  }

  findOne(query = {}) {
    this.load();
    const item = this.data.find((item) => {
      for (let key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
    const result = this.wrapItem(item ? { ...item } : null);

    const queryBuilder = {
      select: () => queryBuilder,
      then: (resolve) => resolve(result),
      catch: (reject) => {}
    };

    return queryBuilder;
  }

  findById(id) {
    this.load();
    if (!id) {
      return {
        select: () => this,
        then: (resolve) => resolve(null)
      };
    }
    const item = this.data.find((item) => item._id === id.toString());
    const result = this.wrapItem(item ? { ...item } : null);

    const queryBuilder = {
      select: () => queryBuilder,
      then: (resolve) => resolve(result),
      catch: (reject) => {}
    };

    return queryBuilder;
  }

  async create(objData) {
    this.load();
    const newDoc = {
      ...objData,
      _id: Math.random().toString(36).substring(2, 11) + Date.now().toString().substring(8),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (this.name === 'User' && newDoc.password) {
      const salt = bcrypt.genSaltSync(10);
      newDoc.password = bcrypt.hashSync(newDoc.password, salt);
    }

    this.data.push(newDoc);
    this.saveData();
    return this.wrapItem(newDoc);
  }

  async findByIdAndDelete(id) {
    this.load();
    if (!id) return null;
    const idx = this.data.findIndex((item) => item._id === id.toString());
    if (idx !== -1) {
      const deleted = this.data.splice(idx, 1)[0];
      this.saveData();
      return this.wrapItem(deleted);
    }
    return null;
  }

  async deleteMany(query = {}) {
    this.load();
    const beforeCount = this.data.length;
    this.data = this.data.filter((item) => {
      for (let key in query) {
        if (item[key] && item[key].toString() === query[key].toString()) return false;
      }
      return true;
    });
    this.saveData();
    return { deletedCount: beforeCount - this.data.length };
  }
}

// --- MONGOOSE SCHEMAS & MODELS ---

// 1. User
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Please add a name'] },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please add a valid email']
    },
    password: { type: String, required: [true, 'Please add a password'], minlength: 6, select: false },
    role: { type: String, enum: ['owner', 'signer'], default: 'owner' }
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const MongooseUser = mongoose.model('User', userSchema);
const mockUser = new MockModel('User');

export const User = {
  findOne: (query) => (global.useMockDB ? mockUser.findOne(query) : MongooseUser.findOne(query)),
  create: (data) => (global.useMockDB ? mockUser.create(data) : MongooseUser.create(data)),
  findById: (id) => (global.useMockDB ? mockUser.findById(id) : MongooseUser.findById(id)),
  find: (query) => (global.useMockDB ? mockUser.find(query) : MongooseUser.find(query))
};

// 2. Document
const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Please add a document title'], trim: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['draft', 'pending', 'signed', 'completed'], default: 'draft' },
    signingToken: { type: String, unique: true, sparse: true },
    expiresAt: { type: Date },
    signer: {
      email: { type: String, match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please add a valid signer email'] },
      name: { type: String },
      status: { type: String, enum: ['pending', 'signed'], default: 'pending' },
      signedAt: { type: Date },
      signaturePlacement: {
        page: { type: Number, default: 1 },
        x: { type: Number, default: 10 },
        y: { type: Number, default: 10 },
        width: { type: Number, default: 150 },
        height: { type: Number, default: 60 }
      }
    }
  },
  { timestamps: true }
);

const MongooseDocument = mongoose.model('Document', documentSchema);
const mockDocument = new MockModel('Document');

export const Document = {
  findOne: (query) => (global.useMockDB ? mockDocument.findOne(query) : MongooseDocument.findOne(query)),
  create: (data) => (global.useMockDB ? mockDocument.create(data) : MongooseDocument.create(data)),
  findById: (id) => (global.useMockDB ? mockDocument.findById(id) : MongooseDocument.findById(id)),
  find: (query) => (global.useMockDB ? mockDocument.find(query) : MongooseDocument.find(query)),
  findByIdAndDelete: (id) => (global.useMockDB ? mockDocument.findByIdAndDelete(id) : MongooseDocument.findByIdAndDelete(id))
};

// 3. Signature
const signatureSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    type: { type: String, enum: ['draw', 'upload', 'text'], required: true },
    signatureData: { type: String, required: true }
  },
  { timestamps: true }
);

const MongooseSignature = mongoose.model('Signature', signatureSchema);
const mockSignature = new MockModel('Signature');

export const Signature = {
  findOne: (query) => (global.useMockDB ? mockSignature.findOne(query) : MongooseSignature.findOne(query)),
  create: (data) => (global.useMockDB ? mockSignature.create(data) : MongooseSignature.create(data)),
  findById: (id) => (global.useMockDB ? mockSignature.findById(id) : MongooseSignature.findById(id)),
  find: (query) => (global.useMockDB ? mockSignature.find(query) : MongooseSignature.find(query))
};

// 4. AuditLog
const auditLogSchema = new mongoose.Schema({
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  signerEmail: { type: String },
  action: { type: String, enum: ['created', 'viewed', 'signed', 'downloaded', 'link_generated'], required: true },
  ipAddress: { type: String, default: '127.0.0.1' },
  userAgent: { type: String },
  details: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const MongooseAuditLog = mongoose.model('AuditLog', auditLogSchema);
const mockAuditLog = new MockModel('AuditLog');

export const AuditLog = {
  findOne: (query) => (global.useMockDB ? mockAuditLog.findOne(query) : MongooseAuditLog.findOne(query)),
  create: (data) => (global.useMockDB ? mockAuditLog.create(data) : MongooseAuditLog.create(data)),
  findById: (id) => (global.useMockDB ? mockAuditLog.findById(id) : MongooseAuditLog.findById(id)),
  find: (query) => (global.useMockDB ? mockAuditLog.find(query) : MongooseAuditLog.find(query)),
  deleteMany: (query) => (global.useMockDB ? mockAuditLog.deleteMany(query) : MongooseAuditLog.deleteMany(query))
};

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { PDFDocument } from 'pdf-lib';
import { fileURLToPath } from 'url';

// Import our combined database models and connection engine
import { connectDB, User, Document, Signature, AuditLog } from './models.js';

// Setup environment and connect to database
dotenv.config();
connectDB();

const app = express();

// Enable CORS
app.use(
  cors({
    origin: '*', // For development. Change in production.
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

// Setup __dirname for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Make uploads folder static
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// --- MIDDLEWARES ---

// 1. JWT Authentication Protection
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret12345');
      req.user = await User.findById(decoded.id);
      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }
      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }
  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// 2. Multer File Upload Helper
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// --- HELPER FUNCTION ---
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret12345', { expiresIn: '30d' });
};

// --- API ROUTES ---

// 1. Auth Routing
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const user = await User.create({ name, email, password });
    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/auth/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      res.json({ _id: user._id, name: user.name, email: user.email, role: user.role });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. Signature templates Routing
app.post('/api/signatures', protect, async (req, res) => {
  const { type, signatureData } = req.body;
  try {
    if (!signatureData) {
      return res.status(400).json({ message: 'Signature data is required' });
    }
    const signature = await Signature.create({
      userId: req.user._id,
      type: type || 'draw',
      signatureData,
    });
    res.status(201).json(signature);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/signatures', protect, async (req, res) => {
  try {
    const signatures = await Signature.find({ userId: req.user._id });
    res.json(signatures);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. Document Envelopes Routing
app.post('/api/documents/upload', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No PDF file uploaded' });
    }
    const document = await Document.create({
      title: req.body.title || req.file.originalname.replace(path.extname(req.file.originalname), ''),
      fileName: req.file.filename,
      filePath: req.file.path,
      ownerId: req.user._id,
      status: 'draft',
    });
    await AuditLog.create({
      documentId: document._id,
      userId: req.user._id,
      action: 'created',
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent'],
      details: `Document uploaded by owner ${req.user.name}`,
    });
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/documents', protect, async (req, res) => {
  try {
    const documents = await Document.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/documents/:id', protect, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    if (!global.useMockDB && document.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied, not the owner' });
    }
    const auditLogs = await AuditLog.find({ documentId: document._id }).sort({ timestamp: -1 });
    res.json({ document, auditLogs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/documents/:id/prepare', protect, async (req, res) => {
  const { signerEmail, signerName, signaturePlacement } = req.body;
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    if (document.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    document.signer = {
      email: signerEmail,
      name: signerName,
      status: 'pending',
      signaturePlacement: {
        page: signaturePlacement?.page || 1,
        x: signaturePlacement?.x || 10,
        y: signaturePlacement?.y || 10,
        width: signaturePlacement?.width || 150,
        height: signaturePlacement?.height || 60,
      },
    };
    document.signingToken = token;
    document.status = 'pending';
    document.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await document.save();
    await AuditLog.create({
      documentId: document._id,
      userId: req.user._id,
      action: 'link_generated',
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent'],
      details: `Signing link generated for signer ${signerName} (${signerEmail})`,
    });
    res.json(document);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/documents/:id', protect, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    if (!global.useMockDB && document.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    try {
      const resolvedPath = path.resolve(document.filePath);
      if (fs.existsSync(resolvedPath)) {
        fs.unlinkSync(resolvedPath);
      }
    } catch (err) {
      console.error('Failed to delete physical file:', err.message);
    }
    await AuditLog.deleteMany({ documentId: document._id });
    await Document.findByIdAndDelete(document._id);
    res.json({ message: 'Document deleted successfully!' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. Public Guest Signer Routing
app.get('/api/documents/share/:token', async (req, res) => {
  try {
    const document = await Document.findOne({ signingToken: req.params.token });
    if (!document) {
      return res.status(404).json({ message: 'Document link invalid or expired' });
    }
    if (document.expiresAt && new Date() > document.expiresAt) {
      return res.status(400).json({ message: 'Signing link has expired' });
    }
    await AuditLog.create({
      documentId: document._id,
      signerEmail: document.signer?.email,
      action: 'viewed',
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent'],
      details: `Document viewed by signer ${document.signer?.name || 'anonymous'}`,
    });
    res.json({
      title: document.title,
      fileName: document.fileName,
      status: document.status,
      signer: {
        name: document.signer?.name,
        email: document.signer?.email,
        signaturePlacement: document.signer?.signaturePlacement,
        status: document.signer?.status,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/documents/share/:token/sign', async (req, res) => {
  const { signatureData } = req.body;
  try {
    const document = await Document.findOne({ signingToken: req.params.token });
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    if (document.status === 'completed' || document.signer?.status === 'signed') {
      return res.status(400).json({ message: 'Document has already been signed' });
    }
    if (!signatureData) {
      return res.status(400).json({ message: 'Signature data is required' });
    }

    const pdfPath = document.filePath;
    const pdfBytes = fs.readFileSync(pdfPath);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    
    const base64Data = signatureData.replace(/^data:image\/\w+;base64,/, '');
    const sigImageBuffer = Buffer.from(base64Data, 'base64');

    const isJpg = sigImageBuffer.length >= 3 &&
                  sigImageBuffer[0] === 0xFF &&
                  sigImageBuffer[1] === 0xD8 &&
                  sigImageBuffer[2] === 0xFF;

    const isPng = sigImageBuffer.length >= 8 &&
                  sigImageBuffer[0] === 0x89 &&
                  sigImageBuffer[1] === 0x50 &&
                  sigImageBuffer[2] === 0x4E &&
                  sigImageBuffer[3] === 0x47 &&
                  sigImageBuffer[4] === 0x0D &&
                  sigImageBuffer[5] === 0x0A &&
                  sigImageBuffer[6] === 0x1A &&
                  sigImageBuffer[7] === 0x0A;

    if (!isJpg && !isPng) {
      return res.status(400).json({ message: 'Invalid image format. Only JPEG and PNG are supported.' });
    }

    if (isPng) {
      const hasIend = sigImageBuffer.includes(Buffer.from([0x49, 0x45, 0x4E, 0x44]));
      if (!hasIend) {
        return res.status(400).json({ message: 'Invalid or truncated PNG signature image.' });
      }
    }

    const signatureImage = isJpg ? await pdfDoc.embedJpg(sigImageBuffer) : await pdfDoc.embedPng(sigImageBuffer);
    
    const placement = document.signer.signaturePlacement;
    const pageIndex = Math.max(0, (placement.page || 1) - 1);
    
    if (pageIndex >= pdfDoc.getPageCount()) {
      return res.status(400).json({ message: 'Invalid page number' });
    }

    const page = pdfDoc.getPage(pageIndex);
    const { width: pageWidth, height: pageHeight } = page.getSize();
    
    const widthPts = placement.width || 150;
    const heightPts = placement.height || 60;
    const xPts = (placement.x / 100) * pageWidth;
    const yPts = pageHeight - ((placement.y / 100) * pageHeight) - heightPts;

    page.drawImage(signatureImage, {
      x: xPts,
      y: yPts,
      width: widthPts,
      height: heightPts,
    });

    const signedPdfBytes = await pdfDoc.save();
    const originalExt = path.extname(document.fileName);
    const baseName = path.basename(document.fileName, originalExt);
    const signedFileName = `${baseName}-signed-${Date.now()}${originalExt}`;
    const signedFilePath = path.join(uploadsDir, signedFileName);
    
    fs.writeFileSync(signedFilePath, signedPdfBytes);

    document.status = 'completed';
    document.signer.status = 'signed';
    document.signer.signedAt = new Date();
    
    const oldFilePath = document.filePath;
    document.filePath = signedFilePath;
    document.fileName = signedFileName;
    
    await document.save();
    await AuditLog.create({
      documentId: document._id,
      signerEmail: document.signer.email,
      action: 'signed',
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent'],
      details: `Document signed by ${document.signer.name} (${document.signer.email})`,
    });

    try {
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    } catch (err) {
      console.error('Failed to delete old draft:', err.message);
    }

    res.json({ message: 'Document signed successfully!', document });
  } catch (error) {
    console.error('[Sign Error]:', error);
    try {
      const errorLogPath = path.join(__dirname, 'error.log');
      const logMsg = `[${new Date().toISOString()}] Sign Error: ${error.message}\nStack: ${error.stack}\n\n`;
      fs.appendFileSync(errorLogPath, logMsg);
      console.log(`[Server] Error logged to ${errorLogPath}`);
    } catch (logErr) {
      console.error('Failed to write to error.log:', logErr.message);
    }
    res.status(500).json({ message: error.message });
  }
});

// Binary Download Endpoint (supports both private ID downloads and public token downloads)
app.get('/api/documents/:id/download', async (req, res) => {
  const { token } = req.query;
  try {
    let document;
    if (token) {
      document = await Document.findOne({ signingToken: token });
    } else {
      if (!req.headers.authorization) {
        return res.status(401).json({ message: 'Not authorized' });
      }
      const authHeader = req.headers.authorization;
      const bearerToken = authHeader.split(' ')[1];
      const decoded = jwt.verify(bearerToken, process.env.JWT_SECRET || 'secret12345');
      const currentUser = await User.findById(decoded.id);
      
      document = await Document.findById(req.params.id);
      if (document && document.ownerId.toString() !== currentUser?._id.toString()) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const resolvedPath = path.resolve(document.filePath);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ message: 'Physical file not found' });
    }

    await AuditLog.create({
      documentId: document._id,
      userId: token ? null : document.ownerId,
      signerEmail: token ? document.signer?.email : null,
      action: 'downloaded',
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent'],
      details: token ? `Downloaded by signer ${document.signer?.name || 'anonymous'}` : `Downloaded by owner`,
    });

    res.download(resolvedPath, `${document.title}.pdf`);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Public alias download route
app.get('/api/documents/public/:token/download', async (req, res) => {
  req.query.token = req.params.token;
  req.params.id = 'dummy'; // satisfy router parameter structures
  // redirect directly to the main download routine
  const { token } = req.params;
  try {
    const document = await Document.findOne({ signingToken: token });
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    const resolvedPath = path.resolve(document.filePath);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ message: 'Physical file not found' });
    }
    await AuditLog.create({
      documentId: document._id,
      action: 'downloaded',
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent'],
      details: `Downloaded by guest signer ${document.signer?.name || 'anonymous'}`,
    });
    res.download(resolvedPath, `${document.title}.pdf`);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Base API route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the consolidated Document Signature API' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  console.error(`[Error Middleware] ${err.message}`, err.stack);
  try {
    const errorLogPath = path.join(__dirname, 'error.log');
    const logMsg = `[${new Date().toISOString()}] Global Error: ${err.message}\nStack: ${err.stack}\n\n`;
    fs.appendFileSync(errorLogPath, logMsg);
  } catch (logErr) {
    console.error('Failed to write to global error.log:', logErr.message);
  }
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]:', err);
  try {
    const errorLogPath = path.resolve('./error.log');
    const logMsg = `[${new Date().toISOString()}] Uncaught Exception: ${err.message}\nStack: ${err.stack}\n\n`;
    fs.appendFileSync(errorLogPath, logMsg);
  } catch (logErr) {}
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Unhandled Rejection at]:', promise, 'reason:', reason);
  try {
    const errorLogPath = path.resolve('./error.log');
    const logMsg = `[${new Date().toISOString()}] Unhandled Rejection: ${reason}\n\n`;
    fs.appendFileSync(errorLogPath, logMsg);
  } catch (logErr) {}
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[Server] Consolidated API running on port ${PORT}`);
});

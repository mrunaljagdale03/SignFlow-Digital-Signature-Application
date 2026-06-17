# SignFlow - Document Signature Application (DocuSign Clone)

SignFlow is a complete, production-ready full-stack digital signature workspace modeled after SaaS systems like DocuSign and Adobe Sign. This project was developed as a comprehensive technical project for a 6-month web development internship.

---

## 1. Technical Stack Architecture

SignFlow uses a modern decoupled architecture:

* **Frontend**: Built with React.js, Vite, and Tailwind CSS. Responsive designs utilize Lucide icons and feature a custom, glassmorphic layout interface with canvas drawing controls.
* **Backend**: Node.js + Express.js REST API with ES Modules, using JWT for session tokens and Multer for validating PDF documents.
* **Database**: MongoDB with Mongoose modeling to store user schemas, document envelopes, saved signatures, and secure audit logs.
* **PDF Engine**: pdf-lib handles coordinates translations, embeds cryptographic signatures, and seals finalized PDFs.

---

## 2. Directory Structure

```text
document-signature-app/
├── backend/
│   ├── config/
│   │   └── db.js            # MongoDB Mongoose Connection
│   ├── controllers/
│   │   ├── authController.js# Registration, Login, Session me
│   │   ├── docController.js # Uploads, Placements, signing (pdf-lib), downloads
│   │   └── sigController.js # Reusable saved signatures
│   ├── middleware/
│   │   ├── authMiddleware.js# JWT Header verification
│   │   └── uploadMiddleware.js# Multer PDF filter & sizes checker
│   ├── models/
│   │   ├── User.js          # Encrypted User profile model
│   │   ├── Document.js      # Status, files, signer mappings
│   │   ├── Signature.js     # Saved digital drawings
│   │   └── AuditLog.js      # Integrity audit ledger
│   ├── routes/
│   │   ├── authRoutes.js    # Auth router mapping
│   │   ├── docRoutes.js     # Document uploads & public signatures mapping
│   │   └── sigRoutes.js     # Saved drawing routing
│   ├── uploads/             # Physical PDF storage
│   ├── .env                 # Environment config variables
│   ├── server.js            # Node express entry point
│   ├── package.json
│   └── generate-sample.js   # Generates sample business agreement PDF
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx   # Top application header
│   │   │   ├── CanvasDraw.jsx# Touch-friendly smooth signature canvas
│   │   │   ├── PDFViewer.jsx# Aspect ratio lock, mouse coordinate overlay
│   │   │   └── AuditTrail.jsx# Timeline history of envelope events
│   │   ├── context/
│   │   │   └── AuthContext.jsx# User login state
│   │   ├── pages/
│   │   │   ├── Login.jsx    # Glassmorphic auth panels
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx# Stats, table, actions
│   │   │   ├── UploadDocument.jsx# Drag & drop upload, coordinates placement
│   │   │   ├── SharedSigning.jsx# Guest signature landing portal
│   │   │   ├── DocumentDetails.jsx# Envelope details, PDF preview, audit logs
│   │   │   ├── SignatureEditor.jsx# Signature library
│   │   │   └── Profile.jsx
│   │   ├── utils/
│   │   │   └── api.js       # Axios base configuration
│   │   ├── App.jsx          # Route mappings & Protected routes
│   │   ├── index.css        # Custom fonts & scrollbars
│   │   └── main.jsx
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
└── README.md
```

---

## 3. Database Design & ER Diagram

```text
  +------------------+         1 : N         +----------------------+
  |       USER       | --------------------> |      DOCUMENT        |
  +------------------+                       +----------------------+
  | _id (ObjectId)   |                       | _id (ObjectId)       |
  | name (String)    |                       | title (String)       |
  | email (String)   |                       | fileName (String)    |
  | password (String)|                       | filePath (String)    |
  | role (String)    |                       | ownerId (Ref User)   |
  +------------------+                       | status (String)      |
           |                                 | signingToken (String)|
           | 1 : N                           | signer (Object)      |
           v                                 |   name, email, status|
  +------------------+                       |   placement coordinates|
  |    SIGNATURE     |                       +----------------------+
  +------------------+                                  |
  | _id (ObjectId)   |                                  | 1 : N
  | userId (Ref User)|                                  v
  | type (String)    |                       +----------------------+
  | signatureData    |                       |      AUDIT LOG       |
  |   (Base64 PNG)   |                       +----------------------+
  +------------------+                       | _id (ObjectId)       |
                                             | documentId (Ref Doc) |
                                             | userId (Ref User)    |
                                             | action (String)      |
                                             | ipAddress (String)   |
                                             | userAgent (String)   |
                                             | details (String)     |
                                             +----------------------+
```

---

## 4. API Documentation

### Authentication Endpoints
* **`POST /api/auth/register`** (Public)
  * Request Body: `{ "name": "...", "email": "...", "password": "..." }`
  * Response: `{ "_id": "...", "name": "...", "email": "...", "token": "JWT" }`
* **`POST /api/auth/login`** (Public)
  * Request Body: `{ "email": "...", "password": "..." }`
  * Response: `{ "_id": "...", "name": "...", "email": "...", "token": "JWT" }`
* **`GET /api/auth/me`** (Protected)
  * Headers: `Authorization: Bearer <token>`
  * Response: User details.

### Document Management Endpoints
* **`POST /api/documents/upload`** (Protected)
  * Form-Data: `file` (PDF file, max 10MB), `title` (String)
  * Response: Created document record in `'draft'` state.
* **`GET /api/documents`** (Protected)
  * Response: Array of user documents.
* **`GET /api/documents/:id`** (Protected)
  * Response: `{ document, auditLogs }`
* **`PUT /api/documents/:id/prepare`** (Protected)
  * Request Body: `{ "signerName": "...", "signerEmail": "...", "signaturePlacement": { "page": 1, "x": 10, "y": 20, "width": 150, "height": 60 } }`
  * Response: Updated document in `'pending'` state with shareable token.
* **`GET /api/documents/:id/download`** (Protected)
  * Response: Streams file for downloading.

### Public Signer Endpoints
* **`GET /api/documents/share/:token`** (Public)
  * Response: Signer metadata, file name, signature coordinates.
* **`POST /api/documents/share/:token/sign`** (Public)
  * Request Body: `{ "signatureData": "data:image/png;base64,iVBORw..." }`
  * Response: Sealing confirmation, converts PDF with visual signature image.
* **`GET /api/documents/public/:token/download`** (Public)
  * Response: Streams completed PDF for guest signer.

---

## 5. Setup & Running Guide

### 1. Prerequisites
Make sure you have Node.js and MongoDB installed on your system.

### 2. Backend Setup
1. Open terminal in `backend/` folder:
   ```bash
   cd backend
   npm install
   ```
2. Set up environmental configuration. Create a `.env` file in the `backend/` folder:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/docusign
   JWT_SECRET=secret12345
   NODE_ENV=development
   ```
3. Initialize the default sample PDF file:
   ```bash
   node generate-sample.js
   ```
4. Run the API server:
   ```bash
   npm run start
   ```
   *(The server will start on port `5000`)*

### 3. Frontend Setup
1. Open another terminal in `frontend/` folder:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *(The frontend dev server will start, typically on port `5173` or `5174`)*

---

## 6. How to Test & Demo (Video Recording Guide)

To record a perfect demonstration video for your internship presentation, follow this sequence:

1. **Registration**: Open the app (usually `http://localhost:5173`) and sign up for a new account.
2. **Dashboard**: Show the empty dashboard metrics (0 envelopes).
3. **Upload Envelope**: Click **New Envelope**, name the document, and upload a PDF. (You can also copy the sample PDF generated in `backend/uploads/sample.pdf` and upload it).
4. **Coordinate Placement**: Once uploaded, type a mock signer name (e.g. "Jane Doe") and email. You will see the PDF rendered. Click on the document overlay to position the "Signature Target" box, or drag it near the signature line.
5. **Publish Link**: Click **Send Envelope**. Copy the generated secure link.
6. **Guest Signature**: Open a new browser Incognito window, paste the copied link. You will see the document rendered with the yellow pulsing "SIGN HERE" box.
7. **Sign Canvas**: Click the box. A digital signature pad modal opens. Sketch a smooth signature, pick a color (like Royal Blue), and click **Use Signature**. The preview of your signature appears placed on the PDF.
8. **Finalize PDF**: Click **Seal & Complete**. Look at the confetti animation! Click **Download Signed PDF** to show the final document with the signature burned in at the exact location.
9. **Audit Trail check**: Go back to the owner dashboard. Refresh and click **View** on the document. Notice the status changed to **Completed**. Scroll to see the complete cryptographic **Audit Trail** indicating when it was uploaded, viewed by the signer, signed, and downloaded, along with IP addresses.

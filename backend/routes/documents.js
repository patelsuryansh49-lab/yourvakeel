const express = require('express');
const router = express.Router();
const multer = require('multer');
const { supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth');
const logger = require('../config/logger');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Invalid file type'));
  },
});

// POST /api/documents/upload
router.post('/upload', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const { doc_type, case_id } = req.body;
    const ext = req.file.originalname.split('.').pop();
    const fileName = `documents/${req.user.id}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${ext}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from(process.env.SUPABASE_STORAGE_BUCKET)
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabaseAdmin.storage
      .from(process.env.SUPABASE_STORAGE_BUCKET).getPublicUrl(fileName);

    const { data: doc, error } = await supabaseAdmin.from('documents').insert({
      user_id: req.user.id,
      doc_type: doc_type || 'case_document',
      file_name: req.file.originalname,
      file_url: publicUrl,
      file_size: req.file.size,
      mime_type: req.file.mimetype,
      case_id: case_id || null,
      uploaded_by: req.user.id,
    }).select().single();

    if (error) throw error;
    res.status(201).json({ document: doc });
  } catch (err) {
    logger.error('Upload document error:', err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// GET /api/documents
router.get('/', authenticate, async (req, res) => {
  try {
    const { case_id, doc_type } = req.query;
    let query = supabaseAdmin.from('documents').select('*').eq('user_id', req.user.id);
    if (case_id) query = query.eq('case_id', case_id);
    if (doc_type) query = query.eq('doc_type', doc_type);
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ documents: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// DELETE /api/documents/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { data: doc } = await supabaseAdmin.from('documents')
      .select('*').eq('id', req.params.id).eq('user_id', req.user.id).single();

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    // Extract storage path from URL
    const urlParts = doc.file_url.split('/');
    const storagePath = urlParts.slice(-3).join('/');

    await supabaseAdmin.storage.from(process.env.SUPABASE_STORAGE_BUCKET).remove([storagePath]);
    await supabaseAdmin.from('documents').delete().eq('id', req.params.id);

    res.json({ message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

module.exports = router;

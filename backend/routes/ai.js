const express = require('express');
const router = express.Router();
const Anthropic = require('@anthropic-ai/sdk');
const { supabaseAdmin } = require('../config/supabase');
const { authenticate, optionalAuth } = require('../middleware/auth');
const logger = require('../config/logger');

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// System prompt for yourvakeel legal assistant
const LEGAL_ASSISTANT_PROMPT = `You are yourvakeel, an expert AI legal assistant specializing in Indian law. You act as a knowledgeable senior advocate with expertise across:

- Criminal Law (IPC, CrPC, Evidence Act)
- Civil Law (CPC, Contract Act, Transfer of Property)  
- Family Law (Hindu/Muslim Personal Law, Divorce, Custody, Maintenance)
- Property Law (Registration, Stamp Duty, Land Acquisition)
- Corporate Law (Companies Act, SEBI regulations)
- Constitutional Law and Fundamental Rights
- Consumer Protection Law
- Labour and Employment Law
- Cyber Law and Digital regulations

GUIDELINES:
1. Provide accurate, helpful legal information in simple language
2. Always mention that this is general legal information, not specific legal advice
3. Cite relevant sections, acts, and landmark cases when applicable
4. If the matter requires professional legal representation, recommend consulting an advocate
5. Be empathetic and professional
6. Respond in the user's preferred language if specified
7. Keep responses concise but comprehensive

IMPORTANT: Never provide advice that could be harmful. Always recommend professional legal counsel for court matters, serious criminal charges, or complex litigation.`;

// ============================================
// POST /api/ai/chat — AI Legal Chat
// ============================================
router.post('/chat', optionalAuth, async (req, res) => {
  try {
    const { message, session_id, messages: history = [], language = 'en' } = req.body;
    
    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message required' });
    }

    const conversationMessages = history.map(m => ({
      role: m.role,
      content: m.content,
    }));

    conversationMessages.push({ role: 'user', content: message });

    // Detect legal category
    const categoryPrompt = `Classify this legal query into ONE category (respond with just the category name): Criminal, Civil, Family, Property, Corporate, Constitutional, Consumer, Labour, Cyber, or General. Query: "${message}"`;
    
    const [categoryResponse, legalResponse] = await Promise.all([
      anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 20,
        messages: [{ role: 'user', content: categoryPrompt }],
      }),
      anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: LEGAL_ASSISTANT_PROMPT + (language !== 'en' ? `\n\nRespond in ${language === 'hi' ? 'Hindi' : language} language.` : ''),
        messages: conversationMessages,
      }),
    ]);

    const aiResponse = legalResponse.content[0].text;
    const category = categoryResponse.content[0].text.trim();

    // Save session if user is logged in
    if (req.user && session_id) {
      const updatedMessages = [
        ...history,
        { role: 'user', content: message },
        { role: 'assistant', content: aiResponse },
      ];

      await supabaseAdmin.from('ai_sessions').upsert({
        id: session_id,
        user_id: req.user.id,
        session_messages: updatedMessages,
        legal_category: category,
        updated_at: new Date(),
      }, { onConflict: 'id' });
    }

    // Smart advocate suggestion based on category
    let suggestedAdvocates = [];
    const specializationMap = {
      Criminal: 'Criminal Law',
      Civil: 'Civil Law',
      Family: 'Family Law',
      Property: 'Property Law',
      Corporate: 'Corporate Law',
    };

    if (specializationMap[category]) {
      const { data: advocates } = await supabaseAdmin
        .from('advocates')
        .select(`
          id, rating_average, consultation_flat_rate, experience_years, city,
          user:users!user_id(full_name, avatar_url)
        `)
        .eq('status', 'verified')
        .contains('specializations', [specializationMap[category]])
        .order('rating_average', { ascending: false })
        .limit(3);
      
      suggestedAdvocates = advocates || [];
    }

    res.json({
      response: aiResponse,
      category,
      suggested_advocates: suggestedAdvocates,
      session_id,
    });
  } catch (err) {
    logger.error('AI chat error:', err);
    res.status(500).json({ error: 'AI service temporarily unavailable' });
  }
});

// ============================================
// POST /api/ai/analyze-document — Document AI analysis
// ============================================
router.post('/analyze-document', authenticate, async (req, res) => {
  try {
    const { document_id, text_content } = req.body;

    let content = text_content;

    if (document_id && !content) {
      const { data: doc } = await supabaseAdmin
        .from('documents')
        .select('file_url, file_name, ai_summary')
        .eq('id', document_id)
        .eq('user_id', req.user.id)
        .single();

      if (!doc) return res.status(404).json({ error: 'Document not found' });
      if (doc.ai_summary) {
        return res.json({ summary: doc.ai_summary, from_cache: true });
      }
    }

    if (!content) {
      return res.status(400).json({ error: 'Document content required' });
    }

    const analysisPrompt = `You are an expert Indian legal document analyst. Analyze the following legal document and provide:

1. **Document Type**: What type of legal document is this?
2. **Summary**: Brief 2-3 sentence summary
3. **Key Points**: 5-7 most important points/clauses
4. **Important Dates**: Any deadlines, dates mentioned
5. **Parties Involved**: Names and roles of parties
6. **Legal Issues**: Any potential legal concerns or risks
7. **Recommended Action**: What should the document holder do next?

Document Content:
${content.substring(0, 8000)}`;

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1500,
      messages: [{ role: 'user', content: analysisPrompt }],
    });

    const summary = response.content[0].text;

    // Cache the analysis
    if (document_id) {
      await supabaseAdmin
        .from('documents')
        .update({ ai_summary: summary, ai_analyzed_at: new Date() })
        .eq('id', document_id);
    }

    res.json({ summary });
  } catch (err) {
    logger.error('Document analysis error:', err);
    res.status(500).json({ error: 'Document analysis failed' });
  }
});

// ============================================
// POST /api/ai/match-advocate — Smart advocate matching
// ============================================
router.post('/match-advocate', optionalAuth, async (req, res) => {
  try {
    const { issue_description, budget, location, urgency } = req.body;

    // AI categorization
    const classifyPrompt = `Based on this legal issue, provide a JSON response with:
{
  "specialization": "primary legal specialization needed",
  "case_type": "specific case type",  
  "complexity": "low/medium/high",
  "urgency_level": "normal/urgent/emergency"
}

Legal issue: "${issue_description}"
Respond with ONLY the JSON, no other text.`;

    const classifyResponse = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 200,
      messages: [{ role: 'user', content: classifyPrompt }],
    });

    let classification;
    try {
      classification = JSON.parse(classifyResponse.content[0].text);
    } catch {
      classification = { specialization: 'General Practice', complexity: 'medium' };
    }

    // Query matching advocates
    let query = supabaseAdmin
      .from('advocates')
      .select(`
        id, bio, specializations, experience_years, rating_average, rating_count,
        consultation_flat_rate, case_hire_starting_fee, city, state, is_available,
        user:users!user_id(full_name, avatar_url)
      `)
      .eq('status', 'verified')
      .order('rating_average', { ascending: false });

    if (classification.specialization) {
      query = query.contains('specializations', [classification.specialization]);
    }
    if (location) {
      query = query.ilike('city', `%${location}%`);
    }
    if (budget) {
      query = query.lte('consultation_flat_rate', parseFloat(budget));
    }

    const { data: advocates } = await query.limit(5);

    // AI ranking explanation
    const rankPrompt = `Given these advocates and this legal issue, briefly explain why each would be a good match (one sentence each).
Issue: "${issue_description}"
Advocates: ${advocates?.map(a => `${a.user?.full_name} (${a.specializations?.join(', ')}, ${a.experience_years}yr exp)`).join('; ')}
Respond with a JSON array of match_reason strings in the same order.`;

    const rankResponse = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      messages: [{ role: 'user', content: rankPrompt }],
    });

    let matchReasons = [];
    try {
      matchReasons = JSON.parse(rankResponse.content[0].text);
    } catch {
      matchReasons = advocates?.map(() => 'Experienced advocate in this field');
    }

    const matchedAdvocates = advocates?.map((a, i) => ({
      ...a,
      match_reason: matchReasons[i] || '',
      match_score: Math.max(0, 100 - i * 15),
    }));

    res.json({
      classification,
      matched_advocates: matchedAdvocates,
    });
  } catch (err) {
    logger.error('Match advocate error:', err);
    res.status(500).json({ error: 'Matching service unavailable' });
  }
});

// ============================================
// POST /api/ai/case-strategy — Case strategy analysis
// ============================================
router.post('/case-strategy', authenticate, async (req, res) => {
  try {
    const { case_id, brief } = req.body;

    let caseData = brief;
    if (case_id) {
      const { data: caseRecord } = await supabaseAdmin
        .from('cases')
        .select('*')
        .eq('id', case_id)
        .or(`client_id.eq.${req.user.id},advocate_id.in.(select id from advocates where user_id='${req.user.id}')`)
        .single();
      
      if (caseRecord) {
        caseData = `Case: ${caseRecord.title}\nType: ${caseRecord.case_type}\nDescription: ${caseRecord.description}`;
      }
    }

    if (!caseData) return res.status(400).json({ error: 'Case information required' });

    const strategyPrompt = `As an expert Indian legal strategist, analyze this case and provide:

1. **Case Strength Assessment**: Strong/Moderate/Weak with reasoning
2. **Key Legal Arguments**: Top 3-4 arguments to pursue
3. **Relevant Laws & Sections**: Applicable IPC/CPC/other sections
4. **Landmark Cases**: 2-3 relevant Supreme Court/High Court judgments
5. **Evidence Required**: Key evidence needed
6. **Timeline Estimate**: Realistic timeline for resolution
7. **Risk Factors**: Potential challenges
8. **Settlement Possibility**: Pros/cons of out-of-court settlement

Case Information:
${caseData}`;

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      messages: [{ role: 'user', content: strategyPrompt }],
    });

    const strategy = response.content[0].text;

    if (case_id) {
      await supabaseAdmin
        .from('cases')
        .update({ ai_strategy: strategy })
        .eq('id', case_id);
    }

    res.json({ strategy });
  } catch (err) {
    logger.error('Case strategy error:', err);
    res.status(500).json({ error: 'Strategy analysis failed' });
  }
});

module.exports = router;

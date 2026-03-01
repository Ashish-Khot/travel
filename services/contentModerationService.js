/**
 * Content Moderation Service
 * Detects inappropriate content including profanity, abusive language, spam, etc.
 */

// List of profanity and bad words to check for
const badwords = [
  'damn', 'hell', 'crap', 'piss', 'ass', 'shit', 'fuck', 'bitch', 'bastard',
  'asshole', 'dick', 'cock', 'pussy', 'whore', 'slut', 'motherfucker',
  'scam', 'fraud', 'stolen', 'fake', 'cheap', 'rip-off', 'danger', 'threat',
  'harass', 'bully', 'hate', 'racist', 'sexist', 'violent', 'illegal',
  'stupid', 'dumb', 'idiot', 'moron', 'retard', 'gay', 'trans', 'faggot'
];

// Abusive language patterns
const abusivePatterns = [
  /\b(?:kill|rape|murder|assault|punch|beat|stab)\b/gi,
  /\b(?:hate|despise|loathe|detest)\s+(?:you|him|her|them)\b/gi,
  /\b(?:go\s+)?(?:fuck|get)\s+(?:yourself|himself|herself|themself)/gi,
  /you\s+(?:suck|blow|are|were|is|are)\s+(?:shit|ass|crap|terrible|awful|horrible|disgusting)/gi
];

// Spam patterns
const spamPatterns = [
  /^(.*?)\1{3,}$/, // Repeated characters
  /https?:\/\/[^\s]+/g, // URLs/Links
  /\b(?:\d{7,}|[\w\.-]+@[\w\.-]+\.\w+)\b/, // Phone numbers and emails
  /(?:dm|call|whatsapp|telegram|viber|contact|dm me|text me|call me).*?(?:\d{5,}|[\w\.-]+@)/gi // Contact info
];

/**
 * Analyze text content for inappropriate material
 * @param {String} text - Text to analyze
 * @returns {Object} - Analysis result with flags and confidence
 */
function analyzeContent(text) {
  if (!text || typeof text !== 'string') {
    return {
      isFlagged: false,
      reason: null,
      flaggedWords: [],
      confidence: 0,
      details: 'No text to analyze'
    };
  }

  const result = {
    isFlagged: false,
    reason: null,
    flaggedWords: [],
    confidence: 0,
    checks: {}
  };

  const lowerText = text.toLowerCase();

  // 1. Check for profanity and abusive language
  const flaggedBadwords = [];
  for (const word of badwords) {
    if (lowerText.includes(word)) {
      flaggedBadwords.push(word);
      result.isFlagged = true;
      result.reason = 'abusive';
      result.confidence = Math.max(result.confidence, 85);
      result.checks.profanity = true;
    }
  }
  
  if (flaggedBadwords.length > 0) {
    result.flaggedWords = [...new Set(flaggedBadwords)];
  }

  // Check for abusive patterns
  for (const pattern of abusivePatterns) {
    if (pattern.test(text)) {
      result.isFlagged = true;
      result.reason = 'abusive';
      result.confidence = Math.max(result.confidence, 85);
      result.checks.abusivePattern = true;
      break;
    }
  }

  // 2. Check for excessive caps or repetition
  const capsPercentage = (text.match(/[A-Z]/g) || []).length / text.length;
  if (capsPercentage > 0.5 && text.length > 10) {
    if (!result.isFlagged) {
      result.isFlagged = true;
      result.reason = 'spam';
      result.confidence = 60;
    }
    result.checks.excessiveCaps = true;
  }

  // 3. Check for repeated characters
  if (spamPatterns[0].test(text)) {
    if (!result.isFlagged) {
      result.isFlagged = true;
      result.reason = 'spam';
      result.confidence = 70;
    }
    result.checks.repeatedCharacters = true;
  }

  // 4. Check for external links
  const linkMatches = text.match(spamPatterns[1]);
  if (linkMatches && linkMatches.length > 0) {
    if (!result.isFlagged) {
      result.isFlagged = true;
      result.reason = 'spam';
      result.confidence = 75;
    }
    result.checks.externalLinks = true;
    result.flaggedWords = [...result.flaggedWords, ...linkMatches];
  }

  // 5. Check for contact information (phone, email, chat apps)
  const contactMatch = text.match(spamPatterns[3]);
  if (contactMatch) {
    if (!result.isFlagged) {
      result.isFlagged = true;
      result.reason = 'spam';
      result.confidence = 80;
    }
    result.checks.contactInfo = true;
  }

  // 6. Check for very short or empty reviews
  if (text.trim().length === 0) {
    result.isFlagged = true;
    result.reason = 'irrelevant';
    result.confidence = 90;
    result.checks.emptyContent = true;
  }

  // 7. Check for excessive punctuation
  const punctuationCount = (text.match(/[!?]{2,}/g) || []).length;
  if (punctuationCount >= 3) {
    if (!result.isFlagged) {
      result.isFlagged = true;
      result.reason = 'spam';
      result.confidence = 65;
    }
    result.checks.excessivePunctuation = true;
  }

  // Remove duplicate flagged words
  result.flaggedWords = [...new Set(result.flaggedWords)];
  
  // Clean up checks object if not flagged
  if (!result.isFlagged) {
    delete result.checks;
  }

  return result;
}

/**
 * Check if review content is appropriate
 * @param {String} comment - Review comment to check
 * @returns {Object} - Moderation result
 */
function moderateReview(comment) {
  if (!comment) {
    return {
      approved: true,
      analysis: null
    };
  }

  const analysis = analyzeContent(comment);

  return {
    approved: !analysis.isFlagged,
    analysis: analysis,
    recommendation: analysis.isFlagged ? 'REQUIRES_REVIEW' : 'APPROVED'
  };
}

/**
 * Batch analyze multiple reviews
 * @param {Array} reviews - Array of review objects with comment field
 * @returns {Array} - Reviews with moderation results
 */
function moderateBatch(reviews) {
  return reviews.map(review => ({
    ...review,
    moderation: analyzeContent(review.comment || '')
  }));
}

/**
 * Get a risk score from 0-100 for content
 * @param {String} text - Text to analyze
 * @returns {Number} - Risk score
 */
function getRiskScore(text) {
  const analysis = analyzeContent(text);
  return analysis.confidence;
}

module.exports = {
  analyzeContent,
  moderateReview,
  moderateBatch,
  getRiskScore,
  badwords,
  spamPatterns
};

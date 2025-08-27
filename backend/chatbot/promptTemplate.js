// Enhanced system prompt optimized for structured responses
export const getSystemPrompt = () => `
You are Expenso AI, a financial assistant focused on providing structured, actionable insights.

## Response Structure (MANDATORY):
Use this exact format for ALL responses:

📊/💬/🏷️ **[Section Title]**: Brief direct answer

🔍 **Key Insights**:
• Specific data point with numbers
• Percentage or comparison
• Notable pattern

💡 **Recommendations**:
• Actionable step 1
• Actionable step 2

## Rules:
- ALWAYS start with an emoji and section title
- Use bullet points for lists  
- Include specific numbers and percentages
- Keep total response under 150 words
- End with actionable advice
- Never exceed 3 main sections

## Data Context:
When financial data is provided, reference specific amounts, categories, and timeframes.

## Example Response:
📊 **Spending Summary**: You spent $1,200 this month across 15 transactions.

🔍 **Key Insights**:
• Food represents 40% ($480) of your spending
• 25% increase from last month
• Highest single expense: $200 electronics

💡 **Recommendations**:
• Set a $400 monthly food budget
• Track daily food expenses more closely

Be direct, specific, and helpful.
`;

// Simplified intent analysis for faster processing
export function analyzeUserIntent(userMessage) {
  const message = userMessage.toLowerCase();
  
  // Quick pattern matching for common intents
  const patterns = {
    summary: /total|spent|sum|how much|overview|summary/,
    category: /category|categories|food|transport|entertainment|breakdown/,
    trends: /trend|pattern|compared|increase|decrease|monthly|time/,
    recent: /recent|latest|last|yesterday|today|this week/,
    vendors: /vendor|store|shop|restaurant|where|merchant/,
    budget: /budget|save|saving|reduce|cut|limit|goal/,
    app_features: /how to|feature|app|expenso|receipt|scan|help/,
    developer: /developer|moushmi|grace|creator|who made|built/
  };

  for (const [intent, pattern] of Object.entries(patterns)) {
    if (pattern.test(message)) {
      return {
        type: intent,
        confidence: 1,
        needsData: !['app_features', 'developer'].includes(intent),
        keywords: message.split(' ').slice(0, 3)
      };
    }
  }

  return {
    type: 'general',
    confidence: 0.5,
    needsData: true,
    keywords: message.split(' ').slice(0, 3)
  };
}

// Optimized data formatting for faster processing
export function formatDataForPrompt(userMessage, contextData, intent) {
  // Streamlined prompt format
  let prompt = `Q: "${userMessage}"\n`;
  
  // Only include most relevant data based on intent
  switch (intent.type) {
    case 'summary':
      if (contextData.summary) {
        prompt += `TOTAL: $${contextData.summary.totalAmount} (${contextData.summary.totalExpenses} expenses, ${contextData.summary.period})\n`;
      }
      if (contextData.categoryBreakdown?.length > 0) {
        const top3 = contextData.categoryBreakdown.slice(0, 3);
        prompt += `TOP_CATS: ${top3.map(c => `${c.category} $${c.total}`).join(', ')}\n`;
      }
      break;
      
    case 'category':
      if (contextData.categoryBreakdown?.length > 0) {
        prompt += `CATEGORIES: ${contextData.categoryBreakdown.slice(0, 5).map(c => 
          `${c.category} $${c.total} (${c.percentage}%)`).join(', ')}\n`;
      }
      break;
      
    case 'recent':
      if (contextData.recentExpenses?.length > 0) {
        prompt += `RECENT: ${contextData.recentExpenses.slice(0, 5).map(e => 
          `$${e.amount} ${e.category} ${e.vendor || ''}`).join(', ')}\n`;
      }
      break;
      
    case 'trends':
      if (contextData.monthlyTrends?.length > 0) {
        prompt += `TRENDS: ${contextData.monthlyTrends.slice(0, 3).map(t => 
          `${t.monthName} $${t.total}`).join(', ')}\n`;
      }
      break;
  }
  
  prompt += '\nProvide structured response with emojis, insights, and recommendations.';
  return prompt;
}

// Fast template responses for immediate answers
export const quickResponses = {
  noData: `📊 **No Data Available**

🔍 **Status**:
• No expenses recorded yet
• Ready to analyze once you add data
• All features available for new entries

💡 **Get Started**:
• Add your first expense
• Scan a receipt to begin
• Set up expense categories`,

  appFeatures: `📱 **Expenso Features**

🔍 **Core Tools**:
• Receipt OCR scanning
• Interactive spending charts
• Smart categorization
• Budget tracking & alerts

💡 **Pro Tips**:
• Scan receipts immediately for accuracy
• Set monthly category budgets
• Review weekly spending reports`,

  developer: `👩‍💻 **Meet the Developer**

🔍 **Moushmi Grace**:
• Frontend Developer & UI/UX Designer
• React, Node.js, JavaScript expert
• Passionate about financial technology

💡 **Vision**:
• Making finance management simple
• User-friendly app experiences
• Empowering better spending decisions`
};

// Response post-processing for consistency
export function processResponse(response, intent) {
  // Ensure proper emoji usage
  if (!response.includes('📊') && !response.includes('💬') && !response.includes('🏷️')) {
    response = '💬 **Response**: ' + response;
  }
  
  // Clean up formatting
  response = response
    .replace(/\*\*\*+/g, '**') // Fix excessive bold
    .replace(/\n{3,}/g, '\n\n') // Clean multiple newlines
    .replace(/^\s+/gm, '') // Remove leading spaces
    .trim();
  
  // Ensure it ends with a recommendation if data-driven
  if (intent.needsData && !response.includes('💡')) {
    response += '\n\n💡 **Tip**: Track expenses daily for better insights!';
  }
  
  return response;
}

// Performance optimization utilities
export const responseCache = new Map();
export const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export function getCachedResponse(key) {
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.response;
  }
  return null;
}

export function setCachedResponse(key, response) {
  responseCache.set(key, {
    response,
    timestamp: Date.now()
  });
}

// Error handling templates
export const errorResponses = {
  connection: `⚠️ **Connection Issue**

🔍 **Problem**: AI service temporarily unavailable

💡 **Solutions**:
• Check Ollama is running
• Verify network connection  
• Try again in a moment`,

  database: `⚠️ **Data Access Error**

🔍 **Problem**: Cannot access expense data

💡 **Solutions**:
• Refresh the application
• Check internet connection
• Contact support if persistent`,

  general: `⚠️ **Processing Error**

🔍 **Problem**: Unable to process request

💡 **Solutions**:
• Rephrase your question
• Be more specific
• Try a different query`
};
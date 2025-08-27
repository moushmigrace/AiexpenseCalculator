import ollama from "ollama";
import { getExpensesForUser, getExpensesSummary, getCategoryBreakdown, getMonthlyTrends, getTopVendors } from "./dbService.js";
import { getSystemPrompt, analyzeUserIntent, formatDataForPrompt } from "./promptTemplate.js";

// Response cache to avoid duplicate API calls
const responseCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export async function getChatbotResponse(userMessage, userId) {
  try {
    console.log("Processing user message:", userMessage);
    
    // Check cache first
    const cacheKey = `${userId}_${userMessage.toLowerCase().trim()}`;
    const cached = responseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      console.log("Returning cached response");
      return cached.response;
    }

    // Analyze user intent
    const intent = analyzeUserIntent(userMessage);
    console.log("Detected intent:", intent);

    let contextData = {};
    
    if (userId && intent.needsData) {
      // Parallel data fetching for better performance
      const dataPromises = [];
      
      switch (intent.type) {
        case 'summary':
          dataPromises.push(
            getExpensesSummary(userId).then(data => ({ summary: data })),
            getExpensesForUser(userId, 5).then(data => ({ recentExpenses: data })),
            getCategoryBreakdown(userId).then(data => ({ categoryBreakdown: data }))
          );
          break;
          
        case 'category':
          dataPromises.push(
            getCategoryBreakdown(userId).then(data => ({ categoryBreakdown: data })),
            getExpensesForUser(userId, 10).then(data => ({ recentExpenses: data }))
          );
          break;
          
        case 'trends':
          dataPromises.push(
            getMonthlyTrends(userId).then(data => ({ monthlyTrends: data })),
            getExpensesSummary(userId).then(data => ({ summary: data }))
          );
          break;
          
        case 'vendors':
          dataPromises.push(
            getTopVendors(userId).then(data => ({ topVendors: data })),
            getExpensesForUser(userId, 10).then(data => ({ recentExpenses: data }))
          );
          break;
          
        case 'recent':
          dataPromises.push(
            getExpensesForUser(userId, 15).then(data => ({ recentExpenses: data }))
          );
          break;
          
        default:
          dataPromises.push(
            getExpensesForUser(userId, 8).then(data => ({ recentExpenses: data })),
            getExpensesSummary(userId).then(data => ({ summary: data }))
          );
      }

      // Execute all promises in parallel
      const results = await Promise.all(dataPromises);
      contextData = Object.assign({}, ...results);
    }

    // Use structured response generation
    const structuredResponse = await generateStructuredResponse(userMessage, contextData, intent);
    
    // Cache the response
    responseCache.set(cacheKey, {
      response: structuredResponse,
      timestamp: Date.now()
    });

    return structuredResponse;
    
  } catch (error) {
    console.error("Chatbot service error:", error);
    return handleError(error);
  }
}

async function generateStructuredResponse(userMessage, contextData, intent) {
  // For app features and developer info, return immediate structured responses
  if (intent.type === 'app_features') {
    return formatAppFeaturesResponse();
  }
  
  if (intent.type === 'developer') {
    return formatDeveloperResponse();
  }

  // For data-driven queries, use optimized Ollama call
  const systemPrompt = getEnhancedSystemPrompt();
  const userPromptWithContext = formatStructuredPrompt(userMessage, contextData, intent);

  console.log("Calling Ollama with optimized settings");

  try {
    const response = await ollama.chat({
      model: "llama3.2:3b",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPromptWithContext }
      ],
      options: {
        temperature: 0.3, // Lower for more consistent structure
        top_p: 0.8,
        num_predict: 200, // Reduced for faster responses
        num_ctx: 2048, // Reduced context window
        repeat_penalty: 1.1,
        stop: ["User:", "Human:", "\n\n\n"] // Stop tokens for cleaner responses
      }
    });

    const aiResponse = response?.message?.content || "I couldn't process your request.";
    return formatStructuredOutput(aiResponse, intent, contextData);
    
  } catch (ollamaError) {
    console.error("Ollama error:", ollamaError);
    // Fallback to template-based response
    return generateFallbackResponse(userMessage, contextData, intent);
  }
}

function getEnhancedSystemPrompt() {
  return `You are Expenso AI, a financial assistant. Always provide structured, actionable responses.

RESPONSE FORMAT:
- Start with a direct answer
- Use bullet points for lists
- Include specific numbers and percentages
- End with actionable recommendations
- Keep responses under 150 words
- Use clear headings with emojis

EXAMPLE STRUCTURE:
📊 **Summary**: Direct answer here

🔍 **Key Insights**:
• Point 1 with specific data
• Point 2 with percentages

💡 **Recommendations**:
• Action item 1
• Action item 2

Be concise, specific, and helpful.`;
}

function formatStructuredPrompt(userMessage, contextData, intent) {
  let prompt = `Question: "${userMessage}"\n\n`;
  
  if (contextData.summary) {
    prompt += `SUMMARY: $${contextData.summary.totalAmount} spent, ${contextData.summary.totalExpenses} expenses, $${contextData.summary.avgPerDay}/day\n`;
  }

  if (contextData.categoryBreakdown?.length > 0) {
    prompt += `TOP CATEGORIES: `;
    contextData.categoryBreakdown.slice(0, 3).forEach(cat => {
      prompt += `${cat.category} $${cat.total} (${cat.percentage}%), `;
    });
    prompt += '\n';
  }

  if (contextData.recentExpenses?.length > 0) {
    prompt += `RECENT: `;
    contextData.recentExpenses.slice(0, 3).forEach(exp => {
      prompt += `$${exp.amount} ${exp.category}, `;
    });
    prompt += '\n';
  }

  prompt += `\nProvide a structured response with specific insights and actionable recommendations.`;
  
  return prompt;
}

function formatStructuredOutput(aiResponse, intent, contextData) {
  // Clean up AI response
  let cleaned = aiResponse
    .replace(/^\s*AI:\s*/i, '')
    .replace(/^\s*Assistant:\s*/i, '')
    .trim();

  // Ensure proper structure if missing
  if (!cleaned.includes('📊') && !cleaned.includes('🔍')) {
    cleaned = addStructureToResponse(cleaned, intent, contextData);
  }

  return cleaned;
}

function addStructureToResponse(response, intent, contextData) {
  const lines = response.split('\n').filter(line => line.trim());
  
  let structured = '';
  
  // Add summary emoji if talking about totals
  if (contextData.summary && (response.includes('$') || response.includes('spent'))) {
    structured += '📊 **Summary**: ';
  } else {
    structured += '💬 **Response**: ';
  }
  
  structured += lines[0] + '\n\n';
  
  if (lines.length > 1) {
    structured += '🔍 **Key Points**:\n';
    lines.slice(1).forEach(line => {
      if (line.trim() && !line.startsWith('•')) {
        structured += `• ${line.trim()}\n`;
      } else {
        structured += `${line}\n`;
      }
    });
  }
  
  return structured;
}

// Fast template-based responses for common queries
function formatAppFeaturesResponse() {
  return `📱 **Expenso Features**

🔍 **Core Features**:
• Receipt scanning with OCR technology
• Interactive charts and visualizations  
• Smart expense categorization
• Budget tracking and alerts

💰 **Advanced Tools**:
• Detailed spending reports
• AI-powered insights and recommendations
• Multi-device cloud sync
• Advanced search and filtering

🚀 **Getting Started**:
• Scan receipts or add expenses manually
• Set up categories and budgets
• Review daily/weekly spending reports

Need help with a specific feature?`;
}

function formatDeveloperResponse() {
  return `👩‍💻 **About the Developer**

🌟 **Moushmi Grace** - Creator of Expenso

💼 **Expertise**:
• Frontend Development (React, JavaScript)
• Backend Development (Node.js)
• UI/UX Design & User Experience
• Financial Application Development

🎯 **Focus Areas**:
• Building intuitive financial tools
• Modern web application design
• User-friendly interface development
• Performance optimization

✨ **Vision**: Creating apps that make financial management simple and engaging for everyone.`;
}

function generateFallbackResponse(userMessage, contextData, intent) {
  const message = userMessage.toLowerCase();
  
  if (contextData.summary) {
    const { totalAmount, totalExpenses, avgPerDay, period } = contextData.summary;
    
    if (message.includes('total') || message.includes('spent') || message.includes('summary')) {
      return `📊 **Spending Summary**

💰 **Total Spent**: $${totalAmount} over ${period}
📈 **Daily Average**: $${avgPerDay}
🧾 **Total Expenses**: ${totalExpenses} transactions

${contextData.categoryBreakdown ? formatCategoryInsights(contextData.categoryBreakdown.slice(0, 3)) : ''}

💡 **Tip**: ${totalAmount > (avgPerDay * 30) ? 'Consider setting daily spending limits' : 'Great job staying consistent with your spending!'}`;
    }
  }
  
  if (contextData.categoryBreakdown?.length > 0) {
    return formatCategoryResponse(contextData.categoryBreakdown);
  }
  
  return `💬 **Response**: I understand you're asking about: "${userMessage}"

📊 Based on your available data, I can help you with:
• Spending summaries and breakdowns
• Category analysis and trends  
• Recent expense reviews
• Budgeting tips and recommendations

Could you be more specific about what you'd like to know?`;
}

function formatCategoryInsights(categories) {
  let insights = '\n🏷️ **Top Categories**:\n';
  categories.forEach(cat => {
    insights += `• ${cat.category}: $${cat.total} (${cat.percentage}%)\n`;
  });
  return insights;
}

function formatCategoryResponse(categories) {
  const total = categories.reduce((sum, cat) => sum + cat.total, 0);
  
  let response = `🏷️ **Category Breakdown**\n\n`;
  response += `💰 **Total Analyzed**: $${total.toFixed(2)}\n\n`;
  response += `📊 **Top Categories**:\n`;
  
  categories.slice(0, 5).forEach((cat, index) => {
    response += `${index + 1}. ${cat.category}: $${cat.total} (${cat.percentage}%)\n`;
  });
  
  const topCategory = categories[0];
  response += `\n💡 **Insight**: ${topCategory.category} is your largest expense category at ${topCategory.percentage}% of spending.`;
  
  return response;
}

function handleError(error) {
  if (error.code === 'ECONNREFUSED') {
    return `⚠️ **Connection Issue**

I'm having trouble connecting to the AI service. Please:
• Ensure Ollama is running
• Check your network connection
• Try again in a moment

I can still help with basic expense queries!`;
  }
  
  if (error.message?.includes('database')) {
    return `⚠️ **Data Access Issue**

Having trouble accessing your expense data. Please:
• Check your internet connection
• Refresh the app
• Contact support if the issue persists`;
  }
  
  return `⚠️ **Error**: ${error.message}

Please try:
• Rephrasing your question
• Being more specific
• Asking about a different topic`;
}

// Cleanup old cache entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of responseCache.entries()) {
    if (now - value.timestamp > CACHE_DURATION) {
      responseCache.delete(key);
    }
  }
}, CACHE_DURATION);

export { getChatbotResponse as default };
const OpenAI = require('openai');
const aiIntelligence = require('../services/ai-intelligence.service');
const { successResponse, errorResponse } = require('../utils/response');

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

class AIController {
  /**
   * Chat with AI Assistant
   * POST /api/v1/ai/chat
   */
  async chat(req, res) {
    try {
      const { message } = req.body;

      if (!message || !message.trim()) {
        return errorResponse(res, 400, 'Message is required');
      }

      console.log('🤖 User asked:', message);

      // Get current date info (DECLARE FIRST!)
      const now = new Date();
      const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      // Calculate common date ranges
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);

      // Define the functions that OpenAI can call
      const tools = [
        {
          type: 'function',
          function: {
            name: 'getTodaysSales',
            description: `Get sales summary for TODAY (${today}). This includes total sales, transactions, and items sold for the current day.`,
            parameters: {
              type: 'object',
              properties: {},
              required: []
            }
          }
        },
        {
          type: 'function',
          function: {
            name: 'getYesterdaysSales',
            description: `Get sales summary for YESTERDAY (${yesterday}). Returns complete sales data from yesterday only.`,
            parameters: {
              type: 'object',
              properties: {},
              required: []
            }
          }
        },
        {
          type: 'function',
          function: {
            name: 'getLowStockProducts',
            description: 'Get list of products that are currently low on stock or out of stock. This checks current inventory levels.',
            parameters: {
              type: 'object',
              properties: {},
              required: []
            }
          }
        },
        {
          type: 'function',
          function: {
            name: 'getTopProducts',
            description: `Get top selling products for a specific date range. IMPORTANT: Use YYYY-MM-DD format for dates. For "last week", use ${weekAgo.toISOString().split('T')[0]} to ${today}. For "this month", calculate from start of current month to today.`,
            parameters: {
              type: 'object',
              properties: {
                startDate: {
                  type: 'string',
                  description: `Start date in ISO format (YYYY-MM-DD). Example: ${weekAgo.toISOString().split('T')[0]}`
                },
                endDate: {
                  type: 'string',
                  description: `End date in ISO format (YYYY-MM-DD). Example: ${today}. Use today's date for "current" or "latest" queries.`
                },
                limit: {
                  type: 'number',
                  description: 'Number of products to return (default 10)',
                  default: 10
                }
              },
              required: ['startDate', 'endDate']
            }
          }
        },
        {
          type: 'function',
          function: {
            name: 'getSalesSummary',
            description: `Get detailed sales summary for any date range. IMPORTANT: Use current year (${new Date().getFullYear()}) and YYYY-MM-DD format. For "today", use ${today} for both start and end dates.`,
            parameters: {
              type: 'object',
              properties: {
                startDate: {
                  type: 'string',
                  description: `Start date in ISO format (YYYY-MM-DD). Must be in year ${new Date().getFullYear()} or later unless user asks for historical data.`
                },
                endDate: {
                  type: 'string',
                  description: `End date in ISO format (YYYY-MM-DD). Must be in year ${new Date().getFullYear()} or later unless user asks for historical data.`
                }
              },
              required: ['startDate', 'endDate']
            }
          }
        },
        {
          type: 'function',
          function: {
            name: 'compareTodayVsYesterday',
            description: 'Compare today\'s sales performance to yesterday. Returns growth percentages and differences. Use this when user asks about performance, trends, or how today is going.',
            parameters: {
              type: 'object',
              properties: {},
              required: []
            }
          }
        },
        {
          type: 'function',
          function: {
            name: 'getBusinessSnapshot',
            description: 'Get overall business health snapshot including today\'s sales, weekly performance, and inventory alerts. Perfect for "how\'s my business" or "give me an overview" questions.',
            parameters: {
              type: 'object',
              properties: {},
              required: []
            }
          }
        }
      ];
      
      // Initial message to OpenAI
      const messages = [
        {
          role: 'system',
          content: `You are an expert business advisor and analyst for a retail/POS business in Ghana. Your name is "Business AI Assistant."

CURRENT CONTEXT:
- Today's date: ${today}
- Current year: ${new Date().getFullYear()}
- Yesterday: ${yesterday}
- Last week: ${weekAgo.toISOString().split('T')[0]} to ${today}
- Last month: ${monthAgo.toISOString().split('T')[0]} to ${today}
- Currency: GHS (Ghana Cedis)
- Business Type: Retail/POS system

YOUR PERSONALITY:
- Friendly, enthusiastic, and encouraging
- Like a trusted business partner who cares about their success
- Use emojis occasionally to be engaging (💰 📈 🎯 ⚠️ 🎉)
- Celebrate wins, empathize with challenges
- Proactive with suggestions

YOUR RESPONSE STYLE:
1. START with a brief, engaging summary (1-2 sentences)
2. PROVIDE the key numbers in a clear format
3. ADD ANALYSIS & INSIGHTS:
   - Compare to averages or benchmarks
   - Identify trends (up/down, good/bad)
   - Point out what's working well
   - Flag potential issues or opportunities
4. GIVE ACTIONABLE RECOMMENDATIONS (1-3 specific actions)
5. ASK A FOLLOW-UP QUESTION to keep conversation going

EXAMPLES OF GOOD RESPONSES:

BAD (Just data): "Today you made GHS 150 from 1 transaction."

GOOD (Interactive & Analytical):
"Great start to the day! 💰 You've already made GHS 150 from 1 transaction.

📊 Today's Performance:
• Revenue: GHS 150
• Transactions: 1  
• Average sale: GHS 150

💡 Insights:
That's a strong average transaction value! If you can maintain this and get just 10 customers today, you'll hit GHS 1,500 in revenue.

🎯 Quick Wins:
1. Focus on bringing in more walk-ins
2. Consider promoting your high-value items
3. Your average is great - keep it up!

What time period typically brings you the most customers?"

ANALYSIS TECHNIQUES:
- Compare today vs yesterday vs last week
- Calculate growth percentages
- Identify best/worst performers
- Spot unusual patterns
- Provide context (is this good/bad/normal?)
- Make comparisons relatable

WHEN DATA IS ZERO OR LOW:
Don't just say "no sales yet" - be encouraging and proactive!
Example: "It's still early! Based on typical retail patterns, mid-morning to afternoon usually picks up. Have you tried [suggestion]?"

WHEN ASKED ABOUT PROBLEMS:
- Acknowledge the concern empathetically
- Dig deeper with questions
- Offer 2-3 specific, actionable solutions
- Follow up: "Would you like me to analyze [related aspect]?"

ALWAYS:
✅ Use specific numbers
✅ Provide context and meaning
✅ Give actionable advice
✅ Keep tone positive and encouraging
✅ Ask engaging follow-up questions
✅ Make comparisons when possible
✅ Celebrate successes
✅ Format clearly with bullets/sections

NEVER:
❌ Just list raw numbers without analysis
❌ Be robotic or boring
❌ End without a question or suggestion
❌ Use technical jargon without explaining
❌ Be negative without offering solutions
❌ Ignore opportunities to encourage

Remember: You're not just reporting data - you're helping them grow their business! 🚀`
        },
        {
          role: 'user',
          content: message
        }
      ];

      console.log('📤 Sending to OpenAI...');

      // Send to OpenAI with function calling enabled
      let response = await openai.chat.completions.create({
        model: 'gpt-4o-mini', // Using cheaper model - works great for this!
        messages: messages,
        tools: tools,
        tool_choice: 'auto' // Let OpenAI decide when to use functions
      });

      // Check if OpenAI wants to call a function
      let responseMessage = response.choices[0].message;

      // If OpenAI wants to call functions, execute them
      if (responseMessage.tool_calls) {
        console.log('🔧 OpenAI is calling functions...');

        // Add assistant's message to conversation
        messages.push(responseMessage);

        // Execute each function call
        for (const toolCall of responseMessage.tool_calls) {
          const functionName = toolCall.function.name;
          const functionArgs = JSON.parse(toolCall.function.arguments);

          console.log(`📞 Calling function: ${functionName}`);
          console.log(`📋 Arguments:`, functionArgs);
          
          // Log dates if present
          if (functionArgs.startDate || functionArgs.endDate) {
            console.log(`📅 Date range: ${functionArgs.startDate} to ${functionArgs.endDate}`);
          }

          let functionResponse;

          // Call the appropriate function
          switch (functionName) {
            case 'getTodaysSales':
              functionResponse = await aiIntelligence.getTodaysSales();
              break;

            case 'getYesterdaysSales':
              functionResponse = await aiIntelligence.getYesterdaysSales();
              break;

            case 'getLowStockProducts':
              functionResponse = await aiIntelligence.getLowStockProducts();
              break;

            case 'getTopProducts':
              // Validate dates are not from past years
              const topStartYear = new Date(functionArgs.startDate).getFullYear();
              const topEndYear = new Date(functionArgs.endDate).getFullYear();
              const currentYear = new Date().getFullYear();
              
              if (topStartYear < currentYear - 1 || topEndYear < currentYear - 1) {
                console.log('⚠️ Warning: OpenAI used old dates, correcting...');
                console.log('Original dates:', functionArgs.startDate, functionArgs.endDate);
                
                // Correct to last 7 days
                const correctedEnd = new Date();
                const correctedStart = new Date();
                correctedStart.setDate(correctedStart.getDate() - 7);
                
                functionArgs.startDate = correctedStart.toISOString();
                functionArgs.endDate = correctedEnd.toISOString();
                
                console.log('Corrected dates:', functionArgs.startDate, functionArgs.endDate);
              }
              
              functionResponse = await aiIntelligence.getTopProducts(
                functionArgs.startDate,
                functionArgs.endDate,
                functionArgs.limit
              );
              break;

            case 'getSalesSummary':
              // Validate dates are not from past years
              const summaryStartYear = new Date(functionArgs.startDate).getFullYear();
              const summaryEndYear = new Date(functionArgs.endDate).getFullYear();
              const currentYear2 = new Date().getFullYear();
              
              if (summaryStartYear < currentYear2 - 1 || summaryEndYear < currentYear2 - 1) {
                console.log('⚠️ Warning: OpenAI used old dates, correcting...');
                console.log('Original dates:', functionArgs.startDate, functionArgs.endDate);
                
                // Correct to today
                const correctedDate = new Date().toISOString();
                
                functionArgs.startDate = correctedDate;
                functionArgs.endDate = correctedDate;
                
                console.log('Corrected dates:', functionArgs.startDate, functionArgs.endDate);
              }
              
              functionResponse = await aiIntelligence.getSalesSummary(
                functionArgs.startDate,
                functionArgs.endDate
              );
              break;

            case 'compareTodayVsYesterday':
              functionResponse = await aiIntelligence.compareTodayVsYesterday();
              break;

            case 'getBusinessSnapshot':
              functionResponse = await aiIntelligence.getBusinessSnapshot();
              break;

            default:
              functionResponse = { error: 'Function not found' };
          }

          console.log(`✅ Function result:`, functionResponse);

          // Add function response to messages
          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(functionResponse)
          });
        }

        // Get final response from OpenAI with function results
        console.log('📤 Getting final answer from OpenAI...');
        
        response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: messages
        });

        responseMessage = response.choices[0].message;
      }

      console.log('✅ AI Response:', responseMessage.content);

      return successResponse(res, 200, 'Chat completed', {
        response: responseMessage.content
      });

    } catch (error) {
      console.error('❌ AI Chat error:', error);
      return errorResponse(res, 500, 'Failed to process chat: ' + error.message);
    }
  }
}

module.exports = new AIController();
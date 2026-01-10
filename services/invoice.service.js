const { PrismaClient } = require('@prisma/client');
const OpenAI = require('openai');

const prisma = new PrismaClient();

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Invoice Service
 * Uses OpenAI Vision API to extract invoice data from photos
 */
class InvoiceService {
  /**
   * Extract invoice data from image using OpenAI Vision API
   */
  async extractInvoiceData(base64Image) {
    try {
      console.log('🔍 Extracting invoice data with OpenAI Vision...');

      // Prepare the prompt for OpenAI
      const prompt = `You are an invoice data extraction expert. Analyze this invoice image carefully and extract ALL information in JSON format.

CRITICAL INSTRUCTIONS:
1. Extract EVERY product name EXACTLY as written (Tea, Tea Milk, Bolo, etc.)
2. Extract ALL quantities as integers
3. Extract ALL prices as decimal numbers (remove ₵ symbol)
4. Look for columns labeled: Product, Item, Description, Quantity, Qty, Price, Unit Price, Amount, Total
5. Be very careful to match the correct price with the correct product
6. If there are multiple columns, extract from the correct ones

Return this JSON format:
{
  "supplier": "Company name from top of invoice",
  "invoiceNumber": "Invoice number",
  "invoiceDate": "Date in YYYY-MM-DD format",
  "items": [
    {
      "name": "EXACT product name from invoice",
      "quantity": integer_number,
      "price": decimal_price_number
    }
  ],
  "subtotal": number,
  "tax": number,
  "total": number
}

EXAMPLE - If invoice shows:
Product: Tea, Quantity: 50, Price: ₵15.00

Then return:
{
  "items": [
    {
      "name": "Tea",
      "quantity": 50,
      "price": 15.00
    }
  ]
}

Return ONLY the JSON object, no markdown, no explanations.`;

      // Call OpenAI Vision API
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini", // Cheaper and faster model
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: prompt
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`
                }
              }
            ]
          }
        ],
        max_tokens: 1000,
        temperature: 0.1 // Low temperature for consistent extraction
      });

      console.log('✅ OpenAI response received');

      // Parse the response
      const content = response.choices[0].message.content;
      
      // Remove markdown code blocks if present
      const jsonContent = content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();

      const extractedData = JSON.parse(jsonContent);

      console.log('📋 Extracted invoice data:', {
        supplier: extractedData.supplier,
        itemCount: extractedData.items?.length || 0,
        total: extractedData.total
      });

      // Log each item for debugging
      if (extractedData.items) {
        console.log('📦 Extracted items:');
        extractedData.items.forEach((item, index) => {
          console.log(`  ${index + 1}. ${item.name || item.productName || 'NO NAME'} - Qty: ${item.quantity || 'NO QTY'} - Price: ${item.price || item.unitPrice || 'NO PRICE'}`);
        });
      }

      return extractedData;

    } catch (error) {
      console.error('❌ Invoice extraction error:', error);
      
      if (error.code === 'insufficient_quota') {
        throw new Error('OpenAI API quota exceeded. Please check your billing.');
      }
      
      if (error.message.includes('JSON')) {
        throw new Error('Failed to parse invoice data. Please try again with a clearer image.');
      }

      throw new Error(`Invoice extraction failed: ${error.message}`);
    }
  }

  /**
   * Save extracted invoice to inventory
   */
  async saveInvoiceToInventory({ supplier, invoiceNumber, invoiceDate, items, userId }) {
    try {
      console.log('💾 Saving invoice to inventory...');

      const results = {
        created: [],
        updated: [],
        errors: []
      };

      for (const item of items) {
        try {
          // Try to find product by name
          const product = await prisma.product.findFirst({
            where: {
              name: {
                contains: item.productName,
                mode: 'insensitive'
              },
              isActive: true
            }
          });

          if (product) {
            // Update existing product stock
            const newStock = product.currentStock + item.quantity;

            await prisma.product.update({
              where: { id: product.id },
              data: {
                currentStock: newStock
              }
            });

            // Log inventory change
            await prisma.inventoryLog.create({
              data: {
                productId: product.id,
                actionType: 'STOCK_IN',
                quantity: item.quantity,
                previousStock: product.currentStock,
                newStock: newStock,
                reason: `Invoice: ${invoiceNumber || 'N/A'}`,
                notes: `Supplier: ${supplier || 'Unknown'} | Unit Price: ₵${item.unitPrice}`,
                userId: userId
              }
            });

            results.updated.push({
              productId: product.id,
              productName: product.name,
              previousStock: product.currentStock,
              addedQuantity: item.quantity,
              newStock: newStock
            });

            console.log(`✅ Updated: ${product.name} (+${item.quantity})`);

          } else {
            // Product not found
            results.errors.push({
              productName: item.productName,
              reason: 'Product not found in system. Please create product first.'
            });

            console.log(`⚠️ Not found: ${item.productName}`);
          }

        } catch (itemError) {
          console.error(`❌ Error processing ${item.productName}:`, itemError);
          results.errors.push({
            productName: item.productName,
            reason: itemError.message
          });
        }
      }

      console.log('📊 Invoice processing complete:', {
        updated: results.updated.length,
        errors: results.errors.length
      });

      return {
        success: true,
        summary: {
          totalItems: items.length,
          updated: results.updated.length,
          errors: results.errors.length
        },
        results: results
      };

    } catch (error) {
      console.error('❌ Save invoice error:', error);
      throw error;
    }
  }
}

module.exports = new InvoiceService();
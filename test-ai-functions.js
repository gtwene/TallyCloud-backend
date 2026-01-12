const aiIntelligence = require('./services/ai-intelligence.service');

/**
 * Simple test file to verify AI Intelligence functions work
 * Run this with: node test-ai-functions.js
 */

async function testFunctions() {
  console.log('🧪 Testing AI Intelligence Functions...\n');
  console.log('='.repeat(60));

  try {
    // Test 1: Get today's sales
    console.log('\n📊 TEST 1: Today\'s Sales');
    console.log('-'.repeat(60));
    const todaysSales = await aiIntelligence.getTodaysSales();
    console.log('Today\'s Sales:', JSON.stringify(todaysSales, null, 2));

    // Test 2: Get low stock products
    console.log('\n📦 TEST 2: Low Stock Products');
    console.log('-'.repeat(60));
    const lowStock = await aiIntelligence.getLowStockProducts();
    console.log('Low Stock Products:', lowStock.length);
    if (lowStock.length > 0) {
      console.log('First 3:', JSON.stringify(lowStock.slice(0, 3), null, 2));
    } else {
      console.log('✅ No products are low on stock!');
    }

    // Test 3: Get top products (last 7 days)
    console.log('\n🏆 TEST 3: Top Products (Last 7 Days)');
    console.log('-'.repeat(60));
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const startDate = sevenDaysAgo.toISOString();
    const endDate = new Date().toISOString();
    
    const topProducts = await aiIntelligence.getTopProducts(startDate, endDate, 5);
    console.log('Top 5 Products:', JSON.stringify(topProducts, null, 2));

    console.log('\n' + '='.repeat(60));
    console.log('✅ ALL TESTS COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error('Error details:', error);
  } finally {
    // Close database connection
    const prisma = require('./config/database');
    await prisma.$disconnect();
  }
}

// Run the tests
testFunctions();
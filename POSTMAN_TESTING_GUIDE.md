# POS System - Complete Postman Testing Guide

## 📋 Table of Contents
1. [Setup](#setup)
2. [Environment Variables](#environment-variables)
3. [Testing Workflow](#testing-workflow)
4. [All Endpoints with Examples](#all-endpoints-with-examples)

---

## 🔧 Setup

### Step 1: Start the Server
```bash
cd pos-system
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

Server should be running at: `http://localhost:5000`

### Step 2: Create Postman Environment

In Postman, create a new environment called "POS System" with these variables:

| Variable | Initial Value | Current Value |
|----------|--------------|---------------|
| base_url | http://localhost:5000/api/v1 | http://localhost:5000/api/v1 |
| token | (empty) | (will be set after login) |
| user_id | (empty) | (will be set after login) |
| role_id | (empty) | (will be set) |
| category_id | (empty) | (will be set) |
| product_id | (empty) | (will be set) |
| tax_rule_id | (empty) | (will be set) |
| payment_method_id | (empty) | (will be set) |
| sale_id | (empty) | (will be set) |

---

## 🔐 Environment Variables

After each successful request, you'll save important IDs to environment variables for use in subsequent requests.

**Example: Save token after login**
```javascript
// In Postman Tests tab
var jsonData = pm.response.json();
pm.environment.set("token", jsonData.data.token);
pm.environment.set("user_id", jsonData.data.user.id);
```

---

## 🧪 Testing Workflow

Follow this order to test the complete system:

### Phase 1: Authentication & Setup
1. ✅ Health Check
2. ✅ Login (Get Token)
3. ✅ Get Profile
4. ✅ Get All Roles
5. ✅ Get Available Permissions

### Phase 2: Business Configuration
6. ✅ Get Business Config
7. ✅ Update Business Config
8. ✅ Get Business Types
9. ✅ Get Currencies

### Phase 3: User & Role Management
10. ✅ Create Custom Role
11. ✅ Create New User (Cashier)
12. ✅ Get All Users
13. ✅ Update User

### Phase 4: Product Setup
14. ✅ Create Category
15. ✅ Get All Categories
16. ✅ Create Product
17. ✅ Get All Products
18. ✅ Get Product by Barcode

### Phase 5: Tax & Payment Setup
19. ✅ Create Tax Rule
20. ✅ Assign Tax to Products
21. ✅ Get Payment Methods
22. ✅ Create Custom Payment Method

### Phase 6: Sales Operations
23. ✅ Open Cash Drawer
24. ✅ Process Sale (Single Payment)
25. ✅ Process Sale (Split Payment)
26. ✅ Get Sale by ID
27. ✅ Get All Sales
28. ✅ Get Sales Summary

### Phase 7: Inventory Management
29. ✅ Stock IN Operation
30. ✅ Stock OUT Operation
31. ✅ Get Inventory Logs
32. ✅ Get Low Stock Products
33. ✅ Get Inventory Summary

### Phase 8: Cash Drawer & Shift
34. ✅ Get Shift Summary
35. ✅ Cash IN Operation
36. ✅ Cash OUT Operation
37. ✅ Close Cash Drawer
38. ✅ Get Cash Drawer Logs

---

## 📝 All Endpoints with Examples

---

## 1️⃣ AUTHENTICATION

### 1.1 Health Check
**No Authentication Required**

```http
GET {{base_url}}/../../health
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "POS System API is running",
  "timestamp": "2024-01-02T10:30:00.000Z",
  "environment": "development"
}
```

---

### 1.2 Login (SUPER_ADMIN)
**No Authentication Required**

```http
POST {{base_url}}/auth/login
Content-Type: application/json

{
  "username": "superadmin",
  "password": "admin123"
}
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid-here",
      "email": "admin@pos.com",
      "username": "superadmin",
      "firstName": "Super",
      "lastName": "Admin",
      "role": {
        "id": "role-uuid",
        "name": "SUPER_ADMIN",
        "permissions": [...]
      }
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Postman Tests (Save token):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success) {
    pm.environment.set("token", jsonData.data.token);
    pm.environment.set("user_id", jsonData.data.user.id);
    console.log("✅ Token saved:", jsonData.data.token);
}
```

---

### 1.3 Get Profile
**Authentication Required**

```http
GET {{base_url}}/auth/profile
Authorization: Bearer {{token}}
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "user": {
      "id": "uuid",
      "email": "admin@pos.com",
      "username": "superadmin",
      "firstName": "Super",
      "lastName": "Admin",
      "phone": "0200000000",
      "isActive": true,
      "role": {
        "id": "role-uuid",
        "name": "SUPER_ADMIN",
        "permissions": [...]
      }
    }
  }
}
```

---

### 1.4 Register New User
**Authentication Required (SUPER_ADMIN/ADMIN)**

```http
POST {{base_url}}/auth/register
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "email": "cashier@pos.com",
  "username": "cashier1",
  "password": "cashier123",
  "firstName": "John",
  "lastName": "Cashier",
  "phone": "0244000000",
  "roleId": "{{role_id}}"
}
```

---

### 1.5 Change Password
**Authentication Required**

```http
POST {{base_url}}/auth/change-password
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "currentPassword": "admin123",
  "newPassword": "newpassword123"
}
```

---

## 2️⃣ ROLE MANAGEMENT

### 2.1 Get Available Permissions
**Authentication Required (SUPER_ADMIN)**

```http
GET {{base_url}}/roles/permissions/available
Authorization: Bearer {{token}}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Permissions retrieved successfully",
  "data": {
    "permissions": [
      {
        "name": "manage_users",
        "description": "Create, update, and delete users"
      },
      {
        "name": "manage_products",
        "description": "Create, update, and delete products"
      }
    ]
  }
}
```

---

### 2.2 Get All Roles
**Authentication Required (SUPER_ADMIN)**

```http
GET {{base_url}}/roles?page=1&limit=10
Authorization: Bearer {{token}}
```

**Postman Tests (Save first role ID):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success && jsonData.data.roles.length > 0) {
    pm.environment.set("role_id", jsonData.data.roles[0].id);
    console.log("✅ Role ID saved:", jsonData.data.roles[0].id);
}
```

---

### 2.3 Create Custom Role
**Authentication Required (SUPER_ADMIN)**

```http
POST {{base_url}}/roles
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "name": "STORE_MANAGER",
  "description": "Store manager with product and inventory access",
  "permissions": [
    "manage_products",
    "manage_categories",
    "manage_inventory",
    "view_reports",
    "process_sales"
  ]
}
```

**Postman Tests (Save new role ID):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success) {
    pm.environment.set("custom_role_id", jsonData.data.role.id);
    console.log("✅ Custom Role ID saved:", jsonData.data.role.id);
}
```

---

### 2.4 Update Role
**Authentication Required (SUPER_ADMIN)**

```http
PUT {{base_url}}/roles/{{custom_role_id}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "description": "Updated description for store manager",
  "permissions": [
    "manage_products",
    "manage_categories",
    "manage_inventory",
    "view_reports",
    "process_sales",
    "manage_cash_drawer"
  ]
}
```

---

### 2.5 Get Role by ID
**Authentication Required (SUPER_ADMIN)**

```http
GET {{base_url}}/roles/{{role_id}}
Authorization: Bearer {{token}}
```

---

### 2.6 Delete Role
**Authentication Required (SUPER_ADMIN)**

```http
DELETE {{base_url}}/roles/{{custom_role_id}}
Authorization: Bearer {{token}}
```

---

## 3️⃣ USER MANAGEMENT

### 3.1 Create User
**Authentication Required (SUPER_ADMIN/ADMIN)**

```http
POST {{base_url}}/users
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "email": "manager@pos.com",
  "username": "manager1",
  "password": "manager123",
  "firstName": "Jane",
  "lastName": "Manager",
  "phone": "0244111111",
  "roleId": "{{role_id}}",
  "isActive": true
}
```

**Postman Tests (Save new user ID):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success) {
    pm.environment.set("new_user_id", jsonData.data.user.id);
    console.log("✅ User ID saved:", jsonData.data.user.id);
}
```

---

### 3.2 Get All Users
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/users?page=1&limit=10&search=manager&isActive=true
Authorization: Bearer {{token}}
```

---

### 3.3 Get User by ID
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/users/{{new_user_id}}
Authorization: Bearer {{token}}
```

---

### 3.4 Update User
**Authentication Required (SUPER_ADMIN/ADMIN)**

```http
PUT {{base_url}}/users/{{new_user_id}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "firstName": "Jane Updated",
  "phone": "0244222222"
}
```

---

### 3.5 Toggle User Status
**Authentication Required (SUPER_ADMIN/ADMIN)**

```http
PATCH {{base_url}}/users/{{new_user_id}}/toggle-status
Authorization: Bearer {{token}}
```

---

### 3.6 Delete User
**Authentication Required (SUPER_ADMIN)**

```http
DELETE {{base_url}}/users/{{new_user_id}}
Authorization: Bearer {{token}}
```

---

## 4️⃣ BUSINESS CONFIGURATION

### 4.1 Get Business Config
**Authentication Required**

```http
GET {{base_url}}/business
Authorization: Bearer {{token}}
```

---

### 4.2 Update Business Config
**Authentication Required (SUPER_ADMIN)**

```http
PUT {{base_url}}/business
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "businessName": "Godfrey's Coffee Shop",
  "businessType": "COFFEE_SHOP",
  "email": "info@godfreyshop.com",
  "phone": "0200123456",
  "address": "123 Kumasi Main Street",
  "city": "Kumasi",
  "state": "Ashanti",
  "country": "Ghana",
  "currency": "GHS",
  "timezone": "Africa/Accra",
  "dateFormat": "DD/MM/YYYY",
  "timeFormat": "12h",
  "allowNegativeInventory": false,
  "lowStockAlert": true,
  "lowStockThreshold": 10,
  "enableLoyaltyProgram": false,
  "enableTipping": true
}
```

---

### 4.3 Get Business Types
**Authentication Required**

```http
GET {{base_url}}/business/types
Authorization: Bearer {{token}}
```

---

### 4.4 Get Currencies
**Authentication Required**

```http
GET {{base_url}}/business/currencies
Authorization: Bearer {{token}}
```

---

### 4.5 Get Timezones
**Authentication Required**

```http
GET {{base_url}}/business/timezones
Authorization: Bearer {{token}}
```

---

### 4.6 Get Date Formats
**Authentication Required**

```http
GET {{base_url}}/business/date-formats
Authorization: Bearer {{token}}
```

---

### 4.7 Get Time Formats
**Authentication Required**

```http
GET {{base_url}}/business/time-formats
Authorization: Bearer {{token}}
```

---

### 4.8 Reset Business Config
**Authentication Required (SUPER_ADMIN)**

```http
POST {{base_url}}/business/reset
Authorization: Bearer {{token}}
```

---

## 5️⃣ CATEGORY MANAGEMENT

### 5.1 Create Category
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/categories
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "name": "Beverages",
  "description": "Hot and cold beverages",
  "icon": "☕",
  "color": "#FF5733",
  "sortOrder": 1,
  "isActive": true
}
```

**Postman Tests (Save category ID):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success) {
    pm.environment.set("category_id", jsonData.data.category.id);
    console.log("✅ Category ID saved:", jsonData.data.category.id);
}
```

---

### 5.2 Create Subcategory
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/categories
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "name": "Hot Drinks",
  "description": "Coffee, Tea, Hot Chocolate",
  "icon": "🔥",
  "color": "#E74C3C",
  "sortOrder": 1,
  "parentId": "{{category_id}}",
  "isActive": true
}
```

---

### 5.3 Get All Categories
**Authentication Required**

```http
GET {{base_url}}/categories?includeInactive=false
Authorization: Bearer {{token}}
```

---

### 5.4 Get Category Tree
**Authentication Required**

```http
GET {{base_url}}/categories/tree/all
Authorization: Bearer {{token}}
```

---

### 5.5 Get Category by ID
**Authentication Required**

```http
GET {{base_url}}/categories/{{category_id}}
Authorization: Bearer {{token}}
```

---

### 5.6 Update Category
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
PUT {{base_url}}/categories/{{category_id}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "description": "Updated beverages description",
  "color": "#3498DB"
}
```

---

### 5.7 Delete Category
**Authentication Required (SUPER_ADMIN/ADMIN)**

```http
DELETE {{base_url}}/categories/{{category_id}}
Authorization: Bearer {{token}}
```

---

## 6️⃣ PRODUCT MANAGEMENT

### 6.1 Create Product
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/products
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "name": "Espresso",
  "description": "Strong black coffee",
  "sku": "ESP001",
  "barcode": "1234567890123",
  "categoryId": "{{category_id}}",
  "basePrice": 5.00,
  "costPrice": 2.00,
  "sellingPrice": 5.00,
  "hasVariants": false,
  "trackInventory": true,
  "currentStock": 100,
  "minStock": 10,
  "reorderPoint": 15,
  "reorderQty": 50,
  "unit": "cup",
  "taxable": true,
  "isActive": true,
  "isFeatured": true,
  "image": "https://example.com/espresso.jpg"
}
```

**Postman Tests (Save product ID):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success) {
    pm.environment.set("product_id", jsonData.data.product.id);
    console.log("✅ Product ID saved:", jsonData.data.product.id);
}
```

---

### 6.2 Create Product with Variants
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/products
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "name": "Latte",
  "description": "Coffee with steamed milk",
  "sku": "LAT001",
  "barcode": "1234567890124",
  "categoryId": "{{category_id}}",
  "basePrice": 8.00,
  "costPrice": 3.00,
  "sellingPrice": 8.00,
  "hasVariants": true,
  "trackInventory": true,
  "currentStock": 0,
  "minStock": 5,
  "unit": "cup",
  "taxable": true,
  "isActive": true
}
```

---

### 6.3 Get All Products
**Authentication Required**

```http
GET {{base_url}}/products?page=1&limit=10&search=espresso&categoryId={{category_id}}&isActive=true
Authorization: Bearer {{token}}
```

---

### 6.4 Get Product by ID
**Authentication Required**

```http
GET {{base_url}}/products/{{product_id}}
Authorization: Bearer {{token}}
```

---

### 6.5 Get Product by Barcode
**Authentication Required**

```http
GET {{base_url}}/products/barcode/1234567890123
Authorization: Bearer {{token}}
```

---

### 6.6 Get Low Stock Products
**Authentication Required**

```http
GET {{base_url}}/products/stock/low
Authorization: Bearer {{token}}
```

---

### 6.7 Update Product
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
PUT {{base_url}}/products/{{product_id}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "sellingPrice": 6.00,
  "currentStock": 150,
  "isFeatured": false
}
```

---

### 6.8 Delete Product
**Authentication Required (SUPER_ADMIN/ADMIN)**

```http
DELETE {{base_url}}/products/{{product_id}}
Authorization: Bearer {{token}}
```

---

## 7️⃣ TAX RULES MANAGEMENT

### 7.1 Get Tax Types
**Authentication Required**

```http
GET {{base_url}}/tax-rules/types/available
Authorization: Bearer {{token}}
```

---

### 7.2 Create Tax Rule (VAT)
**Authentication Required (SUPER_ADMIN)**

```http
POST {{base_url}}/tax-rules
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "name": "VAT",
  "description": "Value Added Tax",
  "taxType": "VAT",
  "rate": 12.5,
  "isActive": true,
  "applyToAll": false
}
```

**Postman Tests (Save tax rule ID):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success) {
    pm.environment.set("tax_rule_id", jsonData.data.taxRule.id);
    console.log("✅ Tax Rule ID saved:", jsonData.data.taxRule.id);
}
```

---

### 7.3 Create Tax Rule (NHIL)
**Authentication Required (SUPER_ADMIN)**

```http
POST {{base_url}}/tax-rules
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "name": "NHIL",
  "description": "National Health Insurance Levy",
  "taxType": "NHIL",
  "rate": 2.5,
  "isActive": true,
  "applyToAll": false
}
```

---

### 7.4 Get All Tax Rules
**Authentication Required**

```http
GET {{base_url}}/tax-rules?includeInactive=false
Authorization: Bearer {{token}}
```

---

### 7.5 Get Tax Rule by ID
**Authentication Required**

```http
GET {{base_url}}/tax-rules/{{tax_rule_id}}
Authorization: Bearer {{token}}
```

---

### 7.6 Assign Tax to Products
**Authentication Required (SUPER_ADMIN)**

```http
POST {{base_url}}/tax-rules/{{tax_rule_id}}/assign
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productIds": ["{{product_id}}"]
}
```

---

### 7.7 Remove Tax from Products
**Authentication Required (SUPER_ADMIN)**

```http
POST {{base_url}}/tax-rules/{{tax_rule_id}}/remove
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productIds": ["{{product_id}}"]
}
```

---

### 7.8 Calculate Product Tax
**Authentication Required**

```http
POST {{base_url}}/tax-rules/calculate
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": "{{product_id}}",
  "amount": 100.00
}
```

---

### 7.9 Update Tax Rule
**Authentication Required (SUPER_ADMIN)**

```http
PUT {{base_url}}/tax-rules/{{tax_rule_id}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "rate": 15.0,
  "description": "Updated VAT rate"
}
```

---

### 7.10 Delete Tax Rule
**Authentication Required (SUPER_ADMIN)**

```http
DELETE {{base_url}}/tax-rules/{{tax_rule_id}}
Authorization: Bearer {{token}}
```

---

## 8️⃣ PAYMENT METHODS MANAGEMENT

### 8.1 Get Payment Method Templates
**Authentication Required (SUPER_ADMIN)**

```http
GET {{base_url}}/payment-methods/templates/all
Authorization: Bearer {{token}}
```

---

### 8.2 Get All Payment Methods
**Authentication Required**

```http
GET {{base_url}}/payment-methods?includeInactive=false
Authorization: Bearer {{token}}
```

**Postman Tests (Save payment method IDs):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success && jsonData.data.paymentMethods.length > 0) {
    // Find CASH payment method
    var cashMethod = jsonData.data.paymentMethods.find(pm => pm.name === "CASH");
    if (cashMethod) {
        pm.environment.set("cash_payment_id", cashMethod.id);
        console.log("✅ Cash Payment ID saved:", cashMethod.id);
    }
    
    // Find CARD payment method
    var cardMethod = jsonData.data.paymentMethods.find(pm => pm.name === "CARD");
    if (cardMethod) {
        pm.environment.set("card_payment_id", cardMethod.id);
        console.log("✅ Card Payment ID saved:", cardMethod.id);
    }
    
    // Find MOBILE_MONEY payment method
    var mobileMethod = jsonData.data.paymentMethods.find(pm => pm.name === "MOBILE_MONEY");
    if (mobileMethod) {
        pm.environment.set("mobile_payment_id", mobileMethod.id);
        console.log("✅ Mobile Money Payment ID saved:", mobileMethod.id);
    }
}
```

---

### 8.3 Create Custom Payment Method
**Authentication Required (SUPER_ADMIN)**

```http
POST {{base_url}}/payment-methods
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "name": "CREDIT",
  "description": "Customer credit/account",
  "icon": "💳",
  "isActive": true,
  "sortOrder": 5,
  "requiresReference": true,
  "config": {
    "maxCreditLimit": 1000.00,
    "requiresApproval": true
  }
}
```

---

### 8.4 Get Payment Method by ID
**Authentication Required**

```http
GET {{base_url}}/payment-methods/{{cash_payment_id}}
Authorization: Bearer {{token}}
```

---

### 8.5 Update Payment Method
**Authentication Required (SUPER_ADMIN)**

```http
PUT {{base_url}}/payment-methods/{{cash_payment_id}}
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "description": "Cash payment (updated)",
  "sortOrder": 1
}
```

---

### 8.6 Delete Payment Method
**Authentication Required (SUPER_ADMIN)**

```http
DELETE {{base_url}}/payment-methods/{{custom_payment_id}}
Authorization: Bearer {{token}}
```

---

## 9️⃣ SALES / POS OPERATIONS

### 9.1 Process Sale (Single Payment - Cash)
**Authentication Required**

```http
POST {{base_url}}/sales
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "items": [
    {
      "productId": "{{product_id}}",
      "quantity": 2,
      "unitPrice": 5.00
    }
  ],
  "payments": [
    {
      "paymentMethodId": "{{cash_payment_id}}",
      "amount": 15.00
    }
  ],
  "tipAmount": 0,
  "customerName": "John Doe",
  "customerPhone": "0200111222",
  "notes": "Customer requested extra hot"
}
```

**Postman Tests (Save sale ID):**
```javascript
var jsonData = pm.response.json();
if (jsonData.success) {
    pm.environment.set("sale_id", jsonData.data.sale.id);
    console.log("✅ Sale ID saved:", jsonData.data.sale.id);
    console.log("Receipt Number:", jsonData.data.sale.receiptNumber);
}
```

---

### 9.2 Process Sale (Split Payment - Cash + Card)
**Authentication Required**

```http
POST {{base_url}}/sales
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "items": [
    {
      "productId": "{{product_id}}",
      "quantity": 3,
      "unitPrice": 5.00
    },
    {
      "productId": "{{product_id}}",
      "quantity": 1,
      "unitPrice": 8.00
    }
  ],
  "payments": [
    {
      "paymentMethodId": "{{cash_payment_id}}",
      "amount": 10.00
    },
    {
      "paymentMethodId": "{{card_payment_id}}",
      "amount": 20.00
    }
  ],
  "tipAmount": 2.00,
  "customerName": "Jane Smith",
  "customerPhone": "0244333444"
}
```

---

### 9.3 Process Sale (Mobile Money Payment)
**Authentication Required**

```http
POST {{base_url}}/sales
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "items": [
    {
      "productId": "{{product_id}}",
      "quantity": 1,
      "unitPrice": 5.00
    }
  ],
  "payments": [
    {
      "paymentMethodId": "{{mobile_payment_id}}",
      "amount": 10.00,
      "reference": "MM-20240102-12345",
      "notes": "MTN Mobile Money"
    }
  ],
  "customerName": "Kwame Mensah",
  "customerPhone": "0244555666"
}
```

---

### 9.4 Process Sale with Manual Discount
**Authentication Required**

```http
POST {{base_url}}/sales
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "items": [
    {
      "productId": "{{product_id}}",
      "quantity": 5,
      "unitPrice": 5.00
    }
  ],
  "payments": [
    {
      "paymentMethodId": "{{cash_payment_id}}",
      "amount": 30.00
    }
  ],
  "manualDiscount": 5.00,
  "tipAmount": 0,
  "customerName": "Regular Customer",
  "notes": "5 GHS discount for bulk purchase"
}
```

---

### 9.5 Get All Sales
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/sales?page=1&limit=10&paymentStatus=COMPLETED
Authorization: Bearer {{token}}
```

---

### 9.6 Get Sales with Date Filter
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/sales?startDate=2024-01-01&endDate=2024-12-31&cashierId={{user_id}}
Authorization: Bearer {{token}}
```

---

### 9.7 Search Sales
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/sales?search=RCT-20240102
Authorization: Bearer {{token}}
```

---

### 9.8 Get Sale by ID
**Authentication Required**

```http
GET {{base_url}}/sales/{{sale_id}}
Authorization: Bearer {{token}}
```

---

### 9.9 Get Sales Summary
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/sales/summary/stats?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer {{token}}
```

---

### 9.10 Get Today's Sales Summary
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/sales/summary/stats?startDate={{$isoTimestamp}}&cashierId={{user_id}}
Authorization: Bearer {{token}}
```

---

## 🔟 INVENTORY MANAGEMENT

### 10.1 Stock IN Operation
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/inventory/adjust
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": "{{product_id}}",
  "actionType": "STOCK_IN",
  "quantity": 50,
  "reason": "New stock delivery",
  "notes": "Supplier: ABC Coffee Beans Ltd"
}
```

---

### 10.2 Stock OUT Operation
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/inventory/adjust
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": "{{product_id}}",
  "actionType": "STOCK_OUT",
  "quantity": 5,
  "reason": "Internal use/testing",
  "notes": "Staff training samples"
}
```

---

### 10.3 Damaged Stock
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/inventory/adjust
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": "{{product_id}}",
  "actionType": "DAMAGED",
  "quantity": 3,
  "reason": "Damaged during delivery",
  "notes": "Broken packaging"
}
```

---

### 10.4 Expired Stock
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/inventory/adjust
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": "{{product_id}}",
  "actionType": "EXPIRED",
  "quantity": 2,
  "reason": "Expired product",
  "notes": "Expiry date: 01/01/2024"
}
```

---

### 10.5 Stock Adjustment (Set to specific quantity)
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
POST {{base_url}}/inventory/adjust
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": "{{product_id}}",
  "actionType": "ADJUSTMENT",
  "quantity": 75,
  "reason": "Physical count adjustment",
  "notes": "After monthly stocktake"
}
```

---

### 10.6 Get Inventory Logs
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/inventory/logs?page=1&limit=10&productId={{product_id}}
Authorization: Bearer {{token}}
```

---

### 10.7 Get Inventory Logs by Action Type
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/inventory/logs?actionType=STOCK_IN&startDate=2024-01-01
Authorization: Bearer {{token}}
```

---

### 10.8 Get Inventory Summary
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/inventory/summary
Authorization: Bearer {{token}}
```

---

### 10.9 Get Products Needing Reorder
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/inventory/reorder
Authorization: Bearer {{token}}
```

---

### 10.10 Get Stock Movement Report
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/inventory/movement?startDate=2024-01-01&endDate=2024-12-31&productId={{product_id}}
Authorization: Bearer {{token}}
```

---

## 1️⃣1️⃣ CASH DRAWER MANAGEMENT

### 11.1 Get Drawer Status
**Authentication Required**

```http
GET {{base_url}}/cash-drawer/status
Authorization: Bearer {{token}}
```

---

### 11.2 Open Cash Drawer (Start Shift)
**Authentication Required**

```http
POST {{base_url}}/cash-drawer/open
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "openingAmount": 100.00,
  "notes": "Starting shift with 100 GHS"
}
```

---

### 11.3 Get Current Shift Summary
**Authentication Required**

```http
GET {{base_url}}/cash-drawer/shift-summary
Authorization: Bearer {{token}}
```

---

### 11.4 Cash IN Operation
**Authentication Required**

```http
POST {{base_url}}/cash-drawer/cash-movement
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "actionType": "CASH_IN",
  "amount": 50.00,
  "reason": "Float top-up",
  "notes": "Added more change for busy period"
}
```

---

### 11.5 Cash OUT Operation
**Authentication Required**

```http
POST {{base_url}}/cash-drawer/cash-movement
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "actionType": "CASH_OUT",
  "amount": 30.00,
  "reason": "Petty cash withdrawal",
  "notes": "Purchased office supplies"
}
```

---

### 11.6 Close Cash Drawer (End Shift)
**Authentication Required**

```http
POST {{base_url}}/cash-drawer/close
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "closingAmount": 250.00,
  "actualAmount": 248.50,
  "notes": "Small variance due to cash rounding"
}
```

**Note:** 
- `closingAmount`: Expected amount based on opening + sales + cash in - cash out
- `actualAmount`: Actual cash counted in drawer
- `variance`: System will calculate (actualAmount - closingAmount)

---

### 11.7 Get Cash Drawer Logs
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/cash-drawer/logs?page=1&limit=10&userId={{user_id}}
Authorization: Bearer {{token}}
```

---

### 11.8 Get Cash Drawer Logs by Action
**Authentication Required (SUPER_ADMIN/ADMIN/MANAGER)**

```http
GET {{base_url}}/cash-drawer/logs?actionType=CLOSE&startDate=2024-01-01
Authorization: Bearer {{token}}
```

---

## 🎯 COMPLETE TESTING SCENARIOS

### Scenario 1: Complete Cashier Workflow
```
1. Login as SUPER_ADMIN
2. Create a CASHIER user
3. Logout
4. Login as CASHIER
5. Open Cash Drawer (100 GHS)
6. Get Drawer Status (should show OPEN)
7. Process 3-5 sales with different payment methods
8. Get Shift Summary
9. Close Cash Drawer
10. Get Drawer Status (should show CLOSED)
```

---

### Scenario 2: Complete Inventory Workflow
```
1. Login as SUPER_ADMIN/MANAGER
2. Create Category (Beverages)
3. Create Product (Espresso, Stock: 100)
4. Process Sale (Sell 5 Espressos)
5. Check Product (Stock should be 95)
6. Stock IN (Add 50)
7. Check Product (Stock should be 145)
8. Mark 3 as Damaged
9. Check Product (Stock should be 142)
10. Get Inventory Logs (See all movements)
11. Get Inventory Summary
```

---

### Scenario 3: Complete Business Setup
```
1. Login as SUPER_ADMIN
2. Update Business Config (Coffee Shop)
3. Create Categories (Beverages, Food, Merchandise)
4. Create Products in each category
5. Create Tax Rules (VAT 12.5%, NHIL 2.5%)
6. Assign taxes to all products
7. Verify Payment Methods exist
8. Create custom role (STORE_MANAGER)
9. Create users for each role
10. Test sales with new users
```

---

### Scenario 4: Sales & Reporting
```
1. Open Cash Drawer
2. Process 10 sales with various:
   - Different products
   - Different quantities
   - Different payment methods
   - Some with tips
   - Some with discounts
3. Get Sales Summary (today)
4. Get All Sales (with filters)
5. Get Inventory Summary
6. Get Low Stock Products
7. Close Cash Drawer
8. Verify variance
```

---

## 🔍 Common Test Cases

### Test Invalid Scenarios

#### 1. Insufficient Stock
```http
POST {{base_url}}/sales
{
  "items": [
    {
      "productId": "{{product_id}}",
      "quantity": 999999,
      "unitPrice": 5.00
    }
  ],
  "payments": [...]
}
```
**Expected:** 400 Error - "Insufficient stock"

---

#### 2. Invalid Payment Amount
```http
POST {{base_url}}/sales
{
  "items": [{...}],  // Total: 50 GHS
  "payments": [
    {
      "paymentMethodId": "{{cash_payment_id}}",
      "amount": 30.00  // Less than total
    }
  ]
}
```
**Expected:** 400 Error - "Insufficient payment"

---

#### 3. Close Drawer When Not Open
```http
POST {{base_url}}/cash-drawer/close
{
  "closingAmount": 100,
  "actualAmount": 100
}
```
**Expected:** 400 Error - "No open cash drawer found"

---

#### 4. Duplicate Category Name
```http
POST {{base_url}}/categories
{
  "name": "Beverages"  // Already exists
}
```
**Expected:** 400 Error - "Category name already exists"

---

## 📊 Expected Response Structure

All successful responses follow this format:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    // Response data here
  }
}
```

All error responses follow this format:
```json
{
  "success": false,
  "message": "Error message here",
  "errors": [  // Optional, for validation errors
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

---

## 🎓 Tips for Testing

1. **Save IDs**: Always save important IDs (token, product_id, etc.) in environment variables
2. **Test Order**: Follow the testing workflow order for best results
3. **Check Status Codes**: 
   - 200 = Success
   - 201 = Created
   - 400 = Bad Request
   - 401 = Unauthorized
   - 403 = Forbidden
   - 404 = Not Found
   - 500 = Server Error
4. **Use Collections**: Organize endpoints into Postman collections
5. **Environment**: Create separate environments for dev/staging/prod
6. **Test Scripts**: Add test scripts to validate responses automatically

---

## ✅ Testing Checklist

- [ ] Authentication works (login, get profile, change password)
- [ ] Roles can be created and managed
- [ ] Users can be created with different roles
- [ ] Business config can be updated
- [ ] Categories can be created (including subcategories)
- [ ] Products can be created and managed
- [ ] Tax rules can be created and assigned
- [ ] Payment methods work
- [ ] Sales can be processed (single payment)
- [ ] Sales can be processed (split payment)
- [ ] Inventory updates after sales
- [ ] Stock adjustments work
- [ ] Cash drawer can open/close
- [ ] Shift summary calculates correctly
- [ ] All reports return data
- [ ] Error handling works properly
- [ ] Validation catches invalid data
- [ ] Unauthorized access is blocked

---

## 🎉 You're Ready!

This guide covers **100% of the POS system API**. Follow the workflow, test each endpoint, and you'll have a fully functional backend ready for frontend integration!

**Happy Testing!** 🚀
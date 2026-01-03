# Configurable POS System - API Documentation

## 🎯 Overview
A fully configurable Point of Sale system that can be adapted for various business types (Coffee Shops, Boba Tea, Supermarkets, Pharmacies, etc.) through SUPER_ADMIN configuration - **NO CODE CHANGES NEEDED**.

## 🚀 Base URL
```
http://localhost:5000/api/v1
```

## 🔐 Authentication
All endpoints (except login and register) require JWT Bearer token:
```
Authorization: Bearer <your-jwt-token>
```

---

## 📋 **MODULES COMPLETED**

### ✅ 1. Authentication Module
### ✅ 2. User & Role Management
### ✅ 3. Business Configuration
### ✅ 4. Category Management
### ✅ 5. Product Management
### ✅ 6. Tax Rules Management
### ✅ 7. Payment Methods Management

---

## 🔑 1. AUTHENTICATION

### Register User
```http
POST /auth/register
```
**Body:**
```json
{
  "email": "user@example.com",
  "username": "username",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "0200000000",
  "roleId": "role-uuid-here"
}
```

### Login
```http
POST /auth/login
```
**Body:**
```json
{
  "username": "superadmin",
  "password": "admin123"
}
```

### Get Profile
```http
GET /auth/profile
```
**Auth Required:** Yes

### Change Password
```http
POST /auth/change-password
```
**Body:**
```json
{
  "currentPassword": "oldpass",
  "newPassword": "newpass"
}
```
**Auth Required:** Yes

### Logout
```http
POST /auth/logout
```
**Auth Required:** Yes

---

## 👥 2. USER MANAGEMENT

### Create User
```http
POST /users
```
**Access:** SUPER_ADMIN, ADMIN
**Body:**
```json
{
  "email": "cashier@pos.com",
  "username": "cashier1",
  "password": "password123",
  "firstName": "Jane",
  "lastName": "Smith",
  "phone": "0244000000",
  "roleId": "cashier-role-uuid",
  "isActive": true
}
```

### Get All Users
```http
GET /users?page=1&limit=10&search=john&roleId=uuid&isActive=true
```
**Access:** SUPER_ADMIN, ADMIN, MANAGER

### Get User by ID
```http
GET /users/:id
```
**Access:** SUPER_ADMIN, ADMIN, MANAGER

### Update User
```http
PUT /users/:id
```
**Access:** SUPER_ADMIN, ADMIN

### Delete User
```http
DELETE /users/:id
```
**Access:** SUPER_ADMIN only

### Toggle User Status
```http
PATCH /users/:id/toggle-status
```
**Access:** SUPER_ADMIN, ADMIN

---

## 🎭 3. ROLE MANAGEMENT

### Create Role
```http
POST /roles
```
**Access:** SUPER_ADMIN only
**Body:**
```json
{
  "name": "STORE_MANAGER",
  "description": "Store manager role",
  "permissions": [
    "manage_products",
    "manage_inventory",
    "view_reports",
    "process_sales"
  ]
}
```

### Get All Roles
```http
GET /roles?page=1&limit=10
```
**Access:** SUPER_ADMIN only

### Get Role by ID
```http
GET /roles/:id
```
**Access:** SUPER_ADMIN only

### Update Role
```http
PUT /roles/:id
```
**Access:** SUPER_ADMIN only

### Delete Role
```http
DELETE /roles/:id
```
**Access:** SUPER_ADMIN only

### Get Available Permissions
```http
GET /roles/permissions/available
```
**Access:** SUPER_ADMIN only
**Response:**
```json
{
  "permissions": [
    { "name": "manage_users", "description": "Create, update, and delete users" },
    { "name": "manage_roles", "description": "Create, update, and delete roles" },
    { "name": "manage_products", "description": "Create, update, and delete products" }
    // ... more
  ]
}
```

---

## 🏢 4. BUSINESS CONFIGURATION

### Get Business Config
```http
GET /business
```
**Access:** All authenticated users

### Update Business Config
```http
PUT /business
```
**Access:** SUPER_ADMIN only
**Body:**
```json
{
  "businessName": "My Coffee Shop",
  "businessType": "COFFEE_SHOP",
  "email": "info@coffeeshop.com",
  "phone": "0200000000",
  "address": "123 Main St",
  "city": "Accra",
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

### Get Business Types
```http
GET /business/types
```
**Response:**
```json
{
  "businessTypes": [
    { "value": "COFFEE_SHOP", "label": "Coffee Shop", "icon": "☕" },
    { "value": "BOBA_TEA", "label": "Boba Tea Shop", "icon": "🧋" },
    { "value": "SUPERMARKET", "label": "Supermarket", "icon": "🏪" },
    { "value": "PHARMACY", "label": "Pharmacy", "icon": "💊" }
  ]
}
```

### Get Currencies
```http
GET /business/currencies
```

### Get Timezones
```http
GET /business/timezones
```

### Get Date Formats
```http
GET /business/date-formats
```

### Get Time Formats
```http
GET /business/time-formats
```

### Reset to Defaults
```http
POST /business/reset
```
**Access:** SUPER_ADMIN only

---

## 📁 5. CATEGORY MANAGEMENT

### Create Category
```http
POST /categories
```
**Access:** SUPER_ADMIN, ADMIN, MANAGER
**Body:**
```json
{
  "name": "Beverages",
  "description": "Hot and cold beverages",
  "icon": "☕",
  "color": "#FF5733",
  "sortOrder": 1,
  "parentId": null,
  "isActive": true
}
```

### Get All Categories
```http
GET /categories?includeInactive=false&parentId=null
```
**Access:** All authenticated users

### Get Category Tree
```http
GET /categories/tree/all
```
**Access:** All authenticated users
**Returns:** Hierarchical category structure

### Get Category by ID
```http
GET /categories/:id
```
**Access:** All authenticated users

### Update Category
```http
PUT /categories/:id
```
**Access:** SUPER_ADMIN, ADMIN, MANAGER

### Delete Category
```http
DELETE /categories/:id
```
**Access:** SUPER_ADMIN, ADMIN

---

## 📦 6. PRODUCT MANAGEMENT

### Create Product
```http
POST /products
```
**Access:** SUPER_ADMIN, ADMIN, MANAGER
**Body:**
```json
{
  "name": "Espresso",
  "description": "Strong black coffee",
  "sku": "ESP001",
  "barcode": "1234567890123",
  "categoryId": "category-uuid",
  "basePrice": 5.00,
  "costPrice": 2.00,
  "sellingPrice": 5.00,
  "hasVariants": false,
  "trackInventory": true,
  "currentStock": 100,
  "minStock": 10,
  "unit": "cup",
  "taxable": true,
  "isActive": true,
  "isFeatured": false,
  "image": "https://example.com/espresso.jpg"
}
```

### Get All Products
```http
GET /products?page=1&limit=10&search=coffee&categoryId=uuid&isActive=true&lowStock=false
```
**Access:** All authenticated users

### Get Product by ID
```http
GET /products/:id
```
**Access:** All authenticated users

### Get Product by Barcode
```http
GET /products/barcode/:barcode
```
**Access:** All authenticated users

### Get Low Stock Products
```http
GET /products/stock/low
```
**Access:** All authenticated users

### Update Product
```http
PUT /products/:id
```
**Access:** SUPER_ADMIN, ADMIN, MANAGER

### Delete Product
```http
DELETE /products/:id
```
**Access:** SUPER_ADMIN, ADMIN

---

## 💰 7. TAX RULES MANAGEMENT

### Create Tax Rule
```http
POST /tax-rules
```
**Access:** SUPER_ADMIN only
**Body:**
```json
{
  "name": "VAT",
  "description": "Value Added Tax",
  "taxType": "VAT",
  "rate": 12.5,
  "isActive": true,
  "applyToAll": false
}
```

**Available Tax Types:**
- VAT (Value Added Tax)
- SALES_TAX
- NHIL (National Health Insurance Levy)
- GETFUND (Ghana Education Trust Fund)
- COVID_LEVY
- CUSTOM
- OTHER

### Get All Tax Rules
```http
GET /tax-rules?includeInactive=false
```
**Access:** All authenticated users

### Get Tax Rule by ID
```http
GET /tax-rules/:id
```
**Access:** All authenticated users

### Update Tax Rule
```http
PUT /tax-rules/:id
```
**Access:** SUPER_ADMIN only

### Delete Tax Rule
```http
DELETE /tax-rules/:id
```
**Access:** SUPER_ADMIN only

### Assign Tax to Products
```http
POST /tax-rules/:id/assign
```
**Access:** SUPER_ADMIN only
**Body:**
```json
{
  "productIds": ["product-uuid-1", "product-uuid-2"]
}
```

### Remove Tax from Products
```http
POST /tax-rules/:id/remove
```
**Access:** SUPER_ADMIN only
**Body:**
```json
{
  "productIds": ["product-uuid-1", "product-uuid-2"]
}
```

### Get Tax Types
```http
GET /tax-rules/types/available
```
**Access:** All authenticated users

### Calculate Product Tax
```http
POST /tax-rules/calculate
```
**Body:**
```json
{
  "productId": "product-uuid",
  "amount": 100.00
}
```
**Response:**
```json
{
  "subtotal": 100.00,
  "taxes": [
    {
      "taxRuleId": "uuid",
      "name": "VAT",
      "type": "VAT",
      "rate": 12.5,
      "amount": 12.50
    }
  ],
  "totalTax": 12.50,
  "total": 112.50
}
```

---

## 💳 8. PAYMENT METHODS MANAGEMENT

### Create Payment Method
```http
POST /payment-methods
```
**Access:** SUPER_ADMIN only
**Body:**
```json
{
  "name": "MOBILE_MONEY",
  "description": "Mobile money payment",
  "icon": "📱",
  "isActive": true,
  "sortOrder": 3,
  "requiresReference": true,
  "config": {
    "providers": ["MTN", "Vodafone", "AirtelTigo"]
  }
}
```

### Get All Payment Methods
```http
GET /payment-methods?includeInactive=false
```
**Access:** All authenticated users

### Get Payment Method by ID
```http
GET /payment-methods/:id
```
**Access:** All authenticated users

### Update Payment Method
```http
PUT /payment-methods/:id
```
**Access:** SUPER_ADMIN only

### Delete Payment Method
```http
DELETE /payment-methods/:id
```
**Access:** SUPER_ADMIN only

### Get Payment Method Templates
```http
GET /payment-methods/templates/all
```
**Access:** SUPER_ADMIN only
**Response:**
```json
{
  "templates": [
    {
      "name": "CASH",
      "description": "Cash payment",
      "icon": "💵",
      "requiresReference": false
    },
    {
      "name": "MOBILE_MONEY",
      "description": "Mobile money payment",
      "icon": "📱",
      "requiresReference": true
    }
  ]
}
```

---

## 🎯 DEFAULT LOGIN CREDENTIALS

```
Email: admin@pos.com
Username: superadmin
Password: admin123
```

**⚠️ CHANGE DEFAULT PASSWORD AFTER FIRST LOGIN!**

---

## 📊 ROLE-BASED ACCESS CONTROL

### SUPER_ADMIN
- Full system access
- All permissions

### ADMIN
- Manage users (except delete)
- Manage products, categories, inventory
- View reports
- Process sales

### MANAGER
- Manage products, inventory
- View reports
- Process sales

### CASHIER
- Process sales
- View products
- Manage cash drawer

---

## ⚙️ SETUP INSTRUCTIONS

1. **Install dependencies:**
```bash
npm install
```

2. **Configure environment (.env):**
```env
DATABASE_URL="mysql://root:password@localhost:3306/pos_system"
JWT_SECRET=your-secret-key
PORT=5000
```

3. **Create database:**
```sql
CREATE DATABASE pos_system;
```

4. **Run migrations:**
```bash
npm run prisma:generate
npm run prisma:migrate
```

5. **Seed database:**
```bash
npm run prisma:seed
```

6. **Start server:**
```bash
npm run dev
```

---

## 📝 NOTES

- All prices are stored as Decimal(10,2)
- All IDs are UUIDs
- Timestamps are automatically managed
- Soft delete is NOT implemented (hard delete)
- File uploads NOT implemented (use URLs for images)

---

## 🎉 CONFIGURABLE FEATURES

The SUPER_ADMIN can configure everything through the API:
✅ Business type and details
✅ Tax rules for any country
✅ Custom payment methods
✅ User roles and permissions
✅ Product categories (hierarchical)
✅ Inventory settings
✅ Loyalty programs
✅ Date/time formats
✅ Currency

**NO CODE CHANGES NEEDED!**
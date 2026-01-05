const prisma = require('../config/database');

class ProductService {
  /**
   * Create a new product
   * @param {Object} productData - Product data
   * @param {String} userId - User ID creating the product
   * @returns {Object} Created product
   */
  async createProduct(productData, userId) {
    const {
      name,
      description,
      sku,
      barcode,
      categoryId,
      basePrice,
      costPrice,
      sellingPrice,
      hasVariants = false,
      trackInventory = true,
      currentStock = 0,
      minStock = 0,
      maxStock,
      reorderPoint,
      reorderQty,
      unit,
      weight,
      taxable = true,
      isActive = true,
      isFeatured = false,
      image,
      images
    } = productData;

    // Verify category exists
    const category = await prisma.category.findUnique({
      where: { id: categoryId }
    });

    if (!category) {
      throw new Error('Category not found');
    }

    // Check if SKU already exists
    if (sku) {
      const existingSku = await prisma.product.findUnique({
        where: { sku }
      });

      if (existingSku) {
        throw new Error('SKU already exists');
      }
    }

    // Check if barcode already exists
    if (barcode) {
      const existingBarcode = await prisma.product.findUnique({
        where: { barcode }
      });

      if (existingBarcode) {
        throw new Error('Barcode already exists');
      }
    }

    // Create product
    const product = await prisma.product.create({
      data: {
        name,
        description,
        sku,
        barcode,
        categoryId,
        basePrice,
        costPrice,
        sellingPrice,
        hasVariants,
        trackInventory,
        currentStock,
        minStock,
        maxStock,
        reorderPoint,
        reorderQty,
        unit,
        weight,
        taxable,
        isActive,
        isFeatured,
        image,
        images,
        createdById: userId
      },
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    return product;
  }

  /**
   * Get all products with filters and pagination
   * @param {Object} filters - Filter options
   * @returns {Object} Paginated products
   */
  async getAllProducts(filters = {}) {
    const {
      page = 1,
      limit = 10,
      search = '',
      categoryId = null,
      isActive = null,
      isFeatured = null,
      trackInventory = null,
      lowStock = null
    } = filters;

    // Convert to integers (query params come as strings)
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where = {};

    // Search filter (name, sku, barcode, description)
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { barcode: { contains: search } },
        { description: { contains: search } }
      ];
    }

    // Category filter
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // Active status filter
    if (isActive !== null) {
      where.isActive = isActive === 'true' || isActive === true;
    }

    // Featured filter
    if (isFeatured !== null) {
      where.isFeatured = isFeatured === 'true' || isFeatured === true;
    }

    // Track inventory filter
    if (trackInventory !== null) {
      where.trackInventory = trackInventory === 'true' || trackInventory === true;
    }

    // Low stock filter
    if (lowStock === 'true' || lowStock === true) {
      where.AND = [
        { trackInventory: true },
        {
          OR: [
            {
              currentStock: {
                lte: prisma.product.fields.minStock
              }
            }
          ]
        }
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          category: {
            select: {
              id: true,
              name: true
            }
          },
          variants: {
            select: {
              id: true,
              name: true,
              sellingPrice: true,
              currentStock: true,
              isActive: true
            }
          }
        }
      }),
      prisma.product.count({ where })
    ]);

    return {
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    };
  }

  /**
   * Get product by ID
   * @param {String} productId - Product ID
   * @returns {Object} Product
   */
  async getProductById(productId) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        },
        variants: true,
        productTaxRules: {
          include: {
            taxRule: true
          }
        }
      }
    });

    if (!product) {
      throw new Error('Product not found');
    }

    return product;
  }

  /**
   * Update product
   * @param {String} productId - Product ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated product
   */
  async updateProduct(productId, updateData) {
    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // If updating category, verify it exists
    if (updateData.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: updateData.categoryId }
      });

      if (!category) {
        throw new Error('Category not found');
      }
    }

    // If updating SKU, check for duplicates
    if (updateData.sku && updateData.sku !== product.sku) {
      const existingSku = await prisma.product.findUnique({
        where: { sku: updateData.sku }
      });

      if (existingSku) {
        throw new Error('SKU already exists');
      }
    }

    // If updating barcode, check for duplicates
    if (updateData.barcode && updateData.barcode !== product.barcode) {
      const existingBarcode = await prisma.product.findUnique({
        where: { barcode: updateData.barcode }
      });

      if (existingBarcode) {
        throw new Error('Barcode already exists');
      }
    }

    // Update product
    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: updateData,
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        },
        variants: true
      }
    });

    return updatedProduct;
  }

  /**
   * Delete product
   * @param {String} productId - Product ID
   * @returns {Boolean} Success status
   */
  async deleteProduct(productId) {
    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // Delete product (cascade will handle variants and relations)
    await prisma.product.delete({
      where: { id: productId }
    });

    return true;
  }

  /**
   * Get products by barcode
   * @param {String} barcode - Product barcode
   * @returns {Object} Product
   */
  async getProductByBarcode(barcode) {
    const product = await prisma.product.findUnique({
      where: { barcode },
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        },
        variants: true
      }
    });

    if (!product) {
      // Check if it's a variant barcode
      const variant = await prisma.productVariant.findUnique({
        where: { barcode },
        include: {
          product: {
            include: {
              category: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          }
        }
      });

      if (variant) {
        return {
          ...variant.product,
          selectedVariant: variant
        };
      }

      throw new Error('Product not found');
    }

    return product;
  }

  /**
   * Get low stock products
   * @returns {Array} Low stock products
   */
  async getLowStockProducts() {
    const products = await prisma.product.findMany({
      where: {
        trackInventory: true,
        isActive: true,
        currentStock: {
          lte: prisma.product.fields.minStock
        }
      },
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        currentStock: 'asc'
      }
    });

    return products;
  }
}

module.exports = new ProductService();
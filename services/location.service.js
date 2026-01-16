const prisma = require('../config/database');

class LocationService {
  /**
   * Create a new location
   */
  async createLocation(locationData) {
    const { code, name, type, address, city, region, phone, email, managerId, settings } = locationData;

    // Check if code already exists
    const existing = await prisma.location.findUnique({
      where: { code }
    });

    if (existing) {
      throw new Error('Location code already exists');
    }

    const location = await prisma.location.create({
      data: {
        code,
        name,
        type,
        address,
        city,
        region,
        phone,
        email,
        managerId,
        settings,
        isActive: true
      },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    return location;
  }

  /**
   * Get all locations with pagination
   */
  async getAllLocations(filters = {}) {
    const { page = 1, limit = 10, isActive, type, search } = filters;
    const skip = (page - 1) * limit;

    const where = {};

    if (isActive !== undefined) {
      where.isActive = isActive === 'true' || isActive === true;
    }

    if (type) {
      where.type = type;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [locations, total] = await Promise.all([
      prisma.location.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: [
          { isMain: 'desc' },
          { name: 'asc' }
        ],
        include: {
          manager: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          _count: {
            select: {
              users: true,
              sales: true,
              locationStock: true
            }
          }
        }
      }),
      prisma.location.count({ where })
    ]);

    return {
      locations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get location by ID
   */
  async getLocationById(locationId) {
    const location = await prisma.location.findUnique({
      where: { id: locationId },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true
          }
        },
        _count: {
          select: {
            users: true,
            sales: true,
            locationStock: true,
            transfersFrom: true,
            transfersTo: true
          }
        }
      }
    });

    if (!location) {
      throw new Error('Location not found');
    }

    return location;
  }

  /**
   * Update location
   */
  async updateLocation(locationId, updateData) {
    const location = await prisma.location.findUnique({
      where: { id: locationId }
    });

    if (!location) {
      throw new Error('Location not found');
    }

    // Check code uniqueness if changing
    if (updateData.code && updateData.code !== location.code) {
      const existing = await prisma.location.findUnique({
        where: { code: updateData.code }
      });

      if (existing) {
        throw new Error('Location code already exists');
      }
    }

    const updated = await prisma.location.update({
      where: { id: locationId },
      data: updateData,
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    return updated;
  }

  /**
   * Delete location
   */
  async deleteLocation(locationId) {
    const location = await prisma.location.findUnique({
      where: { id: locationId },
      include: {
        _count: {
          select: {
            sales: true,
            locationStock: true
          }
        }
      }
    });

    if (!location) {
      throw new Error('Location not found');
    }

    // Prevent deleting main location
    if (location.isMain) {
      throw new Error('Cannot delete main location');
    }

    // Prevent deletion if has sales
    if (location._count.sales > 0) {
      throw new Error('Cannot delete location with existing sales. Deactivate instead.');
    }

    // Delete location (cascade will handle related records)
    await prisma.location.delete({
      where: { id: locationId }
    });

    return { success: true };
  }

  /**
   * Get stock for a location
   */
  async getLocationStock(locationId, filters = {}) {
    const { page = 1, limit = 20, lowStock, search } = filters;
    const skip = (page - 1) * limit;

    const where = {
      locationId
    };

    if (lowStock) {
      where.quantity = {
        lte: prisma.raw('min_stock')
      };
    }

    if (search) {
      where.product = {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { sku: { contains: search, mode: 'insensitive' } },
          { barcode: { contains: search, mode: 'insensitive' } }
        ]
      };
    }

    const [stock, total] = await Promise.all([
      prisma.locationStock.findMany({
        where,
        skip,
        take: parseInt(limit),
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              barcode: true,
              image: true,
              sellingPrice: true
            }
          },
          productVariant: {
            select: {
              id: true,
              name: true,
              sku: true,
              sellingPrice: true
            }
          }
        },
        orderBy: { updatedAt: 'desc' }
      }),
      prisma.locationStock.count({ where })
    ]);

    return {
      stock,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Update stock at location
   */
  async updateLocationStock(locationId, productId, quantity, options = {}) {
    const { productVariantId, reason, userId } = options;

    // Get or create location stock record
    const existing = await prisma.locationStock.findFirst({
      where: {
        locationId,
        productId,
        productVariantId: productVariantId || null
      }
    });

    let stockRecord;

    if (existing) {
      stockRecord = await prisma.locationStock.update({
        where: { id: existing.id },
        data: {
          quantity
        }
      });
    } else {
      stockRecord = await prisma.locationStock.create({
        data: {
          locationId,
          productId,
          productVariantId,
          quantity
        }
      });
    }

    // Create inventory log
    if (userId) {
      await prisma.inventoryLog.create({
        data: {
          productId,
          actionType: 'ADJUSTMENT',
          quantity: Math.abs(quantity - (existing?.quantity || 0)),
          previousStock: existing?.quantity || 0,
          newStock: quantity,
          reason: reason || 'Stock adjustment',
          userId,
          locationId
        }
      });
    }

    return stockRecord;
  }

  /**
   * Get low stock alerts for a location
   */
  async getLowStockAlerts(locationId) {
    const lowStock = await prisma.locationStock.findMany({
      where: {
        locationId,
        quantity: {
          lte: prisma.raw('GREATEST(min_stock, reorder_point)')
        }
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            image: true,
            sellingPrice: true
          }
        },
        productVariant: {
          select: {
            id: true,
            name: true,
            sku: true
          }
        }
      },
      orderBy: { quantity: 'asc' }
    });

    return lowStock;
  }

  /**
   * Get consolidated stock across all locations
   */
  async getConsolidatedStock(filters = {}) {
    const { search, page = 1, limit = 20 } = filters;
    const skip = (page - 1) * limit;

    // Build where clause for products
    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: parseInt(limit),
        include: {
          locationStock: {
            include: {
              location: {
                select: {
                  id: true,
                  name: true,
                  code: true
                }
              }
            }
          }
        }
      }),
      prisma.product.count({ where })
    ]);

    // Calculate totals for each product
    const consolidatedStock = products.map(product => {
      const totalStock = product.locationStock.reduce((sum, ls) => sum + ls.quantity, 0);
      const stockByLocation = product.locationStock.map(ls => ({
        location: ls.location,
        quantity: ls.quantity,
        minStock: ls.minStock
      }));

      return {
        id: product.id,
        name: product.name,
        sku: product.sku,
        image: product.image,
        totalStock,
        stockByLocation
      };
    });

    return {
      stock: consolidatedStock,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }
}

module.exports = new LocationService();
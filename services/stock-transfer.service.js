const prisma = require('../config/database');

class StockTransferService {
  /**
   * Generate unique transfer number
   */
  async generateTransferNumber() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    // Get today's transfer count
    const startOfDay = new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = new Date(date.setHours(23, 59, 59, 999));
    
    const todayCount = await prisma.stockTransfer.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    });
    
    const sequence = String(todayCount + 1).padStart(4, '0');
    return `TR-${year}${month}${day}-${sequence}`;
  }

  /**
   * Create stock transfer
   */
  async createTransfer(transferData, userId) {
    const { fromLocationId, toLocationId, items, expectedDate, notes } = transferData;

    // Validate locations
    if (fromLocationId === toLocationId) {
      throw new Error('Cannot transfer to the same location');
    }

    const [fromLocation, toLocation] = await Promise.all([
      prisma.location.findUnique({ where: { id: fromLocationId } }),
      prisma.location.findUnique({ where: { id: toLocationId } })
    ]);

    if (!fromLocation) throw new Error('Source location not found');
    if (!toLocation) throw new Error('Destination location not found');

    // Generate transfer number
    const transferNumber = await this.generateTransferNumber();

    // Create transfer with items in transaction (increased timeout for large transfers)
    const transfer = await prisma.$transaction(async (tx) => {
      const newTransfer = await tx.stockTransfer.create({
        data: {
          transferNumber,
          fromLocationId,
          toLocationId,
          expectedDate: expectedDate ? new Date(expectedDate) : null,
          notes,
          createdById: userId,
          status: 'PENDING'
        }
      });

      // Create transfer items
      for (const item of items) {
        // Verify stock availability at source location
        const locationStock = await tx.locationStock.findFirst({
          where: {
            locationId: fromLocationId,
            productId: item.productId,
            productVariantId: item.productVariantId || null
          }
        });

        if (!locationStock || locationStock.quantity < item.quantity) {
          throw new Error(
            `Insufficient stock for product ID ${item.productId}. ` +
            `Available: ${locationStock?.quantity || 0}, Requested: ${item.quantity}`
          );
        }

        await tx.stockTransferItem.create({
          data: {
            transferId: newTransfer.id,
            productId: item.productId,
            productVariantId: item.productVariantId,
            quantityRequested: item.quantity,
            notes: item.notes
          }
        });
      }

      return newTransfer;
    }, {
      timeout: 15000, // 15 seconds timeout for large transfers
    });

    // Return complete transfer with items
    return await this.getTransferById(transfer.id);
  }

  /**
   * Get all transfers with filters
   */
  async getAllTransfers(filters = {}) {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      fromLocationId, 
      toLocationId,
      startDate,
      endDate 
    } = filters;
    
    const skip = (page - 1) * limit;
    const where = {};

    if (status) {
      where.status = status;
    }

    if (fromLocationId) {
      where.fromLocationId = fromLocationId;
    }

    if (toLocationId) {
      where.toLocationId = toLocationId;
    }

    if (startDate || endDate) {
      where.transferDate = {};
      if (startDate) where.transferDate.gte = new Date(startDate);
      if (endDate) where.transferDate.lte = new Date(endDate);
    }

    const [transfers, total] = await Promise.all([
      prisma.stockTransfer.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          fromLocation: {
            select: { id: true, name: true, code: true }
          },
          toLocation: {
            select: { id: true, name: true, code: true }
          },
          createdBy: {
            select: { id: true, firstName: true, lastName: true }
          },
          _count: {
            select: { items: true }
          }
        }
      }),
      prisma.stockTransfer.count({ where })
    ]);

    return {
      transfers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get transfer by ID
   */
  async getTransferById(transferId) {
    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
      include: {
        fromLocation: true,
        toLocation: true,
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        approvedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        },
        receivedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                image: true
              }
            },
            productVariant: {
              select: {
                id: true,
                name: true,
                sku: true
              }
            }
          }
        }
      }
    });

    if (!transfer) {
      throw new Error('Transfer not found');
    }

    return transfer;
  }

  /**
   * Approve transfer (marks as IN_TRANSIT and deducts from source)
   */
 async approveTransfer(transferId, userId) {
  const transfer = await this.getTransferById(transferId);

  if (transfer.status !== 'PENDING') {
    throw new Error(`Cannot approve transfer with status: ${transfer.status}`);
  }

  const updatedTransfer = await prisma.$transaction(async (tx) => {
    // Update transfer status
    const updated = await tx.stockTransfer.update({
      where: { id: transferId },
      data: {
        status: 'IN_TRANSIT',
        approvedById: userId
      }
    });

    // Deduct stock from source location and create inventory logs
    for (const item of transfer.items) {
      const locationStock = await tx.locationStock.findFirst({
        where: {
          locationId: transfer.fromLocationId,
          productId: item.productId,
          productVariantId: item.productVariantId
        }
      });

      if (!locationStock) {
        throw new Error(`Stock record not found for product ${item.product.name}`);
      }

      if (locationStock.quantity < item.quantityRequested) {
        throw new Error(
          `Insufficient stock for ${item.product.name}. ` +
          `Available: ${locationStock.quantity}, Required: ${item.quantityRequested}`
        );
      }

      // Update source stock
      await tx.locationStock.update({
        where: { id: locationStock.id },
        data: {
          quantity: {
            decrement: item.quantityRequested
          }
        }
      });

      // Update transfer item
      await tx.stockTransferItem.update({
        where: { id: item.id },
        data: {
          quantitySent: item.quantityRequested
        }
      });

      // Create inventory log for source
      await tx.inventoryLog.create({
        data: {
          productId: item.productId,
          actionType: 'TRANSFER_OUT',
          quantity: item.quantityRequested,
          previousStock: locationStock.quantity,
          newStock: locationStock.quantity - item.quantityRequested,
          reason: `Transfer to ${transfer.toLocation.name} (${transfer.transferNumber})`,
          userId,
          locationId: transfer.fromLocationId,
          transferId
        }
      });
    }

    return updated;
  }, {
    timeout: 15000, // 15 seconds timeout
  });

  return await this.getTransferById(transferId);
}

  /**
   * Complete transfer (marks as COMPLETED and adds to destination)
   */
async completeTransfer(transferId, userId, receivedItems) {
  const transfer = await this.getTransferById(transferId);

  if (transfer.status !== 'IN_TRANSIT') {
    throw new Error(`Cannot complete transfer with status: ${transfer.status}`);
  }

  const updatedTransfer = await prisma.$transaction(async (tx) => {
    // Update transfer status
    const updated = await tx.stockTransfer.update({
      where: { id: transferId },
      data: {
        status: 'COMPLETED',
        receivedById: userId,
        completedDate: new Date()
      }
    });

    // Add stock to destination and create logs
    for (const receivedItem of receivedItems) {
      const transferItem = transfer.items.find(i => i.id === receivedItem.itemId);
      if (!transferItem) continue;

      const quantityReceived = receivedItem.quantityReceived || transferItem.quantitySent;

      // Get or create destination stock record
      let destStock = await tx.locationStock.findFirst({
        where: {
          locationId: transfer.toLocationId,
          productId: transferItem.productId,
          productVariantId: transferItem.productVariantId
        }
      });

      if (destStock) {
        destStock = await tx.locationStock.update({
          where: { id: destStock.id },
          data: {
            quantity: {
              increment: quantityReceived
            }
          }
        });
      } else {
        destStock = await tx.locationStock.create({
          data: {
            locationId: transfer.toLocationId,
            productId: transferItem.productId,
            productVariantId: transferItem.productVariantId,
            quantity: quantityReceived
          }
        });
      }

      // Update transfer item
      await tx.stockTransferItem.update({
        where: { id: transferItem.id },
        data: {
          quantityReceived
          }
      });

      // Create inventory log for destination
      await tx.inventoryLog.create({
        data: {
          productId: transferItem.productId,
          actionType: 'TRANSFER_IN',
          quantity: quantityReceived,
          previousStock: (destStock.quantity || 0) - quantityReceived,
          newStock: destStock.quantity,
          reason: `Transfer from ${transfer.fromLocation.name} (${transfer.transferNumber})`,
          userId,
          locationId: transfer.toLocationId,
          transferId
        }
      });
    }

    return updated;
  }, {
    timeout: 15000, // 15 seconds timeout
  });

  return await this.getTransferById(transferId);
}

  /**
   * Cancel transfer
   */
  async cancelTransfer(transferId, userId, reason) {
  const transfer = await this.getTransferById(transferId);

  if (transfer.status === 'COMPLETED') {
    throw new Error('Cannot cancel completed transfer');
  }

  // If already in transit, we need to return stock to source
  if (transfer.status === 'IN_TRANSIT') {
    await prisma.$transaction(async (tx) => {
      // Return stock to source location
      for (const item of transfer.items) {
        if (item.quantitySent > 0) {
          const locationStock = await tx.locationStock.findFirst({
            where: {
              locationId: transfer.fromLocationId,
              productId: item.productId,
              productVariantId: item.productVariantId
            }
          });

          if (locationStock) {
            await tx.locationStock.update({
              where: { id: locationStock.id },
              data: {
                quantity: {
                  increment: item.quantitySent
                }
              }
            });

            // Log the return
            await tx.inventoryLog.create({
              data: {
                productId: item.productId,
                actionType: 'ADJUSTMENT',
                quantity: item.quantitySent,
                previousStock: locationStock.quantity,
                newStock: locationStock.quantity + item.quantitySent,
                reason: `Transfer cancelled: ${reason || 'No reason provided'}`,
                userId,
                locationId: transfer.fromLocationId
              }
            });
          }
        }
      }

      // Update transfer status
      await tx.stockTransfer.update({
        where: { id: transferId },
        data: {
          status: 'CANCELLED',
          notes: `${transfer.notes || ''}\n\nCancelled: ${reason || 'No reason provided'}`
        }
      });
    }, {
      timeout: 15000, // 15 seconds timeout
    });
  } else {
    // Just update status if still pending
    await prisma.stockTransfer.update({
      where: { id: transferId },
      data: {
        status: 'CANCELLED',
        notes: `${transfer.notes || ''}\n\nCancelled: ${reason || 'No reason provided'}`
      }
    });
  }

  return await this.getTransferById(transferId);
}

  /**
   * Get transfer statistics
   */
  async getTransferStats(locationId, filters = {}) {
    const { startDate, endDate } = filters;
    const where = {};

    if (startDate || endDate) {
      where.transferDate = {};
      if (startDate) where.transferDate.gte = new Date(startDate);
      if (endDate) where.transferDate.lte = new Date(endDate);
    }

    if (locationId) {
      where.OR = [
        { fromLocationId: locationId },
        { toLocationId: locationId }
      ];
    }

    const [totalTransfers, pendingTransfers, inTransitTransfers, completedTransfers] = await Promise.all([
      prisma.stockTransfer.count({ where }),
      prisma.stockTransfer.count({ where: { ...where, status: 'PENDING' } }),
      prisma.stockTransfer.count({ where: { ...where, status: 'IN_TRANSIT' } }),
      prisma.stockTransfer.count({ where: { ...where, status: 'COMPLETED' } })
    ]);

    return {
      total: totalTransfers,
      pending: pendingTransfers,
      inTransit: inTransitTransfers,
      completed: completedTransfers
    };
  }
}

module.exports = new StockTransferService();
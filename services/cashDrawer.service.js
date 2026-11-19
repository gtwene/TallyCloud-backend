const prisma = require('../config/database');

class CashDrawerService {
  /**
   * Open cash drawer
   * @param {Object} drawerData - Cash drawer open data
   * @param {String} userId - User opening the drawer
   * @returns {Object} Cash drawer log
   */
  async openCashDrawer(drawerData, userId) {
    const { openingAmount, notes } = drawerData;

    // Check if user has an open drawer
    const openDrawer = await prisma.cashDrawerLog.findFirst({
      where: {
        userId,
        actionType: 'OPEN',
        // Check if there's a corresponding CLOSE
        NOT: {
          id: {
            in: await prisma.cashDrawerLog.findMany({
              where: {
                userId,
                actionType: 'CLOSE'
              },
              select: { id: true }
            }).then(logs => logs.map(l => l.id))
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Simpler check: get last action
    const lastAction = await prisma.cashDrawerLog.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    if (lastAction && lastAction.actionType !== 'CLOSE') {
      throw new Error('Cash drawer is already open. Please close it first.');
    }

    // Create open log
    const drawerLog = await prisma.cashDrawerLog.create({
      data: {
        actionType: 'OPEN',
        openingAmount,
        notes,
        userId
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    return drawerLog;
  }

  /**
   * Close cash drawer
   * @param {Object} drawerData - Cash drawer close data
   * @param {String} userId - User closing the drawer
   * @returns {Object} Cash drawer log
   */
  async closeCashDrawer(drawerData, userId) {
    const { actualAmount, notes } = drawerData;

    // Get the last action to ensure shift is open
    const lastAction = await prisma.cashDrawerLog.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    if (!lastAction || lastAction.actionType === 'CLOSE') {
      throw new Error('No open cash drawer found. Please open the drawer first.');
    }

    // Always compute expected cash server-side for Blind Close integrity
    const summary = await this.getCurrentShiftSummary(userId);
    const expectedAmount = parseFloat(summary.expectedCashInDrawer || 0);
    const actual = parseFloat(actualAmount);
    const variance = actual - expectedAmount;

    // Create close log
    const drawerLog = await prisma.cashDrawerLog.create({
      data: {
        actionType: 'CLOSE',
        closingAmount: actual,
        expectedAmount,
        actualAmount: actual,
        variance,
        notes,
        userId
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    return drawerLog;
  }

  /**
   * Cash in/out operation
   * @param {Object} cashData - Cash in/out data
   * @param {String} userId - User performing the operation
   * @returns {Object} Cash drawer log
   */
  async cashInOut(cashData, userId) {
    const { actionType, amount, reason, notes } = cashData;

    // Check if drawer is open
    const lastAction = await prisma.cashDrawerLog.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    if (!lastAction || lastAction.actionType === 'CLOSE') {
      throw new Error('Cash drawer is not open. Please open the drawer first.');
    }

    // Create cash in/out log
    const drawerLog = await prisma.cashDrawerLog.create({
      data: {
        actionType,
        amount,
        reason,
        notes,
        userId
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    return drawerLog;
  }

  /**
   * Get cash drawer logs with filters
   * @param {Object} filters - Filter options
   * @returns {Object} Paginated cash drawer logs
   */
  async getCashDrawerLogs(filters = {}) {
    const {
      page = 1,
      limit = 10,
      userId,
      actionType,
      startDate,
      endDate
    } = filters;

    const skip = (page - 1) * limit;

    // Build where clause
    const where = {};

    if (userId) {
      where.userId = userId;
    }

    if (actionType) {
      where.actionType = actionType;
    }

    // Date range filter
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [logs, total] = await Promise.all([
      prisma.cashDrawerLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true
            }
          }
        }
      }),
      prisma.cashDrawerLog.count({ where })
    ]);

    return {
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get current shift summary
   * @param {String} userId - User ID
   * @returns {Object} Shift summary
   */
  async getCurrentShiftSummary(userId) {
    // Get last OPEN action
    const lastOpen = await prisma.cashDrawerLog.findFirst({
      where: {
        userId,
        actionType: 'OPEN'
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!lastOpen) {
      throw new Error('No open shift found');
    }

    // Check if it's been closed
    const lastClose = await prisma.cashDrawerLog.findFirst({
      where: {
        userId,
        actionType: 'CLOSE',
        createdAt: { gt: lastOpen.createdAt }
      }
    });

    if (lastClose) {
      throw new Error('Current shift is already closed');
    }

    // Get all cash movements since opening
    const cashMovements = await prisma.cashDrawerLog.findMany({
      where: {
        userId,
        createdAt: { gte: lastOpen.createdAt },
        actionType: { in: ['CASH_IN', 'CASH_OUT'] }
      }
    });

    const cashIn = cashMovements
      .filter(m => m.actionType === 'CASH_IN')
      .reduce((sum, m) => sum + parseFloat(m.amount || 0), 0);

    const cashOut = cashMovements
      .filter(m => m.actionType === 'CASH_OUT')
      .reduce((sum, m) => sum + parseFloat(m.amount || 0), 0);

    // Get sales since opening (include COMPLETED and PARTIAL cash payments)
    const sales = await prisma.sale.findMany({
      where: {
        cashierId: userId,
        createdAt: { gte: lastOpen.createdAt },
        paymentStatus: { in: ['COMPLETED', 'PARTIAL'] }
      },
      include: {
        payments: {
          include: {
            paymentMethod: true
          }
        }
      }
    });

    const totalSales = sales.reduce((sum, sale) => sum + parseFloat(sale.totalAmount), 0);
    const totalCashSales = sales.reduce((sum, sale) => {
      const cashPayments = sale.payments
        .filter(p => (p.paymentMethod?.name || '').toUpperCase() === 'CASH')
        .reduce((s, p) => s + parseFloat(p.amount), 0);
      return sum + cashPayments;
    }, 0);

    const expectedCashInDrawer = parseFloat(lastOpen.openingAmount) + totalCashSales + cashIn - cashOut;

    return {
      shiftStart: lastOpen.createdAt,
      openingAmount: parseFloat(lastOpen.openingAmount),
      totalSales,
      totalCashSales,
      cashIn,
      cashOut,
      expectedCashInDrawer,
      salesCount: sales.length,
      cashMovements: cashMovements.length
    };
  }

  /**
   * Get cash drawer status for user
   * @param {String} userId - User ID
   * @returns {Object} Drawer status
   */
  async getDrawerStatus(userId) {
    const lastAction = await prisma.cashDrawerLog.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    if (!lastAction) {
      return {
        isOpen: false,
        message: 'No cash drawer activity found'
      };
    }

    const isOpen = lastAction.actionType !== 'CLOSE';

    // Find the opening amount of the current open shift
    let openingAmount = null;
    if (isOpen) {
      const lastOpen = await prisma.cashDrawerLog.findFirst({
        where: { userId, actionType: 'OPEN' },
        orderBy: { createdAt: 'desc' }
      });
      openingAmount = lastOpen ? lastOpen.openingAmount : null;
    }

    return {
      isOpen,
      lastAction: lastAction.actionType,
      lastActionTime: lastAction.createdAt,
      openingAmount,
      message: isOpen ? 'Cash drawer is open' : 'Cash drawer is closed'
    };
  }
}

module.exports = new CashDrawerService();
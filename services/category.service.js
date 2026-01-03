const prisma = require('../config/database');

class CategoryService {
  /**
   * Create a new category
   * @param {Object} categoryData - Category data
   * @returns {Object} Created category
   */
  async createCategory(categoryData) {
    const { name, description, icon, color, sortOrder, parentId, isActive = true } = categoryData;

    // If parentId is provided, verify parent category exists
    if (parentId) {
      const parentCategory = await prisma.category.findUnique({
        where: { id: parentId }
      });

      if (!parentCategory) {
        throw new Error('Parent category not found');
      }
    }

    // Create category
    const category = await prisma.category.create({
      data: {
        name,
        description,
        icon,
        color,
        sortOrder: sortOrder || 0,
        parentId,
        isActive
      },
      include: {
        parent: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    return category;
  }

  /**
   * Get all categories with optional filters
   * @param {Object} filters - Filter options
   * @returns {Array} Categories
   */
  async getAllCategories(filters = {}) {
    const { includeInactive = false, parentId = null } = filters;

    const where = {};

    // Filter by active status
    if (!includeInactive) {
      where.isActive = true;
    }

    // Filter by parent category (null for top-level categories)
    if (parentId !== undefined) {
      where.parentId = parentId === 'null' ? null : parentId;
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy: [
        { sortOrder: 'asc' },
        { name: 'asc' }
      ],
      include: {
        parent: {
          select: {
            id: true,
            name: true
          }
        },
        children: {
          select: {
            id: true,
            name: true,
            isActive: true
          }
        },
        _count: {
          select: {
            products: true
          }
        }
      }
    });

    return categories;
  }

  /**
   * Get category by ID
   * @param {String} categoryId - Category ID
   * @returns {Object} Category
   */
  async getCategoryById(categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        parent: {
          select: {
            id: true,
            name: true
          }
        },
        children: {
          select: {
            id: true,
            name: true,
            isActive: true
          }
        },
        _count: {
          select: {
            products: true
          }
        }
      }
    });

    if (!category) {
      throw new Error('Category not found');
    }

    return category;
  }

  /**
   * Update category
   * @param {String} categoryId - Category ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated category
   */
  async updateCategory(categoryId, updateData) {
    // Check if category exists
    const category = await prisma.category.findUnique({
      where: { id: categoryId }
    });

    if (!category) {
      throw new Error('Category not found');
    }

    // If updating parentId, verify it exists and prevent circular reference
    if (updateData.parentId) {
      // Cannot set itself as parent
      if (updateData.parentId === categoryId) {
        throw new Error('Category cannot be its own parent');
      }

      const parentCategory = await prisma.category.findUnique({
        where: { id: updateData.parentId }
      });

      if (!parentCategory) {
        throw new Error('Parent category not found');
      }

      // Check if parent is a child of this category (prevent circular reference)
      if (parentCategory.parentId === categoryId) {
        throw new Error('Cannot set a child category as parent (circular reference)');
      }
    }

    // Update category
    const updatedCategory = await prisma.category.update({
      where: { id: categoryId },
      data: updateData,
      include: {
        parent: {
          select: {
            id: true,
            name: true
          }
        },
        children: {
          select: {
            id: true,
            name: true,
            isActive: true
          }
        }
      }
    });

    return updatedCategory;
  }

  /**
   * Delete category
   * @param {String} categoryId - Category ID
   * @returns {Boolean} Success status
   */
  async deleteCategory(categoryId) {
    // Check if category exists
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        _count: {
          select: {
            products: true,
            children: true
          }
        }
      }
    });

    if (!category) {
      throw new Error('Category not found');
    }

    // Prevent deleting category with products
    if (category._count.products > 0) {
      throw new Error(`Cannot delete category. ${category._count.products} product(s) are assigned to this category`);
    }

    // Prevent deleting category with subcategories
    if (category._count.children > 0) {
      throw new Error(`Cannot delete category. It has ${category._count.children} subcategory(ies)`);
    }

    // Delete category
    await prisma.category.delete({
      where: { id: categoryId }
    });

    return true;
  }

  /**
   * Get category tree (hierarchical structure)
   * @returns {Array} Category tree
   */
  async getCategoryTree() {
    // Get all active top-level categories with their children
    const categories = await prisma.category.findMany({
      where: {
        parentId: null,
        isActive: true
      },
      orderBy: [
        { sortOrder: 'asc' },
        { name: 'asc' }
      ],
      include: {
        children: {
          where: { isActive: true },
          orderBy: [
            { sortOrder: 'asc' },
            { name: 'asc' }
          ],
          include: {
            _count: {
              select: { products: true }
            }
          }
        },
        _count: {
          select: { products: true }
        }
      }
    });

    return categories;
  }
}

module.exports = new CategoryService();
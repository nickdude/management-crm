const prisma = require('../config/database');
const Papa = require('papaparse');
const XLSX = require('xlsx');

const productIncludes = {
    category: {
        select: {
            id: true,
            name: true
        }
    },
    stocks: {
        include: {
            warehouse: {
                select: {
                    id: true,
                    name: true,
                    code: true
                }
            }
        }
    }
};

const buildStockSummary = (product) => {
    const stocks = product?.stocks || [];
    const totalQuantity = stocks.reduce((sum, s) => sum + (s.quantity || 0), 0);
    const totalReserved = stocks.reduce((sum, s) => sum + (s.reserved || 0), 0);
    const totalAvailable = stocks.reduce((sum, s) => sum + (s.available || 0), 0);
    return { totalQuantity, totalReserved, totalAvailable };
};

// Create product with optional initial stocks
const createProduct = async (req, res) => {
    try {
        const { tenantId } = req;
        const {
            name,
            description,
            sku,
            barcode,
            categoryId,
            mrp = 0,
            costPrice = 0,
            sellingPrice = 0,
            discountPrice = null,
            hsnCode,
            taxRate = 0,
            trackInventory = true,
            minStockLevel = 0,
            isActive = true,
            images = [],
            stocks = []
        } = req.body;

        if (!name || !sku) {
            return res.status(400).json({
                success: false,
                message: 'Name and SKU are required'
            });
        }

        // Ensure SKU is unique
        const existingSku = await prisma.product.findFirst({
            where: { sku }
        });

        if (existingSku) {
            return res.status(400).json({
                success: false,
                message: 'SKU already exists'
            });
        }

        // Validate warehouses for provided stocks
        const warehouseIds = Array.from(new Set((stocks || []).map((s) => s.warehouseId).filter(Boolean)));
        if (warehouseIds.length > 0) {
            const warehouses = await prisma.warehouse.findMany({
                where: { tenantId, id: { in: warehouseIds } },
                select: { id: true }
            });
            if (warehouses.length !== warehouseIds.length) {
                return res.status(400).json({
                    success: false,
                    message: 'One or more warehouses are invalid for this tenant'
                });
            }
        }

        const product = await prisma.$transaction(async (tx) => {
            const created = await tx.product.create({
                data: {
                    tenantId,
                    name,
                    description,
                    sku,
                    barcode,
                    categoryId: categoryId || null,
                    mrp: Number(mrp) || 0,
                    costPrice: Number(costPrice) || 0,
                    sellingPrice: Number(sellingPrice) || 0,
                    discountPrice: discountPrice !== null ? Number(discountPrice) : null,
                    hsnCode,
                    taxRate: Number(taxRate) || 0,
                    trackInventory: Boolean(trackInventory),
                    minStockLevel: Number(minStockLevel) || 0,
                    isActive: Boolean(isActive),
                    images: Array.isArray(images) ? images : []
                }
            });

            if (trackInventory && Array.isArray(stocks) && stocks.length > 0) {
                const stockPayload = stocks.map((stock) => {
                    const quantity = Number(stock.quantity) || 0;
                    const reserved = Number(stock.reserved) || 0;
                    if (quantity < 0 || reserved < 0) {
                        throw new Error('Quantity and reserved stock cannot be negative');
                    }
                    if (reserved > quantity) {
                        throw new Error('Reserved stock cannot exceed quantity');
                    }
                    return {
                        productId: created.id,
                        warehouseId: stock.warehouseId,
                        quantity,
                        reserved,
                        available: quantity - reserved,
                        batchNumber: stock.batchNumber || null,
                        serialNumber: stock.serialNumber || null,
                        expiryDate: stock.expiryDate ? new Date(stock.expiryDate) : null
                    };
                });

                if (stockPayload.length > 0) {
                    await tx.stock.createMany({ data: stockPayload });
                }
            }

            return tx.product.findUnique({
                where: { id: created.id },
                include: productIncludes
            });
        });

        const response = {
            ...product,
            stockSummary: buildStockSummary(product)
        };

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: response
        });
    } catch (error) {
        console.error('Create product error:', error);
        const message = error.message || 'Failed to create product';
        const isClientError = /cannot|invalid|exists/i.test(message);
        return res.status(isClientError ? 400 : 500).json({
            success: false,
            message
        });
    }
};

// Get products list with optional filters
const getProducts = async (req, res) => {
    try {
        const { tenantId } = req;
        const { page = 1, limit = 10, search, categoryId, warehouseId, status } = req.query;

        const whereClause = {
            tenantId,
            ...(categoryId && { categoryId }),
            ...(status === 'active' && { isActive: true }),
            ...(status === 'inactive' && { isActive: false }),
            ...(search && {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { sku: { contains: search, mode: 'insensitive' } },
                    { description: { contains: search, mode: 'insensitive' } }
                ]
            }),
            ...(warehouseId && { stocks: { some: { warehouseId } } })
        };

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where: whereClause,
                include: productIncludes,
                orderBy: { createdAt: 'desc' },
                skip,
                take: parseInt(limit)
            }),
            prisma.product.count({ where: whereClause })
        ]);

        const data = products.map((product) => ({
            ...product,
            stockSummary: buildStockSummary(product)
        }));

        return res.json({
            success: true,
            data,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get products error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch products',
            error: error.message
        });
    }
};

// Get single product
const getProduct = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const product = await prisma.product.findFirst({
            where: { id, tenantId },
            include: productIncludes
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        return res.json({
            success: true,
            data: {
                ...product,
                stockSummary: buildStockSummary(product)
            }
        });
    } catch (error) {
        console.error('Get product error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch product',
            error: error.message
        });
    }
};

// Update product and replace stock set if provided
const updateProduct = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;
        const {
            name,
            description,
            sku,
            barcode,
            categoryId,
            mrp,
            costPrice,
            sellingPrice,
            discountPrice,
            hsnCode,
            taxRate,
            trackInventory,
            minStockLevel,
            isActive,
            images,
            stocks
        } = req.body;

        const product = await prisma.product.findFirst({ where: { id, tenantId } });
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        if (sku && sku !== product.sku) {
            const existingSku = await prisma.product.findFirst({ where: { sku } });
            if (existingSku) {
                return res.status(400).json({ success: false, message: 'SKU already exists' });
            }
        }

        // Validate warehouses if stocks provided
        const warehouseIds = Array.from(new Set((stocks || []).map((s) => s.warehouseId).filter(Boolean)));
        if (warehouseIds.length > 0) {
            const warehouses = await prisma.warehouse.findMany({ where: { tenantId, id: { in: warehouseIds } }, select: { id: true } });
            if (warehouses.length !== warehouseIds.length) {
                return res.status(400).json({ success: false, message: 'One or more warehouses are invalid for this tenant' });
            }
        }

        const updated = await prisma.$transaction(async (tx) => {
            await tx.product.update({
                where: { id },
                data: {
                    ...(name !== undefined && { name }),
                    ...(description !== undefined && { description }),
                    ...(sku !== undefined && { sku }),
                    ...(barcode !== undefined && { barcode }),
                    ...(categoryId !== undefined && { categoryId: categoryId || null }),
                    ...(mrp !== undefined && { mrp: Number(mrp) || 0 }),
                    ...(costPrice !== undefined && { costPrice: Number(costPrice) || 0 }),
                    ...(sellingPrice !== undefined && { sellingPrice: Number(sellingPrice) || 0 }),
                    ...(discountPrice !== undefined && { discountPrice: discountPrice !== null ? Number(discountPrice) : null }),
                    ...(hsnCode !== undefined && { hsnCode }),
                    ...(taxRate !== undefined && { taxRate: Number(taxRate) || 0 }),
                    ...(trackInventory !== undefined && { trackInventory: Boolean(trackInventory) }),
                    ...(minStockLevel !== undefined && { minStockLevel: Number(minStockLevel) || 0 }),
                    ...(isActive !== undefined && { isActive: Boolean(isActive) }),
                    ...(images !== undefined && { images: Array.isArray(images) ? images : [] })
                }
            });

            if (Array.isArray(stocks)) {
                await tx.stock.deleteMany({ where: { productId: id } });

                const stockPayload = stocks.map((stock) => {
                    const quantity = Number(stock.quantity) || 0;
                    const reserved = Number(stock.reserved) || 0;
                    if (quantity < 0 || reserved < 0) {
                        throw new Error('Quantity and reserved stock cannot be negative');
                    }
                    if (reserved > quantity) {
                        throw new Error('Reserved stock cannot exceed quantity');
                    }
                    return {
                        productId: id,
                        warehouseId: stock.warehouseId,
                        quantity,
                        reserved,
                        available: quantity - reserved,
                        batchNumber: stock.batchNumber || null,
                        serialNumber: stock.serialNumber || null,
                        expiryDate: stock.expiryDate ? new Date(stock.expiryDate) : null
                    };
                });

                if (stockPayload.length > 0) {
                    await tx.stock.createMany({ data: stockPayload });
                }
            }

            return tx.product.findUnique({ where: { id }, include: productIncludes });
        });

        const response = {
            ...updated,
            stockSummary: buildStockSummary(updated)
        };

        return res.json({
            success: true,
            message: 'Product updated successfully',
            data: response
        });
    } catch (error) {
        console.error('Update product error:', error);
        const message = error.message || 'Failed to update product';
        const isClientError = /cannot|invalid|exists/i.test(message);
        return res.status(isClientError ? 400 : 500).json({
            success: false,
            message
        });
    }
};

// Soft delete product (mark inactive)
const deleteProduct = async (req, res) => {
    try {
        const { tenantId } = req;
        const { id } = req.params;

        const product = await prisma.product.findFirst({ where: { id, tenantId } });
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        await prisma.product.update({
            where: { id },
            data: { isActive: false }
        });

        return res.json({
            success: true,
            message: 'Product deactivated successfully'
        });
    } catch (error) {
        console.error('Delete product error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to delete product'
        });
    }
};

// Import products from CSV/Excel
const importProducts = async (req, res) => {
    try {
        const { tenantId } = req;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const fileBuffer = req.file.buffer;
        const fileExtension = req.file.originalname.split('.').pop().toLowerCase();

        let rows = [];

        // Parse file based on extension
        if (fileExtension === 'csv') {
            const fileContent = fileBuffer.toString('utf-8');
            const parsed = Papa.parse(fileContent, {
                header: true,
                skipEmptyLines: true
            });
            rows = parsed.data;
        } else if (fileExtension === 'xls' || fileExtension === 'xlsx') {
            const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            rows = XLSX.utils.sheet_to_json(sheet);
        } else {
            return res.status(400).json({
                success: false,
                message: 'Unsupported file format. Please use CSV or Excel files.'
            });
        }

        if (rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'File is empty or has no valid data'
            });
        }

        if (rows.length > 5000) {
            return res.status(400).json({
                success: false,
                message: 'File contains too many rows. Maximum 5000 rows allowed.'
            });
        }

        let importedCount = 0;
        let failedCount = 0;
        const errors = [];

        // Process each row
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const rowNumber = i + 2; // +2 for header and 0-index

            try {
                // Validate required fields
                if (!row.name || !row.sku) {
                    errors.push({
                        row: rowNumber,
                        message: 'Missing required fields: name and sku are required'
                    });
                    failedCount++;
                    continue;
                }

                if (!row.mrp || !row.sellingPrice) {
                    errors.push({
                        row: rowNumber,
                        message: 'Missing required pricing fields: mrp and sellingPrice are required'
                    });
                    failedCount++;
                    continue;
                }

                // Check for duplicate SKU in database
                const existingSku = await prisma.product.findFirst({
                    where: { sku: row.sku.toString().trim() }
                });

                if (existingSku) {
                    errors.push({
                        row: rowNumber,
                        message: `SKU '${row.sku}' already exists`
                    });
                    failedCount++;
                    continue;
                }

                // Create product
                await prisma.product.create({
                    data: {
                        tenantId,
                        name: row.name.toString().trim(),
                        description: row.description ? row.description.toString().trim() : null,
                        sku: row.sku.toString().trim(),
                        barcode: row.barcode ? row.barcode.toString().trim() : null,
                        categoryId: row.categoryId || null,
                        mrp: parseFloat(row.mrp),
                        costPrice: row.costPrice ? parseFloat(row.costPrice) : parseFloat(row.mrp),
                        sellingPrice: parseFloat(row.sellingPrice),
                        discountPrice: row.discountPrice ? parseFloat(row.discountPrice) : null,
                        hsnCode: row.hsnCode ? row.hsnCode.toString().trim() : null,
                        taxRate: row.taxRate ? parseFloat(row.taxRate) : 0,
                        trackInventory: row.trackInventory !== 'false',
                        minStockLevel: row.minStockLevel ? parseInt(row.minStockLevel) : 0,
                        isActive: row.isActive !== 'false',
                        images: []
                    }
                });

                importedCount++;
            } catch (error) {
                failedCount++;
                errors.push({
                    row: rowNumber,
                    message: error.message || 'Unknown error occurred'
                });

                if (errors.length >= 100) {
                    break;
                }
            }
        }

        res.json({
            success: true,
            message: `Import completed. ${importedCount} products imported, ${failedCount} failed.`,
            data: {
                totalProcessed: rows.length,
                importedCount,
                failedCount,
                errors: errors.slice(0, 100)
            }
        });
    } catch (error) {
        console.error('Error importing products:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to import products',
            error: error.message
        });
    }
};

module.exports = {
    createProduct,
    getProducts,
    getProduct,
    updateProduct,
    deleteProduct,
    importProducts
};

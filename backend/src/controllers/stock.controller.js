const prisma = require('../config/database');

// List stocks with filters
const getStocks = async (req, res) => {
    try {
        const { tenantId } = req;
        const { productId, warehouseId, page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const whereClause = {
            ...(productId && { productId }),
            ...(warehouseId && { warehouseId }),
            product: { tenantId }
        };

        const [stocks, total] = await Promise.all([
            prisma.stock.findMany({
                where: whereClause,
                include: {
                    product: { select: { id: true, name: true, sku: true } },
                    warehouse: { select: { id: true, name: true, code: true } }
                },
                orderBy: { updatedAt: 'desc' },
                skip,
                take: parseInt(limit)
            }),
            prisma.stock.count({ where: whereClause })
        ]);

        return res.json({
            success: true,
            data: stocks,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get stocks error:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch stocks' });
    }
};

// Adjust stock quantities (delta based)
const adjustStock = async (req, res) => {
    try {
        const { tenantId } = req;
        const { productId, warehouseId, quantityDelta = 0, reservedDelta = 0, batchNumber, serialNumber, expiryDate } = req.body;

        if (!productId || !warehouseId) {
            return res.status(400).json({ success: false, message: 'productId and warehouseId are required' });
        }

        // Validate product & warehouse ownership
        const product = await prisma.product.findFirst({ where: { id: productId, tenantId } });
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        const warehouse = await prisma.warehouse.findFirst({ where: { id: warehouseId, tenantId } });
        if (!warehouse) {
            return res.status(404).json({ success: false, message: 'Warehouse not found' });
        }

        const stock = await prisma.$transaction(async (tx) => {
            const existing = await tx.stock.findUnique({ where: { productId_warehouseId: { productId, warehouseId } } });

            const newQuantity = (existing?.quantity || 0) + Number(quantityDelta || 0);
            const newReserved = (existing?.reserved || 0) + Number(reservedDelta || 0);

            if (newQuantity < 0 || newReserved < 0) {
                throw new Error('Resulting stock cannot be negative');
            }

            if (newReserved > newQuantity) {
                throw new Error('Reserved stock cannot exceed quantity');
            }

            const payload = {
                quantity: newQuantity,
                reserved: newReserved,
                available: newQuantity - newReserved,
                batchNumber: batchNumber !== undefined ? (batchNumber || null) : existing?.batchNumber || null,
                serialNumber: serialNumber !== undefined ? (serialNumber || null) : existing?.serialNumber || null,
                expiryDate: expiryDate !== undefined ? (expiryDate ? new Date(expiryDate) : null) : existing?.expiryDate || null
            };

            return tx.stock.upsert({
                where: { productId_warehouseId: { productId, warehouseId } },
                update: payload,
                create: {
                    productId,
                    warehouseId,
                    ...payload
                }
            });
        });

        return res.json({ success: true, message: 'Stock adjusted successfully', data: stock });
    } catch (error) {
        console.error('Adjust stock error:', error);
        const message = error.message || 'Failed to adjust stock';
        const isClientError = /cannot|invalid|not found/i.test(message);
        return res.status(isClientError ? 400 : 500).json({ success: false, message });
    }
};

module.exports = {
    getStocks,
    adjustStock
};

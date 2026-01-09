const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Helper function to format currency with proper sizing
function formatCurrencyForPDF(amount) {
    const value = parseFloat(amount || 0);
    return value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

class PDFService {
    /**
     * Generate Quotation PDF
     */
    static async generateQuotationPDF(quotation, tenant) {
        return new Promise((resolve, reject) => {
            try {
                const doc = new PDFDocument({
                    size: 'A4',
                    margin: 50,
                    bufferPages: true
                });
                const chunks = [];

                // Collect PDF data
                doc.on('data', chunk => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                // Add company logo if exists
                if (tenant.logo) {
                    const logoPath = path.join(__dirname, '../../', tenant.logo);
                    console.log('Looking for logo at:', logoPath);
                    if (fs.existsSync(logoPath)) {
                        try {
                            doc.image(logoPath, 50, 45, { width: 50, height: 50, fit: [50, 50] });
                        } catch (err) {
                            console.warn('Could not load logo:', err.message);
                        }
                    } else {
                        console.warn('Logo file not found at:', logoPath);
                    }
                }

                // Company Details
                doc.fontSize(18)
                    .font('Helvetica-Bold')
                    .fillColor('#000000')
                    .text(tenant.name || 'Company Name', 110, 50, { width: 250 });

                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#666666')
                    .text(tenant.address || 'Company Address', 110, 72)
                    .text(`Email: ${tenant.email || 'info@company.com'}`, 110, 85)
                    .text(`Phone: ${tenant.phone || 'N/A'}`, 110, 98);

                // Document Title
                doc.fontSize(24)
                    .font('Helvetica-Bold')
                    .fillColor('#2d3748')
                    .text('QUOTATION', 420, 50, { align: 'right' });

                // Quotation Number and Date
                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#666666')
                    .text(`Quote #: ${quotation.quotationNumber}`, 420, 78, { align: 'right' })
                    .text(`Date: ${new Date(quotation.createdAt).toLocaleDateString('en-IN')}`, 420, 91, { align: 'right' })
                    .text(`Valid Until: ${new Date(quotation.validUntil).toLocaleDateString('en-IN')}`, 420, 104, { align: 'right' })
                    .text(`Status: ${quotation.status}`, 420, 117, { align: 'right' });

                // Horizontal line
                doc.strokeColor('#cccccc')
                    .lineWidth(1)
                    .moveTo(50, 145)
                    .lineTo(545, 145)
                    .stroke();

                // Customer Details
                doc.fontSize(11)
                    .font('Helvetica-Bold')
                    .fillColor('#000000')
                    .text('Bill To:', 50, 165);

                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#333333')
                    .text(quotation.customer?.name || 'N/A', 50, 183)
                    .text(quotation.customer?.email || '', 50, 196)
                    .text(quotation.customer?.phone || '', 50, 209)
                    .text(quotation.customer?.address || '', 50, 222, { width: 250 });

                // Items Table Header
                const tableTop = 270;
                doc.fontSize(9)
                    .font('Helvetica-Bold')
                    .fillColor('#ffffff')
                    .rect(50, tableTop, 495, 22)
                    .fillAndStroke('#4a5568', '#4a5568');

                doc.fillColor('#ffffff')
                    .text('Item', 60, tableTop + 7, { width: 210 })
                    .text('Qty', 280, tableTop + 7, { width: 40, align: 'center' })
                    .text('Price', 330, tableTop + 7, { width: 65, align: 'right' })
                    .text('Tax', 405, tableTop + 7, { width: 45, align: 'right' })
                    .text('Total', 460, tableTop + 7, { width: 75, align: 'right' });

                // Items
                let yPosition = tableTop + 30;
                const itemsPerPage = 15;
                let itemCount = 0;

                quotation.items.forEach((item, index) => {
                    // Check if we need a new page
                    if (itemCount >= itemsPerPage && yPosition > 650) {
                        doc.addPage();
                        yPosition = 50;
                        itemCount = 0;
                    }

                    const bgColor = index % 2 === 0 ? '#f7fafc' : '#ffffff';
                    doc.rect(50, yPosition - 5, 495, 22)
                        .fillAndStroke(bgColor, bgColor);

                    // Parse values with fallbacks to prevent NaN
                    const price = parseFloat(item.unitPrice || 0);
                    const tax = parseFloat(item.taxRate || 0);
                    const quantity = parseFloat(item.quantity || 0);
                    const total = parseFloat(item.total || 0);

                    doc.fontSize(8)
                        .font('Helvetica')
                        .fillColor('#000000')
                        .text(item.product?.name || item.description || 'Item', 60, yPosition, { width: 210, ellipsis: true })
                        .text(quantity.toString(), 280, yPosition, { width: 40, align: 'center' })
                        .text(`Rs ${price.toFixed(2)}`, 330, yPosition, { width: 65, align: 'right' })
                        .text(`${tax.toFixed(0)}%`, 405, yPosition, { width: 45, align: 'right' })
                        .text(`Rs ${total.toFixed(2)}`, 460, yPosition, { width: 75, align: 'right' });

                    yPosition += 22;
                    itemCount++;
                });

                // Totals Section
                yPosition += 20;
                const totalsX = 380;

                // Parse all totals with fallbacks
                const subtotal = parseFloat(quotation.subtotal || 0);
                const tax = parseFloat(quotation.taxAmount || 0);
                const discount = parseFloat(quotation.discount || 0);
                const total = parseFloat(quotation.total || 0);

                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#333333')
                    .text('Subtotal:', totalsX, yPosition, { width: 80, align: 'right' })
                    .text(`Rs ${formatCurrencyForPDF(subtotal)}`, 470, yPosition, { width: 65, align: 'right' });

                yPosition += 18;
                doc.text('Tax:', totalsX, yPosition, { width: 80, align: 'right' })
                    .text(`Rs ${formatCurrencyForPDF(tax)}`, 470, yPosition, { width: 65, align: 'right' });
                if (discount > 0) {
                    yPosition += 18;
                    doc.text('Discount:', totalsX, yPosition, { width: 80, align: 'right' })
                        .text(`- Rs ${formatCurrencyForPDF(discount)}`, 470, yPosition, { width: 65, align: 'right' });
                }

                yPosition += 20;
                doc.fontSize(11)
                    .font('Helvetica-Bold')
                    .fillColor('#000000')
                    .rect(380, yPosition - 5, 155, 26)
                    .fillAndStroke('#e2e8f0', '#e2e8f0');

                doc.fillColor('#000000')
                    .text('Total:', totalsX, yPosition + 4, { width: 80, align: 'right' })
                    .text(`Rs ${formatCurrencyForPDF(total)}`, 470, yPosition + 4, { width: 65, align: 'right' });

                // Notes
                if (quotation.notes) {
                    yPosition += 60;
                    doc.fontSize(10)
                        .font('Helvetica-Bold')
                        .fillColor('#000000')
                        .text('Notes:', 50, yPosition);

                    doc.fontSize(9)
                        .font('Helvetica')
                        .fillColor('#333333')
                        .text(quotation.notes, 50, yPosition + 15, { width: 495, align: 'left' });
                }

                // Terms and Conditions
                yPosition += 80;
                if (yPosition > 700) {
                    doc.addPage();
                    yPosition = 50;
                }

                doc.fontSize(10)
                    .font('Helvetica-Bold')
                    .fillColor('#000000')
                    .text('Terms & Conditions:', 50, yPosition);

                doc.fontSize(8)
                    .font('Helvetica')
                    .fillColor('#666666')
                    .text('1. Payment is due within 30 days of quotation date.', 50, yPosition + 15)
                    .text('2. This quotation is valid for the period mentioned above.', 50, yPosition + 28)
                    .text('3. All prices are in Indian Rupees (INR).', 50, yPosition + 41)
                    .text('4. Goods once sold cannot be returned or exchanged.', 50, yPosition + 54);

                // Footer
                const pageCount = doc.bufferedPageRange().count;
                for (let i = 0; i < pageCount; i++) {
                    doc.switchToPage(i);
                    doc.fontSize(8)
                        .fillColor('#999999')
                        .text(
                            `Page ${i + 1} of ${pageCount} | Generated on ${new Date().toLocaleDateString('en-IN')} | ${tenant.name}`,
                            50,
                            750,
                            { align: 'center', width: 495 }
                        );
                }

                doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * Generate Invoice PDF
     */
    static async generateInvoicePDF(invoice, tenant) {
        return new Promise((resolve, reject) => {
            try {
                const doc = new PDFDocument({
                    size: 'A4',
                    margin: 50,
                    bufferPages: true
                });
                const chunks = [];

                doc.on('data', chunk => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                // Add company logo if exists
                if (tenant.logo) {
                    const logoPath = path.join(__dirname, '../../', tenant.logo);
                    console.log('Looking for logo at:', logoPath);
                    if (fs.existsSync(logoPath)) {
                        try {
                            doc.image(logoPath, 50, 45, { fit: [50, 50], align: 'center', valign: 'center' });
                        } catch (err) {
                            console.warn('Could not load logo:', err.message);
                        }
                    } else {
                        console.warn('Logo file not found at:', logoPath);
                    }
                }

                // Company Details
                doc.fontSize(18)
                    .font('Helvetica-Bold')
                    .text(tenant.name || 'Company Name', 110, 52, { width: 280 });

                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#666666')
                    .text(tenant.address || 'Company Address', 110, 74)
                    .text(`Email: ${tenant.email || 'info@company.com'}`, 110, 87)
                    .text(`Phone: ${tenant.phone || 'N/A'}`, 110, 100)
                    .text(`GSTIN: ${tenant.gstin || 'N/A'}`, 110, 113);

                // Document Title
                doc.fontSize(24)
                    .font('Helvetica-Bold')
                    .fillColor('#2d3748')
                    .text('INVOICE', 400, 50, { align: 'right' });

                // Invoice Number and Date
                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#666666')
                    .text(`Invoice #: ${invoice.invoiceNumber}`, 400, 80, { align: 'right' })
                    .text(`Date: ${new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}`, 400, 93, { align: 'right' })
                    .text(`Due Date: ${new Date(invoice.dueDate).toLocaleDateString('en-IN')}`, 400, 106, { align: 'right' })
                    .text(`Status: ${invoice.status}`, 400, 119, { align: 'right' });

                // Add "PAID" stamp if paid
                if (invoice.status === 'PAID') {
                    doc.fontSize(48)
                        .font('Helvetica-Bold')
                        .fillColor('#48bb78')
                        .opacity(0.3)
                        .text('PAID', 200, 200, { align: 'center', width: 200, rotate: -30 })
                        .opacity(1);
                }

                // Horizontal line
                doc.strokeColor('#cccccc')
                    .lineWidth(1)
                    .moveTo(50, 145)
                    .lineTo(545, 145)
                    .stroke();

                // Customer Details
                doc.fontSize(11)
                    .font('Helvetica-Bold')
                    .fillColor('#000000')
                    .text('Bill To:', 50, 165);

                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#333333')
                    .text(invoice.customer?.name || 'N/A', 50, 183)
                    .text(invoice.customer?.email || '', 50, 196)
                    .text(invoice.customer?.phone || '', 50, 209)
                    .text(invoice.customer?.address || '', 50, 222, { width: 250 });

                // Items Table Header
                const tableTop = 270;
                doc.fontSize(9)
                    .font('Helvetica-Bold')
                    .fillColor('#ffffff')
                    .rect(50, tableTop, 495, 22)
                    .fillAndStroke('#2d3748', '#2d3748');

                doc.fillColor('#ffffff')
                    .text('Item', 60, tableTop + 7, { width: 210 })
                    .text('Qty', 280, tableTop + 7, { width: 40, align: 'center' })
                    .text('Price', 330, tableTop + 7, { width: 65, align: 'right' })
                    .text('Tax', 405, tableTop + 7, { width: 45, align: 'right' })
                    .text('Total', 460, tableTop + 7, { width: 75, align: 'right' });

                // Items
                let yPosition = tableTop + 30;
                const itemsPerPage = 15;
                let itemCount = 0;

                invoice.items.forEach((item, index) => {
                    if (itemCount >= itemsPerPage && yPosition > 650) {
                        doc.addPage();
                        yPosition = 50;
                        itemCount = 0;
                    }

                    const bgColor = index % 2 === 0 ? '#f7fafc' : '#ffffff';
                    doc.rect(50, yPosition - 5, 495, 22)
                        .fillAndStroke(bgColor, bgColor);

                    // Parse values with fallbacks to prevent NaN
                    const price = parseFloat(item.unitPrice || 0);
                    const tax = parseFloat(item.taxRate || 0);
                    const quantity = parseFloat(item.quantity || 0);
                    const total = parseFloat(item.total || 0);

                    doc.fontSize(8)
                        .font('Helvetica')
                        .fillColor('#000000')
                        .text(item.product?.name || item.description || 'Item', 60, yPosition, { width: 210, ellipsis: true })
                        .text(quantity.toString(), 280, yPosition, { width: 40, align: 'center' })
                        .text(`Rs ${formatCurrencyForPDF(price)}`, 330, yPosition, { width: 65, align: 'right' })
                        .text(`${tax.toFixed(0)}%`, 405, yPosition, { width: 45, align: 'right' })
                        .text(`Rs ${formatCurrencyForPDF(total)}`, 460, yPosition, { width: 75, align: 'right' });

                    yPosition += 22;
                    itemCount++;
                });

                // Totals Section
                yPosition += 20;
                const totalsX = 380;

                // Parse all totals with fallbacks
                const subtotal = parseFloat(invoice.subtotal || 0);
                const tax = parseFloat(invoice.taxAmount || 0);
                const discount = parseFloat(invoice.discount || 0);
                const total = parseFloat(invoice.total || 0);
                const paid = parseFloat(invoice.paidAmount || 0);
                const balance = parseFloat(invoice.dueAmount || 0);

                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#333333')
                    .text('Subtotal:', totalsX, yPosition, { width: 80, align: 'right' })
                    .text(`Rs ${formatCurrencyForPDF(subtotal)}`, 470, yPosition, { width: 65, align: 'right' });

                yPosition += 18;
                doc.text('Tax:', totalsX, yPosition, { width: 80, align: 'right' })
                    .text(`Rs ${formatCurrencyForPDF(tax)}`, 470, yPosition, { width: 65, align: 'right' });

                if (discount > 0) {
                    yPosition += 18;
                    doc.text('Discount:', totalsX, yPosition, { width: 80, align: 'right' })
                        .text(`- Rs ${formatCurrencyForPDF(discount)}`, 470, yPosition, { width: 65, align: 'right' });
                }

                yPosition += 20;
                doc.fontSize(11)
                    .font('Helvetica-Bold')
                    .fillColor('#000000')
                    .rect(380, yPosition - 5, 155, 26)
                    .fillAndStroke('#e2e8f0', '#e2e8f0');

                doc.fillColor('#000000')
                    .text('Total:', totalsX, yPosition + 4, { width: 80, align: 'right' })
                    .text(`Rs ${formatCurrencyForPDF(total)}`, 470, yPosition + 4, { width: 65, align: 'right' });

                // Payment Information
                yPosition += 45;
                doc.fontSize(10)
                    .font('Helvetica-Bold')
                    .fillColor('#000000')
                    .text('Payment Information:', 50, yPosition);

                doc.fontSize(9)
                    .font('Helvetica')
                    .fillColor('#333333')
                    .text(`Amount Paid: Rs ${formatCurrencyForPDF(paid)}`, 50, yPosition + 15)
                    .text(`Balance Due: Rs ${formatCurrencyForPDF(balance)}`, 50, yPosition + 30);

                // Bank Details (if available)
                if (tenant.bankDetails) {
                    yPosition += 65;
                    doc.fontSize(10)
                        .font('Helvetica-Bold')
                        .fillColor('#000000')
                        .text('Bank Details:', 50, yPosition);

                    doc.fontSize(9)
                        .font('Helvetica')
                        .fillColor('#333333')
                        .text(tenant.bankDetails, 50, yPosition + 15, { width: 495 });
                }

                // Notes
                if (invoice.notes) {
                    yPosition += 60;
                    if (yPosition > 700) {
                        doc.addPage();
                        yPosition = 50;
                    }

                    doc.fontSize(10)
                        .font('Helvetica-Bold')
                        .fillColor('#000000')
                        .text('Notes:', 50, yPosition);

                    doc.fontSize(9)
                        .font('Helvetica')
                        .fillColor('#333333')
                        .text(invoice.notes, 50, yPosition + 15, { width: 495 });
                }

                // Terms and Conditions
                yPosition += 80;
                if (yPosition > 650) {
                    doc.addPage();
                    yPosition = 50;
                }

                doc.fontSize(10)
                    .font('Helvetica-Bold')
                    .fillColor('#000000')
                    .text('Terms & Conditions:', 50, yPosition);

                doc.fontSize(8)
                    .font('Helvetica')
                    .fillColor('#666666')
                    .text('1. Payment is due by the due date mentioned above.', 50, yPosition + 15)
                    .text('2. Late payments may incur additional charges.', 50, yPosition + 28)
                    .text('3. All prices are in Indian Rupees (INR).', 50, yPosition + 41)
                    .text('4. Please make payment to the bank account details mentioned above.', 50, yPosition + 54);

                // Footer
                const pageCount = doc.bufferedPageRange().count;
                for (let i = 0; i < pageCount; i++) {
                    doc.switchToPage(i);
                    doc.fontSize(8)
                        .fillColor('#999999')
                        .text(
                            `Page ${i + 1} of ${pageCount} | Generated on ${new Date().toLocaleDateString('en-IN')} | ${tenant.name}`,
                            50,
                            750,
                            { align: 'center', width: 495 }
                        );
                }

                doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }
}

module.exports = PDFService;

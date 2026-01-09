const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    console.log('🧹 Cleaning existing database...');

    // Delete in correct order to respect foreign key constraints
    await prisma.activity.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.invoiceItem.deleteMany();
    await prisma.invoice.deleteMany();
    await prisma.quotationItem.deleteMany();
    await prisma.quotation.deleteMany();
    await prisma.order.deleteMany();
    await prisma.task.deleteMany();
    await prisma.opportunity.deleteMany();
    await prisma.lead.deleteMany();
    await prisma.customer.deleteMany();
    await prisma.product.deleteMany();
    await prisma.warehouse.deleteMany();
    await prisma.category.deleteMany();
    await prisma.department.deleteMany();
    await prisma.designation.deleteMany();
    await prisma.user.deleteMany();
    await prisma.tenant.deleteMany();

    console.log('✅ Database cleaned');

    // Hash password for all users
    const hashedPassword = await bcrypt.hash('password123', 10);

    // Create Super Admin Tenant
    console.log('🏢 Creating Super Admin tenant...');
    const superAdminTenant = await prisma.tenant.create({
        data: {
            name: 'Super Admin Organization',
            slug: 'super-admin-org',
            plan: 'enterprise',
            isActive: true,
        },
    });

    // Create Super Admin User
    const superAdmin = await prisma.user.create({
        data: {
            email: 'superadmin@crm.com',
            password: hashedPassword,
            firstName: 'Super',
            lastName: 'Admin',
            role: 'SUPER_ADMIN',
            phone: '+91-9999999999',
            tenantId: superAdminTenant.id,
        },
    });

    console.log('✅ Super Admin created: superadmin@crm.com / password123');

    // Create Admin Tenants and Users
    const adminData = [
        { name: 'Tech Solutions Pvt Ltd', slug: 'tech-solutions', email: 'admin1@techsolutions.com', phone: '+91-9876543210', city: 'Bangalore' },
        { name: 'Global Enterprises Inc', slug: 'global-enterprises', email: 'admin2@globalent.com', phone: '+91-9876543211', city: 'Delhi' },
        { name: 'Innovative Systems Ltd', slug: 'innovative-systems', email: 'admin3@innovative.com', phone: '+91-9876543212', city: 'Pune' },
    ];

    const admins = [];
    const tenants = [];

    for (let i = 0; i < adminData.length; i++) {
        const data = adminData[i];
        console.log(`🏢 Creating tenant: ${data.name}...`);

        const tenant = await prisma.tenant.create({
            data: {
                name: data.name,
                slug: data.slug,
                plan: i === 0 ? 'enterprise' : i === 1 ? 'professional' : 'basic',
                isActive: true,
            },
        });

        const admin = await prisma.user.create({
            data: {
                email: data.email,
                password: hashedPassword,
                firstName: `Admin`,
                lastName: `${i + 1}`,
                role: 'ADMIN',
                phone: data.phone,
                tenantId: tenant.id,
            },
        });

        console.log(`✅ Admin created: ${data.email} / password123`);

        tenants.push(tenant);
        admins.push(admin);

        // Create Designations for each tenant
        const designations = await Promise.all([
            prisma.designation.create({ data: { name: 'Sales Manager', tenantId: tenant.id } }),
            prisma.designation.create({ data: { name: 'Sales Executive', tenantId: tenant.id } }),
            prisma.designation.create({ data: { name: 'Business Development Manager', tenantId: tenant.id } }),
            prisma.designation.create({ data: { name: 'Account Manager', tenantId: tenant.id } }),
            prisma.designation.create({ data: { name: 'Customer Success Manager', tenantId: tenant.id } }),
        ]);

        // Create Departments for each tenant
        const departments = await Promise.all([
            prisma.department.create({ data: { name: 'Sales', tenantId: tenant.id } }),
            prisma.department.create({ data: { name: 'Marketing', tenantId: tenant.id } }),
            prisma.department.create({ data: { name: 'Operations', tenantId: tenant.id } }),
            prisma.department.create({ data: { name: 'Finance', tenantId: tenant.id } }),
            prisma.department.create({ data: { name: 'Support', tenantId: tenant.id } }),
        ]);

        // Create Categories for each tenant
        const categories = await Promise.all([
            prisma.category.create({ data: { name: 'Software', description: 'Software products and licenses', tenantId: tenant.id } }),
            prisma.category.create({ data: { name: 'Hardware', description: 'Computer hardware and peripherals', tenantId: tenant.id } }),
            prisma.category.create({ data: { name: 'Services', description: 'Professional services', tenantId: tenant.id } }),
            prisma.category.create({ data: { name: 'Consulting', description: 'Consulting and advisory services', tenantId: tenant.id } }),
            prisma.category.create({ data: { name: 'Training', description: 'Training and development', tenantId: tenant.id } }),
        ]);

        // Create Warehouses for each tenant
        const warehouses = await Promise.all([
            prisma.warehouse.create({
                data: {
                    name: 'Main Warehouse',
                    code: `WH-${i + 1}-01`,
                    address: { city: data.city, location: 'Main Area' },
                    tenantId: tenant.id,
                },
            }),
            prisma.warehouse.create({
                data: {
                    name: 'Secondary Warehouse',
                    code: `WH-${i + 1}-02`,
                    address: { city: data.city, location: 'Secondary Area' },
                    tenantId: tenant.id,
                },
            }),
        ]);

        // Create Staff for each admin
        const staffMembers = [];
        for (let j = 1; j <= 5; j++) {
            const staff = await prisma.user.create({
                data: {
                    email: `staff${j}.admin${i + 1}@company.com`,
                    password: hashedPassword,
                    firstName: `Staff${j}`,
                    lastName: `Admin${i + 1}`,
                    role: 'STAFF',
                    phone: `+91-98765432${i}${j}`,
                    tenantId: tenant.id,
                    designationId: designations[j - 1]?.id,
                    departmentId: departments[j - 1]?.id,
                },
            });
            staffMembers.push(staff);
            console.log(`  👤 Staff created: staff${j}.admin${i + 1}@company.com / password123`);
        }

        // Create Products for each tenant
        const products = [];
        const productData = [
            { name: 'Enterprise CRM Software', description: 'Complete CRM solution', mrp: 55000, costPrice: 40000, sellingPrice: 50000, sku: `CRM-ENT-${i + 1}-001` },
            { name: 'Cloud Storage - 1TB', description: 'Cloud storage subscription', mrp: 6000, costPrice: 4000, sellingPrice: 5000, sku: `CLOUD-1TB-${i + 1}-001` },
            { name: 'Business Laptop', description: 'High-performance laptop', mrp: 80000, costPrice: 60000, sellingPrice: 75000, sku: `LAPTOP-BIZ-${i + 1}-001` },
            { name: 'Consulting Hours', description: 'Professional consulting', mrp: 2500, costPrice: 1500, sellingPrice: 2000, sku: `CONSULT-HR-${i + 1}-001` },
            { name: 'Training Package', description: 'Employee training program', mrp: 18000, costPrice: 12000, sellingPrice: 15000, sku: `TRAIN-PKG-${i + 1}-001` },
            { name: 'Office Suite License', description: 'Annual office software license', mrp: 10000, costPrice: 6000, sellingPrice: 8000, sku: `OFFICE-LIC-${i + 1}-001` },
            { name: 'Wireless Mouse', description: 'Ergonomic wireless mouse', mrp: 1000, costPrice: 500, sellingPrice: 800, sku: `MOUSE-WL-${i + 1}-001` },
            { name: 'Mechanical Keyboard', description: 'Premium mechanical keyboard', mrp: 6000, costPrice: 3500, sellingPrice: 5000, sku: `KB-MECH-${i + 1}-001` },
        ];

        for (const prod of productData) {
            const product = await prisma.product.create({
                data: {
                    ...prod,
                    categoryId: categories[Math.floor(Math.random() * categories.length)].id,
                    tenantId: tenant.id,
                },
            });

            // Create stock for this product
            await prisma.stock.create({
                data: {
                    productId: product.id,
                    warehouseId: warehouses[0].id,
                    quantity: Math.floor(Math.random() * 500) + 50,
                },
            });

            products.push(product);
        }

        // Create Customers for each tenant
        const customers = [];
        const customerData = [
            { name: 'Acme Corporation', email: 'contact@acme.com', phone: '+91-9001001001', company: 'Acme Corp' },
            { name: 'Global Tech Inc', email: 'info@globaltech.com', phone: '+91-9001001002', company: 'Global Tech' },
            { name: 'Innovate Solutions', email: 'hello@innovate.com', phone: '+91-9001001003', company: 'Innovate Ltd' },
            { name: 'Smart Systems', email: 'contact@smartsys.com', phone: '+91-9001001004', company: 'Smart Systems' },
            { name: 'Future Enterprises', email: 'info@future.com', phone: '+91-9001001005', company: 'Future Ent' },
        ];

        for (const cust of customerData) {
            const customer = await prisma.customer.create({
                data: {
                    ...cust,
                    billingAddress: { city: data.city, address: `${data.city}, India` },
                    tenantId: tenant.id,
                },
            });
            customers.push(customer);
        }

        // Create Leads for each tenant
        const leads = [];
        const leadStatuses = ['NEW', 'CONTACTED', 'QUALIFIED', 'NEGOTIATION'];
        const leadSources = ['WEBSITE', 'REFERRAL', 'FACEBOOK', 'GOOGLE_ADS', 'WHATSAPP'];
        const priorities = ['HOT', 'WARM', 'COLD'];

        for (let j = 0; j < 10; j++) {
            const lead = await prisma.lead.create({
                data: {
                    firstName: `Lead${j + 1}`,
                    lastName: `${data.name}`,
                    email: `lead${j + 1}.tenant${i + 1}@example.com`,
                    phone: `+91-900100${i}00${j}`,
                    company: `Lead Company ${j + 1}`,
                    status: leadStatuses[Math.floor(Math.random() * leadStatuses.length)],
                    source: leadSources[Math.floor(Math.random() * leadSources.length)],
                    priority: priorities[Math.floor(Math.random() * priorities.length)],
                    notes: { text: `Sample lead notes for lead ${j + 1}` },
                    tags: ['sales', 'potential'],
                    tenantId: tenant.id,
                    assignedToId: staffMembers[Math.floor(Math.random() * staffMembers.length)].id,
                    createdById: admin.id,
                },
            });
            leads.push(lead);
        }

        // Create Opportunities for each tenant
        const opportunities = [];
        const oppStages = ['QUALIFICATION', 'NEEDS_ANALYSIS', 'PROPOSAL', 'NEGOTIATION'];

        for (let j = 0; j < 5; j++) {
            const opportunity = await prisma.opportunity.create({
                data: {
                    name: `Opportunity ${j + 1} - ${data.name}`,
                    description: `High-value opportunity for ${products[j].name}`,
                    amount: (j + 1) * 100000,
                    stage: oppStages[Math.floor(Math.random() * oppStages.length)],
                    probability: 50 + (j * 10),
                    expectedCloseDate: new Date(Date.now() + (30 + j * 10) * 24 * 60 * 60 * 1000),
                    notes: { text: `Sample opportunity notes for opportunity ${j + 1}` },
                    tags: ['high-value', 'enterprise'],
                    tenantId: tenant.id,
                    contactName: customers[j].name,
                    contactEmail: customers[j].email,
                    contactPhone: customers[j].phone,
                    company: customers[j].company,
                    assignedToId: staffMembers[Math.floor(Math.random() * staffMembers.length)].id,
                    createdById: admin.id,
                    leadId: leads[j].id,
                },
            });
            opportunities.push(opportunity);
        }

        // Create Tasks for each tenant
        const taskStatuses = ['TODO', 'IN_PROGRESS', 'DONE'];
        const taskPriorities = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];

        for (let j = 0; j < 15; j++) {
            await prisma.task.create({
                data: {
                    title: `Task ${j + 1} - ${data.name}`,
                    description: `Complete this task for ${j % 2 === 0 ? 'lead' : 'opportunity'} follow-up`,
                    status: taskStatuses[Math.floor(Math.random() * taskStatuses.length)],
                    priority: taskPriorities[Math.floor(Math.random() * taskPriorities.length)],
                    dueDate: new Date(Date.now() + (5 + j) * 24 * 60 * 60 * 1000),
                    tags: ['follow-up', 'important'],
                    tenantId: tenant.id,
                    assignedToId: staffMembers[Math.floor(Math.random() * staffMembers.length)].id,
                    createdById: admin.id,
                    leadId: j % 2 === 0 ? leads[Math.floor(j / 2)]?.id : null,
                    opportunityId: j % 2 === 1 ? opportunities[Math.floor(j / 2)]?.id : null,
                },
            });
        }

        // Create Quotations for each tenant
        const quotations = [];
        for (let j = 0; j < 5; j++) {
            const selectedProducts = products.slice(j, j + 3);
            const quotation = await prisma.quotation.create({
                data: {
                    quotationNumber: `QT-${i + 1}-${String(j + 1).padStart(4, '0')}`,
                    status: j < 3 ? 'SENT' : 'DRAFT',
                    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                    subtotal: 0,
                    taxAmount: 0,
                    discount: 1000,
                    total: 0,
                    notes: 'Thank you for your business',
                    termsConditions: 'Payment within 30 days',
                    tenantId: tenant.id,
                    customerId: customers[j].id,
                    leadId: leads[j]?.id,
                    createdById: staffMembers[0].id,
                },
            });

            let subtotal = 0;
            for (const prod of selectedProducts) {
                const quantity = Math.floor(Math.random() * 5) + 1;
                await prisma.quotationItem.create({
                    data: {
                        quotationId: quotation.id,
                        productId: prod.id,
                        description: prod.description,
                        quantity: quantity,
                        unitPrice: prod.sellingPrice,
                        total: quantity * prod.sellingPrice,
                    },
                });
                subtotal += quantity * prod.sellingPrice;
            }

            const taxAmount = subtotal * 0.18;
            const total = subtotal + taxAmount - 1000;

            await prisma.quotation.update({
                where: { id: quotation.id },
                data: { subtotal, taxAmount, total },
            });

            quotations.push(quotation);
        }

        // Create Invoices for each tenant
        const invoices = [];
        const paymentStatuses = ['UNPAID', 'PARTIAL', 'PAID'];

        for (let j = 0; j < 5; j++) {
            const selectedProducts = products.slice(j, j + 2);
            const invoice = await prisma.invoice.create({
                data: {
                    invoiceNumber: `INV-${i + 1}-${String(j + 1).padStart(4, '0')}`,
                    invoiceDate: new Date(Date.now() - j * 10 * 24 * 60 * 60 * 1000),
                    dueDate: new Date(Date.now() + (30 - j * 5) * 24 * 60 * 60 * 1000),
                    status: 'SENT',
                    paymentStatus: paymentStatuses[Math.floor(Math.random() * paymentStatuses.length)],
                    subtotal: 0,
                    taxAmount: 0,
                    discount: 500,
                    total: 0,
                    paidAmount: 0,
                    dueAmount: 0,
                    notes: 'Thank you for your payment',
                    tenantId: tenant.id,
                    customerId: customers[j].id,
                },
            });

            let subtotal = 0;
            for (const prod of selectedProducts) {
                const quantity = Math.floor(Math.random() * 3) + 1;
                await prisma.invoiceItem.create({
                    data: {
                        invoiceId: invoice.id,
                        productId: prod.id,
                        description: prod.description,
                        quantity: quantity,
                        unitPrice: prod.sellingPrice,
                        total: quantity * prod.sellingPrice,
                    },
                });
                subtotal += quantity * prod.sellingPrice;
            }

            const taxAmount = subtotal * 0.18;
            const total = subtotal + taxAmount - 500;
            const paidAmount = invoice.paymentStatus === 'PAID' ? total : invoice.paymentStatus === 'PARTIAL' ? total * 0.5 : 0;
            const dueAmount = total - paidAmount;

            await prisma.invoice.update({
                where: { id: invoice.id },
                data: { subtotal, taxAmount, total, paidAmount, dueAmount },
            });

            invoices.push(invoice);
        }

        // Create Transactions (Accounts) for each tenant
        const transactionTypes = ['INCOME', 'EXPENSE'];
        const incomeCategories = ['Sales Revenue', 'Service Income', 'Consulting', 'Commission'];
        const expenseCategories = ['Salary', 'Rent', 'Utilities', 'Marketing', 'Travel'];
        const paymentMethods = ['Cash', 'Bank Transfer', 'Credit Card', 'UPI'];

        // Create income transactions from invoices
        for (let j = 0; j < invoices.length; j++) {
            const invoice = invoices[j];
            if (invoice.paymentStatus === 'PAID' || invoice.paymentStatus === 'PARTIAL') {
                await prisma.transaction.create({
                    data: {
                        type: 'INCOME',
                        category: incomeCategories[Math.floor(Math.random() * incomeCategories.length)],
                        description: `Payment received for ${invoice.invoiceNumber}`,
                        amount: invoice.paidAmount,
                        referenceNo: invoice.invoiceNumber,
                        transactionDate: new Date(Date.now() - j * 5 * 24 * 60 * 60 * 1000),
                        paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
                        paymentStatus: 'PAID',
                        notes: `Payment for invoice ${invoice.invoiceNumber}`,
                        tags: ['invoice-payment', 'income'],
                        tenantId: tenant.id,
                        customerId: invoice.customerId,
                        invoiceId: invoice.id,
                        createdById: staffMembers[0].id,
                    },
                });
            }
        }

        // Create expense transactions
        for (let j = 0; j < 10; j++) {
            await prisma.transaction.create({
                data: {
                    type: 'EXPENSE',
                    category: expenseCategories[Math.floor(Math.random() * expenseCategories.length)],
                    description: `${expenseCategories[Math.floor(Math.random() * expenseCategories.length)]} expense for month`,
                    amount: Math.floor(Math.random() * 50000) + 10000,
                    referenceNo: `EXP-${i + 1}-${String(j + 1).padStart(4, '0')}`,
                    transactionDate: new Date(Date.now() - j * 3 * 24 * 60 * 60 * 1000),
                    paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
                    paymentStatus: j < 7 ? 'PAID' : 'UNPAID',
                    notes: `Monthly ${expenseCategories[Math.floor(Math.random() * expenseCategories.length)]} expense`,
                    tags: ['expense', 'monthly'],
                    tenantId: tenant.id,
                    createdById: staffMembers[0].id,
                },
            });
        }

        // Create some additional income transactions
        for (let j = 0; j < 5; j++) {
            await prisma.transaction.create({
                data: {
                    type: 'INCOME',
                    category: incomeCategories[Math.floor(Math.random() * incomeCategories.length)],
                    description: `Direct ${incomeCategories[Math.floor(Math.random() * incomeCategories.length)]} received`,
                    amount: Math.floor(Math.random() * 100000) + 20000,
                    referenceNo: `INC-${i + 1}-${String(j + 1).padStart(4, '0')}`,
                    transactionDate: new Date(Date.now() - j * 4 * 24 * 60 * 60 * 1000),
                    paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
                    paymentStatus: 'PAID',
                    notes: `Direct income transaction`,
                    tags: ['income', 'direct'],
                    tenantId: tenant.id,
                    customerId: customers[Math.floor(Math.random() * customers.length)].id,
                    createdById: staffMembers[0].id,
                },
            });
        }

        console.log(`✅ Completed seeding for ${data.name}`);
        console.log('');
    }

    console.log('🎉 Seeding completed successfully!');
    console.log('');
    console.log('📋 LOGIN CREDENTIALS:');
    console.log('════════════════════════════════════════════════');
    console.log('Super Admin:');
    console.log('  Email: superadmin@crm.com');
    console.log('  Password: password123');
    console.log('');
    console.log('Admin 1 (Tech Solutions Pvt Ltd):');
    console.log('  Email: admin1@techsolutions.com');
    console.log('  Password: password123');
    console.log('  Staff: staff1.admin1@company.com to staff5.admin1@company.com');
    console.log('');
    console.log('Admin 2 (Global Enterprises Inc):');
    console.log('  Email: admin2@globalent.com');
    console.log('  Password: password123');
    console.log('  Staff: staff1.admin2@company.com to staff5.admin2@company.com');
    console.log('');
    console.log('Admin 3 (Innovative Systems Ltd):');
    console.log('  Email: admin3@innovative.com');
    console.log('  Password: password123');
    console.log('  Staff: staff1.admin3@company.com to staff5.admin3@company.com');
    console.log('');
    console.log('All staff passwords: password123');
    console.log('════════════════════════════════════════════════');
}

main()
    .catch((e) => {
        console.error('Error during seeding:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

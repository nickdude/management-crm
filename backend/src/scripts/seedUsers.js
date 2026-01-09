const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../utils/password');

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting user seeding...');

    try {
        // Create or update Super Admin
        const superAdminEmail = 'superadmin@crm.com';
        const existingSuperAdmin = await prisma.user.findUnique({
            where: { email: superAdminEmail },
        });

        if (!existingSuperAdmin) {
            // Create a tenant for super admin (or use existing)
            let superAdminTenant = await prisma.tenant.findFirst({
                where: { slug: 'super-admin-tenant' },
            });

            if (!superAdminTenant) {
                superAdminTenant = await prisma.tenant.create({
                    data: {
                        name: 'Super Admin',
                        slug: 'super-admin-tenant',
                        isActive: true,
                    },
                });
            }

            const hashedPassword = await hashPassword('password123');
            await prisma.user.create({
                data: {
                    email: superAdminEmail,
                    password: hashedPassword,
                    firstName: 'Super',
                    lastName: 'Admin',
                    role: 'SUPER_ADMIN',
                    isActive: true,
                    isEmailVerified: true,
                    tenantId: superAdminTenant.id,
                },
            });
            console.log('✅ Created Super Admin: superadmin@crm.com');
        } else {
            console.log('ℹ️  Super Admin already exists');
        }

        // Create Admin 1 - Tech Solutions Pvt Ltd
        await createTenantWithAdmin(
            'Tech Solutions Pvt Ltd',
            'tech-solutions',
            'admin1@techsolutions.com',
            'Admin1',
            'TechSolutions'
        );

        // Create Admin 2 - Global Enterprises Inc
        await createTenantWithAdmin(
            'Global Enterprises Inc',
            'global-enterprises',
            'admin2@globalent.com',
            'Admin2',
            'GlobalEnt'
        );

        // Create Admin 3 - Innovative Systems Ltd
        await createTenantWithAdmin(
            'Innovative Systems Ltd',
            'innovative-systems',
            'admin3@innovative.com',
            'Admin3',
            'Innovative'
        );

        console.log('🎉 User seeding completed successfully!');
    } catch (error) {
        console.error('❌ Error during seeding:', error);
        throw error;
    }
}

async function createTenantWithAdmin(tenantName, slug, adminEmail, firstName, lastName) {
    // Check if tenant exists
    let tenant = await prisma.tenant.findUnique({
        where: { slug },
    });

    if (!tenant) {
        tenant = await prisma.tenant.create({
            data: {
                name: tenantName,
                slug,
                isActive: true,
            },
        });
        console.log(`✅ Created tenant: ${tenantName}`);
    } else {
        console.log(`ℹ️  Tenant ${tenantName} already exists`);
    }

    // Check if admin exists
    const existingAdmin = await prisma.user.findUnique({
        where: { email: adminEmail },
    });

    if (!existingAdmin) {
        const hashedPassword = await hashPassword('password123');
        await prisma.user.create({
            data: {
                email: adminEmail,
                password: hashedPassword,
                firstName,
                lastName,
                role: 'ADMIN',
                isActive: true,
                isEmailVerified: true,
                tenantId: tenant.id,
            },
        });
        console.log(`✅ Created admin: ${adminEmail}`);
    } else {
        console.log(`ℹ️  Admin ${adminEmail} already exists`);
    }

    // Create 5 staff members for this tenant
    for (let i = 1; i <= 5; i++) {
        const staffEmail = `staff${i}.${adminEmail.split('@')[0]}@company.com`;
        const existingStaff = await prisma.user.findUnique({
            where: { email: staffEmail },
        });

        if (!existingStaff) {
            const hashedPassword = await hashPassword('password123');
            await prisma.user.create({
                data: {
                    email: staffEmail,
                    password: hashedPassword,
                    firstName: `Staff${i}`,
                    lastName: lastName,
                    role: 'STAFF',
                    isActive: true,
                    isEmailVerified: true,
                    tenantId: tenant.id,
                },
            });
            console.log(`✅ Created staff: ${staffEmail}`);
        } else {
            console.log(`ℹ️  Staff ${staffEmail} already exists`);
        }
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

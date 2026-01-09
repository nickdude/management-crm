/*
  Seed subscription plans and activate one tenant for demo.
  Safe to run multiple times (uses upsert logic).
*/

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Seeding subscription plans...');

    const plans = [
        {
            name: 'Basic',
            slug: 'basic',
            description: 'For small teams getting started',
            price: 999,
            billingCycle: 'MONTHLY',
            features: { reports: false, automations: false },
            maxUsers: 5,
            maxLeads: 2000,
            maxStorage: 1024,
            isActive: true,
            isPopular: false,
        },
        {
            name: 'Standard',
            slug: 'standard',
            description: 'Best value for growing teams',
            price: 2499,
            billingCycle: 'MONTHLY',
            features: { reports: true, automations: true },
            maxUsers: 25,
            maxLeads: 20000,
            maxStorage: 10_240,
            isActive: true,
            isPopular: true,
        },
        {
            name: 'Premium',
            slug: 'premium',
            description: 'Advanced features and higher limits',
            price: 4999,
            billingCycle: 'MONTHLY',
            features: { reports: true, automations: true, sso: true },
            maxUsers: 100,
            maxLeads: 100000,
            maxStorage: 102_400,
            isActive: true,
            isPopular: false,
        },
    ];

    const upserted = [];
    for (const p of plans) {
        const plan = await prisma.subscriptionPlan.upsert({
            where: { slug: p.slug },
            update: {
                name: p.name,
                description: p.description,
                price: p.price,
                billingCycle: p.billingCycle,
                features: p.features,
                maxUsers: p.maxUsers,
                maxLeads: p.maxLeads,
                maxStorage: p.maxStorage,
                isActive: p.isActive,
                isPopular: p.isPopular,
                updatedAt: new Date(),
            },
            create: p,
        });
        upserted.push(plan);
    }

    console.log(`Upserted ${upserted.length} plans.`);

    // Try to activate a known tenant, else first tenant
    const preferredNames = [
        'Tech Solutions Pvt Ltd',
        'Global Enterprises Inc',
        'Innovative Systems Ltd',
    ];

    let tenant = await prisma.tenant.findFirst({
        where: { name: { in: preferredNames } },
        include: { users: { where: { role: 'ADMIN' } } },
    });

    if (!tenant) {
        tenant = await prisma.tenant.findFirst({ include: { users: { where: { role: 'ADMIN' } } } });
    }

    if (!tenant) {
        console.log('No tenant found to activate. Skipping activation step.');
        return;
    }

    const plan = upserted.find(p => p.slug === 'standard') || upserted[0];

    const now = new Date();
    const end = new Date(now);
    end.setMonth(end.getMonth() + 1);

    await prisma.tenant.update({
        where: { id: tenant.id },
        data: {
            isActive: true,
            subscriptionPlanId: plan.id,
            subscriptionStartDate: now,
            subscriptionEndDate: end,
            subscriptionStatus: 'ACTIVE',
            trialEndsAt: null,
        },
    });

    console.log(`Activated tenant "${tenant.name}" on plan ${plan.name} until ${end.toDateString()}.`);
}

main()
    .then(() => prisma.$disconnect())
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });

import { ChallanStatus, CustomerStatus, CustomerType, MovementType, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_USERS: Array<{ name: string; email: string; password: string; role: Role }> = [
  { name: "Admin User", email: "admin@fundsroom.test", password: "Admin@123", role: Role.ADMIN },
  { name: "Sales User", email: "sales@fundsroom.test", password: "Sales@123", role: Role.SALES },
  { name: "Warehouse User", email: "warehouse@fundsroom.test", password: "Warehouse@123", role: Role.WAREHOUSE },
  { name: "Accounts User", email: "accounts@fundsroom.test", password: "Accounts@123", role: Role.ACCOUNTS },
];

const SEED_CUSTOMERS = [
  {
    name: "Ramesh Traders",
    mobile: "9820011122",
    email: "ramesh@rameshtraders.test",
    businessName: "Ramesh Traders",
    gstNumber: "27AAAAA0000A1Z5",
    customerType: CustomerType.WHOLESALE,
    address: "12 MG Road, Mumbai",
    status: CustomerStatus.ACTIVE,
    notes: "Regular bulk buyer, prefers monthly billing.",
  },
  {
    name: "Priya Enterprises",
    mobile: "9833022233",
    email: "priya@priyaenterprises.test",
    businessName: "Priya Enterprises",
    customerType: CustomerType.DISTRIBUTOR,
    address: "45 Anna Salai, Chennai",
    status: CustomerStatus.ACTIVE,
    notes: "Distributor for the southern region.",
  },
  {
    name: "Verma General Store",
    mobile: "9911022334",
    customerType: CustomerType.RETAIL,
    address: "Sector 21, Noida",
    status: CustomerStatus.LEAD,
    followUpDate: new Date(),
    notes: "Interested in opening a wholesale account.",
  },
];

const SEED_PRODUCTS = [
  { name: "Steel Bucket 10L", sku: "SKU-BKT-010", category: "Household", unitPrice: 180, currentStock: 250, minStockAlert: 50, location: "Warehouse A" },
  { name: "Plastic Chair", sku: "SKU-CHR-001", category: "Furniture", unitPrice: 650, currentStock: 40, minStockAlert: 20, location: "Warehouse A" },
  { name: "LED Bulb 9W", sku: "SKU-LED-009", category: "Electrical", unitPrice: 95, currentStock: 15, minStockAlert: 30, location: "Warehouse B" },
  { name: "Cotton Bedsheet", sku: "SKU-BED-002", category: "Textile", unitPrice: 420, currentStock: 100, minStockAlert: 25, location: "Warehouse B" },
];

async function main() {
  const users: Record<string, { id: string }> = {};
  for (const user of SEED_USERS) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    const created = await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: { name: user.name, email: user.email, passwordHash, role: user.role },
    });
    users[user.role] = created;
  }

  const customers = [];
  for (const customer of SEED_CUSTOMERS) {
    const existing = await prisma.customer.findFirst({ where: { mobile: customer.mobile } });
    const created = existing ?? (await prisma.customer.create({ data: customer }));
    customers.push(created);
  }

  const products = [];
  for (const product of SEED_PRODUCTS) {
    const created = await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: product,
    });
    products.push(created);
  }

  // A confirmed challan (stock already deducted) and a draft challan, for a realistic demo.
  const existingChallans = await prisma.challan.count();
  if (existingChallans === 0 && customers.length && products.length) {
    const salesUser = users[Role.SALES];

    await prisma.challan.create({
      data: {
        challanNumber: "CH-DEMO-00001",
        customerId: customers[0].id,
        createdById: salesUser.id,
        status: ChallanStatus.CONFIRMED,
        totalQuantity: 5,
        items: {
          create: [
            {
              productId: products[0].id,
              productNameSnapshot: products[0].name,
              productSkuSnapshot: products[0].sku,
              unitPriceSnapshot: products[0].unitPrice,
              quantity: 5,
            },
          ],
        },
      },
    });
    await prisma.product.update({
      where: { id: products[0].id },
      data: { currentStock: { decrement: 5 } },
    });
    await prisma.stockMovement.create({
      data: {
        productId: products[0].id,
        quantityChanged: 5,
        movementType: MovementType.OUT,
        reason: "Challan CH-DEMO-00001 confirmed",
        createdById: salesUser.id,
      },
    });

    await prisma.challan.create({
      data: {
        challanNumber: "CH-DEMO-00002",
        customerId: customers[1].id,
        createdById: salesUser.id,
        status: ChallanStatus.DRAFT,
        totalQuantity: 10,
        items: {
          create: [
            {
              productId: products[1].id,
              productNameSnapshot: products[1].name,
              productSkuSnapshot: products[1].sku,
              unitPriceSnapshot: products[1].unitPrice,
              quantity: 10,
            },
          ],
        },
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log("Seeded users (email / password):");
  for (const user of SEED_USERS) {
    // eslint-disable-next-line no-console
    console.log(`  ${user.role.padEnd(10)} ${user.email} / ${user.password}`);
  }
  // eslint-disable-next-line no-console
  console.log(`Seeded ${customers.length} customers, ${products.length} products, and demo challans.`);
}

main()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [admin] = await Promise.all([
    prisma.role.upsert({
      where: { name: "Administrator" },
      update: {},
      create: { name: "Administrator", description: "Full system access" },
    }),
    prisma.role.upsert({
      where: { name: "Client" },
      update: {},
      create: { name: "Client", description: "End-customer privileges" },
    }),
  ]);

  const permKeys = [
    "users.read",
    "users.write",
    "orders.read",
    "orders.write",
    "catalog.read",
    "catalog.write",
    "rbac.manage",
  ];

  const perms = await Promise.all(
    permKeys.map((key) =>
      prisma.permission.upsert({
        where: { key },
        update: {},
        create: { key, description: key.replace(".", " ").toUpperCase() },
      })
    )
  );

  // grant all perms to Administrator
  await Promise.all(
    perms.map((p) =>
      prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: admin.id, permissionId: p.id },
        },
        update: {},
        create: { roleId: admin.id, permissionId: p.id },
      })
    )
  );

  console.log("Seeded roles & permissions");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

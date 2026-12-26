import { prisma } from "../lib/prisma";

async function main() {
  const result = await prisma.roleMatrix.deleteMany();

  console.log(`${result.count} رکورد ماتریس دسترسی حذف شد.`);
}

main()
  .catch((error) => {
    console.error("خطا در پاک‌کردن رکوردها:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

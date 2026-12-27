import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

// ۱. دریافت لیست سامانه‌ها (همراه نقش‌ها و دسترسی‌های مجاز هر سامانه) و لیست پرسنل
// در app/api/system-roles/route.ts
export async function GET() {
  try {
    const [systems, users] = await Promise.all([
      prisma.system.findMany({
        include: {
          roles: {
            select: { id: true, name: true, accessLevel: true },
          },
          // لیست متن‌های دسترسی مرتبط با این سامانه
          permissions: {
            select: { id: true, title: true },
            orderBy: { id: "asc" },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.user.findMany({
        where: { active: true },
        select: { id: true, fullName: true, unit: true, post: true },
        orderBy: { fullName: "asc" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { systems, users },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "خطا در واکشی داده‌ها" },
      { status: 500 },
    );
  }
}

// ۲. ثبت یا به‌روزرسانی نقش و تعیین دسترسی‌های اختصاصی نقش و کاربر
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { systemId, roleId, roleName, userId, accessLevel } = body;

    if (!systemId || (!roleName?.trim() && !roleId)) {
      return NextResponse.json(
        { success: false, error: "انتخاب سامانه و مشخص کردن نقش الزامی است." },
        { status: 400 },
      );
    }

    const parsedSystemId = Number(systemId);
    const accessLevelStr =
      typeof accessLevel === "object"
        ? JSON.stringify(accessLevel)
        : accessLevel?.trim() || "";

    const result = await prisma.$transaction(async (tx) => {
      let systemRole;

      // اگر نقش از قبل انتخاب شده، سطح دسترسی آن به‌روزرسانی شود
      if (roleId) {
        systemRole = await tx.systemRole.update({
          where: { id: Number(roleId) },
          data: {
            accessLevel: accessLevelStr,
          },
        });
      } else {
        // اگر نقش جدید است، با دسترسی انتخاب‌شده ساخته شود (یا اگر بود آپدیت شود)
        const trimmedRoleName = roleName.trim();
        systemRole = await tx.systemRole.upsert({
          where: {
            name_systemId: {
              name: trimmedRoleName,
              systemId: parsedSystemId,
            },
          },
          update: {
            accessLevel: accessLevelStr,
          },
          create: {
            name: trimmedRoleName,
            systemId: parsedSystemId,
            accessLevel: accessLevelStr,
          },
        });
      }

      // اگر پرسنلی هم برای این نقش انتخاب شده، در RoleMatrix اضافه شود
      if (userId) {
        await tx.roleMatrix.create({
          data: {
            userId: Number(userId),
            systemRoleId: systemRole.id,
            accessLevel: accessLevelStr,
          },
        });
      }

      return systemRole;
    });

    return NextResponse.json({
      success: true,
      message: "نقش و دسترسی‌های سامانه با موفقیت ثبت شد.",
      data: result,
    });
  } catch (error) {
    console.error("خطا در ثبت نقش و دسترسی:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ذخیره‌سازی اطلاعات" },
      { status: 500 },
    );
  }
}

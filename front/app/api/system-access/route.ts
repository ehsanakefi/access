import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { system, role, access } = body;

    if (!system?.trim() || !role?.trim() || !access?.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: "تکمیل سامانه، نقش سامانه و سطح دسترسی الزامی است.",
        },
        { status: 400 },
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // ۱. ساخت یا پیدا کردن سامانه
      const systemRecord = await tx.system.upsert({
        where: { name: system.trim() },
        update: {},
        create: { name: system.trim() },
      });

      // ۲. ساخت یا پیدا کردن نقش مربوط به سامانه
      const systemRoleRecord = await tx.systemRole.upsert({
        where: {
          name_systemId: {
            name: role.trim(),
            systemId: systemRecord.id,
          },
        },
        update: {},
        create: {
          name: role.trim(),
          systemId: systemRecord.id,
        },
      });

      // ۳. ساخت یا پیدا کردن یک کاربر عمومی برای نمایش دسترسی‌های سیستمی در جدول
      let systemUser = await tx.user.findFirst({
        where: { fullName: "دسترسی پایه سامانه" },
      });

      if (!systemUser) {
        systemUser = await tx.user.create({
          data: {
            fullName: "دسترسی پایه سامانه",
            unit: "مدیریت دسترسی‌ها",
            post: "-",
            active: true,
          },
        });
      }

      // ۴. ثبت در ماتریس دسترسی تا در جدول صفحه ظاهر شود
      return await tx.roleMatrix.create({
        data: {
          userId: systemUser.id,
          systemRoleId: systemRoleRecord.id,
          accessLevel: access.trim(),
        },
      });
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    console.error("Error creating system access:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ثبت دسترسی سامانه" },
      { status: 500 },
    );
  }
}

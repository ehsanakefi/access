import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import * as XLSX from "xlsx";

const SYSTEM_USER_NAME = "دسترسی پایه سامانه";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "هیچ فایلی ارسال نشده است" },
        { status: 400 },
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    const rows = XLSX.utils.sheet_to_json<any>(worksheet);

    if (!rows || rows.length === 0) {
      return NextResponse.json(
        { success: false, error: "فایل اکسل تهی یا فاقد داده است" },
        { status: 400 },
      );
    }

    let insertedCount = 0;
    let skippedCount = 0;
    let userModeCount = 0;
    let systemModeCount = 0;

    await prisma.$transaction(
      async (tx) => {
        // کاربر پایه برای حالت «دسترسی سامانه» فقط یک‌بار بررسی/ساخته می‌شود
        let systemUser = await tx.user.findFirst({
          where: { fullName: SYSTEM_USER_NAME },
        });

        for (const row of rows) {
          const fullName = String(row["نام و نام خانوادگی"] || "").trim();
          const unit = String(row["واحد سازمانی"] || "").trim();
          const post = String(row["پست سازمانی"] || "").trim();
          const systemName = String(row["سامانه"] || "").trim();
          const roleName = String(
            row["نقش سامانه"] || row["نقش سیستمی (Role)"] || "",
          ).trim();
          const owner = String(
            row["مالک داده (تأییدکننده)"] || row["مالک داده"] || "",
          ).trim();
          const access = String(row["تفکیک دسترسی (مجوزها)"] || "").trim();

          const activeRaw = String(
            row["فعال / غیر فعال"] || row["وضعیت"] || "فعال",
          ).trim();
          const isActive = activeRaw === "فعال";

          // تشخیص حالت
          const isUserMode = Boolean(fullName);
          const isSystemMode = !fullName && Boolean(systemName && roleName);

          if (!isUserMode && !isSystemMode) {
            skippedCount++;
            continue;
          }

          // ۱. ابتدا مدیریت سامانه (تا شیء system و system.id ایجاد و در دسترس باشد)
          const targetSystemName = systemName || "سامانه عمومی";
          const system = await tx.system.upsert({
            where: { name: targetSystemName },
            update: { ...(owner ? { dataOwner: owner } : {}) },
            create: {
              name: targetSystemName,
              dataOwner: owner || null,
            },
          });

          // ۲. ذخیره مجوز متنی در SystemPermission (برای چیپ‌های انتخاب سریع در مودال)
          if (access) {
            await tx.systemPermission.upsert({
              where: {
                systemId_title: {
                  systemId: system.id,
                  title: access,
                },
              },
              update: {},
              create: {
                systemId: system.id,
                title: access,
              },
            });
          }

          // ۳. مدیریت نقش سامانه
          const targetRoleName = roleName || "کاربر";
          const systemRole = await tx.systemRole.upsert({
            where: {
              name_systemId: {
                name: targetRoleName,
                systemId: system.id,
              },
            },
            update: {
              ...(access ? { accessLevel: access } : {}),
            },
            create: {
              name: targetRoleName,
              systemId: system.id,
              accessLevel: access || "",
            },
          });

          // ۴. تعیین کاربر هدف
          let user;

          if (isUserMode) {
            user = await tx.user.findFirst({
              where: { fullName, unit },
            });

            if (!user) {
              user = await tx.user.create({
                data: { fullName, unit, post, active: isActive },
              });
            } else {
              user = await tx.user.update({
                where: { id: user.id },
                data: { post, active: isActive },
              });
            }
            userModeCount++;
          } else {
            // حالت دسترسی سامانه: انتساب به کاربر پایه
            if (!systemUser) {
              systemUser = await tx.user.create({
                data: {
                  fullName: SYSTEM_USER_NAME,
                  unit: "مدیریت دسترسی‌ها",
                  post: "-",
                  active: true,
                },
              });
            }
            user = systemUser;
            systemModeCount++;
          }

          // ۵. ثبت در ماتریس دسترسی
          await tx.roleMatrix.create({
            data: {
              userId: user.id,
              systemRoleId: systemRole.id,
              accessLevel: access,
            },
          });

          insertedCount++;
        }
      },
      {
        maxWait: 60_000,
        timeout: 360_000,
      },
    );

    return NextResponse.json({
      success: true,
      message: `تعداد ${insertedCount} رکورد ثبت شد (${userModeCount} کاربرمحور، ${systemModeCount} دسترسی سامانه)${skippedCount ? ` — ${skippedCount} ردیف نامعتبر رد شد` : ""}.`,
      count: insertedCount,
      userModeCount,
      systemModeCount,
      skippedCount,
    });
  } catch (error) {
    console.error("Error importing excel:", error);
    return NextResponse.json(
      { success: false, error: "خطا در پردازش و ذخیره‌سازی داده‌های اکسل" },
      { status: 500 },
    );
  }
}

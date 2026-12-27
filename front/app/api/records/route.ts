import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

// دریافت لیست کامل
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const pageParam = Number(searchParams.get("page") ?? 1);
    const pageSizeParam = Number(searchParams.get("pageSize") ?? 10);
    const search = (searchParams.get("search") ?? "").trim();
    const system = (searchParams.get("system") ?? "").trim();

    const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

    const pageSize =
      Number.isInteger(pageSizeParam) && pageSizeParam > 0
        ? Math.min(pageSizeParam, 100)
        : 10;

    const skip = (page - 1) * pageSize;

    const where = {
      ...(system
        ? {
            systemRole: {
              is: {
                system: {
                  is: { name: system },
                },
              },
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { accessLevel: { contains: search } },
              { user: { is: { fullName: { contains: search } } } },
              { user: { is: { unit: { contains: search } } } },
              { user: { is: { post: { contains: search } } } },
              { systemRole: { is: { name: { contains: search } } } },
              {
                systemRole: {
                  is: {
                    system: {
                      is: {
                        name: { contains: search },
                      },
                    },
                  },
                },
              },
              {
                systemRole: {
                  is: {
                    system: {
                      is: {
                        dataOwner: { contains: search },
                      },
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, list] = await prisma.$transaction([
      prisma.roleMatrix.count({ where }),
      prisma.roleMatrix.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          user: true,
          systemRole: {
            include: {
              system: true,
            },
          },
        },
        orderBy: { id: "desc" },
      }),
    ]);

    const data = list.map((item) => ({
      id: item.id,
      name: item.user.fullName,
      initials: item.user.fullName
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2),
      unit: item.user.unit,
      post: item.user.post,
      system: item.systemRole.system.name,
      role: item.systemRole.name,
      owner: item.systemRole.system.dataOwner || "تعریف‌نشده",
      access: item.accessLevel,
      active: item.user.active,
      createdAt: item.createdAt,
    }));

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Error fetching records:", error);

    return NextResponse.json(
      { success: false, error: "خطا در واکشی داده‌ها" },
      { status: 500 },
    );
  }
}

// ثبت دستی رکورد جدید (POST)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, unit, post, system, role, owner, access, active } = body;

    if (!name || !unit || !role || !system) {
      return NextResponse.json(
        { success: false, error: "تکمیل نام، واحد، سامانه و نقش الزامی است." },
        { status: 400 },
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const systemRecord = await tx.system.upsert({
        where: { name: system.trim() },
        update: { ...(owner ? { dataOwner: owner.trim() } : {}) },
        create: { name: system.trim(), dataOwner: owner ? owner.trim() : null },
      });

      const systemRoleRecord = await tx.systemRole.upsert({
        where: {
          name_systemId: { name: role.trim(), systemId: systemRecord.id },
        },
        update: {},
        create: { name: role.trim(), systemId: systemRecord.id },
      });

      let userRecord = await tx.user.findFirst({
        where: { fullName: name.trim(), unit: unit.trim() },
      });

      if (!userRecord) {
        userRecord = await tx.user.create({
          data: {
            fullName: name.trim(),
            unit: unit.trim(),
            post: (post || "").trim(),
            active: active !== undefined ? Boolean(active) : true,
          },
        });
      } else {
        userRecord = await tx.user.update({
          where: { id: userRecord.id },
          data: {
            post: (post || userRecord.post).trim(),
            active: active !== undefined ? Boolean(active) : userRecord.active,
          },
        });
      }

      return await tx.roleMatrix.create({
        data: {
          userId: userRecord.id,
          systemRoleId: systemRoleRecord.id,
          accessLevel: (access || "").trim(),
        },
      });
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error) {
    console.error("Error creating record:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ثبت رکورد" },
      { status: 500 },
    );
  }
}

// ویرایش رکورد موجود (PUT)
export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, name, unit, post, system, role, owner, access, active } = body;

    if (!id || !name || !unit || !role || !system) {
      return NextResponse.json(
        { success: false, error: "اطلاعات ناقص است." },
        { status: 400 },
      );
    }

    await prisma.$transaction(async (tx) => {
      // ۱. پیدا کردن رکورد ماتریس فعلی
      const existingMatrix = await tx.roleMatrix.findUnique({
        where: { id: Number(id) },
      });

      if (!existingMatrix) throw new Error("رکورد یافت نشد");

      // ۲. مدیریت سامانه و نقش
      const systemRecord = await tx.system.upsert({
        where: { name: system.trim() },
        update: { ...(owner ? { dataOwner: owner.trim() } : {}) },
        create: { name: system.trim(), dataOwner: owner ? owner.trim() : null },
      });

      const systemRoleRecord = await tx.systemRole.upsert({
        where: {
          name_systemId: { name: role.trim(), systemId: systemRecord.id },
        },
        update: {},
        create: { name: role.trim(), systemId: systemRecord.id },
      });

      // ۳. به‌روزرسانی کاربر
      await tx.user.update({
        where: { id: existingMatrix.userId },
        data: {
          fullName: name.trim(),
          unit: unit.trim(),
          post: (post || "").trim(),
          active: active !== undefined ? Boolean(active) : true,
        },
      });

      // ۴. به‌روزرسانی ماتریس دسترسی
      await tx.roleMatrix.update({
        where: { id: Number(id) },
        data: {
          systemRoleId: systemRoleRecord.id,
          accessLevel: (access || "").trim(),
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "رکورد با موفقیت ویرایش شد",
    });
  } catch (error) {
    console.error("Error updating record:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ویرایش رکورد" },
      { status: 500 },
    );
  }
}

// حذف رکورد (DELETE)
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "شناسه رکورد مشخص نشده است" },
        { status: 400 },
      );
    }

    await prisma.roleMatrix.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({
      success: true,
      message: "رکورد با موفقیت حذف شد",
    });
  } catch (error) {
    console.error("Error deleting record:", error);
    return NextResponse.json(
      { success: false, error: "خطا در حذف رکورد" },
      { status: 500 },
    );
  }
}

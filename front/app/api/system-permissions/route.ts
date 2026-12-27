import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

// افزودن دسترسی جدید به یک سامانه خاص
export async function POST(req: Request) {
  try {
    const { systemId, code, title, description } = await req.json();

    if (!systemId || !code?.trim() || !title?.trim()) {
      return NextResponse.json(
        { success: false, error: "سامانه، کد دسترسی و عنوان الزامی است." },
        { status: 400 },
      );
    }

    const permission = await prisma.systemPermission.upsert({
      where: {
        systemId_code: {
          systemId: Number(systemId),
          code: code.trim(),
        },
      },
      update: {
        title: title.trim(),
        description: description?.trim() || null,
      },
      create: {
        systemId: Number(systemId),
        code: code.trim(),
        title: title.trim(),
        description: description?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, data: permission });
  } catch (error) {
    console.error("Error creating permission:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ثبت دسترسی سامانه" },
      { status: 500 },
    );
  }
}

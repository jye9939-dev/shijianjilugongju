import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const allFolders = await db.kbFolder.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        files: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    const folderMap = new Map<string, any>();
    for (const f of allFolders) {
      folderMap.set(f.id, { ...f, children: [] });
    }

    const rootFolders: any[] = [];
    for (const f of allFolders) {
      const node = folderMap.get(f.id);
      if (f.parentId && folderMap.has(f.parentId)) {
        folderMap.get(f.parentId)!.children.push(node);
      } else if (!f.parentId) {
        rootFolders.push(node);
      }
    }

    const orphanFiles = await db.kbFile.findMany({
      where: { folderId: null },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      folders: rootFolders,
      orphanFiles,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "获取目录树失败" },
      { status: 500 }
    );
  }
}

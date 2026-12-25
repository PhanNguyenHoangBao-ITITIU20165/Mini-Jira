import { PrismaClient, Priority, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Mini-Jira database...");

  const defaultPasswordHash = await bcrypt.hash("Password123!", 10);

  // 1. Seed 2 users (Admin & Member)
  const admin = await prisma.user.upsert({
    where: { email: "admin@minijira.dev" },
    update: {},
    create: {
      email: "admin@minijira.dev",
      name: "Alex Admin",
      avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Alex",
      passwordHash: defaultPasswordHash,
    },
  });

  const member = await prisma.user.upsert({
    where: { email: "member@minijira.dev" },
    update: {},
    create: {
      email: "member@minijira.dev",
      name: "Minh Member",
      avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Minh",
      passwordHash: defaultPasswordHash,
    },
  });

  // 2. Seed 1 workspace + memberships
  const workspace = await prisma.workspace.upsert({
    where: { slug: "acme-product" },
    update: {},
    create: {
      name: "Acme Product Team",
      slug: "acme-product",
      ownerId: admin.id,
      members: {
        create: [
          { userId: admin.id, role: Role.ADMIN },
          { userId: member.id, role: Role.MEMBER },
        ],
      },
    },
  });

  // 3. Seed 1 project
  const project = await prisma.project.upsert({
    where: {
      workspaceId_key: {
        workspaceId: workspace.id,
        key: "ENG",
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      key: "ENG",
      name: "Core Platform",
      description: "Engineering board for the real-time Kanban workspace.",
    },
  });

  // 4. Seed 3 columns (idempotent via findFirst check)
  const existingColumns = await prisma.column.findMany({
    where: { projectId: project.id },
    orderBy: { position: "asc" },
  });

  let todoCol = existingColumns.find((c) => c.title === "To Do");
  let inProgressCol = existingColumns.find((c) => c.title === "In Progress");
  let doneCol = existingColumns.find((c) => c.title === "Done");

  if (!todoCol) {
    todoCol = await prisma.column.create({
      data: { projectId: project.id, title: "To Do", position: 1000 },
    });
  }
  if (!inProgressCol) {
    inProgressCol = await prisma.column.create({
      data: { projectId: project.id, title: "In Progress", position: 2000 },
    });
  }
  if (!doneCol) {
    doneCol = await prisma.column.create({
      data: { projectId: project.id, title: "Done", position: 3000 },
    });
  }

  // 5. Seed 6 tasks (2 per column) if project has no tasks yet
  const taskCount = await prisma.task.count({
    where: { projectId: project.id },
  });

  if (taskCount === 0) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const task1 = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: todoCol.id,
        reporterId: admin.id,
        assigneeId: member.id,
        title: "Design JWT refresh token rotation flow",
        description: "Store hashed refresh tokens in PostgreSQL and rotate on every /auth/refresh call.",
        priority: Priority.HIGH,
        position: 1000,
        dueDate: new Date(now + 3 * dayMs),
      },
    });

    await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: todoCol.id,
        reporterId: admin.id,
        assigneeId: null,
        title: "Add RBAC middleware for workspace endpoints",
        description: "Enforce ADMIN, MEMBER, and VIEWER permissions across project and task routes.",
        priority: Priority.URGENT,
        position: 2000,
        dueDate: new Date(now + 2 * dayMs),
      },
    });

    const task3 = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: inProgressCol.id,
        reporterId: member.id,
        assigneeId: member.id,
        title: "Implement fractional indexing for drag-and-drop",
        description: "Calculate midpoint float position so moving a task updates only a single row.",
        priority: Priority.HIGH,
        position: 1000,
        dueDate: new Date(now + 5 * dayMs),
      },
    });

    await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: inProgressCol.id,
        reporterId: admin.id,
        assigneeId: admin.id,
        title: "Configure Socket.io room authorization",
        description: "Verify workspace membership before allowing clients to join project:<id> rooms.",
        priority: Priority.MEDIUM,
        position: 2000,
        dueDate: new Date(now + 4 * dayMs),
      },
    });

    await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: doneCol.id,
        reporterId: admin.id,
        assigneeId: admin.id,
        title: "Set up Monorepo & Docker Compose",
        description: "Initialize apps/api, apps/web, tsconfig base, and PostgreSQL 16 service.",
        priority: Priority.MEDIUM,
        position: 1000,
      },
    });

    await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: doneCol.id,
        reporterId: member.id,
        assigneeId: member.id,
        title: "Write ARCHITECTURE.md with Mermaid ERD",
        description: "Document database schema, auth token sequence, and WebSocket event contracts.",
        priority: Priority.LOW,
        position: 2000,
      },
    });

    // Sample comments
    await prisma.comment.createMany({
      data: [
        {
          taskId: task1.id,
          authorId: admin.id,
          content: "Make sure we revoke all user tokens if refresh token reuse is detected.",
        },
        {
          taskId: task3.id,
          authorId: member.id,
          content: "Starting with step size 1000 and rebalancing when gap drops below 0.0001.",
        },
      ],
    });

    // Sample activity logs
    await prisma.activityLog.createMany({
      data: [
        {
          projectId: project.id,
          taskId: task1.id,
          userId: admin.id,
          action: "CREATED_COMMENT",
          metadata: { preview: "Make sure we revoke all user tokens..." },
        },
        {
          projectId: project.id,
          taskId: task3.id,
          userId: member.id,
          action: "MOVED_TASK",
          metadata: { fromColumn: "To Do", toColumn: "In Progress" },
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
  console.log("  Users:     admin@minijira.dev / member@minijira.dev (password: Password123!)");
  console.log(`  Workspace: ${workspace.name} (${workspace.slug})`);
  console.log(`  Project:   ${project.name} (${project.key})`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

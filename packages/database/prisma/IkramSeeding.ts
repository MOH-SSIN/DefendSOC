import { PrismaClient } from '../generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding for mock users & workspaces...');

  // First User (Admin)
  const mockUser1 = await prisma.user.upsert({
    where: { id: '11111111-1111-1111-1111-111111111111' },
    update: {},
    create: {
      id: '11111111-1111-1111-1111-111111111111',
      email: 'test@defendsoc.local',
      username: 'testuser',
      isEmailVerified: true,
    },
  });
  console.log('User 1 created:', mockUser1.username);

  // Second User (Analyst)
  const mockUser2 = await prisma.user.upsert({
    where: { id: '22222222-2222-2222-2222-222222222222' },
    update: {},
    create: {
      id: '22222222-2222-2222-2222-222222222222',
      email: 'analyst@defendsoc.local',
      username: 'analystuser',
      isEmailVerified: true,
    },
  });
  console.log('User 2 created:', mockUser2.username);

  // Third User (Viewer)
  const mockUser3 = await prisma.user.upsert({
    where: { id: '33333333-3333-3333-3333-333333333333' },
    update: {},
    create: {
      id: '33333333-3333-3333-3333-333333333333',
      email: 'viewer@defendsoc.local',
      username: 'vieweruser',
      isEmailVerified: true,
    },
  });
  console.log('User 3 created:', mockUser3.username);

  // User 1's Default Workspace
  const workspace1 = await prisma.workspace.upsert({
    where: { slug: 'default-soc-workspace' },
    update: {},
    create: {
      name: 'Default SOC Workspace',
      slug: 'default-soc-workspace',
      description: 'Default workspace for testuser',
      ownerId: mockUser1.id,
    },
  });
  console.log('Workspace 1 created:', workspace1.name);

  // User 2's Default Workspace
  const workspace2 = await prisma.workspace.upsert({
    where: { slug: 'analyst-soc-workspace' },
    update: {},
    create: {
      name: 'Analyst SOC Workspace',
      slug: 'analyst-soc-workspace',
      description: 'Default workspace for analystuser',
      ownerId: mockUser2.id,
    },
  });
  console.log('Workspace 2 created:', workspace2.name);

  // User 3's Default Workspace
  const workspace3 = await prisma.workspace.upsert({
    where: { slug: 'viewer-soc-workspace' },
    update: {},
    create: {
      name: 'Viewer SOC Workspace',
      slug: 'viewer-soc-workspace',
      description: 'Default workspace for vieweruser',
      ownerId: mockUser3.id,
    },
  });
  console.log('Workspace 3 created:', workspace3.name);

  // Assign User 1 as ADMIN in Workspace 1
  const member1 = await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: mockUser1.id,
        workspaceId: workspace1.id,
      },
    },
    update: {},
    create: {
      userId: mockUser1.id,
      workspaceId: workspace1.id,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  console.log('WorkspaceMember 1 (User 1 in Workspace 1) created with role:', member1.role);

  // Assign User 2 as ADMIN in Workspace 2
  const member2 = await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: mockUser2.id,
        workspaceId: workspace2.id,
      },
    },
    update: {},
    create: {
      userId: mockUser2.id,
      workspaceId: workspace2.id,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  console.log('WorkspaceMember 2 (User 2 in Workspace 2) created with role:', member2.role);

  // Assign User 3 as ADMIN in Workspace 3
  const member3 = await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: mockUser3.id,
        workspaceId: workspace3.id,
      },
    },
    update: {},
    create: {
      userId: mockUser3.id,
      workspaceId: workspace3.id,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  console.log('WorkspaceMember 3 (User 3 in Workspace 3) created with role:', member3.role);

  // Assign User 2 as ANALYST in User 1's Workspace
  const member4 = await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: mockUser2.id,
        workspaceId: workspace1.id,
      },
    },
    update: {},
    create: {
      userId: mockUser2.id,
      workspaceId: workspace1.id,
      role: 'ANALYST',
      status: 'ACTIVE',
    },
  });
  console.log('WorkspaceMember 4 (User 2 as Analyst in Workspace 1) created with role:', member4.role);

  // Assign User 3 as VIEWER in User 1's Workspace
  const member5 = await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: mockUser3.id,
        workspaceId: workspace1.id,
      },
    },
    update: {},
    create: {
      userId: mockUser3.id,
      workspaceId: workspace1.id,
      role: 'VIEWER',
      status: 'ACTIVE',
    },
  });
  console.log('WorkspaceMember 5 (User 3 as Viewer in Workspace 1) created with role:', member5.role);
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
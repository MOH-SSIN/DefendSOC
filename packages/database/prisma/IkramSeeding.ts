import { PrismaClient } from '../generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding for mock user & workspace...');

  const mockUser = await prisma.user.upsert({
    where: { id: '11111111-1111-1111-1111-111111111111' },
    update: {},
    create: {
      id: '11111111-1111-1111-1111-111111111111',
      email: 'test@defendsoc.local',
      username: 'testuser',
      isEmailVerified: true,
    },
  });

  console.log('User created :', mockUser.username);

  const defaultWorkspace = await prisma.workspace.upsert({
    where: { slug: 'default-soc-workspace' },
    update: {},
    create: {
      name: 'Default SOC Workspace',
      slug: 'default-soc-workspace',
      description: 'Default workspace',
      ownerId: mockUser.id,
    },
  });

  console.log('Workspace created :', defaultWorkspace.name);

  const member = await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: mockUser.id,
        workspaceId: defaultWorkspace.id,
      },
    },
    update: {},
    create: {
      userId: mockUser.id,
      workspaceId: defaultWorkspace.id,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  console.log('WorkspaceMember created with role :', member.role);
}

main()
  .catch((e) => {
    console.error('Error during seeding :', e);
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient, WorkspaceRole, ChannelType, FriendshipStatus } from '../generated/client';

const prisma = new PrismaClient();

// Fixed UUIDs so Bader can test easily in Postman without looking up random IDs
export const SEED_IDS = {
  BADER_USER_ID: '11111111-1111-4111-8111-111111111111',
  ANALYST_USER_ID: '22222222-2222-4222-8222-222222222222',
  EXTERNAL_FRIEND_ID: '33333333-3333-4333-8333-333333333333',
  WORKSPACE_ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  GENERAL_CHANNEL_ID: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  ALERTS_CHANNEL_ID: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
};

async function main() {
  console.log('🌱 Seeding DefendSOC development database...');

  // 1. Create 3 Test Operators (Simulating Dev 1's User table)
  const bader = await prisma.user.upsert({
    where: { email: 'bader@defendsoc.com' },
    update: {},
    create: {
      id: SEED_IDS.BADER_USER_ID,
      email: 'bader@defendsoc.com',
      username: 'bader_soc_admin',
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=bader',
      isEmailVerified: true,
    },
  });

  const analyst = await prisma.user.upsert({
    where: { email: 'analyst@defendsoc.com' },
    update: {},
    create: {
      id: SEED_IDS.ANALYST_USER_ID,
      email: 'analyst@defendsoc.com',
      username: 'tier1_analyst',
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=analyst',
      isEmailVerified: true,
    },
  });

  const externalUser = await prisma.user.upsert({
    where: { email: 'external@defendsoc.com' },
    update: {},
    create: {
      id: SEED_IDS.EXTERNAL_FRIEND_ID,
      email: 'external@defendsoc.com',
      username: 'ghost_operator',
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=ghost',
      isEmailVerified: true,
    },
  });

  // 2. Create a Test SOC Workspace (Simulating Dev 2's Workspace table)
  const workspace = await prisma.workspace.upsert({
    where: { slug: 'alpha-soc-command' },
    update: {},
    create: {
      id: SEED_IDS.WORKSPACE_ID,
      name: 'Alpha SOC Command',
      slug: 'alpha-soc-command',
      description: 'Primary Security Operations Center Workspace',
      ownerId: bader.id,
    },
  });

  // 3. Add Bader (ADMIN) and Analyst (ANALYST) to WorkspaceMember
  await prisma.workspaceMember.upsert({
    where: { userId_workspaceId: { userId: bader.id, workspaceId: workspace.id } },
    update: {},
    create: {
      userId: bader.id,
      workspaceId: workspace.id,
      role: WorkspaceRole.ADMIN,
    },
  });

  await prisma.workspaceMember.upsert({
    where: { userId_workspaceId: { userId: analyst.id, workspaceId: workspace.id } },
    update: {},
    create: {
      userId: analyst.id,
      workspaceId: workspace.id,
      role: WorkspaceRole.ANALYST,
    },
  });

  // 4. Create Default Workspace Channels (#general-ops & #critical-alerts)
  const generalChannel = await prisma.channel.upsert({
    where: { id: SEED_IDS.GENERAL_CHANNEL_ID },
    update: {},
    create: {
      id: SEED_IDS.GENERAL_CHANNEL_ID,
      workspaceId: workspace.id,
      name: 'general-ops',
      type: ChannelType.PUBLIC,
    },
  });

  await prisma.channel.upsert({
    where: { id: SEED_IDS.ALERTS_CHANNEL_ID },
    update: {},
    create: {
      id: SEED_IDS.ALERTS_CHANNEL_ID,
      workspaceId: workspace.id,
      name: 'critical-alerts',
      type: ChannelType.PUBLIC,
    },
  });

  // 5. Subscribe Bader and Analyst to #general-ops
  await prisma.channelMember.upsert({
    where: { channelId_userId: { channelId: generalChannel.id, userId: bader.id } },
    update: {},
    create: { channelId: generalChannel.id, userId: bader.id },
  });

  await prisma.channelMember.upsert({
    where: { channelId_userId: { channelId: generalChannel.id, userId: analyst.id } },
    update: {},
    create: { channelId: generalChannel.id, userId: analyst.id },
  });

  console.log('✅ Seed complete! Use these IDs for testing:');
  console.table(SEED_IDS);
}

main()
  .catch((e) => {
    console.error(e);
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
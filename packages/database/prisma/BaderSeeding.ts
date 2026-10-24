import { PrismaClient, WorkspaceRole, ChannelType, FriendshipStatus } from '../generated/client';

const prisma = new PrismaClient();

// Fixed UUIDs so Bader can test easily in Postman without looking up random IDs
export const SEED_IDS = {
  BADER_USER_ID: '11111111-1111-4111-8111-111111111111',
  ANALYST_USER_ID: '22222222-2222-4222-8222-222222222222',
  EXTERNAL_FRIEND_ID: '33333333-3333-4333-8333-333333333333',
};

async function main() {
  console.log('🌱 Seeding DefendSOC development database...');

  // 1. Create 3 Test Operators (Simulating Dev 1's User table)
  await prisma.user.upsert({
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

  await prisma.user.upsert({
    where: { email: 'analyst@defendsoc.com' },
    update: {},
    create: {
      id: SEED_IDS.ANALYST_USER_ID,
      email: 'analyst@defendsoc.com',
      username: 'bader_analyst',
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=analyst',
      isEmailVerified: true,
    },
  });

  console.table(SEED_IDS);
  console.log('✅ Seed complete! Use these IDs for testing:');
}

main()
  .catch((e) => {
    console.error(e);
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
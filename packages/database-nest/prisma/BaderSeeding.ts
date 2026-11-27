import { PrismaClient, WorkspaceRole, ChannelType, FriendshipStatus } from '../generated/client-nestjs/index.js';

const prisma = new PrismaClient();

// Fixed UUIDs so Bader can test easily in Postman without looking up random IDs
export const SEED_IDS = {
  BADER_USER_ID: '11111111-1111-4111-8111-111111111111',
  HERO_USER_ID: '22222222-2222-4222-8222-222222222222',
  JACK_USER_ID: '33333333-3333-4333-8333-333333333333',
  ANALYST_USER_ID: '22222222-2222-4222-8222-222222222222',
  CHANNEL_ID: `44444444-4444-4444-8444-444444444444`
};

async function main() {
  console.log('🌱 Seeding DefendSOC development database...');

  // 1. Create 3 Test Operators (Simulating Dev 1's User table)
  await prisma.user.upsert({
    where: { id: SEED_IDS.BADER_USER_ID },
    update: {},
    create: {
      id: SEED_IDS.BADER_USER_ID,
      email: 'bader@defendsoc.com',
      username: 'bader',
      password: 'password123', // In a real app,
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=bader',
      isEmailVerified: true,
    },
  });

  await prisma.user.upsert({
    where: { id: SEED_IDS.ANALYST_USER_ID },
    update: {},
    create: {
      id: SEED_IDS.ANALYST_USER_ID,
      email: 'analyst@defendsoc.com',
      username: 'bader_analyst',
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=analyst',
      isEmailVerified: true,
    },
  });

  await prisma.user.upsert({
    where: { id: SEED_IDS.HERO_USER_ID },
    update: {},
    create: {
      id: SEED_IDS.HERO_USER_ID,
      email: 'hero@defendsoc.com',
      username: 'bader_hero',
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=hero',
      isEmailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { id: SEED_IDS.JACK_USER_ID },
    update: {},
    create: {
      id: SEED_IDS.JACK_USER_ID,
      email: 'jack@defendsoc.com',
      username: 'bader_jack',
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=jack',
      isEmailVerified: true,
    },
  });

  // ==========================================
  // SEED THE DIRECT MESSAGE CHANNEL & HISTORY
  // ==========================================
  // const DM_CHANNEL_ID = 'e87cd091-9b79-4089-b3c0-36d56f1f891c';

  // // 1. Create the permanent DM Channel
  // await prisma.channel.upsert({
  //   where: { id: DM_CHANNEL_ID },
  //   update: {},
  //   create: {
  //     id: DM_CHANNEL_ID,
  //     name: `dm_${SEED_IDS.BADER_USER_ID}_${SEED_IDS.ANALYST_USER_ID}`,
  //     type: 'DIRECT',
  //     isPrivate: true,
  //     workspaceId: null, // Global DM outside of any workspace
  //   },
  // });

  // // 2. Add Bader and the Analyst to the Channel
  // await prisma.channelMember.upsert({
  //   where: { channelId_userId: { channelId: DM_CHANNEL_ID, userId: SEED_IDS.BADER_USER_ID } },
  //   update: {},
  //   create: { channelId: DM_CHANNEL_ID, userId: SEED_IDS.BADER_USER_ID },
  // });

  // await prisma.channelMember.upsert({
  //   where: { channelId_userId: { channelId: DM_CHANNEL_ID, userId: SEED_IDS.ANALYST_USER_ID } },
  //   update: {},
  //   create: { channelId: DM_CHANNEL_ID, userId: SEED_IDS.ANALYST_USER_ID },
  // });

  // // 3. Inject the Mock Conversation History
  // // We offset the times so they appear in correct chronological order
  // await prisma.message.createMany({
  //   data: [
  //     {
  //       channelId: DM_CHANNEL_ID,
  //       senderId: SEED_IDS.BADER_USER_ID,
  //       content: 'Hey Alex, did you check the firewall logs for the new incident?',
  //       createdAt: new Date(Date.now() - 1000 * 60 * 10), // 10 minutes ago
  //     },
  //     {
  //       channelId: DM_CHANNEL_ID,
  //       senderId: SEED_IDS.ANALYST_USER_ID,
  //       content: 'Yes, looking at them now. Seeing multiple dropped SSH connections.',
  //       createdAt: new Date(Date.now() - 1000 * 60 * 8), // 8 minutes ago
  //     },
  //     {
  //       channelId: DM_CHANNEL_ID,
  //       senderId: SEED_IDS.BADER_USER_ID,
  //       content: 'Good catch. Let me know if we need to escalate the alert.',
  //       createdAt: new Date(Date.now() - 1000 * 60 * 2), // 2 minutes ago
  //     }
  //   ],
  // });

  // console.log(`💬 Seeded DM Channel [${DM_CHANNEL_ID}] with 3 historical messages.`);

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
import { PrismaClient } from '../generated/client-nestjs';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

export const SEED_IDS = {
  BADER_ID: '11111111-1111-4111-8111-111111111111',
  HAMID_ID: '22222222-2222-4222-8222-222222222222',
  ANTER_ID: '33333333-3333-4333-8333-333333333333',
  SOLOXR_ID: '44444444-4444-4444-8444-444444444444',
};

const SEED_USERS = [
  {
    id: SEED_IDS.BADER_ID,
    username: 'baderchafi',
    email: 'baderchafi@defendsoc.com',
    avatarUrl: 'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=baderchafi',
    bio: 'Lead SOC Architect & Real-Time Comms Engineer. Monitoring perimeter telemetry and incident response channels.',
  },
  {
    id: SEED_IDS.HAMID_ID,
    username: 'hamid',
    email: 'hamid@defendsoc.com',
    avatarUrl: 'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=hamid',
    bio: 'Tier 2 Threat Hunter specializing in network anomaly detection, firewall triage, and log correlation.',
  },
  {
    id: SEED_IDS.ANTER_ID,
    username: 'anter',
    email: 'anter@defendsoc.com',
    avatarUrl: 'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=anter',
    bio: 'Security Operations Analyst focused on SIEM rule tuning, endpoint telemetry, and alert escalation.',
  },
  {
    id: SEED_IDS.SOLOXR_ID,
    username: 'soloXr',
    email: 'soloxr@defendsoc.com',
    avatarUrl: 'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=soloXr',
    bio: 'Incident Response Operator & Infrastructure Auditor. Tracking live intrusion alerts across active workspaces.',
  },
];

async function main() {
  console.log('Seeding DefendSOC users...');

  const passwordHash = await bcrypt.hash('#Qwerty-12', 10);

  for (const user of SEED_USERS) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        username: user.username,
        passwordHash,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        isEmailVerified: true,
      },
      create: {
        id: user.id,
        username: user.username,
        email: user.email,
        passwordHash,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        isEmailVerified: true,
      },
    });
  }

  console.log('Seed complete! Seeded users (Password: #Qwerty-12):');
  console.table(
    SEED_USERS.map(({ id, username, email }) => ({
      id,
      username,
      email,
    })),
  );
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
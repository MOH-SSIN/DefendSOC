import path from 'path';
import dotenv from 'dotenv';

// Explicitly load packages/database/.env, and fallback to root .env if run from workspace root
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

import {
  PrismaClient,
  WorkspaceRole,
  WorkspaceMemberStatus,
  InvitationRole,
  InvitationStatus,
  NotificationType,
} from '../generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');
  // ... rest of your seed code remains unchanged
  // ---------------------------------------------------------
  // 1. Seed Users (Admin, Analyst, Viewer)
  // ---------------------------------------------------------
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@defendsoc.com' },
    update: {},
    create: {
      email: 'admin@defendsoc.com',
      username: 'bader_admin',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$mockAdminHashedPassword123',
      avatarUrl: 'https://api.dicebear.com/7.x/identicon/svg?seed=bader_admin',
      isTwoFactorEnabled: true,
      factorCode: 'JBSWY3DPEHPK3PXP',
      lastLoginAt: new Date(),
    },
  });

  const analystUser = await prisma.user.upsert({
    where: { email: 'analyst@defendsoc.com' },
    update: {},
    create: {
      email: 'analyst@defendsoc.com',
      username: 'sarah_analyst',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$mockAnalystHashedPassword123',
      avatarUrl: 'https://api.dicebear.com/7.x/identicon/svg?seed=sarah_analyst',
      isTwoFactorEnabled: false,
      lastLoginAt: new Date(),
    },
  });

  const viewerUser = await prisma.user.upsert({
    where: { email: 'viewer@defendsoc.com' },
    update: {},
    create: {
      email: 'viewer@defendsoc.com',
      username: 'alex_viewer',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$mockViewerHashedPassword123',
      avatarUrl: 'https://api.dicebear.com/7.x/identicon/svg?seed=alex_viewer',
      isTwoFactorEnabled: false,
      lastLoginAt: new Date(),
    },
  });

  console.log(`👤 Users seeded: ${adminUser.username}, ${analystUser.username}, ${viewerUser.username}`);

  // ---------------------------------------------------------
  // 2. Seed 2FA Backup Codes for Admin
  // ---------------------------------------------------------
  const existingBackupCode = await prisma.twoFactorBackupCode.findFirst({
    where: { userId: adminUser.id },
  });

  if (!existingBackupCode) {
    await prisma.twoFactorBackupCode.createMany({
      data: [
        {
          userId: adminUser.id,
          codeHash: 'mock_hashed_backup_code_1',
          usedAt: null,
        },
        {
          userId: adminUser.id,
          codeHash: 'mock_hashed_backup_code_2',
          usedAt: new Date(), // Example of an already used code
        },
        {
          userId: adminUser.id,
          codeHash: 'mock_hashed_backup_code_3',
          usedAt: null,
        },
      ],
    });
    console.log('🔑 Two-Factor Backup Codes seeded for Admin');
  }

  // ---------------------------------------------------------
  // 3. Seed Workspaces
  // ---------------------------------------------------------
  const primaryWorkspace = await prisma.workspace.upsert({
    where: { slug: 'defendsoc-hq' },
    update: {},
    create: {
      name: 'DefendSOC HQ',
      slug: 'defendsoc-hq',
      ownerId: adminUser.id,
      description: 'Primary SOC operational workspace for real-time triage and correlation.',
    },
  });

  const redTeamWorkspace = await prisma.workspace.upsert({
    where: { slug: 'adversary-simulation' },
    update: {},
    create: {
      name: 'Adversary Simulation Lab',
      slug: 'adversary-simulation',
      ownerId: adminUser.id,
      description: 'Isolated workspace for purple teaming and simulated attack scenarios.',
    },
  });

  console.log(`🏢 Workspaces seeded: ${primaryWorkspace.name}, ${redTeamWorkspace.name}`);

  // ---------------------------------------------------------
  // 4. Seed Workspace Members (RBAC Junction)
  // ---------------------------------------------------------
  // Owner is ADMIN in primary workspace
  await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: adminUser.id,
        workspaceId: primaryWorkspace.id,
      },
    },
    update: { role: WorkspaceRole.ADMIN, status: WorkspaceMemberStatus.ACTIVE },
    create: {
      userId: adminUser.id,
      workspaceId: primaryWorkspace.id,
      role: WorkspaceRole.ADMIN,
      status: WorkspaceMemberStatus.ACTIVE,
    },
  });

  // Analyst in primary workspace
  await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: analystUser.id,
        workspaceId: primaryWorkspace.id,
      },
    },
    update: { role: WorkspaceRole.ANALYST, status: WorkspaceMemberStatus.ACTIVE },
    create: {
      userId: analystUser.id,
      workspaceId: primaryWorkspace.id,
      role: WorkspaceRole.ANALYST,
      status: WorkspaceMemberStatus.ACTIVE,
    },
  });

  // Viewer in primary workspace
  await prisma.workspaceMember.upsert({
    where: {
      userId_workspaceId: {
        userId: viewerUser.id,
        workspaceId: primaryWorkspace.id,
      },
    },
    update: { role: WorkspaceRole.VIEWER, status: WorkspaceMemberStatus.ACTIVE },
    create: {
      userId: viewerUser.id,
      workspaceId: primaryWorkspace.id,
      role: WorkspaceRole.VIEWER,
      status: WorkspaceMemberStatus.ACTIVE,
    },
  });

  console.log('🛡️ Workspace members linked with RBAC roles');

  // ---------------------------------------------------------
  // 5. Seed Workspace Invitations
  // ---------------------------------------------------------
  const existingInvite = await prisma.invitation.findFirst({
    where: {
      workspaceId: redTeamWorkspace.id,
      invitedUserId: analystUser.id,
    },
  });

  if (!existingInvite) {
    await prisma.invitation.create({
      data: {
        workspaceId: redTeamWorkspace.id,
        invitedUserId: analystUser.id,
        role: InvitationRole.ANALYST,
        status: InvitationStatus.PENDING,
        message: 'Join the simulation lab to review test correlation rules.',
      },
    });
    console.log('✉️ Pending invitation created');
  }

  // ---------------------------------------------------------
  // 6. Seed Notifications
  // ---------------------------------------------------------
  const existingNotification = await prisma.notification.findFirst({
    where: { userId: analystUser.id },
  });

  if (!existingNotification) {
    await prisma.notification.createMany({
      data: [
        {
          userId: analystUser.id,
          workspaceId: redTeamWorkspace.id,
          type: NotificationType.WORKSPACE_INVITE,
          title: 'Workspace Invitation',
          message: 'You have been invited to join Adversary Simulation Lab.',
          isRead: false,
        },
        {
          userId: adminUser.id,
          workspaceId: primaryWorkspace.id,
          type: NotificationType.SOC_ALERT,
          title: 'High Severity Alert',
          message: 'Anomalous SSH connection detected from IP 192.168.1.105.',
          isRead: false,
        },
        {
          userId: viewerUser.id,
          workspaceId: primaryWorkspace.id,
          type: NotificationType.CHAT_MENTION,
          title: 'New Mention',
          message: 'bader_admin mentioned you in the #general channel.',
          isRead: true,
        },
      ],
    });
    console.log('🔔 Notifications seeded');
  }

  console.log('✅ Full database seed finished successfully.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error during seeding:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
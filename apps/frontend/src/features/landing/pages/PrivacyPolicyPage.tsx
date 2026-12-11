import { Link } from 'react-router-dom';
import LegalPageLayout, { type LegalSection } from '../components/LegalPageLayout';

const sections: LegalSection[] = [
  {
    id: 'privacy-scope',
    title: 'Scope and responsibility',
    content: <>
      <p>This policy explains how DefendSOC handles information used for accounts, workspace collaboration, and security monitoring. DefendSOC is maintained by the DefendSOC project team; the organization or administrator operating your deployment controls its hosting and monitoring configuration.</p>
      <p>For deployment-specific details, including the responsible organization, hosting location, service providers, and retention arrangements, contact that administrator. This page describes the application’s features; it does not identify a single hosting arrangement for every installation.</p>
    </>,
  },
  {
    id: 'privacy-data',
    title: 'Information the application handles',
    content: <ul>
      <li><strong>Account and profile:</strong> username, email address, password hash when password sign-in is used, optional avatar and bio, and account timestamps.</li>
      <li><strong>Account security:</strong> verification and password-reset records, two-factor settings and secrets, hashed backup codes, and session-revocation records.</li>
      <li><strong>Collaboration:</strong> workspace details, memberships and roles, invitations and their notes, friendships, chat messages, read markers, and notifications.</li>
      <li><strong>Live activity:</strong> connection presence and typing signals used to show who is online or composing a message.</li>
      <li><strong>Security telemetry:</strong> Wazuh events, logs, alert levels, rule information, and triage status. Depending on agent configuration, events may include hostnames, IP addresses, usernames, file paths, process information, and event timestamps.</li>
      <li><strong>Operational records:</strong> service and proxy logs may contain request information, connection addresses, timestamps, and errors needed to operate and troubleshoot a deployment.</li>
    </ul>,
  },
  {
    id: 'privacy-purpose',
    title: 'Why information is used',
    content: <>
      <p>Account information supports sign-in, profile management, email verification, password recovery, and account security. Workspace and collaboration records support permissions, invitations, chat history, unread counts, and notifications.</p>
      <p>Security telemetry supports log exploration, dashboard statistics, alert correlation, severity filtering, and investigation workflows. These features assist human review; an alert is not proof of wrongdoing.</p>
      <p>Collect only information needed for an authorized monitoring purpose. Avoid placing unrelated personal information, passwords, or secrets in logs, profiles, and messages.</p>
    </>,
  },
  {
    id: 'privacy-visibility',
    title: 'Who can see information',
    content: <>
      <ul>
        <li><strong>Other signed-in users:</strong> directory search and profile features can display your username, email, avatar, and bio so people can find you, send friend requests, or invite you to a workspace.</li>
        <li><strong>Workspace participants:</strong> access to logs, alerts, members, and management actions depends on active membership and role permissions. Workspace channels are shared within their authorized audience.</li>
        <li><strong>Conversation participants:</strong> direct messages are made available to the users in the conversation. Presence and typing indicators communicate live activity.</li>
        <li><strong>Deployment operators:</strong> administrators with infrastructure or database access may be able to access stored records for operation, maintenance, and support.</li>
      </ul>
      <p>Chat messages are stored by the service and are not end-to-end encrypted. Recipients can also copy messages or export data they are permitted to access; those copies are outside the application’s access controls.</p>
    </>,
  },
  {
    id: 'privacy-providers',
    title: 'Sign-in, email, and hosting providers',
    content: <>
      <p>If you choose Google sign-in, Google supplies an account identifier, verified email address, display name, and profile image when available. DefendSOC does not receive your Google password. Google handles its part of the sign-in under the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a>.</p>
      <p>The deployment’s email provider processes recipient addresses and transactional messages such as verification and recovery emails. Hosting, database, and backup providers may process application data as part of operating the service.</p>
      <p>Provider identities and processing locations depend on the deployment. Ask its administrator for those details and any arrangements governing transfers between countries. Loading an externally hosted avatar also sends an image request to that image provider.</p>
    </>,
  },
  {
    id: 'privacy-cookies',
    title: 'Cookies and account protection',
    content: <>
      <p>The application uses cookies for authenticated sessions, temporary two-factor sign-in, and checking Google sign-in requests. Blocking these cookies can prevent authentication from working.</p>
      <p>Passwords and backup codes are stored as hashes. Production session cookies use HttpOnly protection, which prevents page scripts from reading them, and the Secure attribute for HTTPS transport. Signing out revokes the current session. These controls reduce risk but do not make an account or deployment immune to compromise.</p>
      <p>Enable two-factor authentication, protect recovery codes, and sign out on shared devices. Any additional tracking or analytics introduced by a deployment operator must be explained by that operator.</p>
    </>,
  },
  {
    id: 'privacy-retention',
    title: 'Retention and deletion',
    content: <>
      <p>Account, chat, and workspace records support ongoing use and conversation history. The application does not apply one automatic retention period to all messages, alerts, and logs. Telemetry storage, operational logs, exports, and backups need retention rules set by the deployment administrator.</p>
      <p>The application schedules hourly cleanup of unverified accounts older than 12 hours and expired session-revocation records. Cleanup timing depends on the service being operational.</p>
      <p>Deleting your account removes your profile and related application records, including messages you authored. It also deletes workspaces you own and their channels and messages. Removing membership alone does not erase a workspace’s history.</p>
      <p>Copies in backups, externally hosted avatars, recipient exports, and source logs on monitored machines may remain outside this deletion flow. Ask the deployment administrator how those copies are handled.</p>
    </>,
  },
  {
    id: 'privacy-controls',
    title: 'Your choices and requests',
    content: <>
      <p>From <Link to="/account">Account settings</Link>, you can edit your profile, update your email or password, manage two-factor authentication, and delete your account. Review the deletion confirmation carefully, especially if you own a workspace.</p>
      <p>For a copy of your information, a correction you cannot make yourself, or a question about collection or retention, contact your deployment administrator through your established support channel. The rights and request process that apply depend on your location and the organization operating the service.</p>
      <p>Describe the account or data involved without sending passwords, verification codes, or raw security logs through a public issue or discussion.</p>
    </>,
  },
  {
    id: 'privacy-updates',
    title: 'Policy updates',
    content: <>
      <p>This page may change as account, collaboration, or monitoring features evolve. The date above shows the current version. Deployment-specific changes to processing should be explained by the administrator responsible for them.</p>
      <p>Read the <Link to="/terms">Terms of Service</Link> for responsibilities covering authorized monitoring, workspace access, and collaboration.</p>
    </>,
  },
];

export default function PrivacyPolicyPage() {
  return <LegalPageLayout
    kind="privacy"
    title="Privacy Policy"
    description="Understand what DefendSOC handles, who can access it, and the controls available for your account and security data."
    highlights={[
      { title: 'Account & collaboration', description: 'Profiles, memberships, messages, and notifications support teamwork.' },
      { title: 'Security telemetry', description: 'Authorized Wazuh events power logs, alerts, and investigations.' },
      { title: 'Your account controls', description: 'Manage your profile, sign-in security, and account deletion.' },
    ]}
    sections={sections}
  />;
}

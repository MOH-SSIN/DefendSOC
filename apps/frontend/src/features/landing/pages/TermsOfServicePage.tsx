import { Link } from 'react-router-dom';
import LegalPageLayout, { type LegalSection } from '../components/LegalPageLayout';

const sections: LegalSection[] = [
  {
    id: 'terms-purpose',
    title: 'Using DefendSOC',
    content: <>
      <p>DefendSOC brings security monitoring and team collaboration into one workspace. It combines Wazuh-based event collection, log exploration, alert triage, dashboards, workspace channels, and direct messaging.</p>
      <p>These terms describe the conditions for using the application maintained by the DefendSOC project team. By creating an account or using the service, you agree to these conditions. If you do not agree, do not use the service.</p>
    </>,
  },
  {
    id: 'terms-account',
    title: 'Your account and security',
    content: <>
      <p>Use an email address you control and provide accurate account information. Keep your password, verification codes, two-factor recovery codes, and signed-in devices secure. You are responsible for activity performed through your account.</p>
      <ul>
        <li>Complete email verification when required and enable two-factor authentication from Account settings.</li>
        <li>Use your own account rather than sharing credentials with teammates.</li>
        <li>If you suspect unauthorized access, change your password and contact your deployment administrator.</li>
      </ul>
      <p>Google sign-in is optional and is also subject to Google’s own account terms.</p>
    </>,
  },
  {
    id: 'terms-workspaces',
    title: 'Workspaces and permissions',
    content: <>
      <p>Each workspace has an Owner and may include SOC Admins and Analysts. Your role and active membership determine which workspace information and actions you can access.</p>
      <p>Owners and authorized administrators manage invitations, membership, and roles within their assigned permissions. Accept invitations only from teams you recognize. Access can change when your role is updated or your membership is disabled or removed.</p>
      <p>Workspace access does not authorize you to monitor every machine or person associated with that team. Permission to collect security events must be obtained separately.</p>
    </>,
  },
  {
    id: 'terms-monitoring',
    title: 'Authorized security monitoring',
    content: <>
      <p>Install Wazuh agents and run provisioning scripts only on systems you own or have explicit permission to administer. Review the monitoring configuration and make sure collection is appropriate for the environment.</p>
      <ul>
        <li>Protect workspace enrollment tokens and agent configuration as sensitive credentials.</li>
        <li>Collect only the logs and events needed for your authorized security work.</li>
        <li>Handle downloaded logs and CSV exports according to your organization’s access and retention rules.</li>
      </ul>
      <p>Alerts and rule levels are investigation signals. Validate an alert before taking action: detections can contain false positives, miss activity, or arrive late. DefendSOC does not guarantee that every threat will be detected or prevented.</p>
    </>,
  },
  {
    id: 'terms-conduct',
    title: 'Responsible collaboration',
    content: <>
      <p>Use channels, direct messages, friend requests, and invitations for legitimate collaboration. Respect the people participating and the boundaries of each conversation.</p>
      <ul>
        <li>Do not send spam, harassment, impersonation, or content you are not entitled to share.</li>
        <li>Do not attempt to access another workspace’s data, bypass permissions, evade rate limits, or disrupt the service.</li>
        <li>Coordinate security testing with the deployment administrator and remain within the agreed scope.</li>
        <li>Do not post passwords, private keys, recovery codes, or enrollment tokens in chats or invitation notes.</li>
      </ul>
    </>,
  },
  {
    id: 'terms-content',
    title: 'Content and confidentiality',
    content: <>
      <p>You retain the rights you hold in the messages, profile information, and security data you submit. You authorize the processing, storage, and display needed to provide the features you use, and you must have permission to submit that content.</p>
      <p>Workspace channels are shared with authorized workspace participants. Direct messages are intended for the participants in that conversation. Neither channel access controls nor a private conversation label constitute end-to-end encryption.</p>
      <p>The <Link to="/privacy">Privacy Policy</Link> explains profile visibility, security telemetry, service providers, and account controls.</p>
    </>,
  },
  {
    id: 'terms-availability',
    title: 'Availability and service changes',
    content: <>
      <p>Availability depends on the deployment, network, Wazuh agents, and supporting services. Maintenance, connectivity issues, or configuration changes can interrupt dashboards, message delivery, and event collection.</p>
      <p>The service is provided on an as-available basis. No uninterrupted service, guaranteed recovery, or response time is promised by these terms. Maintain your own incident-response procedures and appropriate backups. Nothing here removes rights that applicable law does not allow to be excluded.</p>
    </>,
  },
  {
    id: 'terms-deletion',
    title: 'Leaving and deleting your account',
    content: <>
      <p>You can delete your account from <Link to="/account">Account settings</Link>. This removes your profile and related application records, including messages you authored. Workspaces you own, together with their channels and messages, are also deleted.</p>
      <p>Before deleting an owner account or workspace, coordinate with your team and preserve any records you are authorized and required to retain. Deletion is not an undoable action. Exports held by recipients, collected endpoint logs, and infrastructure backups may require separate handling by the responsible administrator.</p>
      <p>Workspace administrators may disable or remove membership within their permissions. Losing workspace access does not by itself delete your account.</p>
    </>,
  },
  {
    id: 'terms-updates',
    title: 'Updates and questions',
    content: <>
      <p>These terms may be revised as DefendSOC evolves. The date above identifies this version. Review this page when deciding whether to continue using the service.</p>
      <p>For questions about these terms, account access, or an authorized security assessment, contact the administrator responsible for your DefendSOC deployment through your established team support channel.</p>
    </>,
  },
];

export default function TermsOfServicePage() {
  return <LegalPageLayout
    kind="terms"
    title="Terms of Service"
    description="Clear responsibilities for monitoring systems, managing workspaces, and collaborating with your security team."
    highlights={[
      { title: 'Monitor with permission', description: 'Connect only systems you own or are authorized to administer.' },
      { title: 'Respect workspace access', description: 'Roles and active membership define what you can view and manage.' },
      { title: 'Keep collaboration safe', description: 'Protect credentials and share security findings responsibly.' },
    ]}
    sections={sections}
  />;
}

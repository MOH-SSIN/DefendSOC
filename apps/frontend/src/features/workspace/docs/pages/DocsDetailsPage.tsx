import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '@/hooks/useWorkspace'
import CodeBlock from '../components/CodeBlock'
import Table from '../components/Table'
import { Note } from '../components/Note'
import video from '../vi/logs-flow-hq.mp4'


const COLLECTOR = { address: '11.33.44.25', port: 1517, enrollPort: 1518 }

const CONFIG_SNIPPET = `<ossec_config>
  <client>
    <server>
      <address>${COLLECTOR.address}</address>
      <port>${COLLECTOR.port}</port>
      <protocol>tcp</protocol>
    </server>
    <enrollment>
      <enabled>yes</enabled>
      <manager_address>${COLLECTOR.address}</manager_address>
      <port>${COLLECTOR.enrollPort}</port>
    </enrollment>
  </client>
  <labels>
    <label key="auth_token">demo-token-hash-001</label>
  </labels>
</ossec_config>`

const LOCALFILE_SNIPPET = `<localfile>
  <log_format>json</log_format>
  <location>/var/log/suricata/eve.json</location>
</localfile>`

const MULTI_SNIPPET = `<ossec_config>
  <client> … </client>
  <labels> … </labels>

  <localfile>
    <log_format>json</log_format>
    <location>/var/log/suricata/eve.json</location>
  </localfile>
  <localfile>
    <log_format>syslog</log_format>
    <location>/var/log/auth.log</location>
  </localfile>
  <localfile>
    <log_format>apache</log_format>
    <location>/var/log/nginx/access.log</location>
  </localfile>
</ossec_config>`

const CONFIG_EXPLAINED: string[][] = [
  ['server / address', 'The collector the agent sends your logs to.'],
  ['server / port 1517', 'Day-to-day communication, over TCP.'],
  ['enrollment / port 1518', 'Used once, when the agent first registers.'],
  ['label auth_token', "Your machine's secret identity, attached to every event."],
]

const COMMON_SERVICES: string[][] = [
  ['SSH & logins', '/var/log/auth.log (or /var/log/secure on RHEL/CentOS)', 'syslog'],
  ['Suricata', '/var/log/suricata/eve.json', 'json'],
  ['Nginx', '/var/log/nginx/access.log', 'apache'],
  ['Apache', '/var/log/apache2/access.log (or /var/log/httpd/access_log)', 'apache'],
  ['Fail2ban', '/var/log/fail2ban.log', 'syslog'],
  ['UFW firewall', '/var/log/ufw.log', 'syslog'],
  ['Your own app', 'path to your log file', 'json (one object per line) or syslog'],
]

const Code = ({ children }: { children: ReactNode }) => <code className="rounded bg-white/6 px-1.5 py-0.5 font-mono text-[.86em] text-[#cfe0ff]">{children}</code>

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mb-10">
      <h2 className="mb-3 text-2xl font-bold tracking-tight">{title}</h2>
      <div className="grid max-w-[820px] gap-3.5 text-[#c4c9ec]">{children}</div>
    </section>
  )
}

export default function Docs() {
  const { slug } = useWorkspace();
  const base = `/workspaces/${slug}`
  const link = 'text-[#8fb4ff] hover:underline'
  return (
    <div className="max-w-[900px]">
      <div className="text-[13px] text-faint"><Link to={base} className="hover:text-[#cfe0ff]">Dashboard</Link> / Docs</div>
      <h1 className="mb-2 mt-1.5 text-4xl font-extrabold tracking-tight">Set up the DefendSOC agent</h1>
      <p className="mb-9 max-w-[720px] text-muted">
        The script installs a Wazuh agent and points it at our collector. Then you choose which log files it watches.
      </p>

      <Section id="how" title="How it works">
        <p>Your services write logs to files. The Wazuh agent reads the files you list and sends every new line to our collector, labelled with your <Code>auth_token</Code>. The token tells us which machine and workspace the events belong to.</p>
        <video
          src={video}
          autoPlay
          loop
          muted
          playsInline
          aria-label="Log files are read by the Wazuh agent and sent with your auth_token to the DefendSOC collector, which feeds your dashboard"
          className="w-full rounded-xl border border-white/8"
        />
      </Section>

      <Section id="install" title="1. Install with the script">
        <p>Download the script from your <Link to={base} className={link}>Dashboard</Link>, copy it to the machine and run it as root. It installs the agent, writes the config (collector address and your token) and starts the <Code>wazuh-agent</Code> service.</p>
        <CodeBlock filename="terminal" code={'chmod +x defendsoc-agent.sh\nsudo ./defendsoc-agent.sh'} />
      </Section>

      <Section id="config" title="2. What the script configures">
        <p>The result is one file: <Code>/var/ossec/etc/ossec.conf</Code>. You don't need to edit it to get started.</p>
        <CodeBlock filename="/var/ossec/etc/ossec.conf" code={CONFIG_SNIPPET} />
        <Table head={['Setting', 'What it does']} rows={CONFIG_EXPLAINED} />
        <p className="text-[14.5px]">Never edit the <Code>auth_token</Code> by hand, and never share it or commit it to Git.</p>
      </Section>

      <Section id="services" title="3. Add a service to monitor">
        <p>Add a <Code>&lt;localfile&gt;</Code> block inside <Code>&lt;ossec_config&gt;</Code>. Example for Suricata:</p>
        <CodeBlock filename="ossec.conf" code={LOCALFILE_SNIPPET} />
        <p>For several services, stack one block per file:</p>
        <CodeBlock filename="ossec.conf" code={MULTI_SNIPPET} />
        <Table head={['Service', 'Log file', 'log_format']} rows={COMMON_SERVICES} />
        <p className="text-[14.5px]">Check the file exists first (paths differ between distributions). A <Code>json</Code> file must have one JSON object per line. Restart after every edit:</p>
        <CodeBlock filename="terminal" code={'sudo systemctl restart wazuh-agent\nsudo systemctl status wazuh-agent'} />
      </Section>

      <Section id="verify" title="4. Check that it works">
        <CodeBlock filename="terminal" code="sudo tail -f /var/ossec/logs/ossec.log" />
        <p>You should see the agent connect to the server, then one <b>Analyzing file</b> line per <Code>localfile</Code>. Events then appear on the <Link to={`${base}/logs`} className={link}>Logs</Link> page.</p>
      </Section>

      <Note icon="alert" className="border-[#ff7b8866] bg-[#ff4d5e14] text-[#e6cfd3]">
        <b className="text-[#ffd5d9]">One auth_token = one machine.</b> Each script contains a token that belongs to a single machine, so do not run the same script on multiple machines. Two machines sharing a token get mixed up and their logs can be dropped or attributed to the wrong host. Treat the token like a password.
      </Note>
    </div>
  )
}
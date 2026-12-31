import { ThreatForgeShell } from "@/components/ThreatForgeShell";
import { getAllSkills } from "@/skills";

export default function HomePage() {
  const skills = getAllSkills();
  return <ThreatForgeShell initialSkills={skills} />;
}

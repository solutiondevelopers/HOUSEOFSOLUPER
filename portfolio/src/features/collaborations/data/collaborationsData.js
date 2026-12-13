import { Building2, Globe, GraduationCap, Cloud } from 'lucide-react';

export const COLLABORATIONS = [
  {
    id: 1,
    name: "TechCorp Inc.",
    type: "Industry Partner",
    desc: "Joint research on AI pipelines and distributed computing architectures.",
    status: "Active",
    stats: "3 Joint Patents",
    icon: Building2,
    color: "blue"
  },
  {
    id: 2,
    name: "OpenSource Alliance",
    type: "Community",
    desc: "Strategic contribution partnership to support critical open web infrastructure.",
    status: "Forever",
    stats: "1.2k Commits",
    icon: Globe,
    color: "green"
  },
  {
    id: 3,
    name: "Future University",
    type: "Academic",
    desc: "Providing internship opportunities and syllabus consultancy for CS streams.",
    status: "Seasonal",
    stats: "50+ Interns",
    icon: GraduationCap,
    color: "purple"
  },
  {
    id: 4,
    name: "CloudSystems",
    type: "Infrastructure",
    desc: "Sponsoring our high-performance computing clusters for ML training.",
    status: "Sponsor",
    stats: "$10k Credits",
    icon: Cloud,
    color: "cyan"
  }
];

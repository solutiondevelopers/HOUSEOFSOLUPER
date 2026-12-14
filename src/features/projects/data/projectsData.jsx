import React from 'react';
import { Database, Zap, Terminal } from 'lucide-react';

export const PROJECTS = [
  {
    title: "Edu-Advisory",
    image: "https://drive.google.com/thumbnail?id=1hxPHfGgL0LuTgsNp5ENFevyzopTNsFNE&sz=w1600",
    imageClass: "w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500",
    desc: "AI-driven educational counseling platform helping students choose the right career path.",
    tags: ["React", "Python", "LLMs"],
    icon: <Database className="w-6 h-6" />
  },
  {
    title: "Digi-Traffic",
    image: "https://drive.google.com/thumbnail?id=1KvcveV_1WTEf79r6JU2BVk2-iQgq1e8l&sz=w1600",
    imageBg: "bg-[#252625]",
    imageClass: "w-full h-full object-contain scale-[1.35] group-hover:scale-[1.42] transition-transform duration-500",
    imageStyle: { clipPath: 'inset(0 0 10% 0)' },
    desc: "Smart city traffic management system using IoT sensors and real-time computer vision.",
    tags: ["Python", "IoT", "TensorFlow"],
    icon: <Zap className="w-6 h-6" />
  },
  {
    title: "DevForge CLI",
    desc: "A developer tool that scaffolds production-ready microservices in seconds.",
    tags: ["Go", "Rust", "Docker"],
    icon: <Terminal className="w-6 h-6" />
  }
];

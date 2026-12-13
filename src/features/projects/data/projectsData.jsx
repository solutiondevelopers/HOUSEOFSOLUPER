import React from 'react';
import { Database, Zap, Terminal } from 'lucide-react';

export const PROJECTS = [
  {
    title: "Edu-Advisory",
    desc: "AI-driven educational counseling platform helping students choose the right career path.",
    tags: ["React", "Python", "LLMs"],
    icon: <Database className="w-6 h-6" />
  },
  {
    title: "Digi-Traffic",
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

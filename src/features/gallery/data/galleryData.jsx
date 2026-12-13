import React from 'react';
import { Rocket, Trophy, Code2, Globe } from 'lucide-react';

export const GALLERY_DATA = {
  achievements: [
    {
      id: "sih-2024",
      title: "Smart India Hackathon 2024 Winners",
      desc: "Secured 1st Place in Smart Automation category for our real-time smart agriculture optimizer.",
      date: "Dec 2024",
      location: "New Delhi, India",
      badge: "🏆 1st Place",
      cover: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1515187029135-18ee286d815b?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-2 md:row-span-2",
      icon: "trophy"
    },
    {
      id: "best-startup-2025",
      title: "Best Student Startup Award",
      desc: "Honored with the 'Best Student Startup' award by the Ministry of Technology for community engineering.",
      date: "Mar 2025",
      location: "Bangalore, India",
      badge: "🥇 National Award",
      cover: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1528605248644-14dd04022da1?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-1 md:row-span-1",
      icon: "medal"
    },
    {
      id: "ai-summit-2025",
      title: "Global AI Summit Finalists",
      desc: "Selected among the top 10 student teams globally to pitch agentic AI solutions at the Global AI Summit.",
      date: "May 2025",
      location: "Virtual / Singapore",
      badge: "🚀 Finalist",
      cover: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1515187029135-18ee286d815b?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-1 md:row-span-2",
      icon: "award"
    },
    {
      id: "gala-2025",
      title: "Decade Gala & Celebration",
      desc: "An evening honoring our seniors, alumni, and major milestones with awards and team tributes.",
      date: "June 2025",
      location: "Grand Palace Lounge",
      badge: "🎉 Celebration",
      cover: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1505232458627-a72726f5b710?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1469371670807-013ccf25f16a?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-2 md:row-span-1",
      icon: "cheers"
    },
    {
      id: "hack-victory-2025",
      title: "Inter-College Hackathon Winners",
      desc: "Won first prize for DevForge CLI, an automated microservices project setup tool.",
      date: "Oct 2025",
      location: "COEP Pune",
      badge: "🏆 1st Place",
      cover: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-1 md:row-span-1",
      icon: "trophy"
    }
  ],
  surveys: [
    {
      id: "campus-tech-survey-2025",
      title: "Campus Tech Needs Survey",
      desc: "Conducted field interviews and quantitative data collection from over 1,200 students to identify software bugs in college portals.",
      date: "Jan 2025",
      location: "Main Campus Hub",
      badge: "📊 Survey",
      cover: "https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1517048676732-d65bc937f952?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1531498860502-7c67cf02f6ac?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-2 md:row-span-2",
      icon: "clipboard"
    },
    {
      id: "factory-visit-2025",
      title: "Industry 4.0 Readiness Audit",
      desc: "Collaborated with local small scale manufacturing units to analyze automation readiness and compile production efficiency statistics.",
      date: "Feb 2025",
      location: "MIDC Industrial Area",
      badge: "🏭 Audit",
      cover: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-1 md:row-span-1",
      icon: "building"
    },
    {
      id: "outreach-2025",
      title: "Outreach: Coding for Kids",
      desc: "Spent a weekend teaching basic programming logic, block structures, and web development fundamentals to underprivileged students.",
      date: "Apr 2025",
      location: "Community Center",
      badge: "📸 Outreach",
      cover: "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-1 md:row-span-2",
      icon: "users"
    },
    {
      id: "sysdesign-workshop-2025",
      title: "System Design Masterclass",
      desc: "Held a deep-dive technical whiteboard workshop on database partitioning, client-server load balancing, and cache layers.",
      date: "Aug 2025",
      location: "Newton Seminar Room",
      badge: "🎓 Workshop",
      cover: "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-2 md:row-span-1",
      icon: "book"
    },
    {
      id: "outdoors-meeting-2025",
      title: "Annual Team Retreat",
      desc: "Recharged away from the laptops with outdoor team-building games, hiking, and casual fireside brain-storming.",
      date: "Nov 2025",
      location: "Lonavala Eco Resort",
      badge: "⛺ Retreat",
      cover: "https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?q=80&w=800&auto=format&fit=crop",
      photos: [
        "https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?q=80&w=800&auto=format&fit=crop"
      ],
      sizeClass: "md:col-span-1 md:row-span-1",
      icon: "tree"
    }
  ]
};

export const ACHIEVEMENTS = [
  { label: "Projects Shipped", value: "50+", icon: <Rocket className="w-6 h-6" /> },
  { label: "Hackathons Won", value: "12", icon: <Trophy className="w-6 h-6" /> },
  { label: "Lines of Code", value: "1.2M", icon: <Code2 className="w-6 h-6" /> },
  { label: "Contributors", value: "85", icon: <Globe className="w-6 h-6" /> },
];
